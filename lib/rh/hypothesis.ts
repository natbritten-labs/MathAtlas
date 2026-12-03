/**
 * What the Riemann hypothesis says about primes, and what follows from it. The
 * hypothesis was proved in November 2026, so its consequences for ζ here are
 * theorems; what needs the generalised hypothesis is still conditional.
 *
 *  - The explicit formula with one pair of zeros moved off the critical line
 *    (a what-if: the theorem says there is no such zero), and how fast the
 *    resulting error grows.
 *  - Schoenfeld's explicit bounds, scanned against the true errors.
 *  - The three scales of error term in the prime number theorem, evaluated in
 *    logarithms so that they can be compared far beyond the reach of a double.
 *  - Record gaps between primes, against the bound the hypothesis gives, the
 *    one proved without it and a conjectured one.
 *  - The least witness of an odd composite in the Miller–Rabin test, against
 *    Bach's bound under the generalised Riemann hypothesis.
 */
import { complex } from './complex';
import { expIntegralComplex, mobiusTerms } from './explicit-formula';
import { findRoot } from './numerics';
import { makeLiStepper, stepLi, type LiStepper } from './prime-counting';
import { li, primeFlags, primesUpTo, psiFromZeros, zeroWave } from './primes';

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// --- A zero off the line ---------------------------------------------------------------

/**
 * What the four zeros β ± iγ and 1 − β ± iγ contribute to the explicit formula
 * for ψ(x). The functional equation forces the second pair on any function
 * that has the first.
 */
export function quartetWave(x: number, height: number, beta: number): number {
  return zeroWave(x, height, beta) + zeroWave(x, height, 1 - beta);
}

/**
 * What ψ(x) gains when the pair of zeros ½ ± iγ is replaced by that quartet.
 * At β = ½ nothing has moved and the shift is zero.
 */
export function rogueShift(x: number, height: number, beta: number): number {
  return beta === 0.5 ? 0 : quartetWave(x, height, beta) - zeroWave(x, height);
}

/**
 * The truncated explicit formula for ψ(x) with the zero numbered `index`
 * (from 0) moved to real part β and given its mirror image at 1 − β.
 */
export function counterfactualPsi(
  x: number,
  zeros: ArrayLike<number>,
  index: number,
  beta: number,
  count = zeros.length,
): number {
  return psiFromZeros(x, zeros, count) + rogueShift(x, zeros[index], beta);
}

/** The largest real part in a quartet: Θ = max(β, 1 − β), never below ½. */
export function largestRealPart(beta: number): number {
  return Math.max(beta, 1 - beta);
}

/** The largest size a wave from the pair β ± iγ can have at x: 2x^β/|ρ|. */
export function waveAmplitude(x: number, height: number, beta = 0.5): number {
  return (2 * Math.pow(x, beta)) / Math.hypot(beta, height);
}

/**
 * The combined amplitude 2√x Σ 1/|ρ| of the first `count` zeros on the line,
 * leaving out the one numbered `skip`: the most those waves could add up to
 * if every one of them peaked at once.
 */
export function chorusAmplitude(x: number, zeros: ArrayLike<number>, count: number, skip = -1): number {
  let sum = 0;
  for (let j = 0; j < count; j++) if (j !== skip) sum += 1 / Math.hypot(0.5, zeros[j]);
  return 2 * Math.sqrt(x) * sum;
}

/**
 * log₁₀ of the x beyond which the wave from a zero with real part Θ is larger
 * than every other wave in the truncated formula put together, even if they
 * all peaked at once. Infinite when the zero is on the line.
 */
export function takeoverLog10(zeros: ArrayLike<number>, count: number, index: number, beta: number): number {
  const big = largestRealPart(beta);
  if (big === 0.5) return Infinity;
  // 2x^Θ/|ρ| = 2√x·S  ⟺  x^(Θ − ½) = |ρ|·S.
  const ratio = chorusAmplitude(1, zeros, count, index) / waveAmplitude(1, zeros[index], big);
  return Math.max(0, Math.log10(ratio) / (big - 0.5));
}

/**
 * The exponent a sampled oscillation grows with: the slope of ln(largest
 * |value| in a window) against ln x, by least squares over equal windows of
 * the samples. `logs[i]` is ln x at sample i.
 */
