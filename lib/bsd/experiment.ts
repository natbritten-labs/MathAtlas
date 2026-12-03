/**
 * The experiment of Birch and Swinnerton-Dyer, rerun.
 *
 * For a curve E over ℚ and a prime p of good reduction, N_p = #E(𝔽_p) counts
 * the solutions of the equation modulo p plus the point at infinity, and
 * a_p = p + 1 − N_p. Birch and Swinnerton-Dyer multiplied N_p/p over the
 * primes p ≤ X and found the product growing like C·(log X)^r, with r the
 * rank. This file counts, multiplies and fits:
 *
 *  - `pointCount(E, p)`: N_p, by trying every x for small p (the Langlands
 *    module's countPoints) and by Shanks's baby-step giant-step beyond, which
 *    finds N_p from the orders of a few points in O(p^¼) steps; the tests check
 *    the two agree prime by prime.
 *  - `createRun` / `advanceRun`: the running product, prime by prime, so a demo
 *    can spread it over animation frames. `runningProduct` does it in one go.
 *  - `fitExponent`: the least-squares slope of log ∏ N_p/p against log log X.
 *  - `surplusHistogram`: the distribution of a_p/2√p and the mean surplus.
 *  - quadratic twists: an equation for the twist of E by a fundamental
 *    discriminant D, the twisted L-series a(n)χ_D(n), and its conductor and
 *    root number found from the functional equation alone.
 */

import { addPoints as addModP, countPoints, type Curve, type Point as ModPoint } from '@/lib/langlands/elliptic';
import { invmod, legendre, mod, primesUpTo, smallestPrimeFactors, sqrtmod } from '@/lib/langlands/arith';
import type { LData } from '@/lib/langlands/lfunction';
import { invariants, type RPoint } from './curve';
import { coefficientsNeeded, functionalEquationResidual, lCoefficients } from './formula';

// ---------------------------------------------------------------------------
// N_p by baby-step giant-step
// ---------------------------------------------------------------------------

/** Below this, N_p is found by trying every x; from here on by baby-step giant-step. */
export const DIRECT_COUNT_BELOW = 500;

type Pt = { x: number; y: number } | null;

/** The group law on y² = x³ + Ax + B over 𝔽_p (p ≥ 5). */
function addShort(P: Pt, Q: Pt, A: number, p: number): Pt {
  if (P === null) return Q;
  if (Q === null) return P;
  let lambda: number;
  if (P.x === Q.x) {
    if ((P.y + Q.y) % p === 0) return null;
    const inv = invmod(2 * P.y, p);
    if (inv === null) return null;
    lambda = (((3 * ((P.x * P.x) % p) + A) % p) * inv) % p;
  } else {
    const inv = invmod(Q.x - P.x, p);
    if (inv === null) return null;
    lambda = (mod(Q.y - P.y, p) * inv) % p;
  }
  const x = mod((lambda * lambda) % p - P.x - Q.x, p);
  const y = mod((lambda * mod(P.x - x, p)) % p - P.y, p);
  return { x, y };
}

function mulShort(n: number, P: Pt, A: number, p: number): Pt {
  let result: Pt = null;
  let base = P;
  let k = n < 0 ? -n : n;
  while (k > 0) {
    if (k & 1) result = addShort(result, base, A, p);
    base = addShort(base, base, A, p);
    k = Math.floor(k / 2);
  }
  if (n < 0 && result !== null) result = { x: result.x, y: mod(-result.y, p) };
  return result;
}

const keyOf = (P: Pt, p: number) => (P === null ? -1 : P.x * p + P.y);

function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = n;
  for (let q = 2; q * q <= m; q += q === 2 ? 1 : 2) {
    if (m % q !== 0) continue;
    out.push(q);
    while (m % q === 0) m /= q;
  }
  if (m > 1) out.push(m);
  return out;
}

const gcdInt = (a: number, b: number): number => {
  let x = a;
  let y = b;
  while (y) [x, y] = [y, x % y];
  return x;
};

/**
 * #E(𝔽_p) by baby-step giant-step on the short model y² = x³ − 27c₄x − 54c₆,
 * or null when the orders of the first few points leave more than one
 * candidate in the Hasse interval (rare; the caller then counts directly).
 * p ≥ 5 must be a prime of good reduction.
 */
