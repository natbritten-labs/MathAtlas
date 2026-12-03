/**
 * How ranks behave across many curves at once.
 *
 *  - Quadratic twists. For a curve E of conductor N and a fundamental
 *    discriminant d, the twist E_d has L-series Σ a(n)χ_d(n) n^(−s). Its
 *    conductor and root number are found from the functional equation alone,
 *    by testing the candidates N·d², N·d²/gcd(N, d) and N·|d| with both signs
 *    (the residual is about 10⁻¹² for the right pair and of order 1 for wrong
 *    ones), and its analytic rank from the fast series for L(E_d, 1) or
 *    L′(E_d, 1); when that vanishes too, from the Taylor coefficients.
 *    `twistEquation` writes the twist exactly as y² = x³ − 27c₄d²x − 54c₆d³:
 *    not minimal, but its point counts modulo every prime p ∤ 6dN are right.
 *  - The Poonen–Rains model for Selmer groups: Prob(dim Sel_p = n) =
 *    ∏_{j≥0}(1 + p^(−j))^(−1) ∏_{j=1}^{n} p/(p^j − 1), which sums to 1 and has
 *    mean size Σ p^n Prob(n) = p + 1 (both by Euler's identity
 *    Σ q^(n(n−1)/2) z^n/(q; q)_n = ∏_{j≥0}(1 + z q^j) with q = 1/p, at z = 1
 *    and z = p). The same distribution is the long-run law of the kernel of a
 *    random alternating matrix over 𝔽_p: adding a random row and column moves
 *    the kernel dimension k to k − 1 with probability 1 − p^(−k) and to k + 1
 *    with probability p^(−k), and detailed balance gives exactly the ratios
 *    p/(p^(k+1) − 1) above. `alternatingCorankDistribution` runs that chain
 *    exactly; `simulateSelmer` samples real matrices.
 *  - The Bhargava–Shankar averages, as published data, and the bound on the
 *    average rank that an average Selmer size gives by convexity.
 *  - The record ranks and the smallest conductors for each small rank.
 */

import { badPrimes, invariants, type Curve } from './curve';
import { coefficientsNeeded, functionalEquationResidual, lCoefficients } from './formula';
import { fastSeriesL1, fastSeriesLprime1 } from './l-series';
import { isFundamentalDiscriminant, kroneckerAtPrime, kroneckerTable } from './experiment';
import { analyticRank, type LData } from '@/lib/langlands/lfunction';

// ---------------------------------------------------------------------------
// Quadratic twists
// ---------------------------------------------------------------------------

/**
 * The twist of E by d as y² = x³ − 27c₄d²x − 54c₆d³ (exact; not minimal at 2,
 * 3 and maybe elsewhere). Null if a coefficient would pass 2⁵³.
 */
export function twistEquation(E: Curve, d: number): Curve | null {
  const { c4, c6 } = invariants(E);
  const D = BigInt(d);
  const a4 = BigInt(-27) * BigInt(c4) * D * D;
  const a6 = BigInt(-54) * BigInt(c6) * D * D * D;
  const limit = BigInt(Number.MAX_SAFE_INTEGER);
  const abs = (v: bigint) => (v < BigInt(0) ? -v : v);
  if (abs(a4) > limit || abs(a6) > limit) return null;
  return { a1: 0, a2: 0, a3: 0, a4: Number(a4), a6: Number(a6) };
}

/** The fundamental discriminants d with 0 < |d| ≤ dMax, in increasing order. */
export function fundamentalDiscriminants(dMax: number): number[] {
  const out: number[] = [];
  for (let d = -Math.floor(dMax); d <= dMax; d++) if (isFundamentalDiscriminant(d)) out.push(d);
  return out;
}

const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
};

/** χ_d(m) for a positive or negative integer m, multiplicatively from the primes (χ_d(−1) = sign d). */
export function kronecker(d: number, m: number): number {
  if (m === 0) return 0;
  let value = m < 0 && d < 0 ? -1 : 1;
  let n = Math.abs(m);
  for (let p = 2; p * p <= n; p++) {
    while (n % p === 0) {
      value *= kroneckerAtPrime(d, p);
      n /= p;
    }
  }
  if (n > 1) value *= kroneckerAtPrime(d, n);
  return value === 0 ? 0 : value;
}

export interface TwistFamily {
  curve: Curve;
  conductor: number;
  /** Root number of E itself, (−1) to the rank. */
  rootNumber: 1 | -1;
  dMax: number;
  /** The discriminants to twist by, in increasing order. */
  discriminants: number[];
  /** a(0 … M) of E, enough for every twist with |d| ≤ dMax. */
  base: Float64Array;
}

