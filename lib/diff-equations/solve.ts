/** Solvers for y′ = f(t, y) with any number of unknowns. Each is checked against exact solutions in the tests, with its order measured. */

/** Writes the rates of change at (t, y) into `out`. */
export type Rhs = (t: number, y: ArrayLike<number>, out: Float64Array) => void;

const mix = (y: ArrayLike<number>, h: number, ks: readonly Float64Array[], c: readonly number[]): Float64Array => {
  const out = Float64Array.from(y);
  for (let j = 0; j < ks.length; j++) if (c[j]) for (let i = 0; i < out.length; i++) out[i] += h * c[j] * ks[j][i];
  return out;
};
const at = (f: Rhs, t: number, y: ArrayLike<number>): Float64Array => {
  const k = new Float64Array(y.length);
  f(t, y, k);
  return k;
};

export type Stepper = (f: Rhs, t: number, y: ArrayLike<number>, h: number) => Float64Array;
export const euler: Stepper = (f, t, y, h) => mix(y, h, [at(f, t, y)], [1]);
export const midpoint: Stepper = (f, t, y, h) => mix(y, h, [at(f, t + h / 2, euler(f, t, y, h / 2))], [1]);
export const rk4: Stepper = (f, t, y, h) => {
  const a = at(f, t, y);
  const b = at(f, t + h / 2, mix(y, h, [a], [0.5]));
  const c = at(f, t + h / 2, mix(y, h, [b], [0.5]));
  const d = at(f, t + h, mix(y, h, [c], [1]));
  return mix(y, h, [a, b, c, d], [1 / 6, 1 / 3, 1 / 3, 1 / 6]);
};

/** Solves a small set of linear equations by elimination with pivoting; null if there is no single answer. */
export function solveLinear(a: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (!(Math.abs(m[p][c]) > 1e-300)) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = c + 1; r < n; r++) {
      const g = m[r][c] / m[c][c];
      if (g) for (let k = c; k <= n; k++) m[r][k] -= g * m[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r][n];
    for (let k = r + 1; k < n; k++) s -= m[r][k] * x[k];
    x[r] = s / m[r][r];
  }
  return x.every(Number.isFinite) ? x : null;
}
/** The table of partial derivatives of f with respect to y, by central differences. */
export function jacobian(f: Rhs, t: number, y: ArrayLike<number>): number[][] {
  const n = y.length;
  const J = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const e = 1e-6 * Math.max(1e-3, Math.abs(y[j]));
    const [up, down] = [Float64Array.from(y), Float64Array.from(y)];
    up[j] += e;
    down[j] -= e;
    const [a, b] = [at(f, t, up), at(f, t, down)];
    for (let i = 0; i < n; i++) J[i][j] = (a[i] - b[i]) / (2 * e);
  }
  return J;
}
/** One step of the rule y₁ = y₀ + h[(1 − θ) f(y₀) + θ f(y₁)]. θ = 1 is the backward Euler method, θ = ½ the trapezoid rule. Newton's method finds y₁. */
const implicit = (theta: number): Stepper => (f, t, y, h) => {
  const n = y.length;
  const base = mix(y, h, [at(f, t, y)], [1 - theta]);
  let z = Float64Array.from(y);
  for (let k = 0; k < 12; k++) {
    const g = at(f, t + h, z);
    const J = jacobian(f, t + h, z);
    const M = J.map((row, i) => row.map((v, j) => (i === j ? 1 : 0) - h * theta * v));
    const r = Array.from({ length: n }, (_, i) => base[i] + h * theta * g[i] - z[i]);
    const d = solveLinear(M, r);
    if (!d) return new Float64Array(n).fill(NaN);
    z = z.map((v, i) => v + d[i]);
    if (Math.max(...d.map((v, i) => Math.abs(v) / (1e-6 + Math.abs(z[i])))) < 1e-9) break;
  }
  return z;
};
export const backwardEuler = implicit(1);
export const trapezoid = implicit(0.5);

// Dormand and Prince's pair of orders 5 and 4 (1980).
const C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
const E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];

