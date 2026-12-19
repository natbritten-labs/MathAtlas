import type { Fn, Point } from './formula';

/** Least squares: choose the formula's numbers so the sum of squared misses is as small as it can be. */

/** Solve a small linear system by elimination with row swaps; null when it has no single answer. */
export function solveLinear(matrix: readonly (readonly number[])[], rhs: readonly number[]): number[] | null {
  const n = rhs.length;
  const m = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[best][col])) best = r;
    if (!(Math.abs(m[best][col]) > 1e-300)) return null;
    [m[col], m[best]] = [m[best], m[col]];
    for (let r = col + 1; r < n; r++) {
      const f = m[r][col] / m[col][col];
      for (let c = col; c <= n; c++) m[r][c] -= f * m[col][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r][n];
    for (let c = r + 1; c < n; c++) s -= m[r][c] * x[c];
    x[r] = s / m[r][r];
  }
  return x.every(Number.isFinite) ? x : null;
}

/**
 * Coefficients of the best combination of the basis functions, by orthogonalising the columns
 * (modified Gram–Schmidt, done twice). Columns that add nothing new get coefficient 0.
 */
export function leastSquares(points: readonly Point[], basis: readonly Fn[]): number[] {
  const k = basis.length;
  const dot = (u: readonly number[], v: readonly number[]) => u.reduce((s, a, i) => s + a * v[i], 0);
  const R = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const Q: number[][] = [];
  const live: boolean[] = [];
  for (let j = 0; j < k; j++) {
    const col = points.map(([x]) => basis[j](x));
    const size = Math.sqrt(dot(col, col));
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        if (!live[i]) continue;
        const r = dot(Q[i], col);
        R[i][j] += r;
        for (let t = 0; t < col.length; t++) col[t] -= r * Q[i][t];
      }
    }
    const left = Math.sqrt(dot(col, col));
    live[j] = left > 1e-11 * size && size > 0;
    R[j][j] = left;
    Q.push(live[j] ? col.map((v) => v / left) : col);
  }
  const ys = points.map((p) => p[1]);
  const out = new Array<number>(k).fill(0);
  for (let j = k - 1; j >= 0; j--) {
    if (!live[j]) continue;
    let s = dot(Q[j], ys);
    for (let c = j + 1; c < k; c++) s -= R[j][c] * out[c];
    out[j] = s / R[j][j];
  }
  return out;
}

/** The least-squares line. */
export function fitLine(points: readonly Point[]): { m: number; c: number } {
  if (points.length < 2) return { m: 0, c: points[0]?.[1] ?? 0 };
  const mx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const [c, m] = leastSquares(points.map(([x, y]) => [x - mx, y] as const), [() => 1, (x) => x]);
  return { m, c: c - m * mx };
}

/** The least-squares polynomial of a degree, as a function (x is rescaled to [−1, 1] inside for accuracy). */
export function fitPolynomial(points: readonly Point[], degree: number): Fn {
  const xs = points.map((p) => p[0]);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const half = (Math.max(...xs) - Math.min(...xs)) / 2 || 1;
  // Chebyshev polynomials keep the columns nearly independent.
  const basis = Array.from({ length: degree + 1 }, (_, k): Fn => (u) => chebyshev(k, u));
  const c = leastSquares(points.map(([x, y]) => [(x - mid) / half, y] as const), basis);
  return (x) => c.reduce((s, ck, k) => s + ck * chebyshev(k, (x - mid) / half), 0);
}

function chebyshev(k: number, u: number): number {
  let [a, b] = [1, u];
  if (k === 0) return a;
  for (let i = 1; i < k; i++) [a, b] = [b, 2 * u * b - a];
  return b;
}

export type FamilyId = 'line' | 'quadratic' | 'power' | 'exponential' | 'logistic';

export interface FamilyFit {
  family: FamilyId;
  f: Fn;
  /** The fitted numbers, in the order the family's formula names them. */
  params: number[];
  rms: number;
  /** Share of the variation explained, 1 = perfect. */
  r2: number;
}

type Model = (p: readonly number[], x: number) => number;

/** Gauss–Newton with damping (Levenberg–Marquardt), for formulas that are not sums of fixed pieces. */
export function refine(model: Model, start: readonly number[], points: readonly Point[], rounds = 200): number[] {
  let p = [...start];
  const cost = (q: readonly number[]) => {
    const s = points.reduce((sum, [x, y]) => sum + (y - model(q, x)) ** 2, 0);
    return Number.isFinite(s) ? s : Infinity;
  };
  let best = cost(p);
  if (!Number.isFinite(best)) return p;
  let damping = 1e-3;
  for (let round = 0; round < rounds && damping < 1e12; round++) {
    const k = p.length;
    const J = points.map(([x]) =>
      p.map((v, j) => {
        const h = 1e-6 * Math.max(Math.abs(v), 1e-6);
        const up = [...p];
        const down = [...p];
        up[j] += h;
        down[j] -= h;
        return (model(up, x) - model(down, x)) / (2 * h);
      }),
    );
    const miss = points.map(([x, y]) => y - model(p, x));
    const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => J.reduce((s, row) => s + row[i] * row[j], 0)));
    const b = Array.from({ length: k }, (_, i) => J.reduce((s, row, t) => s + row[i] * miss[t], 0));
    const step = solveLinear(A.map((row, i) => row.map((v, j) => (i === j ? v * (1 + damping) + 1e-300 : v))), b);
    const next = step?.map((d, i) => p[i] + d);
    const c = next ? cost(next) : Infinity;
    if (next && c < best) {
      const done = best - c <= 1e-14 * best;
      p = next;
      best = c;
      damping = Math.max(1e-12, damping / 10);
      if (done) break;
    } else damping *= 10;
  }
  return p;
}

