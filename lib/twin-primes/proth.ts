/**
 * Primality tests for numbers of the form k·2ⁿ ± 1, the shape of most record twin primes.
 *
 * Proth's theorem (1878): if N = k·2ⁿ + 1 with k odd and k < 2ⁿ, and a^((N−1)/2) ≡ −1 (mod N) for
 * some a, then N is prime. If a is a quadratic non-residue mod N (Jacobi symbol −1) the converse
 * holds too, so one exponentiation decides.
 *
 * Lucas–Lehmer–Riesel (Riesel, 1969): for N = k·2ⁿ − 1 with k odd and k < 2ⁿ, set u₀ = V_k(P, 1) mod N
 * for a P with Jacobi symbols (P − 2 | N) = 1 and (P + 2 | N) = −1 (Rödseth, 1994), and
 * u_{i+1} = u_i² − 2. Then N is prime exactly when u_{n−2} ≡ 0. With k = 1 this is the Lucas–Lehmer
 * test for Mersenne numbers (u₀ = 4).
 *
 * Both tests do about n squarings of n-bit numbers, so they can run a few hundred steps per frame.
 */
import { modPow } from '@/lib/abc/bigint';
import { primesUpTo } from '@/lib/abc/factor';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

/** The Jacobi symbol (a | n) for odd n > 0. */
export function jacobi(aIn: bigint, nIn: bigint): number {
  let a = ((aIn % nIn) + nIn) % nIn;
  let n = nIn;
  let result = 1;
  const THREE = BigInt(3);
  const FOUR = BigInt(4);
  const FIVE = BigInt(5);
  const EIGHT = BigInt(8);
  while (a !== ZERO) {
    while (a % TWO === ZERO) {
      a /= TWO;
      const r = n % EIGHT;
      if (r === THREE || r === FIVE) result = -result;
    }
    [a, n] = [n, a];
    if (a % FOUR === THREE && n % FOUR === THREE) result = -result;
    a %= n;
  }
  return n === ONE ? result : 0;
}

export interface FormNumber {
  k: bigint;
  n: number;
  sign: 1 | -1;
}

export function formValue(f: FormNumber): bigint {
  return f.k * (ONE << BigInt(f.n)) + (f.sign === 1 ? ONE : -ONE);
}

/** Whether the classical test applies: k odd, k < 2ⁿ, n ≥ 2. */
export function testApplies(f: FormNumber): boolean {
  return f.n >= 2 && f.k > ZERO && f.k % TWO === ONE && f.k < ONE << BigInt(f.n);
}

type TestKind = 'proth' | 'llr';

export interface PrimalityRun {
  form: FormNumber;
  N: bigint;
  kind: TestKind;
  /** Squarings still to do. */
  remaining: number;
  total: number;
  /** Current residue. */
  value: bigint;
  /** Proth: the base a. LLR: the Lucas parameter P. */
  parameter: number;
  done: boolean;
  prime: boolean | null;
  /** Small factor found while choosing the parameter, if any. */
  factor?: bigint;
}

/** V_k(P, 1) mod N, by the doubling formulas V_{2m} = V_m² − 2, V_{2m+1} = V_m V_{m+1} − P. */
export function lucasV(k: bigint, P: bigint, N: bigint): bigint {
  let v0 = TWO % N; // V_m
  let v1 = ((P % N) + N) % N; // V_{m+1}
  const bits = k.toString(2);
  for (const b of bits) {
    if (b === '1') {
      v0 = (((v0 * v1 - P) % N) + N) % N;
      v1 = (((v1 * v1 - TWO) % N) + N) % N;
    } else {
      v1 = (((v0 * v1 - P) % N) + N) % N;
      v0 = (((v0 * v0 - TWO) % N) + N) % N;
    }
  }
  return v0;
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== ZERO) [a, b] = [b, a % b];
  return a < ZERO ? -a : a;
}

