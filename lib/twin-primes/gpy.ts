/**
 * Goldston–Pintz–Yıldırım and Zhang: when does a sieve find two primes in a tuple?
 *
 * Level of distribution. The primes have level θ if their counts in the progressions a mod q are
 * accurate on average over all q ≤ x^θ. Bombieri–Vinogradov (1965) gives every θ < 1/2; the
 * Elliott–Halberstam conjecture says every θ < 1.
 *
 * GPY (“Primes in tuples I”, arXiv August 2005; Annals 2009), equation (3.4): with the weights
 * Λ_R(n; H, ℓ)², an admissible k-tuple contains two primes infinitely often if
 *
 *     (k / (k + 2ℓ + 1)) · ((2ℓ + 1) / (ℓ + 1)) · θ > 1.
 *
 * The left side tends to 2θ as k, ℓ → ∞, so θ > 1/2 is enough and θ = 1/2 just fails.
 *
 * The optimal one-dimensional weight (Farkas, Pintz and Révész; Theorem 2.12 of Polymath8a) improves
 * this to (1 + 4ϖ) k(k − 1) > j²_{k−2} at level θ = 1/2 + 2ϖ, where j_ν is the first positive zero of
 * the Bessel function J_ν. Equivalently the best one-dimensional ratio is M = 4k(k − 1)/j²_{k−2},
 * and two primes follow when (θ/2)·M > 1.
 *
 * Zhang (Annals 179, 2014; received 17 April 2013) proved a level 1/2 + 1/584 (that is ϖ = 1/1168)
 * for smooth moduli, which was enough for k₀ = 3,500,000, and took the k₀ primes just above k₀ as
 * his admissible tuple: its width is under 7 × 10^7.
 */
import { createPrimeStream, stepPrimeStream, type PrimeStream } from './sieve';

/** The left side of GPY’s condition (3.4). */
export function gpyLeftSide(theta: number, k: number, ell: number): number {
  return (k / (k + 2 * ell + 1)) * ((2 * ell + 1) / (ell + 1)) * theta;
}

export interface GpyChoice {
  k: number;
  ell: number;
}

/**
 * The smallest k (and then the smallest ℓ) satisfying (3.4) at level θ, over integer ℓ ≥ 1 as in
 * GPY’s table, or over real ℓ > 0 as in Polymath8a’s Theorem 2.6. Null if θ ≤ 1/2.
 */
export function smallestGpyK(theta: number, realEll = false): GpyChoice | null {
  if (!(theta > 0.5) || !Number.isFinite(theta)) return null;
  // (3.4) rearranges to k·D(ℓ) > (ℓ + 1)(2ℓ + 1) with D(ℓ) = ℓ(2θ − 1) − (1 − θ), which needs
  // ℓ > ℓ₀ = (1 − θ)/(2θ − 1). Both GPY and Polymath8a take ℓ ≥ 1.
  const g = (ell: number) => {
    const D = ell * (2 * theta - 1) - (1 - theta);
    return D > 0 ? ((ell + 1) * (2 * ell + 1)) / D : Infinity;
  };
  const kFor = (ell: number) => {
    let k = Math.floor(g(ell)) + 1;
    // Guard against rounding at exact ties: (3.4) is a strict inequality.
    while (Number.isFinite(k) && !(gpyLeftSide(theta, k, ell) > 1)) k++;
    while (k > 2 && gpyLeftSide(theta, k - 1, ell) > 1) k--;
    return k;
  };
  const ell0 = Math.max(1, (1 - theta) / (2 * theta - 1));
  if (ell0 > 1e7) return null;
  if (!realEll) {
    let best: GpyChoice | null = null;
    for (let ell = Math.max(1, Math.floor(ell0)); ell < 1e8; ell++) {
      const k = kFor(ell);
      if (!Number.isFinite(k)) continue;
      if (!best || k < best.k) best = { k, ell };
      else if (ell > 3 * best.ell + 10) break;
    }
    return best;
  }
  // g is unimodal on (ℓ₀, ∞): golden-section search on [max(1, ℓ₀), 20ℓ₀ + 20].
  let lo = ell0;
  let hi = 20 * ell0 + 20;
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 200; i++) {
    const a = hi - phi * (hi - lo);
    const b = lo + phi * (hi - lo);
    if (g(a) < g(b)) hi = b;
    else lo = a;
  }
  const ell = Math.max(1, (lo + hi) / 2);
  const k = kFor(ell);
  return Number.isFinite(k) ? { k, ell } : null;
}

// ---------------------------------------------------------------------------------------------
// Bessel functions

