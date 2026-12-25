import { makeGraph, type Edge, type Graph, type Pt } from './graph';

/** Graphs made by chance, and what to expect of them. */

/** Each pair joined with chance p, independently (Gilbert, 1959), by jumping from one edge to the next so that sparse graphs of any size are quick. */
export function gnp(n: number, p: number, rand: () => number): Edge[] {
  const edges: Edge[] = [];
  if (p <= 0 || n < 2) return edges;
  if (p >= 1) {
    for (let v = 1; v < n; v++) for (let w = 0; w < v; w++) edges.push([w, v]);
    return edges;
  }
  const q = Math.log1p(-p);
  let v = 1;
  let w = -1;
  for (;;) {
    w += 1 + Math.floor(Math.log(1 - rand()) / q);
    while (w >= v && v < n) {
      w -= v;
      v++;
    }
    if (v >= n) return edges;
    edges.push([w, v]);
  }
}

/** Components that merge as edges arrive, with their sizes. */
export class Merger {
  readonly root: Int32Array;
  readonly size: Int32Array;
  count: number;
  largest = 1;
  constructor(readonly n: number) {
    this.root = Int32Array.from({ length: n }, (_, i) => i);
    this.size = new Int32Array(n).fill(1);
    this.count = n;
  }
  find(v: number): number {
    const { root } = this;
    while (root[v] !== v) v = root[v] = root[root[v]];
    return v;
  }
  join(a: number, b: number): boolean {
    let [x, y] = [this.find(a), this.find(b)];
    if (x === y) return false;
    if (this.size[x] < this.size[y]) [x, y] = [y, x];
    this.root[y] = x;
    this.size[x] += this.size[y];
    this.largest = Math.max(this.largest, this.size[x]);
    this.count--;
    return true;
  }
  /** Sizes of all components, largest first. */
  sizes(): number[] {
    // Nearly all of them are small, so those are counted instead of sorted.
    const small = new Int32Array(64);
    const out: number[] = [];
    for (let v = 0; v < this.n; v++) {
      if (this.root[v] !== v) continue;
      if (this.size[v] < 64) small[this.size[v]]++;
      else out.push(this.size[v]);
    }
    out.sort((a, b) => b - a);
    for (let s = 63; s > 0; s--) for (let k = 0; k < small[s]; k++) out.push(s);
    return out;
  }
}

/** The share of vertices in the giant component when the mean degree is c: the largest solution of s = 1 − e^(−cs) (Erdős and Rényi, 1960). */
export function giantShare(c: number): number {
  if (c <= 1) return 0;
  let s = 1;
  for (let k = 0; k < 2000; k++) {
    const next = 1 - Math.exp(-c * s);
    if (Math.abs(next - s) < 1e-14) break;
    s = next;
  }
  return s;
}

/** A ring in which everyone knows the k nearest on each side, and each link is moved at one end with chance p (Watts and Strogatz, 1998). With the same seed, a larger p moves the same links and more. */
export function smallWorld(n: number, k: number, p: number, rand: () => number): Graph {
  const has = new Set<number>();
  const key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  for (let s = 1; s <= k; s++) for (let v = 0; v < n; v++) has.add(key(v, (v + s) % n));
  for (let s = 1; s <= k; s++) {
    for (let v = 0; v < n; v++) {
      const [luck, w] = [rand(), Math.floor(rand() * n)];
      const old = key(v, (v + s) % n);
      if (luck >= p || !has.has(old)) continue;
      if (w === v || has.has(key(v, w))) continue;
      has.delete(old);
      has.add(key(v, w));
    }
  }
  return makeGraph(n, [...has].map((e) => [Math.floor(e / n), e % n]));
}

/** Newcomers arrive one at a time and link to m others, each picked with chance in proportion to its links so far (Barabási and Albert, 1999), or evenly. */
export function newcomers(n: number, m: number, byLinks: boolean, rand: () => number): Edge[] {
  const edges: Edge[] = [];
  const ends: number[] = [];
  for (let v = 1; v <= m && v < n; v++) {
    for (let w = 0; w < v; w++) {
      edges.push([w, v]);
      ends.push(w, v);
    }
  }
  for (let v = m + 1; v < n; v++) {
    const chosen = new Set<number>();
    while (chosen.size < m) chosen.add(byLinks ? ends[Math.floor(rand() * ends.length)] : Math.floor(rand() * v));
    for (const w of chosen) {
      edges.push([w, v]);
      ends.push(w, v);
    }
  }
  return edges;
}

