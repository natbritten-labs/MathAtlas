/**
 * The Kauffman bracket and the Jones polynomial, by contracting the diagram one crossing at a time.
 *
 * The bracket is a state sum over all 2ⁿ ways of smoothing the n crossings, which is hopeless to list
 * for large n. Instead the crossings are absorbed one by one into a growing tangle. The tangle is
 * recorded only by how its loose ends are paired up (a planar matching of the boundary edges), each
 * pairing with a Laurent polynomial in A. Loops that close up are replaced by d = −A² − A⁻² at once.
 * The number of pairings is at most a Catalan number in half the boundary size, which stays small
 * when crossings are added next to the region already absorbed, so diagrams with dozens of crossings
 * take milliseconds.
 *
 * Conventions: at X[a, b, c, d] the A-smoothing joins a–b and c–d, the B-smoothing a–d and b–c;
 * ⟨unknot⟩ = 1; and V(t) = (−A³)^(−writhe)·⟨D⟩ with A = t^(−1/4). These give the right-handed trefoil
 * V = t + t³ − t⁴, matching KnotInfo (checked for every knot in the table by the tests).
 */
import { type Diagram, type Quad, components, writhe } from './diagram';
import { type Laurent, ONE, ZERO, add, divideExponents, isZero, lp, mono, mul, pow, shift } from './poly';

/** d = −A² − A⁻², the value of a closed loop. */
export const LOOP: Laurent = lp(-2, [-1, 0, 0, 0, -1]);

type Matching = Map<number, number>;

interface State {
  m: Matching;
  coeff: Laurent;
}

const keyOf = (m: Matching) => {
  const pairs: string[] = [];
  for (const [u, v] of m) if (u < v) pairs.push(`${u}-${v}`);
  return pairs.sort().join(' ');
};

/**
 * Joins the arcs of a matching with two new arcs. Edges that now have both ends inside the tangle are
 * internal; paths between loose ends become the new matching and closed cycles are counted.
 */
function join(m: Matching, arcs: readonly [number, number][]): { m: Matching; loops: number } {
  // Multigraph on edge labels: links from the old matching (kind 0) and the new arcs (kind 1).
  const links: [number, number][] = [];
  for (const [u, v] of m) if (u < v) links.push([u, v]);
  for (const a of arcs) links.push([a[0], a[1]]);
  const at = new Map<number, number[]>();
  links.forEach(([u, v], i) => {
    if (!at.has(u)) at.set(u, []);
    at.get(u)!.push(i);
    if (!at.has(v)) at.set(v, []);
    at.get(v)!.push(i);
  });
  const used = new Array(links.length).fill(false);
  const out: Matching = new Map();
  const walk = (start: number) => {
    let node = start;
    let from = -1;
    for (;;) {
      const next = at.get(node)!.find((li) => !used[li] && li !== from);
      if (next === undefined) return node;
      used[next] = true;
      from = next;
      const [u, v] = links[next];
      node = u === node ? v : u;
      if (at.get(node)!.length === 1) return node;
    }
  };
  // Paths start at loose ends (labels met once).
  for (const [label, ls] of at) {
    if (ls.length !== 1 || used[ls[0]]) continue;
    const end = walk(label);
    out.set(label, end);
    out.set(end, label);
  }
  // Whatever is left is closed loops.
  let loops = 0;
  for (let i = 0; i < links.length; i++) {
    if (used[i]) continue;
    loops++;
    const start = links[i][0];
    used[i] = true;
    let node = links[i][1];
    let from = i;
    while (node !== start) {
      const next = at.get(node)!.find((li) => !used[li] && li !== from)!;
      used[next] = true;
      from = next;
      const [u, v] = links[next];
      node = u === node ? v : u;
    }
  }
  return { m: out, loops };
}

/**
 * An order for absorbing the crossings: always the one sharing most edges with the tangle so far,
 * which keeps the boundary short.
 */
export function contractionOrder(x: readonly Quad[]): number[] {
  const n = x.length;
  if (n === 0) return [];
  const done = new Array(n).fill(false);
  const boundary = new Map<number, number>(); // label -> times seen
  const order: number[] = [];
  for (let step = 0; step < n; step++) {
    let best = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < n; i++) {
      if (done[i]) continue;
      let shared = 0;
      for (const e of x[i]) if (boundary.get(e) === 1) shared++;
      const score = shared * 10 - (4 - shared);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    done[best] = true;
    order.push(best);
    for (const e of x[best]) boundary.set(e, (boundary.get(e) ?? 0) + 1);
  }
  return order;
}

/** Largest number of loose ends during contraction, a measure of the work done. */
export function contractionWidth(x: readonly Quad[]): number {
  const seen = new Map<number, number>();
  let width = 0;
  for (const i of contractionOrder(x)) {
    for (const e of x[i]) seen.set(e, (seen.get(e) ?? 0) + 1);
    let open = 0;
    for (const v of seen.values()) if (v === 1) open++;
    width = Math.max(width, open);
  }
  return width;
}

