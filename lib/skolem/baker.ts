/**
 * A dominant complex-conjugate pair: near misses, linear forms in logarithms and Baker’s horizon.
 *
 * When a conjugate pair λ, λ̄ (simple) has the largest modulus and every other root is strictly
 * smaller, the closed form reads
 *   u(n) = 2|c|·|λ|ⁿ·cos(nθ + φ) + R(n),   θ = arg λ, φ = arg c,   |R(n)| ≤ B(n) = Σ|Pᵢ(n)|·|λᵢ|ⁿ.
 * A zero needs |cos(nθ + φ)| ≤ B(n)/(2|c||λ|ⁿ), which decays like ρⁿ (ρ the ratio of the next
 * modulus to |λ|). In digits: closeness(n) = −log₁₀|cos(nθ + φ)| must reach
 *   need(n) = log₁₀(2|c|) + n·log₁₀|λ| − log₁₀ B(n),
 * which grows linearly in n. Since |cos x| = |sin δ| with δ the distance from x to the nearest odd
 * multiple of π/2, a zero needs δ to be exponentially small: |nθ + φ − (k + ½)π| is a linear form
 * in logarithms (of λ/λ̄, of −c̄/c and of −1), and Baker’s theorem bounds it below by n^(−C) for an
 * effectively computable C. Exponential decay beats a power of n, so zeros stop at a computable
 * horizon. This is the argument of Mignotte, Shorey and Tijdeman (1984) and Vereshchagin (1985).
 */
import { type ClosedFormTerm } from './closed-form';
import { cabs, carg } from './complex';
import { type Recurrence } from './recurrence';
import { analyseDominant } from './dominant';

export interface PairAnalysis {
  /** |λ|, θ = arg λ ∈ (0, π), |c| and φ = arg c for the root with positive imaginary part. */
  modulus: number;
  theta: number;
  c: number;
  phi: number;
  /** ρ = (largest other modulus)/|λ|; 0 when the pair is all there is. */
  rho: number;
  /** The other parts, for the bound B(n). */
  rest: ClosedFormTerm[];
  /** The largest power of n in B(n) (0 when the other roots are simple). */
  restDegree: number;
  /** K = Σ|c_ij|/(2|c|): B(n)/(2|c||λ|ⁿ) ≤ K·n^D·ρⁿ for n ≥ 1. */
  K: number;
}

/** The pair data, or null unless a simple conjugate pair strictly dominates. */
export function analysePair(rec: Recurrence): PairAnalysis | null {
  const a = analyseDominant(rec);
  if (a.kind !== 'conjugate-pair') return null;
  const top = a.dominant.find((p) => p.root.z.im > 0);
  if (!top || top.root.multiplicity !== 1) return null;
  const c = cabs(top.poly[0]);
  if (!(c > 0)) return null;
  let sum = 0;
  let restDegree = 0;
  for (const p of a.rest) {
    p.poly.forEach((x, j) => {
      const m = cabs(x);
      sum += m;
      if (m > 1e-12) restDegree = Math.max(restDegree, j);
    });
  }
  return {
    modulus: top.root.modulus,
    theta: top.root.arg,
    c,
    phi: carg(top.poly[0]),
    rho: a.rho,
    rest: a.rest,
    restDegree,
    K: sum / (2 * c),
  };
}

const TWO_PI = 2 * Math.PI;

/** The angle nθ + φ reduced to [0, 2π). */
function angleAt(pa: PairAnalysis, n: number): number {
  const x = (n * pa.theta + pa.phi) % TWO_PI;
  return x < 0 ? x + TWO_PI : x;
}

/** δ(n): distance from nθ + φ to the nearest odd multiple of π/2, in [0, π/2]. */
function distanceToZeroOfCos(pa: PairAnalysis, n: number): number {
  const x = angleAt(pa, n) % Math.PI; // in [0, π)
  return Math.abs(x - Math.PI / 2);
}

/** −log₁₀|cos(nθ + φ)|: how many digits the cosine has shed. Capped at 300 for an exact hit. */
function closeness(pa: PairAnalysis, n: number): number {
  const s = Math.abs(Math.sin(distanceToZeroOfCos(pa, n)));
  return s > 1e-300 ? -Math.log10(s) : 300;
}

