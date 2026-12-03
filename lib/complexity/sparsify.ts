/**
 * A small, faithful version of the sparsification lemma's branching
 * procedure (Impagliazzo, Paturi & Zane 2001) for 3-CNF.
 *
 * A *sunflower* here is a set of clauses of one size c that all contain a
 * common sub-clause H, the heart; what is left of each clause, C \ H, is its
 * petal. (As in IPZ's procedure, the petals need not be disjoint: the
 * branching is sound for any family sharing a heart.) While some heart has
 * more than θ clauses around it, branch on it:
 *
 *  - heart branch:  add H itself as a clause. It implies every clause in the
 *                   sunflower, which are then subsumed and disappear.
 *  - petals branch: replace every clause in the sunflower by its petal. If H
 *                   is false, each clause must be satisfied by its petal.
 *
 * Both branches only strengthen the formula, and every solution of the
 * formula either makes H true (heart branch) or false (petals branch), so the
 * solutions of a node are exactly the union of its children's solutions. By
 * induction, the solutions of the original formula are exactly the union of
 * the solutions of the leaves.
 *
 * The threshold depends on the petal size: θ₁ for petals of one literal
 * (2-literal hearts in 3-clauses, 1-literal hearts in 2-clauses) and θ₂ for
 * petals of two literals (1-literal hearts in 3-clauses), with θ₂ > θ₁ as in
 * IPZ, where the thresholds grow with the petal size. We look for a sunflower
 * among the smallest clauses first and, within a clause size, the largest
 * heart first; among qualifying hearts we take the one with the most clauses.
 *
 * At a leaf no literal lies in more than θ₂ 3-clauses, no pair of literals in
 * more than θ₁ 3-clauses, and no literal in more than θ₁ 2-clauses, so a leaf
 * on n variables has at most 2n·θ₂/3 three-clauses, 2n·θ₁/2 two-clauses and
 * 2n unit clauses — a linear number, c·n.
 *
 * Simplification is subsumption only (plus duplicates), as in IPZ. A node
 * containing a unit clause and its negation is unsatisfiable; we stop there
 * and mark it as a conflict leaf (it contributes no solutions).
 */

import type { Clause, Formula } from './cnf';

export interface Thresholds {
  /** θ₁: maximum clauses around a heart whose petals have one literal. */
  petal1: number;
  /** θ₂: maximum clauses around a heart whose petals have two literals. */
  petal2: number;
}

export interface Sunflower {
  heart: Clause;
  /** Indices into the node's clause list of the clauses containing the heart. */
  clauseIndices: number[];
  clauseSize: number;
}

type Branch = 'heart' | 'petals';

interface SparsifyNode {
  id: number;
  parent: number | null;
  depth: number;
  /** How this node was made from its parent. */
  branch: Branch | null;
  clauses: Clause[];
  /** The sunflower this node branches on; null at a leaf. */
  sunflower: Sunflower | null;
  children: number[];
  /** Contains complementary unit clauses: no solutions. */
  conflict: boolean;
}

export interface SparsifyResult {
  n: number;
  /** In breadth-first order: node i's children have larger ids, assigned in expansion order. */
  nodes: SparsifyNode[];
  leaves: number[];
  /** True if the node budget ran out (remaining nodes are left unexpanded). */
  truncated: boolean;
}

function litOrder(a: number, b: number): number {
  return Math.abs(a) - Math.abs(b) || a - b;
}

function key(c: Clause): string {
  return c.join(',');
}

/** Sort and deduplicate the literals; null if the clause is a tautology. */
export function normalizeClause(clause: Clause): Clause | null {
  const s = [...new Set(clause)].sort(litOrder);
  for (let i = 1; i < s.length; i++) if (s[i] === -s[i - 1]) return null;
  return s;
}

/** All nonempty proper sub-clauses (subsets) of a sorted clause, sorted. */
function properSubsets(c: Clause): Clause[] {
  const out: Clause[] = [];
  const total = 1 << c.length;
  for (let mask = 1; mask < total - 1; mask++) {
    const s: Clause = [];
    for (let i = 0; i < c.length; i++) if (mask & (1 << i)) s.push(c[i]);
    out.push(s);
  }
  return out;
}

/**
 * Normalise, drop tautologies and duplicates, and remove every clause that is
 * subsumed by (contains) another clause. Result is sorted by size then literals.
 */
export function reduceClauses(clauses: Clause[]): Clause[] {
  const normal = clauses.map(normalizeClause).filter((c): c is Clause => c !== null);
  normal.sort((a, b) => a.length - b.length || compareClauses(a, b));
  const kept: Clause[] = [];
  const seen = new Set<string>();
  for (const c of normal) {
    const k = key(c);
    if (seen.has(k)) continue;
    if (properSubsets(c).some((s) => seen.has(key(s)))) continue;
    seen.add(k);
    kept.push(c);
  }
  return kept;
}

function compareClauses(a: Clause, b: Clause): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const d = litOrder(a[i], b[i]);
    if (d) return d;
  }
  return a.length - b.length;
}

export function thresholdFor(petalSize: number, th: Thresholds): number {
  return petalSize === 1 ? th.petal1 : th.petal2;
}

/**
 * The sunflower to branch on, or null if no heart has more than its
 * threshold of clauses. Clause sizes 2 then 3; hearts largest first.
 */