export function pointCountBSGS(E: Curve, p: number, maxPoints = 10): number | null {
  const a1 = mod(E.a1, p);
  const a2 = mod(E.a2, p);
  const a3 = mod(E.a3, p);
  const a4 = mod(E.a4, p);
  const a6 = mod(E.a6, p);
  const b2 = (a1 * a1 + 4 * a2) % p;
  const b4 = (2 * a4 + a1 * a3) % p;
  const b6 = (a3 * a3 + 4 * a6) % p;
  const c4 = mod(b2 * b2 - 24 * b4, p);
  const c6 = mod(-((b2 * b2) % p) * b2 + 36 * ((b2 * b4) % p) - 216 * b6, p);
  const A = mod(-27 * c4, p);
  const B = mod(-54 * c6, p);
  const root = Math.sqrt(p);
  const lo = Math.ceil(p + 1 - 2 * root);
  const hi = Math.floor(p + 1 + 2 * root);
  const tMax = Math.floor(2 * root);
  const m = Math.ceil(Math.sqrt(2 * tMax + 1));
  let L = 1;
  let used = 0;
  for (let x = 0; x < p && used < maxPoints; x++) {
    const rhs = (((((x * x) % p) * x) % p) + ((A * x) % p) + B) % p;
    const y = sqrtmod(rhs, p);
    if (y === null) continue;
    used++;
    const P: Pt = { x, y };
    // Baby steps: jP for 0 ≤ j < m.
    const baby = new Map<number, number>();
    let J: Pt = null;
    for (let j = 0; j < m; j++) {
      if (!baby.has(keyOf(J, p))) baby.set(keyOf(J, p), j);
      J = addShort(J, P, A, p);
    }
    // Giant steps: (p + 1)P − k·mP = jP gives (p + 1 − km − j)P = O.
    const G = mulShort(m, P, A, p);
    const minusG: Pt = G === null ? null : { x: G.x, y: mod(-G.y, p) };
    const kMin = Math.floor(-tMax / m) - 1;
    const kMax = Math.ceil(tMax / m);
    let R = addShort(mulShort(p + 1, P, A, p), mulShort(-kMin, G, A, p), A, p);
    let N0 = 0;
    for (let k = kMin; k <= kMax; k++) {
      const j = baby.get(keyOf(R, p));
      if (j !== undefined) {
        const N = p + 1 - k * m - j;
        if (N >= lo && N <= hi) {
          N0 = N;
          break;
        }
      }
      R = addShort(R, minusG, A, p);
    }
    if (N0 === 0) return null; // cannot happen for a smooth curve; be safe
    // The order of P divides N0: strip prime factors while the multiple stays O.
    let order = N0;
    for (const q of primeFactors(N0)) {
      while (order % q === 0 && mulShort(order / q, P, A, p) === null) order /= q;
    }
    L = (L / gcdInt(L, order)) * order;
    const first = Math.ceil(lo / L) * L;
    if (first + L > hi && first <= hi) return first;
  }
  return null;
}

/** N_p = #E(𝔽_p), the point at infinity included. */
export function pointCount(E: Curve, p: number): number {
  if (p < DIRECT_COUNT_BELOW) return countPoints(E, p);
  return pointCountBSGS(E, p) ?? countPoints(E, p);
}

// ---------------------------------------------------------------------------
// The solutions modulo p, and the rational points reduced onto them
// ---------------------------------------------------------------------------

/**
 * Every solution (x, y) of the equation modulo p with 0 ≤ x, y < p (the point
 * at infinity is not listed: N_p is this many plus one). O(p²); for drawing.
 */
export function solutionsModP(E: Curve, p: number): { x: number; y: number }[] {
  const a1 = mod(E.a1, p);
  const a2 = mod(E.a2, p);
  const a3 = mod(E.a3, p);
  const a4 = mod(E.a4, p);
  const a6 = mod(E.a6, p);
  const out: { x: number; y: number }[] = [];
  for (let x = 0; x < p; x++) {
    const rhs = (((((x + a2) % p) * x + a4) % p) * x + a6) % p;
    const lin = (a1 * x + a3) % p;
    for (let y = 0; y < p; y++) {
      if ((y * ((y + lin) % p)) % p === rhs) out.push({ x, y });
    }
  }
  return out;
}

/**
 * A rational point reduced modulo p: null (the point at infinity) when p
 * divides its denominators.
 */
export function reduceModP(P: RPoint, p: number): ModPoint {
  if (P === null) return null;
  const big = BigInt(p);
  const r = (n: bigint) => Number(((n % big) + big) % big);
  const dx = invmod(r(P.x.den), p);
  const dy = invmod(r(P.y.den), p);
  if (dx === null || dy === null) return null;
  return { x: (r(P.x.num) * dx) % p, y: (r(P.y.num) * dy) % p };
}