export function growthExponent(logs: ArrayLike<number>, values: ArrayLike<number>, windows = 10): number {
  const n = Math.min(logs.length, values.length);
  const us: number[] = [];
  const vs: number[] = [];
  for (let w = 0; w < windows; w++) {
    const a = Math.floor((w * n) / windows);
    const b = Math.floor(((w + 1) * n) / windows);
    let peak = 0;
    let where = a;
    for (let i = a; i < b; i++) {
      const size = Math.abs(values[i]);
      if (size > peak) {
        peak = size;
        where = i;
      }
    }
    if (peak > 0) {
      us.push(logs[where]);
      vs.push(Math.log(peak));
    }
  }
  const m = us.length;
  if (m < 2) return NaN;
  let su = 0;
  let sv = 0;
  for (let i = 0; i < m; i++) {
    su += us[i];
    sv += vs[i];
  }
  let num = 0;
  let den = 0;
  for (let i = 0; i < m; i++) {
    num += (us[i] - su / m) * (vs[i] - sv / m);
    den += (us[i] - su / m) ** 2;
  }
  return num / den;
}

/** −2 Re Ei((β + iγ) ln y): what the pair of zeros β ± iγ adds to Riemann's J(y). */
function pairTermOfJ(y: number, height: number, beta: number): number {
  const u = Math.log(y);
  return -2 * expIntegralComplex(complex(beta * u, height * u)).re;
}

/**
 * What Riemann's prime-power count J(y) gains when the pair ½ ± iγ is replaced
 * by the quartet: the same change as `rogueShift`, carried from ψ to J
 * (J is the integral of dψ/ln t, and x^ρ/ρ becomes li(x^ρ) = Ei(ρ ln x)).
 */
export function rogueShiftOfJ(y: number, height: number, beta: number): number {
  if (beta === 0.5) return 0;
  return pairTermOfJ(y, height, beta) + pairTermOfJ(y, height, 1 - beta) - pairTermOfJ(y, height, 0.5);
}

/**
 * How many more primes there would be up to x in the counterfactual
 * arithmetic (negative: fewer), from π(x) = Σ μ(n)/n · J(x^(1/n)).
 */
export function rogueShiftOfPi(x: number, height: number, beta: number): number {
  if (beta === 0.5) return 0;
  let sum = 0;
  for (const { n, coefficient } of mobiusTerms(x)) sum += coefficient * rogueShiftOfJ(Math.pow(x, 1 / n), height, beta);
  return sum;
}

// --- Schoenfeld's bounds ---------------------------------------------------------------

/**
 * Schoenfeld (1976) derived from the hypothesis that |π(x) − li(x)| < √x ln x / 8π
 * for all x ≥ 2657: a theorem since the hypothesis was proved in 2026.
 */
export const SCHOENFELD_PI_FROM = 2657;
/** … and |ψ(x) − x| < √x ln² x / 8π for all x ≥ 73.2. */
export const SCHOENFELD_PSI_FROM = 73.2;

const EIGHT_PI = 8 * Math.PI;

export function schoenfeldPiBound(x: number): number {
  return (Math.sqrt(x) * Math.log(x)) / EIGHT_PI;
}

export function schoenfeldPsiBound(x: number): number {
  const l = Math.log(x);
  return (Math.sqrt(x) * l * l) / EIGHT_PI;
}

/** An error measured against its bound at x = `at`, or just below it when `below` is set. */
export interface BoundRecord {
  ratio: number;
  error: number;
  at: number;
  below: boolean;
}

/** One error (π − li, or ψ − x) scanned against its bound. */
interface BoundTrack {
  /** The largest |error| in each column of the logarithmic axis. */
  error: Float64Array;
  /** The largest |error|/bound in each column. */
  ratio: Float64Array;
  /** The largest |error|/bound inside the range the theorem covers. */
  worst: BoundRecord;
  /** The last place below that range where the bound fails, if any. */
  lastFailure: BoundRecord | null;
  /** How many of the points checked inside the range break the bound. */
  failuresInRange: number;
}

/**
 * A scan of the true errors against Schoenfeld's bounds at every integer n,
 * and just below every integer, from 2 to `limit`. Between integers both
 * errors only fall, so those are the only places an extreme can be.
 */
export interface BoundScan {
  limit: number;
  /** The logarithmic axis the columns divide: from x = 2 to x = limit. */
  columns: number;
  /** Every integer below this has been checked. */
  next: number;
  done: boolean;
  pi: BoundTrack;
  psi: BoundTrack;
  primeCount: number;
  psiValue: number;
  stepper: LiStepper;
  basePrimes: number[];
  /** Prime powers pᵏ with k ≥ 2, in order, and ln p for each. */
  powers: Float64Array;
  powerLogs: Float64Array;
  powerIndex: number;
  buffer: Uint8Array;
}

const SEGMENT = 1 << 16;
/** Up to here li(n) is summed from its series each time: the stepper's correction is too coarse near 2. */
const DIRECT_LI = 4096;

