/**
 * Counting primes at scale, for the lesson "The Prime Staircase".
 *
 *  - a segmented sieve that runs in slices and stores π(x) compactly;
 *  - Legendre's inclusion–exclusion, the idea behind counting without listing;
 *  - the dynamic programme over the values ⌊x/k⌋ (Meissel's idea in the form
 *    popularised by "Lucy_Hedgehog"), which finds π(x) in about x^(3/4)
 *    steps and 2√x numbers of memory, written so it can run in slices;
 *  - Chebyshev's θ(x), his two constants, and lcm(1, …, n) exactly;
 *  - a scan of the error π(x) − li(x), of ψ(x) − x, and of a random model of
 *    the primes, reduced to its extremes over columns of a logarithmic axis.
 *
 * Every count is an integer below 2⁵³ held exactly in a double.
 */
import { makeRng, type Rng } from './numerics';
import { li, primeFlags, primesUpTo } from './primes';

const now = () => performance.now();

// --- A sieve in slices ---------------------------------------------------------

const CHECKPOINT_SHIFT = 10;
const CHECKPOINT = 1 << CHECKPOINT_SHIFT;
const SEGMENT = 1 << 17;

/**
 * The primes up to `limit`, sieved a segment at a time. π(x) is not stored for
 * every x (that would take four bytes a number): the flags are kept, with the
 * running count at every 1024th number.
 */
export interface PrimeTable {
  limit: number;
  /** flags[n] = 1 exactly when n is prime, valid for n ≤ sieved. */
  flags: Uint8Array;
  /** checkpoints[j] = π(1024·j − 1): the primes below the j-th block. */
  checkpoints: Uint32Array;
  /** Every n ≤ sieved has been decided. */
  sieved: number;
  done: boolean;
  basePrimes: number[];
  running: number;
}

export function makePrimeTable(limit: number): PrimeTable {
  return {
    limit,
    flags: new Uint8Array(limit + 1),
    checkpoints: new Uint32Array((limit >> CHECKPOINT_SHIFT) + 2),
    sieved: -1,
    done: false,
    basePrimes: primesUpTo(Math.floor(Math.sqrt(limit))),
    running: 0,
  };
}

/** Sieve further for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advancePrimeTable(table: PrimeTable, budgetMs = Infinity): boolean {
  if (table.done) return false;
  const start = now();
  const { flags, limit, basePrimes, checkpoints } = table;
  do {
    const lo = table.sieved + 1;
    const hi = Math.min(limit, lo + SEGMENT - 1);
    flags.fill(1, lo, hi + 1);
    if (lo === 0) {
      flags[0] = 0;
      if (hi >= 1) flags[1] = 0;
    }
    for (const p of basePrimes) {
      const square = p * p;
      if (square > hi) break;
      let m = Math.max(square, Math.ceil(lo / p) * p);
      for (; m <= hi; m += p) flags[m] = 0;
    }
    let running = table.running;
    for (let n = lo; n <= hi; n++) {
      if ((n & (CHECKPOINT - 1)) === 0) checkpoints[n >> CHECKPOINT_SHIFT] = running;
      running += flags[n];
    }
    table.running = running;
    table.sieved = hi;
    if (hi === limit) {
      table.done = true;
      return false;
    }
  } while (now() - start < budgetMs);
  return true;
}

/** π(x) from a table, for 0 ≤ x ≤ table.sieved. */
export function countPrimes(table: PrimeTable, x: number): number {
  const n = Math.min(Math.floor(x), table.sieved);
  if (n < 2) return 0;
  const block = n >> CHECKPOINT_SHIFT;
  let count = table.checkpoints[block];
  const flags = table.flags;
  for (let m = block << CHECKPOINT_SHIFT; m <= n; m++) count += flags[m];
  return count;
}

// --- Legendre's inclusion–exclusion ---------------------------------------------

export interface LegendreTerm {
  /** A product of distinct sieving primes. */
  divisor: number;
  /** How many primes were multiplied: the sign of the term is (−1)^size. */
  size: number;
  /** ⌊x/divisor⌋, the multiples of the divisor up to x. */
  multiples: number;
}

