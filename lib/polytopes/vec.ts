/** Small vectors and matrices of any length, as plain arrays, and a random source that can be repeated. */
export type Vec = readonly number[];
export type Matrix = readonly Vec[];

export const dot = (a: Vec, b: Vec): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
export const add = (a: Vec, b: Vec): number[] => a.map((v, i) => v + b[i]);
export const sub = (a: Vec, b: Vec): number[] => a.map((v, i) => v - b[i]);
export const scale = (a: Vec, k: number): number[] => a.map((v) => v * k);
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const dist = (a: Vec, b: Vec): number => norm(sub(a, b));
export const mix = (a: Vec, b: Vec, t: number): number[] => a.map((v, i) => v + (b[i] - v) * t);
export const unit = (a: Vec): number[] => {
  const n = norm(a);
  return n > 1e-300 ? scale(a, 1 / n) : a.map((_, i) => (i === 0 ? 1 : 0));
};
export const cross = (a: Vec, b: Vec): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mean = (pts: readonly Vec[]): number[] => scale(pts.reduce<number[]>((s, p) => add(s, p), pts[0].map(() => 0)), 1 / pts.length);
export const apply = (m: Matrix, v: Vec): number[] => m.map((row) => dot(row, v));
export const multiply = (a: Matrix, b: Matrix): number[][] => a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
export const identity = (n: number): number[][] => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

/** Turns the plane of two axes, in any dimension. */
export function turnPlane(n: number, i: number, j: number, angle: number): number[][] {
  const m = identity(n);
  m[i][i] = m[j][j] = Math.cos(angle);
  m[i][j] = -Math.sin(angle);
  m[j][i] = Math.sin(angle);
  return m;
}
/** A turn about an axis in space. */
export function turnAbout(axis: Vec, angle: number): number[][] {
  const [x, y, z] = unit(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
}
/** Rows made perpendicular and of length one again, after many small turns have been multiplied. */
export function straighten(m: Matrix): number[][] {
  const out: number[][] = [];
  for (const row of m) {
    let v = row.slice();
    for (const u of out) v = sub(v, scale(u, dot(v, u)));
    out.push(unit(v));
  }
  return out;
}

/** Row reduction with full pivoting. Returns the rank, the null space, and which columns carry pivots. */
export function reduce(matrix: Matrix, tolerance = 1e-9): { rank: number; pivots: number[]; rows: number[][]; kernel: number[][] } {
  const rows = matrix.map((r) => r.slice());
  const n = rows[0]?.length ?? 0;
  const pivots: number[] = [];
  const free = new Set(Array.from({ length: n }, (_, j) => j));
  let r = 0;
  while (r < rows.length && free.size) {
    let best = 0;
    let bi = -1;
    let bj = -1;
    for (let i = r; i < rows.length; i++) for (const j of free) if (Math.abs(rows[i][j]) > best) [best, bi, bj] = [Math.abs(rows[i][j]), i, j];
    if (best <= tolerance) break;
    [rows[r], rows[bi]] = [rows[bi], rows[r]];
    const p = rows[r][bj];
    for (let j = 0; j < n; j++) rows[r][j] /= p;
    for (let i = 0; i < rows.length; i++) {
      if (i === r) continue;
      const f = rows[i][bj];
      if (f !== 0) for (let j = 0; j < n; j++) rows[i][j] -= f * rows[r][j];
    }
    pivots.push(bj);
    free.delete(bj);
    r++;
  }
  const kernel = [...free].map((j) => {
    const v = new Array<number>(n).fill(0);
    v[j] = 1;
    pivots.forEach((p, i) => (v[p] = -rows[i][j]));
    return v;
  });
  return { rank: r, pivots, rows: rows.slice(0, r), kernel };
}
/** Solves a square system, or returns null when it has no single answer. */
export function solve(a: Matrix, b: Vec, tolerance = 1e-11): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < tolerance) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = c + 1; i < n; i++) {
      const f = m[i][c] / m[c][c];
      if (f) for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = m[i][n];
    for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j];
    x[i] = s / m[i][i];
  }
  return x;
}
/** The inverse of a square matrix, or null if there is none to speak of. */
export function inverse(a: Matrix, tolerance = 1e-11): number[][] | null {
  const n = a.length;
  const m = a.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) <= tolerance) return null;
    [m[c], m[p]] = [m[p], m[c]];
    const row = m[c];
    const k = 1 / row[c];
    for (let j = c; j < 2 * n; j++) row[j] *= k;
    for (let r = 0; r < n; r++) {
      const f = m[r][c];
      if (r === c || f === 0) continue;
      for (let j = c; j < 2 * n; j++) m[r][j] -= f * row[j];
    }
  }
  return m.map((r) => r.slice(n));
}
export function determinant(a: Matrix): number {
  const m = a.map((r) => r.slice());
  let d = 1;
  for (let c = 0; c < m.length; c++) {
    let p = c;
    for (let i = c + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (m[p][c] === 0) return 0;
    if (p !== c) {
      [m[c], m[p]] = [m[p], m[c]];
      d = -d;
    }
    d *= m[c][c];
    for (let i = c + 1; i < m.length; i++) {
      const f = m[i][c] / m[c][c];
      for (let j = c; j < m.length; j++) m[i][j] -= f * m[c][j];
    }
  }
  return d;
}

/** Numbers between 0 and 1 that are the same every time for the same seed (Mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** A normally distributed number. */
export const gaussian = (rnd: () => number): number => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
/** An evenly distributed direction in any dimension. */
export const direction = (n: number, rnd: () => number): number[] => unit(Array.from({ length: n }, () => gaussian(rnd)));
/** An evenly distributed rotation (or reflection) of any dimension. */
export const randomTurn = (n: number, rnd: () => number): number[][] => straighten(Array.from({ length: n }, () => Array.from({ length: n }, () => gaussian(rnd))));
