/**
 * Euclid's argument that there is always another prime, run on numbers: multiply a finite list of
 * primes, add one, and factor the result. Every prime factor is new, because the number leaves
 * remainder 1 on division by each prime in the list.
 *
 * Factoring is done by trial division and then Pollard's rho method, in resumable chunks so a
 * page can run it between frames, with a cap on the total work.
 */

/** The primes below `limit`, by the sieve of Eratosthenes. */
export function primesBelow(limit: number): number[] {
  const sieve = new Uint8Array(Math.max(0, limit));
  const out: number[] = [];
  for (let i = 2; i < limit; i++) {
    if (sieve[i]) continue;
    out.push(i);
    for (let j = i * i; j < limit; j += i) sieve[j] = 1;
  }
  return out;
}

function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  let result = BigInt(1);
  base %= m;
  while (exp > BigInt(0)) {
    if (exp & BigInt(1)) result = (result * base) % m;
    base = (base * base) % m;
    exp >>= BigInt(1);
  }
  return result;
}

const gcd = (a: bigint, b: bigint): bigint => {
  while (b) [a, b] = [b, a % b];
  return a < BigInt(0) ? -a : a;
};

const MR_BASES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41].map(BigInt);

/**
 * Below this bound the Miller–Rabin test with the 13 prime bases up to 41 is a proof of primality
 * (Sorenson and Webster, "Strong pseudoprimes to twelve prime bases", Math. Comp. 86 (2017)).
 * Above it a pass means "probable prime".
 */
export const MR_PROVEN_BELOW = BigInt('3317044064679887385961981');

/** Miller–Rabin with fixed bases: proven below MR_PROVEN_BELOW, probable above. */
export function isProbablePrime(n: bigint): boolean {
  if (n < BigInt(2)) return false;
  for (const p of MR_BASES) {
    if (n === p) return true;
    if (n % p === BigInt(0)) return false;
  }
  let d = n - BigInt(1);
  let s = 0;
  while ((d & BigInt(1)) === BigInt(0)) {
    d >>= BigInt(1);
    s++;
  }
  outer: for (const a of MR_BASES) {
    let x = modPow(a, d, n);
    if (x === BigInt(1) || x === n - BigInt(1)) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - BigInt(1)) continue outer;
    }
    return false;
  }
  return true;
}

/** Product of a list of primes, plus one. */
export function euclidNumber(primes: readonly number[]): bigint {
  return primes.reduce((acc, p) => acc * BigInt(p), BigInt(1)) + BigInt(1);
}

/* ------------------------------ resumable factoriser ------------------------------ */

/** Trial division runs through the primes below this before Pollard's rho takes over. */
const TRIAL_LIMIT = 2_000_000;
let trialPrimes: number[] | null = null;
const TRIAL_PRIMES = () => (trialPrimes ??= primesBelow(TRIAL_LIMIT));
const GCD_BATCH = 64;

interface RhoState {
  n: bigint;
  c: bigint;
  x: bigint;
  y: bigint;
  q: bigint;
  saveX: bigint;
  saveY: bigint;
  since: number;
}

export interface FactorState {
  n: bigint;
  /** Prime factors found so far, with multiplicity, in the order found. */
  primes: bigint[];
  /** Factors that are still composite and waiting to be split. */
  pending: bigint[];
  /** Index into the trial-division primes. */
  trialIndex: number;
  /** Trial division stops at the primes below this. */
  trialLimit: number;
  /** Stop as soon as the smallest prime factor is certain. */
  smallestOnly: boolean;
  /** What trial division has left to factor. */
  rest: bigint;
  rho: RhoState | null;
  /** Work done so far, in steps (one trial division or one rho iteration each). */
  work: number;
  cap: number;
  status: 'running' | 'done' | 'capped';
  /** The smallest prime factor, once it is certain. */
  smallest: bigint | null;
}

export interface FactorOptions {
  /** Most steps of work before giving up (default three million). */
  cap?: number;
  /** Trial-divide by the primes below this first (default 100,000; at most 2,000,000). */
  trialLimit?: number;
  /** Stop once the smallest prime factor is certain, without factoring the rest. */
  smallestOnly?: boolean;
}

export function startFactoring(n: bigint, { cap = 3_000_000, trialLimit = 100_000, smallestOnly = false }: FactorOptions = {}): FactorState {
  if (n < BigInt(2)) throw new RangeError('Only integers ≥ 2 can be factored.');
  return {
    n,
    primes: [],
    pending: [],
    trialIndex: 0,
    trialLimit: Math.min(trialLimit, TRIAL_LIMIT),
    smallestOnly,
    rest: n,
    rho: null,
    work: 0,
    cap,
    status: 'running',
    smallest: null,
  };
}

const newRho = (n: bigint, c: bigint): RhoState => ({ n, c, x: BigInt(2), y: BigInt(2), q: BigInt(1), saveX: BigInt(2), saveY: BigInt(2), since: 0 });