export function findSunflower(clauses: Clause[], th: Thresholds): Sunflower | null {
  const sizes = [...new Set(clauses.map((c) => c.length))].filter((s) => s >= 2).sort((a, b) => a - b);
  for (const c of sizes) {
    for (let h = c - 1; h >= 1; h--) {
      const groups = new Map<string, { heart: Clause; idx: number[] }>();
      clauses.forEach((cl, i) => {
        if (cl.length !== c) return;
        for (const s of properSubsets(cl)) {
          if (s.length !== h) continue;
          const k = key(s);
          let g = groups.get(k);
          if (!g) groups.set(k, (g = { heart: s, idx: [] }));
          g.idx.push(i);
        }
      });
      const limit = thresholdFor(c - h, th);
      let best: { heart: Clause; idx: number[] } | null = null;
      for (const g of groups.values()) {
        if (g.idx.length > limit && (!best || g.idx.length > best.idx.length)) best = g;
      }
      if (best) return { heart: best.heart, clauseIndices: best.idx, clauseSize: c };
    }
  }
  return null;
}

/** Complementary unit clauses (x) and (¬x)? */
function hasUnitConflict(clauses: Clause[]): boolean {
  const units = new Set<number>();
  for (const c of clauses) if (c.length === 1) units.add(c[0]);
  for (const u of units) if (units.has(-u)) return true;
  return clauses.some((c) => c.length === 0);
}

/** The two children of a node: heart branch first, then petals branch. */
export function branchOn(clauses: Clause[], sf: Sunflower): [Clause[], Clause[]] {
  const inFlower = new Set(sf.clauseIndices);
  const heartSet = new Set(sf.heart);
  const heartChild = reduceClauses([...clauses, sf.heart]);
  const rest = clauses.filter((_, i) => !inFlower.has(i));
  const petals = sf.clauseIndices.map((i) => clauses[i].filter((l) => !heartSet.has(l)));
  const petalChild = reduceClauses([...rest, ...petals]);
  return [heartChild, petalChild];
}

/** Run the branching procedure to completion (or until `maxNodes`). */
export function sparsify(formula: Formula, th: Thresholds, { maxNodes = 20000 } = {}): SparsifyResult {
  if (!(th.petal1 >= 1 && th.petal2 >= 1)) throw new Error('thresholds must be at least 1');
  const root = reduceClauses(formula.clauses);
  const nodes: SparsifyNode[] = [
    { id: 0, parent: null, depth: 0, branch: null, clauses: root, sunflower: null, children: [], conflict: false },
  ];
  let truncated = false;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (hasUnitConflict(node.clauses)) {
      node.conflict = true;
      continue;
    }
    const sf = findSunflower(node.clauses, th);
    if (!sf) continue;
    if (nodes.length + 2 > maxNodes) {
      truncated = true;
      continue;
    }
    node.sunflower = sf;
    const [a, b] = branchOn(node.clauses, sf);
    for (const [clauses, branch] of [
      [a, 'heart'],
      [b, 'petals'],
    ] as [Clause[], Branch][]) {
      const id = nodes.length;
      nodes.push({ id, parent: i, depth: node.depth + 1, branch, clauses, sunflower: null, children: [], conflict: false });
      node.children.push(id);
    }
  }
  const leaves = nodes.filter((nd) => nd.children.length === 0).map((nd) => nd.id);
  return { n: formula.n, nodes, leaves, truncated };
}

/** Upper bound on the clauses of any leaf, from the thresholds (see the header comment). */
export function leafClauseBound(n: number, th: Thresholds): number {
  return Math.floor((2 * n * th.petal2) / 3) + n * th.petal1 + 2 * n;
}

/**
 * The set of satisfying assignments as a bitset over assignment indices, in
 * the order of `assignmentFromIndex` (x₁ is the most significant bit).
 * Practical up to n ≈ 20.
 */
export function solutionMask(formula: Formula): Uint32Array {
  const { n } = formula;
  const total = 2 ** n;
  const words = Math.max(1, Math.ceil(total / 32));
  const lit = literalMasks(n);
  const out = new Uint32Array(words);
  // all ones on the valid indices
  for (let w = 0; w < words; w++) out[w] = 0xffffffff;
  if (total < 32) out[0] = (2 ** total - 1) >>> 0;
  const tmp = new Uint32Array(words);
  for (const clause of formula.clauses) {
    tmp.fill(0);
    for (const l of clause) {
      const m = lit[Math.abs(l)];
      if (l > 0) for (let w = 0; w < words; w++) tmp[w] |= m[w];
      else for (let w = 0; w < words; w++) tmp[w] |= ~m[w];
    }
    for (let w = 0; w < words; w++) out[w] &= tmp[w];
  }
  return out;
}

const literalCache = new Map<number, Uint32Array[]>();

/** masks[v] has bit i set iff variable v is true in assignment i. */
function literalMasks(n: number): Uint32Array[] {
  const cached = literalCache.get(n);
  if (cached) return cached;
  const total = 2 ** n;
  const words = Math.max(1, Math.ceil(total / 32));
  const masks: Uint32Array[] = [new Uint32Array(words)];
  for (let v = 1; v <= n; v++) {
    const m = new Uint32Array(words);
    const bit = n - v;
    for (let i = 0; i < total; i++) if (Math.floor(i / 2 ** bit) % 2 === 1) m[i >>> 5] |= 1 << (i & 31);
    masks.push(m);
  }
  literalCache.set(n, masks);
  return masks;
}

export function popcount(mask: Uint32Array): number {
  let s = 0;
  for (let w = 0; w < mask.length; w++) {
    let x = mask[w];
    x -= (x >>> 1) & 0x55555555;
    x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
    s += (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
  }
  return s;
}