/** Exact division of a Laurent polynomial by d = −A² − A⁻². */
function divideByLoop(p: Laurent): Laurent {
  // Divide by −(A⁴ + 1)·A⁻²: long division by A⁴ + 1 from the top.
  if (isZero(p)) return p;
  const c = p.c.slice();
  const q = new Array(Math.max(c.length - 4, 0)).fill(0);
  for (let i = c.length - 1; i >= 4; i--) {
    const k = c[i];
    if (k === 0) continue;
    q[i - 4] = k;
    c[i] -= k;
    c[i - 4] -= k;
  }
  if (c.some((v) => v !== 0)) throw new Error('The bracket is not divisible by the loop value.');
  return lp(p.low + 2, q.map((v) => -v));
}

/** The unnormalised sum: ⟨D⟩ times d. */
function stateSum(d: Diagram): Laurent {
  let states = new Map<string, State>([['', { m: new Map(), coeff: ONE }]]);
  for (const i of contractionOrder(d.x)) {
    const [a, b, c, e] = d.x[i];
    const next = new Map<string, State>();
    for (const s of states.values()) {
      for (const [arcs, power] of [
        [[[a, b], [c, e]], 1],
        [[[a, e], [b, c]], -1],
      ] as const) {
        const j = join(s.m, arcs as unknown as [number, number][]);
        const coeff = mul(shift(s.coeff, power), pow(LOOP, j.loops));
        const key = keyOf(j.m);
        const prev = next.get(key);
        if (prev) prev.coeff = add(prev.coeff, coeff);
        else next.set(key, { m: j.m, coeff });
      }
    }
    for (const [k, s] of next) if (isZero(s.coeff)) next.delete(k);
    states = next;
  }
  const total = states.get('')?.coeff ?? ZERO;
  return d.x.length === 0 ? LOOP : total;
}

/** The Kauffman bracket ⟨D⟩ in A, normalised so a round circle is 1. */
export function kauffmanBracket(d: Diagram): Laurent {
  const extra = d.x.length === 0 ? Math.max(d.loops, 1) - 1 : d.loops;
  return mul(divideByLoop(stateSum(d)), pow(LOOP, extra));
}

/** The Jones polynomial in s = t^(1/2): exponents count halves (links with an even number of components need them). */
export function jonesHalf(d: Diagram): Laurent {
  const w = writhe(d);
  const f = mul(kauffmanBracket(d), mono(-3 * w, w % 2 === 0 ? 1 : -1));
  // A = t^(−1/4) = s^(−1/2): the exponent e of A becomes −e/2 in s.
  const out = new Map<number, number>();
  f.c.forEach((k, i) => {
    if (k === 0) return;
    const e = f.low + i;
    if (e % 2 !== 0) throw new Error('Unexpected odd power of A in the normalised bracket.');
    out.set(-e / 2, (out.get(-e / 2) ?? 0) + k);
  });
  const exps = [...out.keys()];
  if (exps.length === 0) return ZERO;
  const low = Math.min(...exps);
  const c = new Array(Math.max(...exps) - low + 1).fill(0);
  for (const [e, k] of out) c[e - low] = k;
  return lp(low, c);
}

/** The Jones polynomial of a knot (or a link with an odd number of components), in t. */
export function jones(d: Diagram): Laurent {
  return divideExponents(jonesHalf(d), 2);
}

/** True when the diagram has a single component, so V lives in ℤ[t, t⁻¹]. */
export const isKnot = (d: Diagram) => components(d).length + d.loops === 1;

// ---------------------------------------------------------------------------
// The state sum written out, for small diagrams (the animated demo)
// ---------------------------------------------------------------------------

export interface SmoothingState {
  /** For each crossing, 'A' or 'B'. */
  choice: ('A' | 'B')[];
  /** Number of A-smoothings minus B-smoothings. */
  aMinusB: number;
  /** Loops left after smoothing every crossing. */
  loops: number;
}

/** Evaluates one state: smooths each crossing as chosen and counts the loops. */
export function evaluateState(d: Diagram, choice: readonly ('A' | 'B')[]): SmoothingState {
  let m: Matching = new Map();
  let loops = 0;
  d.x.forEach(([a, b, c, e], i) => {
    const arcs: [number, number][] = choice[i] === 'A' ? [[a, b], [c, e]] : [[a, e], [b, c]];
    const j = join(m, arcs);
    m = j.m;
    loops += j.loops;
  });
  const aMinusB = choice.reduce((s, ch) => s + (ch === 'A' ? 1 : -1), 0);
  return { choice: choice.slice(), aMinusB, loops: Math.max(loops, 1) + d.loops };
}

/** Largest diagram whose 2ⁿ states the explicit state sum will list. */
export const MAX_EXPLICIT_STATES = 12;

/** ⟨D⟩ as the explicit sum Σ A^(a−b) d^(loops − 1), only for small n. */
export function explicitBracket(d: Diagram): { bracket: Laurent; states: SmoothingState[] } {
  const n = d.x.length;
  if (n > MAX_EXPLICIT_STATES) throw new Error(`Too many states to list (2^${n}).`);
  const states: SmoothingState[] = [];
  let bracket = ZERO;
  for (let mask = 0; mask < 1 << n; mask++) {
    const choice = Array.from({ length: n }, (_, i) => ((mask >> i) & 1 ? 'B' : 'A') as 'A' | 'B');
    const s = evaluateState(d, choice);
    states.push(s);
    bracket = add(bracket, mul(mono(s.aMinusB), pow(LOOP, s.loops - 1)));
  }
  return { bracket, states };
}