/** A graph in which every vertex has d neighbours, by pairing d stubs per vertex at random and repairing loops and repeats by swaps. */
export function regular(n: number, d: number, rand: () => number): Graph {
  if ((n * d) % 2 || d >= n) throw new Error('regular: no such graph');
  const stubs = Array.from({ length: n * d }, (_, i) => i % n);
  for (let i = stubs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [stubs[i], stubs[j]] = [stubs[j], stubs[i]];
  }
  const key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  const m = stubs.length / 2;
  const count = new Map<number, number>();
  const bump = (k: number, by: number) => count.set(k, (count.get(k) ?? 0) + by);
  for (let e = 0; e < m; e++) bump(key(stubs[2 * e], stubs[2 * e + 1]), 1);
  const bad = (a: number, b: number) => a === b || count.get(key(a, b))! > 1;
  for (let round = 0; round < 1000; round++) {
    let clean = true;
    for (let e = 0; e < m; e++) {
      const [a, b] = [stubs[2 * e], stubs[2 * e + 1]];
      if (!bad(a, b)) continue;
      clean = false;
      const f = Math.floor(rand() * m);
      const [x, y] = [stubs[2 * f], stubs[2 * f + 1]];
      if (f === e || a === x || b === y || count.get(key(a, x)) || count.get(key(b, y))) continue;
      bump(key(a, b), -1);
      bump(key(x, y), -1);
      bump(key(a, x), 1);
      bump(key(b, y), 1);
      [stubs[2 * e + 1], stubs[2 * f]] = [x, b];
    }
    if (clean) break;
  }
  return makeGraph(n, Array.from({ length: m }, (_, e) => [stubs[2 * e], stubs[2 * e + 1]]));
}

/** A square of side n in which everyone knows their neighbours and one person far off, at distance d with chance in proportion to d^(−r) (Kleinberg, 2000). */
export function farFriends(n: number, r: number, rand: () => number): Int32Array {
  // The chances of each step across and down are the same for everyone, up to where the square ends.
  const far = new Int32Array(n * n);
  const sums = new Float64Array(2 * n);
  for (let d = 1; d < 2 * n; d++) sums[d] = sums[d - 1] + 4 * d * d ** -r;
  for (let v = 0; v < n * n; v++) {
    const [x, y] = [v % n, Math.floor(v / n)];
    far[v] = v;
    // Draw a distance, then a place at that distance, and draw again when it is off the board.
    for (let k = 0; k < 10000; k++) {
      const t = rand() * sums[2 * n - 2];
      let lo = 1;
      let hi = 2 * n - 2;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sums[mid] >= t) hi = mid;
        else lo = mid + 1;
      }
      const s = Math.floor(rand() * 4 * lo);
      const [side, i] = [Math.floor(s / lo), s % lo];
      const [dx, dy] = [[i, lo - i], [lo - i, -i], [-i, i - lo], [i - lo, i]][side];
      if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue;
      far[v] = (y + dy) * n + x + dx;
      break;
    }
  }
  return far;
}

/** Passes a letter on, always to the acquaintance nearest the target, and records who held it. */
export function passLetter(n: number, far: Int32Array, from: number, to: number): number[] {
  const dist = (a: number) => Math.abs((a % n) - (to % n)) + Math.abs(Math.floor(a / n) - Math.floor(to / n));
  const way = [from];
  for (let v = from; v !== to; ) {
    const x = v % n;
    const next = [far[v], ...(x ? [v - 1] : []), ...(x < n - 1 ? [v + 1] : []), v - n, v + n].filter((w) => w >= 0 && w < n * n);
    v = next.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    way.push(v);
  }
  return way;
}

/** Points scattered evenly, for pictures of networks without a map: a sunflower's seeds. */
export const sunflower = (i: number, n: number): Pt => {
  const [r, t] = [Math.sqrt((i + 0.5) / n), i * 2.399963229728653];
  return [r * Math.cos(t), r * Math.sin(t)];
};
