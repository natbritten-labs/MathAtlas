/**
 * The Sato–Tate law: how the normalised traces a_p / (2√p) of an elliptic
 * curve are spread over [−1, 1] as p runs through the primes.
 *
 * Writing a_p = 2√p cos θ_p puts each good prime at an angle θ_p in [0, π],
 * equivalently at a conjugacy class of SU(2) with eigenvalues e^(±iθ_p).
 */

import { primesUpTo } from './arith';
import { discriminant, traceOfFrobenius, type Curve } from './elliptic';

export interface FrobeniusAngle {
  p: number;
  ap: number;
  /** a_p / (2√p), in [−1, 1] by Hasse's bound. */
  x: number;
  /** θ_p in [0, π], with x = cos θ_p. */
  theta: number;
}

/** Normalised traces at the good primes up to `limit`. */
export function frobeniusAngles(E: Curve, limit: number): FrobeniusAngle[] {
  const disc = discriminant(E);
  const out: FrobeniusAngle[] = [];
  for (const p of primesUpTo(limit)) {
    if (disc % p === 0) continue;
    const ap = traceOfFrobenius(E, p);
    const x = Math.max(-1, Math.min(1, ap / (2 * Math.sqrt(p))));
    out.push({ p, ap, x, theta: Math.acos(x) });
  }
  return out;
}

/** Sato–Tate density of x = cos θ on [−1, 1]: (2/π) √(1 − x²). */
export function semicircleDensity(x: number): number {
  return Math.abs(x) >= 1 ? 0 : (2 / Math.PI) * Math.sqrt(1 - x * x);
}

/** Sato–Tate density of the angle θ on [0, π]: (2/π) sin² θ. */
export function satoTateAngleDensity(theta: number): number {
  const s = Math.sin(theta);
  return (2 / Math.PI) * s * s;
}

/**
 * For a curve with complex multiplication, half the primes have a_p = 0 and
 * the rest follow the arcsine density 1 / (π √(1 − x²)). This returns the
 * continuous part, already scaled by ½.
 */
export function cmContinuousDensity(x: number): number {
  return Math.abs(x) >= 1 ? Infinity : 1 / (2 * Math.PI * Math.sqrt(1 - x * x));
}

/**
 * U_k(cos θ) = sin((k + 1)θ) / sin θ, the trace of the k-th symmetric power
 * of a matrix in SU(2) with eigenvalues e^(±iθ).
 */
export function chebyshevU(k: number, x: number): number {
  let u0 = 1;
  if (k === 0) return u0;
  let u1 = 2 * x;
  for (let i = 2; i <= k; i++) [u0, u1] = [u1, 2 * x * u1 - u0];
  return u1;
}

/**
 * The average of trace(Sym^k) = U_k(cos θ_p) over the given primes. Weyl's
 * criterion: the angles follow the Sato–Tate law exactly when every one of
 * these averages, for k ≥ 1, tends to 0.
 */
export function symmetricPowerAverage(angles: readonly FrobeniusAngle[], k: number): number {
  if (angles.length === 0) return 0;
  let sum = 0;
  for (const a of angles) sum += chebyshevU(k, a.x);
  return sum / angles.length;
}

/** The average of (a_p / √p)^k = (2 cos θ_p)^k over the given primes. */
export function traceMoment(angles: readonly FrobeniusAngle[], k: number): number {
  if (angles.length === 0) return 0;
  let sum = 0;
  for (const a of angles) sum += (2 * a.x) ** k;
  return sum / angles.length;
}

/**
 * Moments of the trace 2 cos θ under the Sato–Tate measure: 0 for odd k and
 * the Catalan number C_(k/2) for even k (1, 1, 2, 5, 14, …).
 */
export function satoTateMoment(k: number): number {
  if (k % 2 === 1) return 0;
  const n = k / 2;
  let c = 1;
  for (let i = 0; i < n; i++) c = (c * 2 * (2 * i + 1)) / (i + 2);
  return Math.round(c);
}

/** Moments of the trace for a CM curve: 0 for odd k, ½ · C(k, k/2) for even k > 0. */
export function cmMoment(k: number): number {
  if (k === 0) return 1;
  if (k % 2 === 1) return 0;
  let binom = 1;
  for (let i = 1; i <= k / 2; i++) binom = (binom * (k / 2 + i)) / i;
  return Math.round(binom) / 2;
}

/** Counts of values of x in equal-width bins across [−1, 1]. */
export function histogram(values: readonly number[], bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  for (const v of values) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor(((v + 1) / 2) * bins)));
    counts[i]++;
  }
  return counts;
}