/** Flags for lo ≤ n ≤ hi: buffer[n − lo] = 1 exactly when n is prime. */
function sieveSegment(lo: number, hi: number, basePrimes: readonly number[], buffer: Uint8Array): void {
  buffer.fill(1, 0, hi - lo + 1);
  for (let n = lo; n < 2 && n <= hi; n++) buffer[n - lo] = 0;
  for (const p of basePrimes) {
    const square = p * p;
    if (square > hi) break;
    for (let m = Math.max(square, Math.ceil(lo / p) * p); m <= hi; m += p) buffer[m - lo] = 0;
  }
}

function makeTrack(columns: number): BoundTrack {
  return {
    error: new Float64Array(columns),
    ratio: new Float64Array(columns),
    worst: { ratio: 0, error: 0, at: NaN, below: false },
    lastFailure: null,
    failuresInRange: 0,
  };
}

export function makeBoundScan(limit: number, columns = 240): BoundScan {
  const basePrimes = primesUpTo(Math.floor(Math.sqrt(limit)));
  const pairs: [number, number][] = [];
  for (const p of basePrimes) for (let q = p * p; q <= limit; q *= p) pairs.push([q, Math.log(p)]);
  pairs.sort((a, b) => a[0] - b[0]);
  return {
    limit,
    columns,
    next: 2,
    done: false,
    pi: makeTrack(columns),
    psi: makeTrack(columns),
    primeCount: 0,
    psiValue: 0,
    stepper: makeLiStepper(DIRECT_LI),
    basePrimes,
    powers: Float64Array.from(pairs, (pair) => pair[0]),
    powerLogs: Float64Array.from(pairs, (pair) => pair[1]),
    powerIndex: 0,
    buffer: new Uint8Array(SEGMENT),
  };
}

/** The x at the left edge of column c of a bound scan (c may be fractional). */
export function boundScanColumnStart(scan: BoundScan, c: number): number {
  return 2 * Math.pow(scan.limit / 2, c / scan.columns);
}

function note(track: BoundTrack, column: number, error: number, bound: number, at: number, below: boolean, inRange: boolean) {
  const size = Math.abs(error);
  const ratio = size / bound;
  if (size > track.error[column]) track.error[column] = size;
  if (ratio > track.ratio[column]) track.ratio[column] = ratio;
  if (inRange) {
    if (ratio > track.worst.ratio) track.worst = { ratio, error, at, below };
    if (ratio >= 1) track.failuresInRange++;
  } else if (ratio >= 1) {
    track.lastFailure = { ratio, error, at, below };
  }
}

/** Scan further for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advanceBoundScan(scan: BoundScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { limit, columns, buffer, basePrimes, powers, powerLogs, stepper, pi, psi } = scan;
  const columnScale = columns / Math.log(limit / 2);
  do {
    const lo = scan.next;
    const hi = Math.min(limit, lo + SEGMENT - 1);
    sieveSegment(lo, hi, basePrimes, buffer);
    let count = scan.primeCount;
    let psiValue = scan.psiValue;
    let k = scan.powerIndex;
    for (let n = lo; n <= hi; n++) {
      if (n > DIRECT_LI) stepLi(stepper);
      const log = n > DIRECT_LI ? stepper.log : Math.log(n);
      const liValue = n > DIRECT_LI ? stepper.value : li(n);
      const root = Math.sqrt(n);
      const column = Math.min(columns - 1, Math.floor((log - Math.LN2) * columnScale));
      const countBefore = count;
      const psiBefore = psiValue;
      if (buffer[n - lo]) {
        count++;
        psiValue += log;
      } else if (k < powers.length && powers[k] === n) {
        psiValue += powerLogs[k++];
      }
      const piBound = (root * log) / EIGHT_PI;
      note(pi, column, countBefore - liValue, piBound, n, true, n > SCHOENFELD_PI_FROM);
      note(pi, column, count - liValue, piBound, n, false, n >= SCHOENFELD_PI_FROM);
      const psiBound = piBound * log;
      note(psi, column, psiBefore - n, psiBound, n, true, n - 1 >= SCHOENFELD_PSI_FROM);
      note(psi, column, psiValue - n, psiBound, n, false, n >= SCHOENFELD_PSI_FROM);
    }
    scan.primeCount = count;
    scan.psiValue = psiValue;
    scan.powerIndex = k;
    scan.next = hi + 1;
    if (hi === limit) {
      scan.done = true;
      return false;
    }
  } while (now() - start < budgetMs);
  return true;
}

// --- Three scales of error term ----------------------------------------------------------

/**
 * Natural logarithms of four quantities at x = e^L:
 *  - `riemann`: √x ln x / 8π, the bound on |π(x) − li(x)| that the hypothesis
 *    gives (Schoenfeld 1976, for x ≥ 2657), a theorem since 2026;
 *  - `vinogradovKorobov`: 0.028 x (ln x)^0.801 exp(−0.1853 (ln x)^(3/5) (ln ln x)^(−1/5)),
 *    proved for x ≥ 23 (Johnston and Yang 2023), the explicit form of the
 *    strongest kind of bound known before 2026, which goes back to Vinogradov and Korobov (1958);
 *  - `classical`: 9.2211 x √(ln x) exp(−0.8476 √(ln x)), proved for x ≥ 2
 *    (Fiori, Kadiri and Swidinsky 2023), the form de la Vallée Poussin found in 1899;
 *  - `count`: x / ln x, the size of π(x) itself.
 */