/**
 * The subgroup of E(𝔽_p) generated by the reductions of some rational points
 * (O first), for a prime p of good reduction. Its size divides N_p.
 */
export function reducedSubgroup(E: Curve, points: readonly RPoint[], p: number): ModPoint[] {
  const gens = points.map((P) => reduceModP(P, p)).filter((P): P is NonNullable<ModPoint> => P !== null);
  const key = (P: ModPoint) => (P === null ? -1 : P.x * p + P.y);
  const seen = new Map<number, ModPoint>([[-1, null]]);
  const queue: ModPoint[] = [null];
  while (queue.length) {
    const P = queue.shift() as ModPoint;
    for (const G of gens) {
      const S = addModP(E, P, G, p);
      if (!seen.has(key(S))) {
        seen.set(key(S), S);
        queue.push(S);
      }
    }
  }
  return [...seen.values()];
}

// ---------------------------------------------------------------------------
// The running product ∏ N_p/p
// ---------------------------------------------------------------------------

let primeCache: number[] = [];
let primeCacheLimit = 0;

function primesTo(n: number): number[] {
  if (n > primeCacheLimit) {
    primeCacheLimit = Math.max(n, 2 * primeCacheLimit, 1000);
    primeCache = primesUpTo(primeCacheLimit);
  }
  return primeCache;
}

export interface ProductRun {
  curve: Curve;
  discriminant: bigint;
  /** Every prime up to this has been processed. */
  reached: number;
  /** Index of the next prime to process in the list of all primes. */
  next: number;
  /** Good primes processed, in order, with N_p, a_p and ln ∏_{q ≤ p} N_q/q. */
  primes: number[];
  counts: number[];
  traces: number[];
  logProduct: number[];
  /** Primes of bad reduction met so far (skipped in the product). */
  bad: number[];
}

/** Start the product for E (the equation's discriminant decides which primes are skipped). */
export function createRun(E: Curve): ProductRun {
  const discriminant = invariants(E).discriminant;
  if (discriminant === BigInt(0)) throw new Error('Singular curve: the discriminant is 0');
  return { curve: E, discriminant, reached: 1, next: 0, primes: [], counts: [], traces: [], logProduct: [], bad: [] };
}

/**
 * Process the primes up to `upTo`, stopping early when the time budget (ms)
 * runs out. Returns true once every prime up to `upTo` is done.
 */
export function advanceRun(run: ProductRun, upTo: number, budgetMs = Infinity): boolean {
  const all = primesTo(upTo);
  const start = budgetMs === Infinity ? 0 : Date.now();
  const ZERO = BigInt(0);
  let steps = 0;
  while (run.next < all.length && all[run.next] <= upTo) {
    const p = all[run.next];
    if (run.discriminant % BigInt(p) === ZERO) {
      run.bad.push(p);
    } else {
      const N = pointCount(run.curve, p);
      const prev = run.logProduct.length ? run.logProduct[run.logProduct.length - 1] : 0;
      run.primes.push(p);
      run.counts.push(N);
      run.traces.push(p + 1 - N);
      run.logProduct.push(prev + Math.log(N / p));
    }
    run.reached = p;
    run.next++;
    if (budgetMs !== Infinity && (++steps & 15) === 0 && Date.now() - start >= budgetMs) break;
  }
  const done = run.next >= all.length || all[run.next] > upTo;
  if (done) run.reached = Math.max(run.reached, upTo);
  return done;
}

/** The whole product up to xMax in one go. */
export function runningProduct(E: Curve, xMax: number): ProductRun {
  const run = createRun(E);
  advanceRun(run, xMax);
  return run;
}