/** Run rho for up to `budget` iterations; returns a proper factor, or null if none yet. */
function runRho(rho: RhoState, budget: number): { factor: bigint | null; used: number } {
  const { n } = rho;
  const f = (v: bigint) => (v * v + rho.c) % n;
  let used = 0;
  while (used < budget) {
    if (rho.since === 0) {
      rho.saveX = rho.x;
      rho.saveY = rho.y;
    }
    rho.x = f(rho.x);
    rho.y = f(f(rho.y));
    const diff = rho.x > rho.y ? rho.x - rho.y : rho.y - rho.x;
    rho.q = (rho.q * diff) % n;
    rho.since++;
    used++;
    if (rho.since < GCD_BATCH) continue;
    rho.since = 0;
    const g = gcd(rho.q, n);
    if (g === BigInt(1)) continue;
    if (g !== n) return { factor: g, used };
    // The batch overshot: replay it one step at a time.
    let x = rho.saveX;
    let y = rho.saveY;
    for (let i = 0; i < GCD_BATCH; i++) {
      x = f(x);
      y = f(f(y));
      const h = gcd(x > y ? x - y : y - x, n);
      if (h !== BigInt(1) && h !== n) return { factor: h, used: used + i };
      if (h === n) break;
    }
    // This polynomial cycled without splitting n; try the next constant.
    Object.assign(rho, newRho(n, rho.c + BigInt(1)));
  }
  return { factor: null, used };
}

const minBig = (xs: bigint[]) => xs.reduce((a, b) => (b < a ? b : a));

/** Do up to `budget` more steps of work. Pure: returns a new state. */
export function continueFactoring(state: FactorState, budget: number): FactorState {
  if (state.status !== 'running') return state;
  const s: FactorState = { ...state, primes: [...state.primes], pending: [...state.pending], rho: state.rho ? { ...state.rho } : null };
  let left = Math.max(1, Math.floor(budget));

  // Phase 1: trial division by the primes below the trial limit, smallest first. The first prime
  // found this way is certainly the smallest prime factor.
  const trial = TRIAL_PRIMES();
  const inTrial = (i: number) => i < trial.length && trial[i] < s.trialLimit;
  while (s.rest > BigInt(1) && inTrial(s.trialIndex) && left > 0) {
    const p = BigInt(trial[s.trialIndex]);
    if (p * p > s.rest) break;
    if (s.rest % p === BigInt(0)) {
      s.rest /= p;
      s.primes.push(p);
      if (s.smallest === null) s.smallest = p;
      if (s.smallestOnly) {
        s.status = 'done';
        return s;
      }
    } else s.trialIndex++;
    left--;
    s.work++;
  }
  if (s.rest > BigInt(1) && inTrial(s.trialIndex) && BigInt(trial[s.trialIndex]) ** BigInt(2) <= s.rest) {
    if (s.work >= s.cap) s.status = 'capped';
    return s;
  }
  if (s.rest > BigInt(1)) {
    s.pending.push(s.rest);
    s.rest = BigInt(1);
  }

  // Phase 2: whatever is left has no prime factor below TRIAL_LIMIT.
  while (s.pending.length && left > 0) {
    // Work on the smallest composite first: it is the cheapest to split.
    s.pending.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
    const m = s.pending[s.pending.length - 1];
    if (isProbablePrime(m)) {
      s.pending.pop();
      s.primes.push(m);
      s.rho = null;
      continue;
    }
    if (!s.rho || s.rho.n !== m) s.rho = newRho(m, BigInt(1));
    const { factor, used } = runRho(s.rho, Math.min(left, s.cap - s.work));
    left -= used;
    s.work += used;
    if (factor) {
      s.pending.pop();
      s.pending.push(factor, m / factor);
      s.rho = null;
    }
    if (s.work >= s.cap) break;
  }
  return finish(s);
}

function finish(s: FactorState): FactorState {
  const trialDone = s.rest === BigInt(1);
  if (trialDone && s.pending.length === 0) {
    s.status = 'done';
    s.rho = null;
    s.smallest = s.primes.length ? minBig(s.primes) : null;
  } else if (trialDone && s.work >= s.cap) {
    s.status = 'capped';
  }
  return s;
}

/** Factor completely (or to the cap) in one go. For tests and small inputs. */
export function factorFully(n: bigint, options?: FactorOptions): FactorState {
  let s = startFactoring(n, options);
  while (s.status === 'running') s = continueFactoring(s, 1_000_000);
  return s;
}

/** The prime factors in increasing order, each with its exponent. */
export function groupFactors(primes: readonly bigint[]): { p: bigint; e: number }[] {
  const sorted = [...primes].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const out: { p: bigint; e: number }[] = [];
  for (const p of sorted) {
    const last = out[out.length - 1];
    if (last && last.p === p) last.e++;
    else out.push({ p, e: 1 });
  }
  return out;
}

/**
 * The Euclid–Mullin sequence, OEIS A000945: a(1) = 2, and a(n + 1) is the smallest prime factor of
 * a(1)·a(2)·…·a(n) + 1. A. A. Mullin, "Research problem 8: Recursive function theory",
 * Bull. Amer. Math. Soc. 69 (1963), 737. Terms from https://oeis.org/A000945 (data section,
 * retrieved 2026-12-13; OEIS content is CC BY-SA 4.0). The OEIS b-file lists 51 known terms;
 * a(52) needs the factorisation of a 335-digit number, which nobody has found.
 */
export const EUCLID_MULLIN_KNOWN: readonly bigint[] = [
  '2', '3', '7', '43', '13', '53', '5', '6221671', '38709183810571', '139', '2801', '11', '17', '5471', '52662739', '23003', '30693651606209', '37',
  '1741', '1313797957', '887', '71', '7127', '109', '23', '97', '159227', '643679794963466223081509857', '103', '1079990819', '9539', '3143065813',
  '29', '3847', '89', '19', '577', '223', '139703', '457', '9649', '61', '4357',
].map(BigInt);

/** How many terms the OEIS b-file gives (it extends the data section's 43). */
export const EUCLID_MULLIN_TERMS_KNOWN = 51;
