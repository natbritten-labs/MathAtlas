/** The L^p norms on the plane, on bars and on sampled functions; dual norms, supporting lines and projections. */

export function gamma(z: number): number {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const x = z - 1;
  const t = x + 7.5;
  return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * g.reduce((s, c, i) => (i ? s + c / (x + i) : c), 0);
}

/** (mean of |v|^p)^(1/p) times n^(1/p): the plain p-norm of a list. p may be Infinity. */
export function pNorm(v: readonly number[], p: number, weight = 1): number {
  const top = Math.max(...v.map(Math.abs));
  if (top === 0 || p === Infinity) return top;
  // Scaling by the largest entry keeps high powers in range.
  return top * v.reduce((s, x) => s + weight * (Math.abs(x) / top) ** p, 0) ** (1 / p);
}
/** The exponent q with 1/p + 1/q = 1. Below 1 the dual of the plane with this "norm" is the one for p = 1. */
export const conjugate = (p: number) => (p <= 1 ? Infinity : p === Infinity ? 1 : p / (p - 1));

/** The point of the unit p-ball in a direction. */
export function onBall(angle: number, p: number): [number, number] {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const r = pNorm([c, s], p);
  return [c / r, s / r];
}
/** A point of the unit p-ball where u·x is greatest. The greatest value is the q-norm of u. */
export function farthest(u: readonly number[], p: number): number[] {
  const top = Math.max(...u.map(Math.abs));
  if (top === 0) return u.map(() => 0);
  if (p <= 1) {
    const at = u.findIndex((v) => Math.abs(v) === top);
    return u.map((v, i) => (i === at ? Math.sign(v) : 0));
  }
  if (p === Infinity) return u.map((v) => Math.sign(v));
  const q = conjugate(p);
  const w = u.map((v) => Math.sign(v) * (Math.abs(v) / top) ** (q - 1));
  const n = pNorm(w, p);
  return w.map((v) => v / n);
}
export const dot = (u: readonly number[], v: readonly number[]) => u.reduce((s, x, i) => s + x * v[i], 0);

/** Volume of the unit p-ball in n dimensions (Dirichlet's formula). */
export const pBallVolume = (n: number, p: number) => (p === Infinity ? 2 ** n : (2 * gamma(1 + 1 / p)) ** n / gamma(1 + n / p));

/**
 * The nearest point to x on the line through the origin with direction d, for p ≥ 1: the distance is
 * convex along the line, so golden-section search finds it.
 */
export function nearestOnLine(x: readonly number[], d: readonly number[], p: number): { t: number; distance: number } {
  const at = (t: number) => pNorm(x.map((v, i) => v - t * d[i]), p);
  const g = (Math.sqrt(5) - 1) / 2;
  const reach = (2 * pNorm(x, Infinity) + 1) / Math.max(1e-9, pNorm(d, Infinity));
  let [a, b] = [-2 * reach, 2 * reach];
  for (let i = 0; i < 90; i++) {
    const [u, v] = [b - g * (b - a), a + g * (b - a)];
    if (at(u) <= at(v)) b = v;
    else a = u;
  }
  const t = (a + b) / 2;
  return { t, distance: at(t) };
}

// ------------------------------------------------------------------ projection in L²

export type Basis = 'polynomials' | 'waves' | 'steps';
/** Orthonormal functions on n sample points, by Gram–Schmidt done twice, so that they are orthogonal to rounding error. */
export function orthonormal(kind: Basis, count: number, n: number): Float64Array[] {
  const raw = (k: number, x: number) => {
    if (kind === 'polynomials') return (2 * x - 1) ** k;
    if (kind === 'waves') return k === 0 ? 1 : k % 2 ? Math.sin(Math.PI * (k + 1) * x) : Math.cos(Math.PI * k * x);
    if (k === 0) return 1;
    const level = Math.floor(Math.log2(k));
    const t = x * 2 ** level - (k - 2 ** level);
    return t < 0 || t >= 1 ? 0 : t < 0.5 ? 1 : -1;
  };
  const out: Float64Array[] = [];
  for (let k = 0; k < count; k++) {
    const v = Float64Array.from({ length: n }, (_, i) => raw(k, (i + 0.5) / n));
    for (let pass = 0; pass < 2; pass++) for (const e of out) {
      const c = inner(v, e);
      for (let i = 0; i < n; i++) v[i] -= c * e[i];
    }
    const size = Math.sqrt(inner(v, v));
    if (size > 1e-9) out.push(v.map((y) => y / size));
  }
  return out;
}
export const inner = (u: ArrayLike<number>, v: ArrayLike<number>) => {
  let s = 0;
  for (let i = 0; i < u.length; i++) s += u[i] * v[i];
  return s / u.length;
};
/** The nearest combination of the basis, and what each function in it contributes. */
export function project(f: ArrayLike<number>, basis: readonly Float64Array[]): { shadow: Float64Array; parts: number[] } {
  const parts = basis.map((e) => inner(f, e));
  const shadow = new Float64Array(f.length);
  basis.forEach((e, k) => {
    for (let i = 0; i < shadow.length; i++) shadow[i] += parts[k] * e[i];
  });
  return { shadow, parts };
}