/** need(n) = log₁₀(2|c||λ|ⁿ / B(n)): the closeness a zero at n requires. Infinity when B vanishes. */
function need(pa: PairAnalysis, n: number): number {
  const logs = pa.rest.map((p) => {
    let s = 0;
    p.poly.forEach((x, j) => (s += cabs(x) * n ** j));
    return (s > 0 ? Math.log10(s) : -Infinity) + n * Math.log10(p.root.modulus);
  });
  const m = Math.max(...logs);
  if (!Number.isFinite(m)) return Infinity;
  const logB = m + Math.log10(logs.reduce((s, l) => s + 10 ** (l - m), 0));
  return Math.log10(2 * pa.c) + n * Math.log10(pa.modulus) - logB;
}

export interface NearMiss {
  n: number;
  closeness: number;
  need: number;
}

/** closeness and need for n = 0 … count − 1. */
export function nearMisses(pa: PairAnalysis, count: number): NearMiss[] {
  const out: NearMiss[] = [];
  for (let n = 0; n < count; n++) out.push({ n, closeness: closeness(pa, n), need: need(pa, n) });
  return out;
}

/**
 * Can n be a zero? Only if closeness reaches need. At a true zero with a single smaller root the two
 * are equal, so the comparison allows for rounding in the last digits.
 */
export const isCandidate = (m: NearMiss): boolean => m.closeness >= m.need - 1e-6;

/** The last n in the list at which a zero is not ruled out; −1 if none. */
export function lastCandidate(misses: readonly NearMiss[]): number {
  for (let i = misses.length - 1; i >= 0; i--) if (isCandidate(misses[i])) return misses[i].n;
  return -1;
}

/* ------------------------------------------------------------------ */
/* Baker’s horizon                                                     */
/* ------------------------------------------------------------------ */

/**
 * The search horizon Baker’s theorem gives, for an illustrative constant C in |Λ| > n^(−C).
 *
 * A zero at n ≥ 2 needs δ(n) ≤ (π/2)·|cos(nθ + φ)| ≤ (π/2)·K·n^D·ρⁿ (since |sin δ| ≥ 2δ/π), while
 * Baker gives δ(n) > n^(−C). Both hold only if n·ln(1/ρ) < (C + D)·ln n + ln(πK/2). The left side
 * grows linearly and the right logarithmically, so the inequality fails for every n past the largest
 * root of n·a = (C + D)·ln n + b. Returns that root (rounded up), at least 2.
 *
 * Works in floating point with C up to 10³⁰⁰, returning Infinity when ρ is 0 or 1 is not below it.
 * With ρ = 0 there are no smaller roots, u(n) = 2|c|·|λ|ⁿ·cos(nθ + φ) exactly, and there is nothing
 * for the exponential decay to beat: an exact zero of the cosine can sit at any n, so this argument
 * gives no horizon. (Without degeneracy there is at most one such zero, since two would make λ/λ̄ a
 * root of unity.)
 */
export function bakerHorizon(pa: Pick<PairAnalysis, 'rho' | 'K' | 'restDegree'>, log10C: number): number {
  if (!(pa.rho > 0)) return Infinity;
  const a = -Math.log(pa.rho);
  if (!(a > 0)) return Infinity;
  const C = 10 ** log10C + pa.restDegree;
  const b = Math.log((Math.PI / 2) * Math.max(pa.K, 1e-300));
  // Fixed-point iteration from above: n ↦ (C ln n + b)/a decreases to the largest root.
  let n = Math.max(4, (C / a) * 4 * Math.max(1, Math.log(C / a + 1)) + Math.abs(b) / a + 10);
  for (let i = 0; i < 200; i++) {
    const next = (C * Math.log(n) + b) / a;
    if (!(next > 2)) return 2;
    if (Math.abs(next - n) <= 1e-9 * n) {
      n = next;
      break;
    }
    n = next;
  }
  return Math.max(2, Math.ceil(n));
}

/** log₁₀ of both sides of the horizon inequality, for plotting: n·a against (C + D)·ln n + b. */
export function horizonSides(pa: Pick<PairAnalysis, 'rho' | 'K' | 'restDegree'>, log10C: number, n: number): { decay: number; baker: number } {
  const a = -Math.log(pa.rho);
  const C = 10 ** log10C + pa.restDegree;
  const b = Math.log((Math.PI / 2) * Math.max(pa.K, 1e-300));
  return { decay: n * a, baker: C * Math.log(n) + b };
}