/** Index of the last good prime ≤ X in the run, or −1. */
export function lastIndexAtMost(run: ProductRun, X: number): number {
  let lo = 0;
  let hi = run.primes.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (run.primes[mid] <= X) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

/** ln ∏_{p ≤ X} N_p/p over the good primes processed (0 before the first). */
export function logProductAt(run: ProductRun, X: number): number {
  const i = lastIndexAtMost(run, X);
  return i < 0 ? 0 : run.logProduct[i];
}

/** Where the demos and tests start fitting: below this the product is dominated by a few primes. */
export const FIT_FROM = 50;

export interface ExponentFit {
  /** Least-squares slope of ln ∏ against ln ln X: the conjecture predicts the rank. */
  slope: number;
  intercept: number;
  /** Slopes fitted to the lower and upper halves of the range of ln ln X. */
  halves: [number, number];
  /** Half the gap between the two half-range slopes: how unsettled the slope still is. */
  spread: number;
  /** The range of X fitted. */
  from: number;
  to: number;
}

function leastSquares(xs: number[], ys: number[]): { slope: number; intercept: number } | null {
  const n = xs.length;
  if (n < 2) return null;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (!(sxx > 0)) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

/**
 * Fit ln ∏_{p ≤ X} N_p/p ≈ r·ln ln X + c for X from `from` to `to` (default:
 * as far as the run has reached), sampling `samples` values of X spaced evenly
 * in ln ln X, as one would read the line off the plot. Null when the range is
 * too short (to ≤ from, or from < 3).
 */
export function fitExponent(run: ProductRun, from: number, to = run.reached, samples = 64): ExponentFit | null {
  const top = Math.min(to, run.reached);
  if (!(from >= 3) || !(top > from) || run.primes.length < 2) return null;
  const u0 = Math.log(Math.log(from));
  const u1 = Math.log(Math.log(top));
  const xs: number[] = [];
  const ys: number[] = [];
  for (let k = 0; k < samples; k++) {
    const u = u0 + ((u1 - u0) * k) / (samples - 1);
    const X = Math.exp(Math.exp(u));
    xs.push(u);
    ys.push(logProductAt(run, X * (1 + 1e-12)));
  }
  const all = leastSquares(xs, ys);
  if (!all) return null;
  const half = Math.floor(samples / 2);
  const low = leastSquares(xs.slice(0, half + 1), ys.slice(0, half + 1));
  const high = leastSquares(xs.slice(half), ys.slice(half));
  const halves: [number, number] = [low?.slope ?? all.slope, high?.slope ?? all.slope];
  return { ...all, halves, spread: Math.abs(halves[1] - halves[0]) / 2, from, to: top };
}

export interface SurplusHistogram {
  /** Bin edges run from −1 to 1 in steps of 2/bins; counts[i] is the number of a_p/2√p in bin i. */
  counts: number[];
  /** Number of good primes counted. */
  total: number;
  /** Mean of a_p/2√p (Hasse: every value lies in [−1, 1]). */
  meanNormalisedTrace: number;
  /** Mean of the surplus −a_p/√p = (N_p − p − 1)/√p: positive when the curve has more points than p + 1 on average. */
  meanSurplus: number;
}

/**
 * The distribution of a_p/2√p over the good primes p ≤ xMax processed by the
 * run (null when there are none). Means are null-safe: a run with no primes
 * returns null rather than 0/0.
 */
export function surplusHistogram(run: ProductRun, xMax: number, bins = 10): SurplusHistogram | null {
  const last = lastIndexAtMost(run, xMax);
  if (last < 0) return null;
  const counts = new Array<number>(bins).fill(0);
  let sumT = 0;
  let sumS = 0;
  for (let i = 0; i <= last; i++) {
    const p = run.primes[i];
    const t = run.traces[i] / (2 * Math.sqrt(p));
    const bin = Math.min(bins - 1, Math.max(0, Math.floor(((t + 1) / 2) * bins)));
    counts[bin]++;
    sumT += t;
    sumS += -run.traces[i] / Math.sqrt(p);
  }
  const total = last + 1;
  return { counts, total, meanNormalisedTrace: sumT / total, meanSurplus: sumS / total };
}

// ---------------------------------------------------------------------------
// Quadratic twists
// ---------------------------------------------------------------------------

/**
 * The twist of E by d: from (2y + a₁x + a₃)² = 4x³ + b₂x² + 2b₄x + b₆, the curve
 * d·Y² = 4x³ + b₂x² + 2b₄x + b₆, which with u = 4dx, v = 4d²Y becomes
 *   v² = u³ + d·b₂u² + 8d²b₄u + 16d³b₆.
 * Over a prime p ∤ 2dΔ its point count is p + 1 − (d/p)·a_p(E). The equation is
 * not minimal at 2 (and maybe elsewhere); the product skips those primes.
 */
export function quadraticTwist(E: Curve, d: number): Curve {
  const { b2, b4, b6 } = invariants(E);
  return { a1: 0, a2: d * b2, a3: 0, a4: 8 * d * d * b4, a6: 16 * d * d * d * b6 };
}

/** Whether D is a fundamental discriminant (D ≠ 1). */
export function isFundamentalDiscriminant(D: number): boolean {
  if (D === 0 || D === 1 || !Number.isInteger(D)) return false;
  const squarefree = (n: number) => {
    const m = Math.abs(n);
    for (let q = 2; q * q <= m; q++) if (m % (q * q) === 0) return false;
    return true;
  };
  const r = mod(D, 4);
  if (r === 1) return squarefree(D);
  if (r !== 0) return false;
  const e = D / 4;
  return squarefree(e) && (mod(e, 4) === 2 || mod(e, 4) === 3);
}

/** The Kronecker character χ_D(p) of ℚ(√D) at a prime p, for a fundamental discriminant D. */
export function kroneckerAtPrime(D: number, p: number): number {
  if (p === 2) {
    if (mod(D, 2) === 0) return 0;
    const r = mod(D, 8);
    return r === 1 || r === 7 ? 1 : -1;
  }
  return legendre(D, p);
}

/** χ_D(n) for n = 0 … maxN, extended multiplicatively from the primes. */
export function kroneckerTable(D: number, maxN: number): Int8Array {
  const spf = smallestPrimeFactors(maxN);
  const chi = new Int8Array(maxN + 1);
  if (maxN >= 1) chi[1] = 1;
  for (let n = 2; n <= maxN; n++) {
    const p = spf[n];
    chi[n] = p === n ? kroneckerAtPrime(D, p) : chi[p] * chi[n / p];
  }
  return chi;
}

export interface TwistData {
  D: number;
  /** The twisted equation (for point counts and the product). */
  curve: Curve;
  /** The conductor and root number that make the functional equation hold. */
  conductor: number;
  rootNumber: 1 | -1;
  /** Relative residual of the functional equation for each candidate tried. */
  trials: { conductor: number; rootNumber: 1 | -1; residual: number }[];
  /** L-series data a(n)·χ_D(n) for the twist, at the conductor found. */
  lData: LData;
}

/**
 * The twist of a curve of conductor N by a fundamental discriminant D: its
 * L-series is Σ a(n)χ_D(n) n^(−s), and its conductor and root number are found
 * by testing the functional equation over the candidates N·D² and N·|D| with
 * both signs, keeping the one with the smallest residual. Null when D is not a
 * fundamental discriminant.
 */
export function twistData(E: Curve, conductor: number, D: number): TwistData | null {
  if (!isFundamentalDiscriminant(D)) return null;
  const candidates = [conductor * D * D, conductor * Math.abs(D)];
  const maxN = coefficientsNeeded(candidates[0]);
  const base = lCoefficients(E, maxN);
  const chi = kroneckerTable(D, maxN);
  const coefficients = new Float64Array(maxN + 1);
  for (let n = 1; n <= maxN; n++) coefficients[n] = base[n] * chi[n];
  const trials: TwistData['trials'] = [];
  for (const N of candidates) {
    for (const w of [1, -1] as const) {
      trials.push({ conductor: N, rootNumber: w, residual: functionalEquationResidual(coefficients, N, w) });
    }
  }
  const best = trials.reduce((a, b) => (b.residual < a.residual ? b : a));
  return {
    D,
    curve: quadraticTwist(E, D),
    conductor: best.conductor,
    rootNumber: best.rootNumber,
    trials,
    lData: { conductor: best.conductor, rootNumber: best.rootNumber, coefficients },
  };
}

// ---------------------------------------------------------------------------
// Slope against rank, over many curves
// ---------------------------------------------------------------------------

export interface ScatterStats {
  count: number;
  /** Mean of |slope − rank|; null with no points. */
  meanDistance: number | null;
  /** Largest |slope − rank|; null with no points. */
  maxDistance: number | null;
  /** Mean slope for each rank 0 … 4 (null where there is no curve of that rank). */
  meanSlopeByRank: (number | null)[];
}

/** How far fitted slopes sit from the ranks, over a set of curves. Non-finite slopes are ignored. */
export function scatterStats(points: readonly { rank: number; slope: number }[]): ScatterStats {
  const ok = points.filter((pt) => Number.isFinite(pt.slope) && Number.isInteger(pt.rank) && pt.rank >= 0);
  const sums = [0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0];
  let total = 0;
  let worst = 0;
  for (const { rank, slope } of ok) {
    const d = Math.abs(slope - rank);
    total += d;
    worst = Math.max(worst, d);
    if (rank < 5) {
      sums[rank] += slope;
      counts[rank]++;
    }
  }
  return {
    count: ok.length,
    meanDistance: ok.length ? total / ok.length : null,
    maxDistance: ok.length ? worst : null,
    meanSlopeByRank: sums.map((s, r) => (counts[r] ? s / counts[r] : null)),
  };
}