/**
 * Every term of Legendre's formula for the numbers up to x divisible by none
 * of the given primes: Σ over products d of distinct primes of (−1)^size·⌊x/d⌋.
 * There are 2^(number of primes) terms, which is why this is only the idea.
 */
export function legendreTerms(x: number, primes: readonly number[]): LegendreTerm[] {
  const terms: LegendreTerm[] = [];
  const total = 1 << primes.length;
  for (let mask = 0; mask < total; mask++) {
    let divisor = 1;
    let size = 0;
    for (let i = 0; i < primes.length; i++) {
      if (mask & (1 << i)) {
        divisor *= primes[i];
        size++;
      }
    }
    terms.push({ divisor, size, multiples: Math.floor(x / divisor) });
  }
  return terms.sort((a, b) => a.size - b.size || a.divisor - b.divisor);
}

/** φ(x, primes): how many of 1, …, ⌊x⌋ are divisible by none of the given primes. */
export function legendrePhi(x: number, primes: readonly number[], count = primes.length): number {
  if (count === 0) return Math.floor(x);
  if (x < 1) return 0;
  return legendrePhi(x, primes, count - 1) - legendrePhi(x / primes[count - 1], primes, count - 1);
}

/**
 * Legendre's formula (1808): π(x) = φ(x, primes up to √x) + π(√x) − 1. Only
 * the primes up to √x are ever listed. Exponential in π(√x); for small x.
 */
export function legendrePi(x: number): number {
  if (x < 2) return 0;
  const small = primesUpTo(Math.floor(Math.sqrt(x)));
  return legendrePhi(x, small) + small.length - 1;
}

// --- The dynamic programme over ⌊x/k⌋ --------------------------------------------

/** Values of π(10ᵏ) from the literature, to check the computation against. */
export const KNOWN_PRIME_COUNTS: Record<number, number> = {
  1e6: 78498,
  1e7: 664579,
  1e8: 5761455,
  1e9: 50847534,
  1e10: 455052511,
  1e11: 4118054813,
  1e12: 37607912018,
  1e13: 346065536839,
};

/**
 * A run of the dynamic programme for π(x). Write S(v, p) for the count of
 * numbers 2 ≤ n ≤ v that are prime or have no prime factor ≤ p. Sieving by the
 * next prime p removes the numbers p·m with m ≥ p having no factor below p:
 *   S(v, p) = S(v, p − 1) − [S(⌊v/p⌋, p − 1) − π(p − 1)]   for v ≥ p².
 * The only v ever needed are the values ⌊x/k⌋, about 2√x of them: `small[v]`
 * holds S(v) for v ≤ √x and `large[k]` holds S(⌊x/k⌋) for k ≤ √x. Once p
 * passes √x, S(x) is π(x).
 */
export interface PrimeCountJob {
  x: number;
  root: number;
  small: Float64Array;
  large: Float64Array;
  /** The next candidate sieving prime. */
  p: number;
  done: boolean;
  /** Table entries updated so far, and a prediction of the final total. */
  work: number;
  estimatedWork: number;
  /** Sieving primes used so far. */
  primesUsed: number;
  /** Pairs (p, S(x, p)): how many numbers up to x survive sieving by primes ≤ p. */
  trace: number[];
  nextTrace: number;
  /** π(x) once done; S(x, p) for the last prime used before that. */
  survivors: number;
  elapsedMs: number;
}

/** The largest x the lesson offers: two tables of √x doubles, about 50 MB. */
export const MAX_PRIME_COUNT_X = 1e13;

export function makePrimeCountJob(x: number): PrimeCountJob {
  x = Math.floor(x);
  if (!(x >= 0 && x <= MAX_PRIME_COUNT_X)) throw new Error('makePrimeCountJob: x out of range');
  let root = Math.floor(Math.sqrt(x));
  while (root * root > x) root--;
  while ((root + 1) * (root + 1) <= x) root++;
  const small = new Float64Array(root + 1);
  const large = new Float64Array(root + 1);
  for (let v = 1; v <= root; v++) small[v] = v - 1;
  for (let k = 1; k <= root; k++) large[k] = Math.floor(x / k) - 1;
  // Work for a prime p is min(√x, x/p²) + max(0, √x − p² + 1); primes thin out like 1/ln p.
  let estimatedWork = 0;
  for (let p = 2; p <= root; p++) {
    const square = p * p;
    const w = Math.min(root, Math.floor(x / square)) + Math.max(0, root - square + 1);
    estimatedWork += p < 3 ? w : w / Math.log(p);
  }
  return {
    x,
    root,
    small,
    large,
    p: 2,
    done: x < 2,
    work: 0,
    estimatedWork: Math.max(1, estimatedWork),
    primesUsed: 0,
    trace: [],
    nextTrace: 2,
    survivors: x < 2 ? 0 : x - 1,
    elapsedMs: 0,
  };
}

