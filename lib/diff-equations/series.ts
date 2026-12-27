/** Power series for A y″ + B y′ + C y = 0 with polynomials A, B, C; Airy's and Bessel's functions; the hanging chain. */
import { adaptive } from './solve';

type Poly = readonly number[];
export interface Second {
  A: Poly;
  B: Poly;
  C: Poly;
  /** Zeros of A in the complex plane. */
  bad: readonly (readonly [number, number])[];
}
/** The same polynomial in powers of x − x0. */
export function shift(p: Poly, x0: number): number[] {
  const out = [...p];
  for (let i = 0; i < out.length; i++) for (let j = out.length - 2; j >= i; j--) out[j] += x0 * out[j + 1];
  return out;
}
/** Coefficients of the solution with y(x0) = y0 and y′(x0) = v0. A(x0) must not be zero. */
export function coefficients(e: Second, x0: number, y0: number, v0: number, terms: number): number[] {
  const [A, B, C] = [shift(e.A, x0), shift(e.B, x0), shift(e.C, x0)];
  const c = [y0, v0];
  for (let n = 0; c.length < terms; n++) {
    let s = 0;
    for (let k = 1; k < A.length && k <= n; k++) s += A[k] * (n - k + 2) * (n - k + 1) * c[n - k + 2];
    for (let k = 0; k < B.length && k <= n; k++) s += B[k] * (n - k + 1) * c[n - k + 1];
    for (let k = 0; k < C.length && k <= n; k++) s += C[k] * c[n - k];
    c.push(-s / (A[0] * (n + 2) * (n + 1)));
  }
  return c.slice(0, terms);
}
export const evaluate = (c: readonly number[], x: number): number => c.reduceRight((s, v) => s * x + v, 0);
/** The series is sure to work this far from x0: the distance to the nearest zero of A, seen in the complex plane (Fuchs 1866). */
export const reach = (e: Second, x0: number): number => Math.min(Infinity, ...e.bad.map(([a, b]) => Math.hypot(a - x0, b)));
/** The solution itself, by the adaptive solver, from x0 to x1. Stops short of places where A is zero. */
export function truth(e: Second, x0: number, y0: number, v0: number, x1: number): [number, number][] {
  const stop = e.bad.filter(([, b]) => b === 0).map(([a]) => a).filter((a) => (a - x0) * (x1 - x0) > 0 && Math.abs(a - x0) <= Math.abs(x1 - x0));
  const near = stop.length ? stop.reduce((p, q) => (Math.abs(q - x0) < Math.abs(p - x0) ? q : p)) : null;
  const end = near === null ? x1 : near - Math.sign(x1 - x0) * 1e-3;
  const s = adaptive((x, y, o) => {
    o[0] = y[1];
    o[1] = -(evaluate(e.B, x) * y[1] + evaluate(e.C, x) * y[0]) / evaluate(e.A, x);
  }, x0, [y0, v0], end, { tol: 1e-10, longest: 0.05 });
  return s.t.map((t, i) => [t, s.y[i][0]]);
}

/** Airy's function and its slope at 0: 1/(3^{2/3} Γ(2/3)) and −1/(3^{1/3} Γ(1/3)). */
export const AI0 = 0.3550280538878172;
export const AI1 = -0.2588194037928068;
const AIRY: Second = { A: [1], B: [0], C: [0, -1], bad: [] };
/** y″ = x y from (y0, v0) at 0. The series near 0, the solver far out. */
export function airyLike(y0: number, v0: number, x1: number): [number, number][] {
  return truth(AIRY, 0, y0, v0, x1);
}
/** Ai(x): the solver to the left, the series and then the leading terms of the asymptotic formula to the right. */
export function airy(x: number): number {
  if (x > 5) {
    const z = (2 / 3) * x ** 1.5;
    return (Math.exp(-z) / (2 * Math.sqrt(Math.PI) * x ** 0.25)) * (1 - 5 / (72 * z) + 385 / (10368 * z * z) - 85085 / (2239488 * z ** 3));
  }
  if (x >= -5) return evaluate(coefficients(AIRY, 0, AI0, AI1, 90), x);
  return airyLike(AI0, AI1, x).at(-1)![1];
}
/** J₀(x) as the mean of cos(x sin θ). The trapezoid rule on a full period converges faster than any power. */
export function bessel0(x: number): number {
  const n = Math.max(24, Math.ceil(Math.abs(x)) + 24);
  let s = 0;
  for (let k = 0; k < n; k++) s += Math.cos(x * Math.sin((Math.PI * (k + 0.5)) / n));
  return s / n;
}
/** Zeros of J₀, to the last digit that matters here. */
export const BESSEL_ZEROS = [2.404825557695773, 5.520078110286311, 8.653727912911013, 11.791534439014281, 14.930917708487787] as const;
/** Angular frequency of the k-th swing of a chain of length L that hangs from its end: ω = (jₖ/2)√(g/L). */
export const chainFrequency = (k: number, L: number, g = 9.81): number => (BESSEL_ZEROS[k] / 2) * Math.sqrt(g / L);
/** Shape of that swing at height x above the free end: J₀(jₖ√(x/L)). */
export const chainShape = (k: number, x: number, L: number): number => bessel0(BESSEL_ZEROS[k] * Math.sqrt(Math.max(0, x) / L));

/** Small sideways swings of a hanging chain: y_tt = g (x y_x)_x − c y_t with x measured up from the free end, on n cells. The top is held where the hand is. */
export interface Chain {
  y: Float64Array;
  v: Float64Array;
  L: number;
}
export const newChain = (n: number, L: number): Chain => ({ y: new Float64Array(n), v: new Float64Array(n), L });
export function moveChain(c: Chain, hand: (t: number) => number, t: number, dt: number, loss = 0.05, g = 9.81): void {
  const n = c.y.length;
  const h = c.L / n;
  // Point i sits in the middle of cell i; the tension between i − 1 and i is that of the chain below, g·i·h.
  const most = Math.sqrt(g * c.L) * 2;
  const steps = Math.max(1, Math.ceil((dt * most) / (0.8 * h)));
  const s = dt / steps;
  for (let k = 0; k < steps; k++) {
    const top = hand(t + (k + 0.5) * s);
    let below = 0;
    for (let i = 0; i < n; i++) {
      const above = i < n - 1 ? (g * (i + 1) * (c.y[i + 1] - c.y[i])) / h : (g * n * (top - c.y[i])) / (h / 2);
      c.v[i] = (c.v[i] + s * (above - below)) / (1 + loss * s);
      below = above;
    }
    for (let i = 0; i < n; i++) c.y[i] += s * c.v[i];
  }
}