/** Set up the twists of E (conductor N, root number w) by every fundamental |d| ≤ dMax. */
export function createTwistFamily(E: Curve, conductor: number, rootNumber: 1 | -1, dMax: number): TwistFamily {
  const discriminants = fundamentalDiscriminants(dMax);
  const biggest = discriminants.reduce((m, d) => Math.max(m, Math.abs(d)), 1);
  return {
    curve: E,
    conductor,
    rootNumber,
    dMax,
    discriminants,
    base: lCoefficients(E, coefficientsNeeded(conductor * biggest * biggest)),
  };
}

export interface Twist {
  d: number;
  /** The conductor and root number that satisfy the functional equation best. */
  conductor: number;
  rootNumber: 1 | -1;
  /** Its residual, and the smallest residual among the other candidates. */
  residual: number;
  nextResidual: number;
  /** What the predicted sign w(E)·χ_d(−N) says, when gcd(d, N) = 1 (null otherwise). */
  predictedRootNumber: 1 | -1 | null;
  /** L(E_d, 1) when w = +1, L′(E_d, 1) when w = −1, by the fast series. */
  value: number;
  /** The analytic rank found numerically: 0, 1, or the order of vanishing when the value vanishes (≥ 2). */
  rank: number;
}

/** Below this times the sum of the sizes of its terms, the series value counts as 0. */
const VANISHING = 1e-9;

/** One twist of the family: conductor, root number and analytic rank. */
export function twistAt(family: TwistFamily, d: number): Twist {
  const N = family.conductor;
  const g = gcd(N, d);
  const candidates = [...new Set([N * d * d, (N * d * d) / g, N * Math.abs(d)])];
  const maxN = Math.min(family.base.length - 1, coefficientsNeeded(Math.max(...candidates)));
  const chi = kroneckerTable(d, maxN);
  const a = new Float64Array(maxN + 1);
  for (let n = 1; n <= maxN; n++) a[n] = family.base[n] * chi[n];
  const trials: { conductor: number; rootNumber: 1 | -1; residual: number }[] = [];
  for (const c of candidates) {
    for (const w of [1, -1] as const) trials.push({ conductor: c, rootNumber: w, residual: functionalEquationResidual(a, c, w) });
  }
  trials.sort((x, y) => x.residual - y.residual);
  const best = trials[0];
  const run = best.rootNumber === 1 ? fastSeriesL1(a, best.conductor) : fastSeriesLprime1(a, best.conductor);
  const value = run.partial.length ? run.partial[run.partial.length - 1] : 0;
  const size = run.terms.reduce((s, t) => s + Math.abs(t), 0);
  let rank = best.rootNumber === 1 ? 0 : 1;
  if (!(Math.abs(value) > VANISHING * Math.max(size, 1e-300))) {
    const data: LData = { conductor: best.conductor, rootNumber: best.rootNumber, coefficients: a };
    rank = Math.max(rank + 2, analyticRank(data, 1e-7));
  }
  const predictedRootNumber = g === 1 ? ((family.rootNumber * kronecker(d, -N)) as 1 | -1) : null;
  return {
    d,
    conductor: best.conductor,
    rootNumber: best.rootNumber,
    residual: best.residual,
    nextResidual: trials[1].residual,
    predictedRootNumber,
    value,
    rank,
  };
}

/** Every twist of E by a fundamental discriminant |d| ≤ dMax, in one go. */
export function twistFamily(E: Curve, conductor: number, rootNumber: 1 | -1, dMax: number): Twist[] {
  const family = createTwistFamily(E, conductor, rootNumber, dMax);
  return family.discriminants.map((d) => twistAt(family, d));
}

export interface TwistTally {
  total: number;
  /** Counts of rank 0, 1 and 2 or more. */
  byRank: [number, number, number];
  /** Counts with root number −1, and among the w = +1 and w = −1 twists, those of the smallest possible rank (0 or 1). */
  minusOne: number;
  evenRankZero: number;
  oddRankOne: number;
  /** Proportion with w = −1, and the mean rank; null with no twists. */
  proportionMinusOne: number | null;
  meanRank: number | null;
  /** Twists where w = (−1)^rank fails (should be none). */
  parityFailures: number;
}