/** Sieve by further primes for about `budgetMs` milliseconds. Returns true while there is more to do. */
export function advancePrimeCountJob(job: PrimeCountJob, budgetMs = Infinity): boolean {
  if (job.done) return false;
  const start = now();
  const { x, root, small, large } = job;
  let p = job.p;
  for (; p <= root; p++) {
    if (small[p] === small[p - 1]) continue; // p is composite: nothing survives to be removed
    if (now() - start >= budgetMs) break;
    const below = small[p - 1]; // π(p − 1)
    const square = p * p;
    const kMax = Math.min(root, Math.floor(x / square));
    const direct = Math.min(kMax, Math.floor(root / p));
    for (let k = 1; k <= direct; k++) large[k] -= large[k * p] - below;
    for (let k = direct + 1; k <= kMax; k++) large[k] -= small[Math.floor(x / (k * p))] - below;
    for (let v = root; v >= square; v--) small[v] -= small[(v / p) | 0] - below;
    job.work += kMax + Math.max(0, root - square + 1);
    job.primesUsed++;
    if (p >= job.nextTrace) {
      job.trace.push(p, large[1]);
      job.nextTrace = Math.max(p + 1, p * 1.04);
    }
  }
  job.p = p;
  job.survivors = large[1];
  job.elapsedMs += now() - start;
  if (p > root) {
    job.done = true;
    return false;
  }
  return true;
}

/** How far along a job is, from 0 to 1 (an estimate until it is done). */
export function primeCountProgress(job: PrimeCountJob): number {
  return job.done ? 1 : Math.min(0.99, job.work / job.estimatedWork);
}

/** π(x) by the dynamic programme, in one go. */
export function primeCount(x: number): number {
  const job = makePrimeCountJob(x);
  advancePrimeCountJob(job);
  return job.survivors;
}

// --- Chebyshev -------------------------------------------------------------------

/** Chebyshev's θ(n) = Σ ln p over primes p ≤ n, for every n up to `limit`. */
export function chebyshevTheta(limit: number): Float64Array {
  const flags = primeFlags(limit);
  const out = new Float64Array(limit + 1);
  for (let n = 1; n <= limit; n++) out[n] = out[n - 1] + (flags[n] ? Math.log(n) : 0);
  return out;
}

/**
 * Chebyshev's constant A = ln(2^(1/2)·3^(1/3)·5^(1/5)/30^(1/30)) ≈ 0.92129. He
 * proved A·x/ln x < π(x) < (6A/5)·x/ln x for all sufficiently large x.
 */
export const CHEBYSHEV_LOWER = Math.log(2) / 2 + Math.log(3) / 3 + Math.log(5) / 5 - Math.log(30) / 30;
export const CHEBYSHEV_UPPER = (6 * CHEBYSHEV_LOWER) / 5;

/** lcm(1, 2, …, n), exactly. Its natural logarithm is ψ(n). */
export function lcmUpTo(n: number): bigint {
  let out = BigInt(1);
  for (const p of primesUpTo(n)) {
    let power = p;
    while (power * p <= n) power *= p;
    out *= BigInt(power);
  }
  return out;
}

/** The natural logarithm of a positive BigInt of any size. */
export function lnBigInt(value: bigint): number {
  const digits = value.toString();
  const head = digits.slice(0, 16);
  return Math.log(Number(head)) + (digits.length - head.length) * Math.LN10;
}