export interface ErrorScales {
  riemann: number;
  vinogradovKorobov: number;
  classical: number;
  count: number;
}

export function lnErrorScales(L: number): ErrorScales {
  const lnL = Math.log(L);
  return {
    riemann: L / 2 + lnL - Math.log(EIGHT_PI),
    vinogradovKorobov: L + Math.log(0.028) + 0.801 * lnL - 0.1853 * Math.pow(L, 0.6) * Math.pow(lnL, -0.2),
    classical: L + Math.log(9.2211) + 0.5 * lnL - 0.8476 * Math.sqrt(L),
    count: L - lnL,
  };
}

/**
 * How many leading decimal digits of π(x) a bound on the error pins down at
 * x = e^L: log₁₀ of (x / ln x) over the bound, and none if the bound is larger
 * than the count.
 */
export function digitsGuaranteed(L: number, lnBound: number): number {
  return Math.max(0, (L - Math.log(L) - lnBound) / Math.LN10);
}

/**
 * ln x at which the Vinogradov–Korobov form, with today's explicit constants,
 * finally becomes the smaller of the two proved bounds.
 */
export function provedScalesCrossover(): number {
  const lnL = findRoot(
    (v) => {
      const scales = lnErrorScales(Math.exp(v));
      return scales.vinogradovKorobov - scales.classical;
    },
    Math.log(1e6),
    Math.log(1e12),
    1e-10,
  );
  return Math.exp(lnL);
}

// --- Gaps between primes -----------------------------------------------------------------

/** A gap between consecutive primes: the next prime after `after` is `after + gap`. */
export interface PrimeGap {
  gap: number;
  after: number;
}

/** The record gaps between consecutive primes up to a limit, found a segment at a time. */
export interface GapScan {
  limit: number;
  /** Every integer below this has been sieved. */
  next: number;
  done: boolean;
  /** The last prime seen. */
  last: number;
  primeCount: number;
  /** Each gap larger than every gap before it, in order. */
  records: PrimeGap[];
  basePrimes: number[];
  buffer: Uint8Array;
}

export function makeGapScan(limit: number): GapScan {
  return {
    limit,
    next: 2,
    done: false,
    last: 0,
    primeCount: 0,
    records: [],
    basePrimes: primesUpTo(Math.floor(Math.sqrt(limit))),
    buffer: new Uint8Array(SEGMENT),
  };
}

/** Sieve further for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advanceGapScan(scan: GapScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { limit, buffer, basePrimes, records } = scan;
  do {
    const lo = scan.next;
    const hi = Math.min(limit, lo + SEGMENT - 1);
    sieveSegment(lo, hi, basePrimes, buffer);
    let last = scan.last;
    let best = records.length ? records[records.length - 1].gap : 0;
    let count = scan.primeCount;
    for (let i = 0, size = hi - lo + 1; i < size; i++) {
      if (!buffer[i]) continue;
      const p = lo + i;
      count++;
      if (last > 0 && p - last > best) {
        best = p - last;
        records.push({ gap: best, after: last });
      }
      last = p;
    }
    scan.last = last;
    scan.primeCount = count;
    scan.next = hi + 1;
    if (hi === limit) {
      scan.done = true;
      return false;
    }
  } while (now() - start < budgetMs);
  return true;
}

/** The record gaps between consecutive primes up to `limit`, in one go. */
export function recordGaps(limit: number): PrimeGap[] {
  const scan = makeGapScan(limit);
  advanceGapScan(scan);
  return scan.records;
}