/** J₀ or J₁ by the power series (x ≤ 12) or Hankel’s asymptotic expansion (x > 12). */
function besselLow(n: 0 | 1, x: number): number {
  if (x <= 12) {
    const q = (x * x) / 4;
    let term = n === 0 ? 1 : x / 2;
    let sum = term;
    for (let m = 1; m < 200; m++) {
      term *= -q / (m * (m + n));
      sum += term;
      if (Math.abs(term) < 1e-18 * Math.max(1, Math.abs(sum))) break;
    }
    return sum;
  }
  const mu = 4 * n * n;
  let P = 0;
  let Q = 0;
  let a = 1; // a_k / x^k
  let prev = Infinity;
  for (let k = 0; k < 200; k++) {
    if (k > 0) a *= (mu - (2 * k - 1) ** 2) / (k * 8 * x);
    const mag = Math.abs(a);
    if (mag > prev) break;
    prev = mag;
    const sign = Math.floor(k / 2) % 2 === 0 ? 1 : -1;
    if (k % 2 === 0) P += sign * a;
    else Q += sign * a;
    if (mag < 1e-17) break;
  }
  const chi = x - (n / 2 + 0.25) * Math.PI;
  return Math.sqrt(2 / (Math.PI * x)) * (P * Math.cos(chi) - Q * Math.sin(chi));
}

/** J_ν(x) for integer ν ≥ 0 and x > ν (forward recurrence, stable in that range). */
export function besselJ(nu: number, x: number): number {
  let jm = besselLow(0, x);
  if (nu === 0) return jm;
  let j = besselLow(1, x);
  for (let n = 1; n < nu; n++) {
    const next = ((2 * n) / x) * j - jm;
    jm = j;
    j = next;
  }
  return j;
}

/** Olver’s expansion of the first zero (Abramowitz and Stegun 9.5.14). */
function besselZeroAsymptotic(nu: number): number {
  const c = Math.cbrt(nu);
  return nu + 1.8557571 * c + 1.03315 / c - 0.00397 / nu - 0.0908 / (c * c * nu) + 0.043 / (c * nu * nu);
}

const ZERO_ASYMPTOTIC_FROM = 1500;

/** j_{ν,1}, the first positive zero of J_ν, for integer ν ≥ 0. */
export function besselZero(nu: number): number {
  const v = Math.max(0, Math.floor(nu));
  if (v >= ZERO_ASYMPTOTIC_FROM) return besselZeroAsymptotic(v);
  let lo = Math.max(0.5, v);
  let hi = v + 1.86 * Math.cbrt(v) + 2.5;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (besselJ(v, mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The best one-dimensional (GPY-type) ratio M = 4k(k − 1)/j²_{k−2}. Always below 4. */
export function bestOneDimensionalM(k: number): number {
  if (k < 2) return 0;
  const j = besselZero(k - 2);
  return (4 * k * (k - 1)) / (j * j);
}

/** The smallest k₀ with (1 + 4ϖ) k₀(k₀ − 1) > j²_{k₀−2} (Polymath8a, Theorem 2.12). */
export function smallestBesselK(varpi: number): number | null {
  if (!(varpi > 0)) return null;
  const ok = (k: number) => {
    const j = besselZero(k - 2);
    return (1 + 4 * varpi) * k * (k - 1) > j * j;
  };
  let hi = 3;
  while (!ok(hi)) {
    hi *= 2;
    if (hi > 1e12) return null;
  }
  let lo = Math.max(2, Math.floor(hi / 2));
  if (ok(lo)) lo = 2;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

// ---------------------------------------------------------------------------------------------
// Optimising the one-dimensional weight with polynomials

export interface OneDimensionalFit {
  /** M = k·J/I for the best polynomial f of the given degree. */
  M: number;
  /** f(x) = Σ cᵢ (1 − x)^i on [0, 1], with x = t₁ + … + t_k; normalised so that max |f| = 1. */
  coeffs: number[];
}

const logFactCache: number[] = [0];
function logFact(n: number): number {
  for (let i = logFactCache.length; i <= n; i++) logFactCache.push(logFactCache[i - 1] + Math.log(i));
  return logFactCache[n];
}

/**
 * The best weight F(t₁, …, t_k) = f(t₁ + … + t_k) with f a polynomial of degree ≤ `degree` in
 * (1 − x). With basis bᵢ = (1 − x)^i the quadratic forms are exact Beta integrals:
 * I_ij = (i + j)!/(i + j + k)!,  J_ij = (i + j + 2)!/((i + 1)(j + 1)(i + j + k + 1)!),
 * and M is k times the largest generalised eigenvalue of (J, I).
 */
export function optimiseOneDimensional(k: number, degree: number): OneDimensionalFit {
  const K = Math.max(2, Math.min(5000, Math.floor(k)));
  const d = Math.max(0, Math.min(10, Math.floor(degree)));
  const n = d + 1;
  const logI = (i: number, j: number) => logFact(i + j) - logFact(i + j + K);
  const logJ = (i: number, j: number) => logFact(i + j + 2) - Math.log(i + 1) - Math.log(j + 1) - logFact(i + j + K + 1);
  // Scale by the diagonal of I so the matrices are well conditioned.
  const scale = Array.from({ length: n }, (_, i) => -logI(i, i) / 2);
  const A: number[][] = [];
  const B: number[][] = [];
  for (let i = 0; i < n; i++) {
    A.push([]);
    B.push([]);
    for (let j = 0; j < n; j++) {
      A[i].push(Math.exp(logI(i, j) + scale[i] + scale[j]));
      B[i].push(Math.exp(logJ(i, j) + scale[i] + scale[j]));
    }
  }
  // Cholesky A = L Lᵀ.
  const L: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i][j];
      for (let m = 0; m < j; m++) s -= L[i][m] * L[j][m];
      L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-300)) : s / L[j][j];
    }
  }
  // C = L⁻¹ B L⁻ᵀ.
  const solveL = (b: number[]) => {
    const y = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = b[i];
      for (let m = 0; m < i; m++) s -= L[i][m] * y[m];
      y[i] = s / L[i][i];
    }
    return y;
  };
  const solveLT = (b: number[]) => {
    const y = new Array<number>(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let m = i + 1; m < n; m++) s -= L[m][i] * y[m];
      y[i] = s / L[i][i];
    }
    return y;
  };
  const cols = B.map((_, j) => solveL(B.map((row) => row[j])));
  // cols[j] = L⁻¹ B e_j; C = (L⁻¹ (L⁻¹ B)ᵀ)ᵀ.
  const LB: number[][] = Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
  const C: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    const row = solveL(LB[i]);
    for (let j = 0; j < n; j++) C[j][i] = row[j];
  }
  // Power iteration for the top eigenvalue of the symmetric PSD matrix C.
  let v = new Array<number>(n).fill(1);
  let lambda = 0;
  for (let it = 0; it < 2000; it++) {
    const w = C.map((row) => row.reduce((acc, c, j) => acc + c * v[j], 0));
    const norm = Math.hypot(...w);
    if (!(norm > 0)) break;
    const next = w.map((x) => x / norm);
    const change = Math.hypot(...next.map((x, i) => x - v[i]));
    v = next;
    lambda = norm;
    if (change < 1e-14) break;
  }
  const y = solveLT(v);
  // cᵢ = yᵢ·e^{scaleᵢ} can overflow for large k; factor out the largest exponent first.
  const top = Math.max(...y.map((c, i) => (c !== 0 ? scale[i] + Math.log(Math.abs(c)) : -Infinity)));
  let coeffs = y.map((c, i) => c * Math.exp(scale[i] - top));
  // Normalise: f(0) = Σ cᵢ is the maximum for the optimal weight; make it 1.
  const f0 = coeffs.reduce((a, b) => a + b, 0);
  coeffs = coeffs.map((c) => c / (f0 || 1));
  return { M: K * lambda, coeffs };
}