function finish(family: FamilyId, f: Fn, params: number[], points: readonly Point[]): FamilyFit | null {
  const mean = points.reduce((s, p) => s + p[1], 0) / points.length;
  const miss = points.reduce((s, [x, y]) => s + (y - f(x)) ** 2, 0);
  const all = points.reduce((s, [, y]) => s + (y - mean) ** 2, 0);
  if (!Number.isFinite(miss)) return null;
  return { family, f, params, rms: Math.sqrt(miss / points.length), r2: all > 0 ? 1 - miss / all : miss === 0 ? 1 : 0 };
}

/**
 * Fit one family of curves by least squares in the units of y. Returns null when the family cannot
 * describe the data at all (a power law needs positive x and y, an exponential positive y).
 * Parameters: line [m, c]; quadratic [a, b, c]; power [a, p] for a·xᵖ; exponential [a, r] for a·eʳˣ;
 * logistic [limit, rate, middle].
 */
export function fitFamily(family: FamilyId, points: readonly Point[]): FamilyFit | null {
  if (points.length < 2) return null;
  const ys = points.map((p) => p[1]);
  const xs = points.map((p) => p[0]);
  if (family === 'line') {
    const { m, c } = fitLine(points);
    return finish(family, (x) => m * x + c, [m, c], points);
  }
  if (family === 'quadratic') {
    if (points.length < 3) return null;
    const f = fitPolynomial(points, 2);
    // Read the coefficients off three values around the middle of the data.
    const x0 = (Math.min(...xs) + Math.max(...xs)) / 2;
    const d = (Math.max(...xs) - Math.min(...xs)) / 2 || 1;
    const a = (f(x0 + d) - 2 * f(x0) + f(x0 - d)) / (2 * d * d);
    const slope = (f(x0 + d) - f(x0 - d)) / (2 * d);
    return finish(family, f, [a, slope - 2 * a * x0, f(x0) - slope * x0 + a * x0 * x0], points);
  }
  if (ys.some((y) => y <= 0)) return null;
  if (family === 'power') {
    if (xs.some((x) => x <= 0)) return null;
    const { m, c } = fitLine(points.map(([x, y]) => [Math.log(x), Math.log(y)] as const));
    // Work relative to a typical x, so that the two parameters do not trade off against each other.
    const mid = Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
    const [A, p] = refine((q, x) => q[0] * (x / mid) ** q[1], [Math.exp(c + m * Math.log(mid)), m], points);
    return finish(family, (x) => (x > 0 ? A * (x / mid) ** p : NaN), [A / mid ** p, p], points);
  }
  const x0 = xs.reduce((s, x) => s + x, 0) / xs.length;
  if (family === 'exponential') {
    const { m, c } = fitLine(points.map(([x, y]) => [x - x0, Math.log(y)] as const));
    const [A, r] = refine((q, x) => q[0] * Math.exp(q[1] * (x - x0)), [Math.exp(c), m], points);
    return finish(family, (x) => A * Math.exp(r * (x - x0)), [A * Math.exp(-r * x0), r], points);
  }
  if (points.length < 4) return null;
  const top = Math.max(...ys);
  let best: FamilyFit | null = null;
  for (const factor of [1.02, 1.3, 2, 5]) {
    // With the limit guessed, ln(y/(L − y)) is a straight line in x.
    const L = top * factor;
    const { m, c } = fitLine(points.map(([x, y]) => [x - x0, Math.log(y / (L - y))] as const));
    const p = refine((q, x) => q[0] / (1 + Math.exp(-(q[2] + q[1] * (x - x0)))), [L, m, c], points);
    const f: Fn = (x) => p[0] / (1 + Math.exp(-(p[2] + p[1] * (x - x0))));
    const fit = p[0] > 0 && p[1] !== 0 ? finish(family, f, [p[0], p[1], x0 - p[2] / p[1]], points) : null;
    if (fit && (!best || fit.rms < best.rms)) best = fit;
  }
  return best;
}

/** The slope and height of the straight line through data drawn on log paper. */
export function logFit(points: readonly Point[], logX: boolean, logY: boolean): { m: number; c: number; r2: number } {
  const moved = points
    .map(([x, y]) => [logX ? Math.log10(x) : x, logY ? Math.log10(y) : y] as const)
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const { m, c } = fitLine(moved);
  return { m, c, r2: finish('line', (x) => m * x + c, [], moved)?.r2 ?? 0 };
}