export interface Solution {
  t: number[];
  y: Float64Array[];
  /** How often f was asked. */
  calls: number;
  /** Steps thrown away because their error was too large. */
  refused: number;
  end: 'done' | 'too many steps' | 'grew without bound';
}
/** Goes from t0 to t1 (either way) with steps chosen so that the estimated error of each stays below `tol`, relative for large values. Ends early at the first step where `until` holds. */
export function adaptive(f: Rhs, t0: number, y0: ArrayLike<number>, t1: number, { tol = 1e-8, first, longest = Infinity, most = 20000, bound = 1e8, until }: { tol?: number; first?: number; longest?: number; most?: number; bound?: number; until?: (y: Float64Array) => boolean } = {}): Solution {
  const s: Solution = { t: [t0], y: [Float64Array.from(y0)], calls: 1, refused: 0, end: 'done' };
  const way = Math.sign(t1 - t0) || 1;
  let t = t0;
  let y: Float64Array = Float64Array.from(y0);
  let k0 = at(f, t, y);
  let h = Math.min(longest, first ?? Math.max(1e-6, Math.abs(t1 - t0) / 200));
  for (let n = 0; (t1 - t) * way > 1e-13 * Math.max(1, Math.abs(t1)); n++) {
    if (n >= most) return { ...s, end: 'too many steps' };
    h = Math.min(h, Math.abs(t1 - t), longest);
    const ks = [k0];
    let next = y;
    for (let j = 1; j < 7; j++) {
      next = mix(y, way * h, ks, A[j]);
      ks.push(at(f, t + way * h * C[j], next));
    }
    s.calls += 6;
    let err = 0;
    for (let i = 0; i < y.length; i++) {
      let e = 0;
      for (let j = 0; j < 7; j++) e += E[j] * ks[j][i];
      err = Math.max(err, Math.abs(h * e) / (tol * Math.max(1, Math.abs(y[i]), Math.abs(next[i]))));
    }
    if (!(err <= 1)) {
      s.refused++;
      h *= Number.isFinite(err) ? Math.max(0.15, 0.9 * err ** -0.2) : 0.15;
      if (h < 1e-14 * Math.max(1, Math.abs(t))) return { ...s, end: 'grew without bound' };
      continue;
    }
    t = Math.abs(t1 - t) <= h * (1 + 1e-12) ? t1 : t + way * h;
    y = next;
    k0 = ks[6];
    s.t.push(t);
    s.y.push(y);
    if (y.some((v) => Math.abs(v) > bound)) return { ...s, end: 'grew without bound' };
    if (until?.(y)) return s;
    h *= Math.min(5, Math.max(0.2, 0.9 * Math.max(err, 1e-10) ** -0.2));
  }
  return s;
}
/** Equal steps with one of the methods above; stops early if the numbers run away. */
export function march(step: Stepper, f: Rhs, t0: number, y0: ArrayLike<number>, t1: number, n: number, bound = 1e12): { t: number[]; y: Float64Array[] } {
  const out: { t: number[]; y: Float64Array[] } = { t: [t0], y: [Float64Array.from(y0)] };
  const h = (t1 - t0) / n;
  for (let i = 0; i < n; i++) {
    const y = step(f, t0 + i * h, out.y[i], h);
    if (!y.every((v) => Math.abs(v) < bound)) break;
    out.t.push(t0 + (i + 1) * h);
    out.y.push(y);
  }
  return out;
}
/** Where a continuous g changes sign between a and b. */
export function bisect(g: (x: number) => number, a: number, b: number, steps = 60): number {
  let ga = g(a);
  for (let i = 0; i < steps; i++) {
    const m = (a + b) / 2;
    const gm = g(m);
    if (gm === 0) return m;
    if (Math.sign(gm) === Math.sign(ga)) [a, ga] = [m, gm];
    else b = m;
  }
  return (a + b) / 2;
}
/** Pseudo-random numbers that are the same everywhere. */
export function lottery(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = Math.imul(s ^ (s >>> 15), 1 | s);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
