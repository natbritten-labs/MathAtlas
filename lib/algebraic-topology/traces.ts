import { combine, eulerOf, loopClasses } from './algebra';
import { complexOf, keyOf, type Simplicial } from './simplicial';

/** Traces of a symmetry of a simplicial complex, counted on cells and on homology. The two sums agree (Hopf, 1929). */
export interface Traces {
  onCells: number[];
  onHomology: number[];
  lefschetz: number;
}
const parity = (v: readonly number[]): 1 | -1 => {
  let s: 1 | -1 = 1;
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (v[i] > v[j]) s = s === 1 ? -1 : 1;
  return s;
};
/** Where a simplex goes, with a sign if its corners come out in another order. */
export function imageOf(c: Simplicial, f: readonly number[], k: number, i: number): [number, number] {
  const to = c.simplices[k][i].map((v) => f[v]);
  if (new Set(to).size < to.length) return [-1, 0];
  return [c.index[k].get(keyOf(to.slice().sort((a, b) => a - b))) ?? -1, parity(to)];
}
export function traces(c: Simplicial, f: readonly number[]): Traces {
  const onCells = c.simplices.map((list, k) => list.reduce((s, _, i) => {
    const [to, sign] = imageOf(c, f, k, i);
    return s + (to === i ? sign : 0);
  }, 0));
  const lefschetz = eulerOf(onCells);
  // Each trace on homology is found by itself, without the counts above. A space in one piece has trace 1 on H₀;
  // on H₁, follow a loop for each generator and read off its own coordinate; on H₂, push the whole surface forward.
  return { onCells, onHomology: [1, traceOnLoops(c, f, loopClasses(c)), ...(c.simplices.length > 2 ? [degreeOnSurface(c, f)] : [])], lefschetz };
}
/** How often a closed surface covers itself, with sign; 0 if its triangles cannot all be turned the same way. */
function degreeOnSurface(c: Simplicial, f: readonly number[]): number {
  const turn = new Map([[0, 1]]);
  const queue = [0];
  const on = new Map<number, [number, number][]>();
  c.d[2].forEach((col, t) => col.forEach((v, e) => on.set(e, [...(on.get(e) ?? []), [t, v]])));
  for (const t of queue) for (const [e, v] of c.d[2][t]) for (const [u, w] of on.get(e)!) {
    if (u === t) continue;
    const want = -turn.get(t)! * v * w;
    if (!turn.has(u)) queue.push(u);
    else if (turn.get(u) !== want) return 0;
    turn.set(u, want);
  }
  let degree = 0;
  for (const [t, s] of turn) {
    const [to, sign] = imageOf(c, f, 2, t);
    if (to === 0) degree += s * sign;
  }
  return degree;
}
function traceOnLoops(c: Simplicial, f: readonly number[], classes: ReturnType<typeof loopClasses>): number {
  if (!classes.rank) return 0;
  // Edges span: write each generator as a combination of loops through a spanning tree.
  const n = c.sizes[0];
  const parent = new Array<number>(n).fill(-1);
  const order = [0];
  parent[0] = 0;
  for (let q = 0; q < order.length; q++) for (const [a, b] of c.simplices[1]) for (const [x, y] of [[a, b], [b, a]]) if (x === order[q] && parent[y] < 0) {
    parent[y] = x;
    order.push(y);
  }
  const place = (a: number, b: number): [number[], number] => [classes.places[c.index[1].get(keyOf([Math.min(a, b), Math.max(a, b)]))!], a < b ? 1 : -1];
  const loops = c.simplices[1].filter(([a, b]) => parent[a] !== b && parent[b] !== a).map(([a, b]) => {
    const up = (v: number) => {
      const w = [v];
      while (w[w.length - 1] !== 0) w.push(parent[w[w.length - 1]]);
      return w;
    };
    return [...up(a).reverse(), ...up(b).slice(0, -1)];
  });
  const at = (w: readonly number[]) => combine(classes, w.flatMap((a, i) => {
    const b = w[(i + 1) % w.length];
    return a === b ? [] : [place(a, b)];
  })).slice(0, classes.rank);
  const from = loops.map(at);
  const to = loops.map((l) => at(l.map((v) => f[v])));
  // Pick independent loops and solve for the matrix of the map.
  const rows: { v: number[]; w: number[] }[] = [];
  from.forEach((v, i) => rows.push({ v: v.slice(), w: to[i].slice() }));
  let trace = 0;
  for (let col = 0, r = 0; col < classes.rank; col++, r++) {
    const p = rows.findIndex((row, i) => i >= r && Math.abs(row.v[col]) > 1e-9);
    [rows[r], rows[p]] = [rows[p], rows[r]];
    const k = rows[r].v[col];
    rows[r] = { v: rows[r].v.map((x) => x / k), w: rows[r].w.map((x) => x / k) };
    rows.forEach((row, i) => {
      if (i === r || !row.v[col]) return;
      const m = row.v[col];
      rows[i] = { v: row.v.map((x, j) => x - m * rows[r].v[j]), w: row.w.map((x, j) => x - m * rows[r].w[j]) };
    });
  }
  for (let i = 0; i < classes.rank; i++) trace += rows[i].w[i];
  return Math.round(trace) + 0;
}
/** All symmetries of a complex whose top simplices are joined along edges: fixed by where one simplex goes. */
export function symmetries(facets: readonly (readonly number[])[]): number[][] {
  const c = complexOf(facets);
  const top = c.simplices.length - 1;
  const n = c.sizes[0];
  const near = Array.from({ length: n }, () => new Set<number>());
  for (const [a, b] of c.simplices[1]) {
    near[a].add(b);
    near[b].add(a);
  }
  const out: number[][] = [];
  const extend = (f: number[], used: Set<number>): void => {
    // Next corner: one with most neighbours already placed.
    let [v, most] = [-1, -1];
    for (let i = 0; i < n; i++) if (f[i] < 0) {
      const m = [...near[i]].filter((w) => f[w] >= 0).length;
      if (m > most) [v, most] = [i, m];
    }
    if (v < 0) {
      if (c.simplices[top].every((s) => c.index[top].has(keyOf(s.map((x) => f[x]).sort((a, b) => a - b))))) out.push(f.slice());
      return;
    }
    for (let to = 0; to < n; to++) {
      if (used.has(to) || near[to].size !== near[v].size) continue;
      if (!f.every((x, i) => x < 0 || near[i].has(v) === near[x].has(to))) continue;
      f[v] = to;
      used.add(to);
      extend(f, used);
      f[v] = -1;
      used.delete(to);
    }
  };
  extend(new Array<number>(n).fill(-1), new Set());
  return out;
}