/** How many leading decimal digits of the rounded approximation agree with the exact integer. */
export function digitsCorrect(approximation: number, exact: number): number {
  const a = String(Math.round(approximation));
  const b = String(Math.round(exact));
  if (a.length !== b.length) return 0;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

// --- The error, scanned ------------------------------------------------------------

/** Equal columns of a logarithmic axis from `from` to `to`. */
export interface LogColumns {
  from: number;
  to: number;
  count: number;
}

export function columnOf(columns: LogColumns, x: number): number {
  const c = Math.floor((Math.log(x / columns.from) / Math.log(columns.to / columns.from)) * columns.count);
  return Math.max(0, Math.min(columns.count - 1, c));
}

/** The x at the left edge of column c (c may be fractional). */
export function columnStart(columns: LogColumns, c: number): number {
  return columns.from * Math.pow(columns.to / columns.from, c / columns.count);
}

/** The lowest and highest value a quantity takes within each column. */
export interface Envelope {
  min: Float64Array;
  max: Float64Array;
}

function makeEnvelope(count: number): Envelope {
  return { min: new Float64Array(count).fill(Infinity), max: new Float64Array(count).fill(-Infinity) };
}

function widen(envelope: Envelope, c: number, a: number, b: number) {
  if (a > b) {
    const t = a;
    a = b;
    b = t;
  }
  if (a < envelope.min[c]) envelope.min[c] = a;
  if (b > envelope.max[c]) envelope.max[c] = b;
}

/**
 * li(n) for consecutive integers without summing a series each time: the
 * trapezium rule for ∫ dt/ln t with its Euler–Maclaurin correction, re-anchored
 * on the series every 2¹⁶ steps so that rounding cannot accumulate.
 */
export interface LiStepper {
  n: number;
  value: number;
  /** ln n, kept because every caller wants it too. */
  log: number;
}

export function makeLiStepper(n: number): LiStepper {
  return { n, value: li(n), log: Math.log(n) };
}

export function stepLi(s: LiStepper): void {
  const n = s.n + 1;
  const l0 = s.log;
  const l1 = Math.log(n);
  if ((n & 0xffff) === 0) s.value = li(n);
  else {
    // ∫ f = (f₀ + f₁)/2 − (f′₁ − f′₀)/12, with f = 1/ln t and f′ = −1/(t ln² t).
    s.value += 0.5 * (1 / l0 + 1 / l1) + (1 / (n * l1 * l1) - 1 / ((n - 1) * l0 * l0)) / 12;
  }
  s.n = n;
  s.log = l1;
}

/** The extreme value of a normalised error and where it happened. */
interface ErrorRecord {
  value: number;
  at: number;
}

/**
 * The error in counting primes, for every x from `columns.from` to the end of
 * the table. Between integers π(x) − li(x) only falls, so its extremes are
 * at an integer n (the top of a step) and just below it (the bottom).
 */
export interface ErrorScan {
  columns: LogColumns;
  table: PrimeTable;
  /** The last integer accounted for. */
  n: number;
  to: number;
  done: boolean;
  stepper: LiStepper;
  pi: number;
  psi: number;
  /** Prime powers pᵏ with k ≥ 2, ascending, with their primes: the extra jumps of ψ. */
  powers: number[];
  powerPrimes: number[];
  nextPower: number;
  /** π(x) − li(x). */
  raw: Envelope;
  /** (π(x) − li(x))·ln x/√x. */
  normalised: Envelope;
  /** (ψ(x) − x)/√x. */
  psiNormalised: Envelope;
  /** Largest |π − li| so far, at the end of each column. */
  runningMax: Float64Array;
  /** The most extreme value of (π(x) − li(x))·ln x/√x. */
  record: ErrorRecord;
  /** The most extreme value of (ψ(x) − x)/√x. */
  psiRecord: ErrorRecord;
  /** The largest value of π(x) − li(x): negative means li(x) was never beaten. */
  highest: ErrorRecord;
}

function primePowers(limit: number): { powers: number[]; primes: number[] } {
  const pairs: [number, number][] = [];
  for (const p of primesUpTo(Math.floor(Math.sqrt(limit)))) {
    for (let q = p * p; q <= limit; q *= p) pairs.push([q, p]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return { powers: pairs.map((q) => q[0]), primes: pairs.map((q) => q[1]) };
}

export function makeErrorScan(table: PrimeTable, columns: LogColumns): ErrorScan {
  const from = Math.max(2, Math.floor(columns.from));
  const to = Math.min(table.limit, Math.floor(columns.to));
  const { powers, primes } = primePowers(to);
  let psi = 0;
  for (const p of primesUpTo(from)) for (let q = p; q <= from; q *= p) psi += Math.log(p);
  let nextPower = 0;
  while (nextPower < powers.length && powers[nextPower] <= from) nextPower++;
  return {
    columns,
    table,
    n: from,
    to,
    done: from >= to,
    stepper: makeLiStepper(from),
    pi: primesUpTo(from).length,
    psi,
    powers,
    powerPrimes: primes,
    nextPower,
    raw: makeEnvelope(columns.count),
    normalised: makeEnvelope(columns.count),
    psiNormalised: makeEnvelope(columns.count),
    runningMax: new Float64Array(columns.count),
    record: { value: 0, at: from },
    psiRecord: { value: 0, at: from },
    highest: { value: -Infinity, at: from },
  };
}

const SCAN_SLICE = 20_000;

/** Scan further, as far as the sieve has got, for about `budgetMs`. Returns true while there is more to do. */
export function advanceErrorScan(scan: ErrorScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { table, columns, stepper, powers, powerPrimes } = scan;
  const flags = table.flags;
  const scale = columns.count / Math.log(columns.to / columns.from);
  const logFrom = Math.log(columns.from);
  const last = columns.count - 1;
  const ceiling = Math.min(scan.to, table.sieved);
  let worst = 0;
  for (let c = 0; c < columns.count; c++) if (scan.runningMax[c] > worst) worst = scan.runningMax[c];
  let n = scan.n;
  let pi = scan.pi;
  let psi = scan.psi;
  while (n < ceiling) {
    const stop = Math.min(ceiling, n + SCAN_SLICE);
    while (n < stop) {
      n++;
      const before = pi;
      const psiBefore = psi;
      stepLi(stepper);
      const l = stepper.log;
      if (flags[n]) {
        pi++;
        psi += l;
      } else if (n === powers[scan.nextPower]) {
        psi += Math.log(powerPrimes[scan.nextPower]);
        scan.nextPower++;
      }
      const c = Math.max(0, Math.min(last, Math.floor((l - logFrom) * scale)));
      const top = pi - stepper.value;
      const bottom = before - stepper.value;
      const root = Math.sqrt(n);
      const norm = l / root;
      widen(scan.raw, c, bottom, top);
      widen(scan.normalised, c, bottom * norm, top * norm);
      widen(scan.psiNormalised, c, (psiBefore - n) / root, (psi - n) / root);
      if (-bottom > worst) worst = -bottom;
      if (top > worst) worst = top;
      scan.runningMax[c] = worst;
      if (top > scan.highest.value) scan.highest = { value: top, at: n };
      if (Math.abs(bottom * norm) > Math.abs(scan.record.value)) scan.record = { value: bottom * norm, at: n };
      if (Math.abs(top * norm) > Math.abs(scan.record.value)) scan.record = { value: top * norm, at: n };
      const psiTop = (psi - n) / root;
      const psiBottom = (psiBefore - n) / root;
      if (Math.abs(psiTop) > Math.abs(scan.psiRecord.value)) scan.psiRecord = { value: psiTop, at: n };
      if (Math.abs(psiBottom) > Math.abs(scan.psiRecord.value)) scan.psiRecord = { value: psiBottom, at: n };
    }
    if (now() - start >= budgetMs) break;
  }
  scan.n = n;
  scan.pi = pi;
  scan.psi = psi;
  if (n >= scan.to) {
    scan.done = true;
    return false;
  }
  return true;
}

/**
 * Cramér's random model of the primes (1936): 2 is "prime", and each n ≥ 3 is
 * "prime" independently with probability 1/ln n. Scanned the same way as the
 * real primes, with a fair coin beside it: heads minus tails after n flips.
 */
export interface RandomScan {
  columns: LogColumns;
  n: number;
  to: number;
  done: boolean;
  rng: Rng;
  stepper: LiStepper;
  count: number;
  weighted: number;
  coin: number;
  /** (random count up to x) − li(x). */
  raw: Envelope;
  /** The same, times ln x/√x. */
  normalised: Envelope;
  /** (Σ ln n over random "primes" up to x, minus x)/√x: the model's ψ. */
  psiNormalised: Envelope;
  runningMax: Float64Array;
  /** Largest |heads − n/2| so far, at the end of each column. */
  coinRunningMax: Float64Array;
  record: ErrorRecord;
}

export function makeRandomScan(seed: number, columns: LogColumns): RandomScan {
  const rng = makeRng(seed);
  const from = Math.max(2, Math.floor(columns.from));
  // Draw the model below the first column too, so that the counts start honestly.
  let count = 1;
  let weighted = Math.log(2);
  let coin = 0;
  for (let n = 3; n <= from; n++) {
    if (rng.uniform() < 1 / Math.log(n)) {
      count++;
      weighted += Math.log(n);
    }
  }
  for (let n = 1; n <= from; n++) coin += rng.uniform() < 0.5 ? 0.5 : -0.5;
  return {
    columns,
    n: from,
    to: Math.floor(columns.to),
    done: from >= Math.floor(columns.to),
    rng,
    stepper: makeLiStepper(from),
    count,
    weighted,
    coin,
    raw: makeEnvelope(columns.count),
    normalised: makeEnvelope(columns.count),
    psiNormalised: makeEnvelope(columns.count),
    runningMax: new Float64Array(columns.count),
    coinRunningMax: new Float64Array(columns.count),
    record: { value: 0, at: from },
  };
}

export function advanceRandomScan(scan: RandomScan, budgetMs = Infinity): boolean {
  if (scan.done) return false;
  const start = now();
  const { columns, stepper, rng } = scan;
  const scale = columns.count / Math.log(columns.to / columns.from);
  const logFrom = Math.log(columns.from);
  const last = columns.count - 1;
  let worst = 0;
  let coinWorst = 0;
  for (let c = 0; c < columns.count; c++) {
    if (scan.runningMax[c] > worst) worst = scan.runningMax[c];
    if (scan.coinRunningMax[c] > coinWorst) coinWorst = scan.coinRunningMax[c];
  }
  let n = scan.n;
  let count = scan.count;
  let weighted = scan.weighted;
  let coin = scan.coin;
  while (n < scan.to) {
    const stop = Math.min(scan.to, n + SCAN_SLICE);
    while (n < stop) {
      n++;
      const before = count;
      const weightedBefore = weighted;
      stepLi(stepper);
      const l = stepper.log;
      if (rng.uniform() * l < 1) {
        count++;
        weighted += l;
      }
      coin += rng.uniform() < 0.5 ? 0.5 : -0.5;
      const c = Math.max(0, Math.min(last, Math.floor((l - logFrom) * scale)));
      const top = count - stepper.value;
      const bottom = before - stepper.value;
      const root = Math.sqrt(n);
      const norm = l / root;
      widen(scan.raw, c, bottom, top);
      widen(scan.normalised, c, bottom * norm, top * norm);
      widen(scan.psiNormalised, c, (weightedBefore - n) / root, (weighted - n) / root);
      if (Math.abs(bottom) > worst) worst = Math.abs(bottom);
      if (Math.abs(top) > worst) worst = Math.abs(top);
      if (Math.abs(coin) > coinWorst) coinWorst = Math.abs(coin);
      scan.runningMax[c] = worst;
      scan.coinRunningMax[c] = coinWorst;
      if (Math.abs(top * norm) > Math.abs(scan.record.value)) scan.record = { value: top * norm, at: n };
      if (Math.abs(bottom * norm) > Math.abs(scan.record.value)) scan.record = { value: bottom * norm, at: n };
    }
    if (now() - start >= budgetMs) break;
  }
  scan.n = n;
  scan.count = count;
  scan.weighted = weighted;
  scan.coin = coin;
  if (n >= scan.to) {
    scan.done = true;
    return false;
  }
  return true;
}

/**
 * The vertical ranges the error chart uses for the real primes between 100
 * and 10⁷. A test checks that the scan stays inside them.
 */
export const NORMALISED_PI_RANGE: [number, number] = [-3, 1];
export const NORMALISED_PSI_RANGE: [number, number] = [-1.5, 1.5];