/** Evaluate f(x) = Σ cᵢ (1 − x)^i. */
export function evalWeight(coeffs: readonly number[], x: number): number {
  const u = 1 - x;
  let s = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) s = s * u + coeffs[i];
  return s;
}

// ---------------------------------------------------------------------------------------------
// Zhang’s tuple: the k₀ primes just above k₀

/** The largest k₀ the browser handles (the tuple then reaches about 9 × 10^7). */
export const MAX_ZHANG_K = 5_000_000;

export interface PrimeTupleSearch {
  k: number;
  stream: PrimeStream;
  /** Primes > k found so far. */
  found: number;
  first: number;
  last: number;
  done: boolean;
}

export function createPrimeTuple(k: number): PrimeTupleSearch {
  const kk = Math.max(1, Math.min(MAX_ZHANG_K, Math.floor(k)));
  // p_n < n(log n + log log n) for n ≥ 6 (Rosser); the tuple ends near the (π(k) + k)-th prime.
  const n = 2 * kk + 10;
  const bound = Math.ceil(n * (Math.log(n) + Math.log(Math.log(n)))) + 100;
  return { k: kk, stream: createPrimeStream(bound), found: 0, first: 0, last: 0, done: false };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Work for about `budgetMs`; true while there is more to do. */
export function stepPrimeTuple(t: PrimeTupleSearch, budgetMs: number): boolean {
  if (t.done) return false;
  const t0 = now();
  while (!t.done) {
    const more = stepPrimeStream(t.stream, (p) => {
      if (t.found >= t.k || p <= t.k) return;
      if (t.found === 0) t.first = p;
      t.found++;
      t.last = p;
    });
    if (t.found >= t.k || !more) t.done = true;
    if (now() - t0 > budgetMs) break;
  }
  return !t.done;
}

/** Width of the tuple formed by the k primes just above k (tests). */
export function primeTupleWidth(k: number): { first: number; last: number; width: number } {
  const t = createPrimeTuple(k);
  while (stepPrimeTuple(t, 1e9));
  return { first: t.first, last: t.last, width: t.last - t.first };
}