export function tallyTwists(twists: readonly Twist[]): TwistTally {
  const byRank: [number, number, number] = [0, 0, 0];
  let minusOne = 0;
  let evenRankZero = 0;
  let oddRankOne = 0;
  let rankSum = 0;
  let parityFailures = 0;
  for (const t of twists) {
    byRank[Math.min(2, t.rank)]++;
    rankSum += t.rank;
    if (t.rootNumber === -1) minusOne++;
    if (t.rank === 0) evenRankZero++;
    if (t.rank === 1) oddRankOne++;
    if ((t.rank % 2 === 0 ? 1 : -1) !== t.rootNumber) parityFailures++;
  }
  const total = twists.length;
  return {
    total,
    byRank,
    minusOne,
    evenRankZero,
    oddRankOne,
    proportionMinusOne: total ? minusOne / total : null,
    meanRank: total ? rankSum / total : null,
    parityFailures,
  };
}

/** Primes p ≤ pMax with p ∤ 6dN, where the twist equation's count is right. */
export function goodTwistPrimes(E: Curve, d: number, primes: readonly number[]): number[] {
  const bad = new Set(badPrimes(E));
  return primes.filter((p) => p > 3 && d % p !== 0 && !bad.has(p));
}

// ---------------------------------------------------------------------------
// The Poonen–Rains model
// ---------------------------------------------------------------------------

/** ∏_{j≥0}(1 + p^(−j))^(−1), the normalising constant (the j = 0 factor is 1/2). */
function poonenRainsConstant(p: number): number {
  let c = 1;
  for (let j = 0; j < 200; j++) {
    const f = 1 + Math.pow(p, -j);
    c /= f;
    if (f - 1 < 1e-18) break;
  }
  return c;
}

/**
 * The Poonen–Rains prediction Prob(dim Sel_p = n) for n = 0 … maxDim
 * (p a prime; p ≥ 2). The tail beyond maxDim is left out.
 */
export function selmerDistribution(p: number, maxDim: number): number[] {
  if (!(p >= 2) || !(maxDim >= 0)) return [];
  const out: number[] = [];
  let term = poonenRainsConstant(p);
  for (let n = 0; n <= maxDim; n++) {
    if (n > 0) term *= p / (Math.pow(p, n) - 1);
    out.push(term);
  }
  return out;
}

export interface Moments {
  /** Total probability shown (1 up to the truncated tail). */
  total: number;
  /** Mean of p^dim, the average size of the group. */
  meanSize: number;
  /** Mean of dim. */
  meanDim: number;
}

/** Total, mean size and mean dimension of a distribution over dimensions 0, 1, 2, … for the prime p. */
export function moments(p: number, probabilities: readonly number[]): Moments {
  let total = 0;
  let meanSize = 0;
  let meanDim = 0;
  probabilities.forEach((q, n) => {
    total += q;
    meanSize += q * Math.pow(p, n);
    meanDim += q * n;
  });
  return { total, meanSize, meanDim };
}

/**
 * The exact distribution of the kernel dimension of a uniformly random n × n
 * alternating matrix over 𝔽_p, by the chain k → k − 1 (probability 1 − p^(−k)),
 * k → k + 1 (probability p^(−k)) as rows and columns are added.
 */
export function alternatingCorankDistribution(n: number, p: number): number[] {
  let dist = [1];
  for (let step = 0; step < n; step++) {
    const next = new Array<number>(dist.length + 1).fill(0);
    dist.forEach((q, k) => {
      if (q === 0) return;
      const stay = Math.pow(p, -k);
      next[k + 1] += q * stay;
      if (k > 0) next[k - 1] += q * (1 - stay);
    });
    dist = next;
  }
  return dist;
}

/** A seeded generator (mulberry32) for repeatable simulations. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A uniformly random alternating n × n matrix over 𝔽_p (zero diagonal, M_ji = −M_ij). */
export function randomAlternatingMatrix(n: number, p: number, random: () => number): number[][] {
  const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const v = Math.floor(random() * p);
      M[i][j] = v;
      M[j][i] = (p - v) % p;
    }
  }
  return M;
}

function invMod(a: number, p: number): number {
  let [r0, r1] = [((a % p) + p) % p, p];
  let [s0, s1] = [1, 0];
  while (r1) {
    const qt = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - qt * r1];
    [s0, s1] = [s1, s0 - qt * s1];
  }
  return ((s0 % p) + p) % p;
}