/** Set up a Proth or LLR test. The number must satisfy testApplies. */
export function startTest(form: FormNumber): PrimalityRun {
  const N = formValue(form);
  const kind: TestKind = form.sign === 1 ? 'proth' : 'llr';
  const base: PrimalityRun = { form, N, kind, remaining: 0, total: 0, value: ZERO, parameter: 0, done: false, prime: null };
  if (N < BigInt(8)) {
    // Tiny cases: decide directly.
    const small = Number(N);
    return { ...base, done: true, prime: [2, 3, 5, 7].includes(small) };
  }
  if (kind === 'proth') {
    for (let a = 3; a < 1000; a++) {
      const j = jacobi(BigInt(a), N);
      if (j === 0) {
        const g = gcd(BigInt(a), N);
        return { ...base, done: true, prime: g === N, factor: g === N ? undefined : g, parameter: a };
      }
      if (j === -1) {
        // Compute a^((N−1)/2) as a^k squared n − 1 times.
        return { ...base, parameter: a, value: modPow(BigInt(a), form.k, N), remaining: form.n - 1, total: form.n - 1 };
      }
    }
    return { ...base, done: true, prime: null };
  }
  // LLR: choose P by Rödseth's rule.
  for (let P = 3; P < 1000; P++) {
    const jm = jacobi(BigInt(P - 2), N);
    const jp = jacobi(BigInt(P + 2), N);
    if (jm === 0 || jp === 0) {
      const g = gcd(BigInt(jm === 0 ? P - 2 : P + 2), N);
      if (g !== ONE && g !== N) return { ...base, done: true, prime: false, factor: g, parameter: P };
      continue;
    }
    if (jm === 1 && jp === -1) {
      const u0 = lucasV(form.k, BigInt(P), N);
      return { ...base, parameter: P, value: u0, remaining: form.n - 2, total: form.n - 2 };
    }
  }
  return { ...base, done: true, prime: null };
}

/** Do up to `steps` squarings. */
export function stepTest(run: PrimalityRun, steps: number): PrimalityRun {
  if (run.done) return run;
  let { value, remaining } = run;
  const { N } = run;
  const todo = Math.min(remaining, Math.max(1, Math.floor(steps)));
  for (let i = 0; i < todo; i++) {
    value = run.kind === 'proth' ? (value * value) % N : (value * value - TWO + N) % N;
  }
  remaining -= todo;
  if (remaining > 0) return { ...run, value, remaining };
  const prime = run.kind === 'proth' ? value === N - ONE : value === ZERO;
  return { ...run, value, remaining: 0, done: true, prime };
}

/** Run the test to completion. */
export function runTest(form: FormNumber): PrimalityRun {
  let r = startTest(form);
  while (!r.done) r = stepTest(r, 1 << 20);
  return r;
}

const SIEVE_PRIMES = primesUpTo(50_000).filter((p) => p > 2);

/** Smallest odd prime ≤ 50,000 dividing k·2ⁿ − 1 or k·2ⁿ + 1, or 0 if none (or if it is the number itself). */
export function smallFactorOfPair(k: bigint, n: number): number {
  const N = k * (ONE << BigInt(n));
  for (const p of SIEVE_PRIMES) {
    const P = BigInt(p);
    const r = N % P;
    if ((r === ONE && N - ONE !== P) || (r === P - ONE && N + ONE !== P)) return p;
  }
  return 0;
}

export interface TwinSearch {
  n: number;
  /** Next odd k to try. */
  k: number;
  kMax: number;
  tried: number;
  sievedOut: number;
  tested: number;
  /** k values giving twin primes k·2ⁿ ± 1. */
  found: number[];
  done: boolean;
}

/** The search the demo runs on arrival: chosen so that it finds a pair (k = 345) within a second. */
export const TWIN_SEARCH_DEFAULT = { n: 150, kMax: 20_000 } as const;

export function createTwinSearch(n: number, kMax: number): TwinSearch {
  const nn = Math.max(2, Math.min(4000, Math.floor(n)));
  return { n: nn, k: 1, kMax: Math.max(1, Math.floor(kMax)), tried: 0, sievedOut: 0, tested: 0, found: [], done: false };
}

/** Try odd k in order: sieve both members by small primes, then test the survivors. */
export function runTwinSearchFor(s: TwinSearch, budgetMs: number): boolean {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const t0 = now();
  while (!s.done && now() - t0 < budgetMs) {
    if (s.k > s.kMax || BigInt(s.k) >= ONE << BigInt(s.n)) {
      s.done = true;
      break;
    }
    const k = BigInt(s.k);
    s.tried++;
    if (smallFactorOfPair(k, s.n)) s.sievedOut++;
    else {
      s.tested++;
      const minus = runTest({ k, n: s.n, sign: -1 });
      if (minus.prime) {
        const plus = runTest({ k, n: s.n, sign: 1 });
        if (plus.prime) s.found.push(s.k);
      }
    }
    s.k += 2;
  }
  return !s.done;
}
