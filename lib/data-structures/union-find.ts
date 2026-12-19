/**
 * Union–find (disjoint sets; Galler and Fischer, 1964): each set is a tree of parent pointers whose
 * root names the set. Find walks up to the root; union points one root at the other. Two tricks
 * make it fast: union by rank (or size) hangs the shallower tree under the deeper one, and path
 * compression points every node passed on a find straight at the root. With both, m operations on
 * n elements take O(m α(n)) time (Tarjan, 1975), where α, the inverse of Ackermann's function, is
 * at most 4 for any n that fits in the universe.
 */
import { seededRng, shuffled } from '@/lib/algorithms/core/random';

export type LinkRule = 'naive' | 'size' | 'rank';
export type CompressRule = 'none' | 'full' | 'halving';

export class UnionFind {
  parent: number[];
  rank: number[];
  size: number[];
  /** Parent pointers followed by all finds so far. */
  hops = 0;
  /** Parent pointers rewritten by compression. */
  rewrites = 0;
  sets: number;

  constructor(
    n: number,
    readonly link: LinkRule = 'rank',
    readonly compress: CompressRule = 'full',
  ) {
    const N = Math.max(0, Math.floor(n));
    this.parent = Array.from({ length: N }, (_, i) => i);
    this.rank = new Array(N).fill(0);
    this.size = new Array(N).fill(1);
    this.sets = N;
  }

  /** The root of x's tree, compressing the path as the rule says. Returns the path walked too. */
  findPath(x: number): { root: number; path: number[] } {
    const path = [x];
    let r = x;
    while (this.parent[r] !== r) {
      r = this.parent[r];
      path.push(r);
      this.hops++;
    }
    if (this.compress === 'full') {
      for (const v of path) {
        if (this.parent[v] !== r) {
          this.parent[v] = r;
          this.rewrites++;
        }
      }
    } else if (this.compress === 'halving') {
      // Point every other node on the path at its grandparent.
      for (let i = 0; i + 2 < path.length; i += 2) {
        this.parent[path[i]] = path[i + 2];
        this.rewrites++;
      }
    }
    return { root: r, path };
  }

  find(x: number): number {
    return this.findPath(x).root;
  }

  /** Merge the sets of a and b. Returns the root kept, or null if they were already together. */
  union(a: number, b: number): { root: number; child: number } | null {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) return null;
    if (this.link === 'size') {
      if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra];
    } else if (this.link === 'rank') {
      if (this.rank[ra] < this.rank[rb]) [ra, rb] = [rb, ra];
      if (this.rank[ra] === this.rank[rb]) this.rank[ra]++;
    } else {
      // Naive: always hang a's root under b's.
      [ra, rb] = [rb, ra];
    }
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    this.sets--;
    return { root: ra, child: rb };
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b);
  }

  /** Depth of every element (roots 0), without compressing. */
  depths(): number[] {
    return this.parent.map((_, x) => {
      let d = 0;
      for (let r = x; this.parent[r] !== r; r = this.parent[r]) d++;
      return d;
    });
  }

  maxDepth(): number {
    return this.depths().reduce((m, d) => Math.max(m, d), 0);
  }
}

export interface Op {
  kind: 'union' | 'find';
  a: number;
  b: number;
}

/** m random unions and finds on n elements (seeded), half of each. */
export function randomOps(n: number, m: number, seed: number): Op[] {
  const rng = seededRng(seed);
  const out: Op[] = [];
  for (let i = 0; i < m; i++) out.push({ kind: rng() < 0.5 ? 'union' : 'find', a: Math.floor(rng() * n), b: Math.floor(rng() * n) });
  return out;
}

/**
 * The adversary for naive linking: union(0,1), union(1,2), … builds a single path n long, then
 * finds on the deepest element each walk the whole path (unless compression flattens it).
 */
export function chainOps(n: number, finds: number): Op[] {
  const out: Op[] = [];
  for (let i = 0; i + 1 < n; i++) out.push({ kind: 'union', a: i, b: i + 1 });
  for (let i = 0; i < finds; i++) out.push({ kind: 'find', a: 0, b: 0 });
  return out;
}

/**
 * A knockout tournament on n elements: neighbouring sets of equal size merge, round by round, which
 * makes trees as deep as union by rank allows (log₂ n), then every element is looked up, last first.
 */
export function tournamentOps(n: number): Op[] {
  const out: Op[] = [];
  for (let size = 1; size < n; size *= 2) for (let i = 0; i + size < n; i += 2 * size) out.push({ kind: 'union', a: i, b: i + size });
  for (let i = n - 1; i >= 0; i--) out.push({ kind: 'find', a: i, b: i });
  return out;
}

/** Run ops and return the parent pointers followed. */
export function runOps(n: number, ops: readonly Op[], link: LinkRule, compress: CompressRule): { hops: number; maxDepth: number } {
  const uf = new UnionFind(n, link, compress);
  for (const op of ops) {
    if (op.kind === 'union') uf.union(op.a, op.b);
    else uf.find(op.a);
  }
  return { hops: uf.hops, maxDepth: uf.maxDepth() };
}

/** Ackermann's function in the two-argument form A(m, n), capped: returns Infinity past 2⁵³. */
export function ackermann(m: number, n: number): number {
  if (m === 0) return n + 1;
  if (m === 1) return n + 2;
  if (m === 2) return 2 * n + 3;
  if (m === 3) return n + 3 >= 53 ? Infinity : 2 ** (n + 3) - 3;
  // A(4, n) is a tower of n + 3 twos, minus 3: A(4,0) = 13, A(4,1) = 65533, then beyond any float.
  if (m === 4) return n === 0 ? 13 : n === 1 ? 65533 : Infinity;
  return n === 0 && m === 5 ? 65533 : Infinity;
}

/** The inverse Ackermann function α(n): the least m with A(m, m) ≥ n. */
export function inverseAckermann(n: number): number {
  for (let m = 0; m < 6; m++) if (ackermann(m, m) >= n) return m;
  return 6;
}

/**
 * A perfect maze on a w × h grid by randomised Kruskal: shuffle all inner walls and knock each down
 * if the cells on its two sides are not yet connected. Returns walls removed in order (as [cell,
 * cell] pairs) and the find work done.
 */
export function kruskalMaze(w: number, h: number, seed: number): { removed: [number, number][]; considered: [number, number][]; hops: number } {
  const W = Math.max(2, Math.min(80, Math.floor(w)));
  const H = Math.max(2, Math.min(80, Math.floor(h)));
  const walls: [number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = y * W + x;
      if (x + 1 < W) walls.push([c, c + 1]);
      if (y + 1 < H) walls.push([c, c + W]);
    }
  const order = shuffled(walls, seededRng(seed));
  const uf = new UnionFind(W * H, 'rank', 'full');
  const removed: [number, number][] = [];
  for (const [a, b] of order) if (uf.union(a, b)) removed.push([a, b]);
  return { removed, considered: order, hops: uf.hops };
}