export type Table = readonly [number, number, number, number];
const times = (m: Table, n: Table): Table => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3]];
export const power = (m: Table, k: number): Table => (k <= 1 ? m : times(m, power(m, k - 1)));
/** The map of the torus given by a table of whole numbers and a shift. Its Lefschetz number is 1 − trace + determinant. */
export const torusNumber = (m: Table): number => 1 - (m[0] + m[3]) + (m[0] * m[3] - m[1] * m[2]);
/** All fixed points of x ↦ Mx + s on the square with glued sides, or null when there are infinitely many or none by accident. */
export function torusFixed(m: Table, shift: readonly [number, number]): [number, number][] | null {
  const [a, b, c, d] = [1 - m[0], -m[1], -m[2], 1 - m[3]];
  const det = a * d - b * c;
  if (!det) return null;
  const out = new Map<string, [number, number]>();
  const one = (v: number) => v - Math.floor(v + 1e-9);
  // (I − M)x = s + whole numbers. A whole number in each place up to |det| reaches every solution.
  const N = Math.abs(det);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const [u, v] = [shift[0] + i, shift[1] + j];
    const x: [number, number] = [one((d * u - b * v) / det), one((a * v - c * u) / det)];
    out.set(x.map((t) => Math.round(t * 1e6) % 1e6).join(), x);
    if (out.size === N) return [...out.values()];
  }
  return [...out.values()];
}

/** Points on y² = x³ + ax + b over the field with p^k elements, counted one by one, with the point at infinity. */
export function countPoints(p: number, k: number, a: number, b: number): number {
  const q = p ** k;
  const rule = irreducible(p, k);
  const digits = (n: number) => Array.from({ length: k }, (_, i) => Math.floor(n / p ** i) % p);
  const number = (v: number[]) => v.reduce((s, x, i) => s + x * p ** i, 0);
  const mul = (x: number[], y: number[]) => {
    const w = new Array<number>(2 * k - 1).fill(0);
    x.forEach((u, i) => y.forEach((v, j) => (w[i + j] = (w[i + j] + u * v) % p)));
    for (let i = 2 * k - 2; i >= k; i--) for (let j = 0; j < k; j++) w[i - k + j] = (w[i - k + j] + w[i] * (p - rule[j])) % p;
    return w.slice(0, k);
  };
  const roots = new Uint8Array(q);
  for (let y = 0; y < q; y++) roots[number(mul(digits(y), digits(y)))]++;
  let n = 1;
  for (let x = 0; x < q; x++) {
    const X = digits(x);
    const cube = mul(mul(X, X), X);
    n += roots[number(cube.map((v, i) => (v + a * X[i] + (i ? 0 : b)) % p))];
  }
  return n;
}
/** The lower coefficients of a polynomial of degree k with leading term 1 and no factors over the field of p elements. */
function irreducible(p: number, k: number): number[] {
  if (k === 1) return [0];
  const digits = (n: number, len: number) => Array.from({ length: len }, (_, i) => Math.floor(n / p ** i) % p);
  const divides = (f: number[], g: number[]) => {
    const r = g.slice();
    for (let i = r.length - 1; i >= f.length - 1; i--) {
      const m = r[i];
      if (m) for (let j = 0; j < f.length; j++) r[i - f.length + 1 + j] = (r[i - f.length + 1 + j] + (p - m) * f[j]) % p;
    }
    return r.slice(0, f.length - 1).every((v) => v === 0);
  };
  for (let n = 0; n < p ** k; n++) {
    const g = [...digits(n, k), 1];
    let ok = true;
    for (let e = 1; e <= k / 2 && ok; e++) for (let m = 0; m < p ** e && ok; m++) if (divides([...digits(m, e), 1], g)) ok = false;
    if (ok) return g.slice(0, k);
  }
  throw new Error('no such polynomial');
}
/** The same number from the count over the small field: 1 − (αᵏ + βᵏ) + pᵏ with α + β = p + 1 − N₁ and αβ = p. */
export function countByTraces(p: number, k: number, first: number): number {
  const t = p + 1 - first;
  let [s0, s1] = [2, t];
  for (let i = 1; i < k; i++) [s0, s1] = [s1, t * s1 - p * s0];
  return p ** k + 1 - s1;
}