/** The dimension of the kernel of a square matrix over 𝔽_p, by Gaussian elimination. */
export function kernelDimension(matrix: readonly number[][], p: number): number {
  const n = matrix.length;
  const M = matrix.map((row) => row.map((v) => ((v % p) + p) % p));
  let rank = 0;
  for (let col = 0; col < n && rank < n; col++) {
    let pivot = -1;
    for (let r = rank; r < n; r++) if (M[r][col] !== 0) { pivot = r; break; }
    if (pivot < 0) continue;
    [M[rank], M[pivot]] = [M[pivot], M[rank]];
    const inv = invMod(M[rank][col], p);
    for (let c = col; c < n; c++) M[rank][c] = (M[rank][c] * inv) % p;
    for (let r = 0; r < n; r++) {
      if (r === rank || M[r][col] === 0) continue;
      const f = M[r][col];
      for (let c = col; c < n; c++) M[r][c] = (((M[r][c] - f * M[rank][c]) % p) + p) % p;
    }
    rank++;
  }
  return n - rank;
}

/** Size of the matrices sampled: the law differs from the limit by about p^(−size). */
export const MATRIX_SIZE = 16;

/**
 * One sample of the model: the kernel dimension of a random alternating matrix
 * of size MATRIX_SIZE or MATRIX_SIZE + 1 (a fair coin picks, so both parities
 * of the dimension occur equally often, as in the Poonen–Rains model).
 */
export function sampleSelmerDimension(p: number, random: () => number): number {
  const n = MATRIX_SIZE + (random() < 0.5 ? 0 : 1);
  return kernelDimension(randomAlternatingMatrix(n, p, random), p);
}

// ---------------------------------------------------------------------------
// Averages over all curves (published results) and the rank bounds they give
// ---------------------------------------------------------------------------

interface SelmerAverage {
  n: number;
  /** The average size of the n-Selmer group over all curves ordered by height. */
  average: number;
  /** σ(n), the sum of the divisors of n: the pattern the averages follow. */
  sigma: number;
  who: string;
}

export interface PublishedAverages {
  selmer: SelmerAverage[];
  /** The published bound on the average rank (from the 5-Selmer average). */
  averageRankBound: number;
  /** The proportion of curves known to satisfy the rank part of the conjecture, at least. */
  rankPartProportion: number;
  rankPartWho: string;
}

const sigma = (n: number) => {
  let s = 0;
  for (let k = 1; k <= n; k++) if (n % k === 0) s += k;
  return s;
};

/** The published averages, as data. */
export function bhargavaShankarBounds(): PublishedAverages {
  return {
    selmer: [2, 3, 4, 5].map((n) => ({ n, average: [3, 4, 7, 6][n - 2], sigma: sigma(n), who: 'Bhargava and Shankar' })),
    averageRankBound: 0.885,
    rankPartProportion: 0.6648,
    rankPartWho: 'Bhargava, Skinner and Zhang (2014)',
  };
}

export interface RankBound {
  /** The bound on the average rank. */
  bound: number;
  /** The chord used: through rank k and k + 1. */
  k: number;
}

/**
 * The bound on the average rank from an average size of Sel_n: every curve has
 * n^rank ≤ |Sel_n|, and the points (n^r, r) lie on the concave curve x ↦ log_n x,
 * so the chord through (n^k, k) and (n^(k+1), k + 1) lies above every one of
 * them: r ≤ a·n^r + b. Averaging, mean rank ≤ a·average + b; the best chord is
 * kept. Null for n < 2 or an average below 1.
 */
export function rankBoundFromAverage(n: number, average: number): RankBound | null {
  if (!(n >= 2) || !(average >= 1)) return null;
  let best: RankBound | null = null;
  for (let k = 0; k < 40; k++) {
    const x0 = Math.pow(n, k);
    const x1 = Math.pow(n, k + 1);
    const a = 1 / (x1 - x0);
    const b = k - a * x0;
    const bound = a * average + b;
    if (!best || bound < best.bound) best = { bound, k };
    if (x0 > average) break;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Records and the smallest conductors
// ---------------------------------------------------------------------------

export interface RankRecord {
  year: number;
  /** The curve has at least this many independent points. */
  rank: number;
  who: string;
}

/** The record ranks this lesson states: only those it is sure of. */
export const RANK_RECORDS: RankRecord[] = [
  { year: 2006, rank: 28, who: 'Elkies' },
  { year: 2024, rank: 29, who: 'Elkies and Klagsbrun' },
];

/** Park, Poonen, Voight and Wood (2019): their heuristic predicts only finitely many curves of rank above this. */
export const HEURISTIC_RANK_CEILING = 21;

export interface LineFit {
  slope: number;
  intercept: number;
}

/** Least-squares line through (x, y) pairs; null with fewer than two distinct x. */
export function fitLine(points: readonly { x: number; y: number }[]): LineFit | null {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}
