/**
 * Alexander polynomials of torus knots and satellites, from closed formulas, to check against the
 * polynomial computed from a projected 3D curve.
 *
 *  - Torus knot T(p, q), p and q coprime: Δ(t) = (t^{pq} − 1)(t − 1) / ((t^p − 1)(t^q − 1)).
 *  - Satellite with companion C and pattern P of winding number w (Seifert 1950):
 *      Δ_K(t) = Δ_C(t^w) · Δ_P(t).
 *    For the (p, q) cable the pattern is T(p, q) and w = p; for a Whitehead double w = 0, so
 *    Δ_K = Δ_P = 1.
 *
 * Polynomials are integer coefficient arrays from t⁰ up, normalised as in ./alexander (lowest power
 * t⁰, Δ(1) = 1).
 */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

function mul(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}

/** Exact division of integer polynomials (the divisor must be monic up to sign and divide exactly). */
function div(a: readonly number[], b: readonly number[]): number[] {
  const r = a.slice();
  const lead = b[b.length - 1];
  const q = new Array(Math.max(1, a.length - b.length + 1)).fill(0);
  for (let i = a.length - b.length; i >= 0; i--) {
    const c = r[i + b.length - 1] / lead;
    if (!Number.isInteger(c)) throw new Error('Inexact polynomial division.');
    q[i] = c;
    for (let j = 0; j < b.length; j++) r[i + j] -= c * b[j];
  }
  if (r.some((x) => x !== 0)) throw new Error('Inexact polynomial division.');
  return q;
}

/** t^n − 1 as an array. */
const tnMinus1 = (n: number) => {
  const a = new Array(n + 1).fill(0);
  a[0] = -1;
  a[n] = 1;
  return a;
};

/** Strip zero ends, shift to t⁰ and fix the sign so Δ(1) = 1. */
export function normaliseAlexander(a: readonly number[]): number[] {
  let lo = 0;
  let hi = a.length - 1;
  while (lo < hi && a[lo] === 0) lo++;
  while (hi > lo && a[hi] === 0) hi--;
  const r = a.slice(lo, hi + 1);
  const at1 = r.reduce((s, x) => s + x, 0);
  return at1 < 0 ? r.map((x) => -x) : r;
}

/** The Alexander polynomial of the torus knot T(p, q) (p, q coprime, both at least 1). */
export function torusAlexander(p: number, q: number): number[] {
  p = Math.abs(p);
  q = Math.abs(q);
  if (p < 1 || q < 1 || gcd(p, q) !== 1) throw new Error('T(p, q) is a knot only for coprime p, q.');
  if (p === 1 || q === 1) return [1];
  return normaliseAlexander(div(mul(tnMinus1(p * q), tnMinus1(1)), mul(tnMinus1(p), tnMinus1(q))));
}

/** Δ(t^w): spread the coefficients out. */
export function substitute(a: readonly number[], w: number): number[] {
  if (w === 0) return [a.reduce((s, x) => s + x, 0)];
  const out = new Array((a.length - 1) * w + 1).fill(0);
  a.forEach((x, i) => (out[i * w] = x));
  return out;
}

/** Alexander polynomial of a satellite: companion polynomial at t^w times the pattern's. */
export function satelliteAlexander(companion: readonly number[], pattern: readonly number[], winding: number): number[] {
  return normaliseAlexander(mul(substitute(companion, Math.abs(winding)), pattern));
}

/** The (p, q) cable of a knot with Alexander polynomial `companion`. */
export const cableAlexander = (companion: readonly number[], p: number, q: number) => satelliteAlexander(companion, torusAlexander(p, q), p);

export const sameAlexander = (a: readonly number[], b: readonly number[]) => {
  const x = normaliseAlexander(a);
  const y = normaliseAlexander(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