/**
 * Three sizes for the gap after a prime near x:
 *  - `riemann`: (22/25) √x ln x. By the hypothesis, no gap after a prime
 *    above 3 is longer (Carneiro, Milinovich and Soundararajan 2019; the
 *    order √x ln x is Cramér's, 1920). A theorem since 2026;
 *  - `bakerHarmanPintz`: x^0.525, the exponent of Baker, Harman and Pintz
 *    (2001), proved without the hypothesis, which holds for all large enough
 *    x with no stated constant;
 *  - `conjectured`: ln² x, Cramér's conjecture (1936).
 */
export const GAP_SCALES = {
  riemann: (x: number) => 0.88 * Math.sqrt(x) * Math.log(x),
  bakerHarmanPintz: (x: number) => Math.pow(x, 0.525),
  conjectured: (x: number) => Math.log(x) ** 2,
};

// --- Witnesses in the Miller–Rabin test ------------------------------------------------

/** base^exponent mod modulus, exact for a modulus below 9 × 10⁷ (products stay under 2⁵³). */
export function modPow(base: number, exponent: number, modulus: number): number {
  let result = 1;
  let b = base % modulus;
  let e = exponent;
  while (e > 0) {
    if (e & 1) result = (result * b) % modulus;
    b = (b * b) % modulus;
    e = Math.floor(e / 2);
  }
  return result;
}

/**
 * Whether the odd number n > 2 passes the Miller–Rabin test to the given
 * base: with n − 1 = 2ʳ·d and d odd, either base^d ≡ 1 or one of base^d,
 * base^(2d), …, base^(2^(r−1) d) is ≡ −1 (mod n). Every prime passes for
 * every base it does not divide.
 */
export function isStrongProbablePrime(n: number, base: number): boolean {
  let d = n - 1;
  let r = 0;
  while (d % 2 === 0) {
    d /= 2;
    r++;
  }
  let x = modPow(base, d, n);
  if (x === 1 || x === n - 1) return true;
  for (let i = 1; i < r; i++) {
    x = (x * x) % n;
    if (x === n - 1) return true;
    if (x === 1) return false;
  }
  return false;
}

/** The least base a ≥ 2 that exposes the odd composite n: the least witness. */
export function leastWitness(n: number): number {
  for (let a = 2; a < n; a++) if (!isStrongProbablePrime(n, a)) return a;
  return NaN;
}

/**
 * Bach (1990): under the generalised Riemann hypothesis, every odd composite n
 * has a witness below 2 ln² n. Still conditional: the proof certified in 2026
 * is of the hypothesis for ζ, not for Dirichlet L-functions.
 */
export function bachBound(n: number): number {
  return 2 * Math.log(n) ** 2;
}

/** A scan of the least witnesses of the odd composites up to a limit. */
export interface WitnessScan {
  limit: number;
  /** Every odd number below this has been dealt with. */
  next: number;
  done: boolean;
  flags: Uint8Array;
  /** How many odd composites have been tested. */
  composites: number;
  /** tally[a] = how many of them have least witness a. */
  tally: number[];
  /** Each n whose least witness is larger than that of every smaller n. */
  records: { n: number; witness: number }[];
  /** The first few odd composites that base 2 does not expose. */
  fooledByTwo: number[];
  /** The smallest value of 2 ln² n / (least witness) met so far, and where. */
  tightest: { ratio: number; n: number };
}

/** The largest limit `makeWitnessScan` accepts: beyond it `modPow` would lose exactness. */
export const WITNESS_SCAN_MAX = 9e7;

export function makeWitnessScan(limit: number): WitnessScan {
  if (limit > WITNESS_SCAN_MAX) throw new RangeError('witness scan limit too large for exact arithmetic');
  return {
    limit,
    next: 9,
    done: false,
    flags: primeFlags(limit),
    composites: 0,
    tally: [],
    records: [],
    fooledByTwo: [],
    tightest: { ratio: Infinity, n: NaN },
  };
}

/** Scan further for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advanceWitnessScan(scan: WitnessScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { limit, flags, tally, records } = scan;
  let n = scan.next;
  let largest = records.length ? records[records.length - 1].witness : 0;
  for (;;) {
    for (let i = 0; i < 2048 && n <= limit; i++, n += 2) {
      if (flags[n]) continue;
      const witness = leastWitness(n);
      scan.composites++;
      tally[witness] = (tally[witness] ?? 0) + 1;
      if (witness > 2 && scan.fooledByTwo.length < 12) scan.fooledByTwo.push(n);
      if (witness > largest) {
        largest = witness;
        records.push({ n, witness });
      }
      const ratio = bachBound(n) / witness;
      if (ratio < scan.tightest.ratio) scan.tightest = { ratio, n };
    }
    scan.next = n;
    if (n > limit) {
      scan.done = true;
      return false;
    }
    if (now() - start >= budgetMs) return true;
  }
}
