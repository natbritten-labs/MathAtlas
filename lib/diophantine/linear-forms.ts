/**
 * Linear forms in logarithms: how close b₁·log α₁ + b₂·log α₂ can come to zero.
 *
 * Baker (1966–) proved that a non-zero Λ = b₁ log α₁ + … + bₙ log αₙ with algebraic αᵢ and integer
 * bᵢ satisfies |Λ| > B^(−C) with B = max|bᵢ| and C effectively computable. The bounds he gets on
 * the solutions of exponential equations are astronomically large, but a continued fraction (the
 * Baker–Davenport reduction) or lattice reduction then cuts them to a size a computer can search.
 * This file handles the case of 2 and 3: a·log 2 − b·log 3, the equation 3^b − 2^a = c, perfect
 * powers in the Fibonacci sequence, and the class numbers of imaginary quadratic fields.
 */
import { convergents, cfOfInterval, type Fraction } from './cf';
import { computeLog2, computeLog3, computePi, floorDiv, log10Ratio, pow10, ratioToNumber, TWO, ZERO, ONE, iroot, type Interval } from './real';
import { log10Big } from './approx';

const cache = new Map<number, { log2: Interval; log3: Interval; theta: Interval }>();

/** log 2, log 3 and θ = log 3 / log 2 to `digits` decimals. */
function logs23(digits: number) {
  let v = cache.get(digits);
  if (!v) {
    const log2 = computeLog2(digits + 10);
    const log3 = computeLog3(digits + 10);
    const scale = pow10(digits);
    // θ ∈ [log3.lo / log2.hi, log3.hi / log2.lo]
    const lo = (log3.lo * scale) / log2.hi;
    const hi = (log3.hi * scale) / log2.lo + ONE;
    v = { log2, log3, theta: { lo, hi, scale } };
    cache.set(digits, v);
  }
  return v;
}

export interface PowerPair {
  b: number;
  a: number;
  /** log₁₀ |a·log 2 − b·log 3|. */
  log10Lambda: number;
}

/** For each b ≤ B, the a nearest b·θ and how small a·log 2 − b·log 3 gets (B capped at 100 000). */
export function powerPairs(B: number): PowerPair[] {
  const n = Math.max(1, Math.min(100_000, Math.floor(Number.isFinite(B) ? B : 1)));
  const { log2, log3 } = logs23(60);
  const s = log2.scale;
  const l2 = (log2.lo + log2.hi) / TWO;
  const l3 = (log3.lo + log3.hi) / TWO;
  const out: PowerPair[] = [];
  for (let b = 1; b <= n; b++) {
    const bl3 = BigInt(b) * l3;
    const a = floorDiv(bl3 + l2 / TWO, l2);
    const lam = a * l2 - bl3;
    const v = Math.abs(ratioToNumber(lam, s));
    out.push({ b, a: Number(a), log10Lambda: v === 0 ? -60 : Math.log10(v) });
  }
  return out;
}

/** Every solution of 3^b − 2^a = c with 0 ≤ a ≤ A (A capped at 2000), exactly. */
export function searchThreeTwo(c: number, A: number): [number, number][] {
  const n = Math.max(0, Math.min(2000, Math.floor(Number.isFinite(A) ? A : 0)));
  const C = BigInt(c);
  const out: [number, number][] = [];
  let p3 = ONE;
  let b = 0;
  for (let a = 0; a <= n; a++) {
    const target = (ONE << BigInt(a)) + C;
    while (p3 < target) {
      p3 *= BigInt(3);
      b++;
    }
    if (p3 === target) out.push([a, b]);
  }
  return out;
}

export interface ReductionStep {
  /** The bound on a before this step (log₁₀). */
  log10Before: number;
  /** The convergent pₖ/qₖ of θ used, with q_(k+1) above the bound on b. */
  convergent: Fraction;
  log10qNext: number;
  /** The new bound on a. */
  after: number;
}

/**
 * The Baker–Davenport reduction for 3^b − 2^a = c with |c| small and a large.
 * From 3^b = 2^a + c: |b·θ − a| < 2|c| / (2^a·log 2) once 2^a ≥ 2|c|, with θ = log 3 / log 2.
 * For every b < q_(k+1), |b·θ − a| ≥ |qₖθ − pₖ| (best approximation), so if b is below the
 * current bound, 2^a < 2|c| / (log 2 · |qₖθ − pₖ|): a bound on a of about log₂ qₖ.
 * Starting from a bound 10^log10Bound (the size Baker’s theorem gives), repeat until it stops falling.
 */
export function bakerDavenport(c: number, log10Bound: number): ReductionStep[] {
  const L0 = Math.max(3, Math.min(400, Number.isFinite(log10Bound) ? log10Bound : 30));
  const digits = Math.ceil(2 * L0 + 60);
  const { theta } = logs23(digits);
  const terms = cfOfInterval(theta);
  const conv = convergents(terms);
  const steps: ReductionStep[] = [];
  let L = L0;
  const ac = Math.max(1, Math.abs(c));
  for (let iter = 0; iter < 6; iter++) {
    // b ≤ a·log2/log3 < a, so a bound on a bounds b too.
    const k = conv.findIndex((f, i) => i + 1 < conv.length && log10Big(conv[i + 1].q) > L);
    if (k < 0) break;
    const f = conv[k];
    const mid = theta.lo + theta.hi;
    // |qₖθ − pₖ| can be far below the smallest double, so work with its logarithm.
    const num = f.q * mid - TWO * f.p * theta.scale;
    const log10Dist = log10Ratio(num < ZERO ? -num : num, TWO * theta.scale);
    const after = Math.ceil(Math.log2((2 * ac) / Math.LN2) - log10Dist / Math.log10(2));
    steps.push({ log10Before: L, convergent: f, log10qNext: log10Big(conv[k + 1].q), after });
    const nextL = Math.log10(Math.max(after, 2));
    if (nextL >= L - 1e-9) break;
    L = nextL;
  }
  return steps;
}

export const MAX_FIB_INDEX = 1500;

/** F₀, F₁, …, F_N in BigInt. */
function fibonacci(N: number): bigint[] {
  const n = Math.max(1, Math.min(MAX_FIB_INDEX, Math.floor(Number.isFinite(N) ? N : 1)));
  const out = [ZERO, ONE];
  for (let i = 2; i <= n; i++) out.push(out[i - 1] + out[i - 2]);
  return out;
}

function primesUpTo(n: number): number[] {
  const sieve = new Uint8Array(n + 1);
  const out: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (sieve[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) sieve[j] = 1;
  }
  return out;
}

/** b^e mod m for m < 2²⁶, so every product stays exact in a double. */
function modPowNum(b: number, e: number, m: number): number {
  let r = 1;
  b %= m;
  while (e > 0) {
    if (e & 1) r = (r * b) % m;
    b = (b * b) % m;
    e = Math.floor(e / 2);
  }
  return r;
}

export interface FibPowerSieve {
  /** [n, base, k] for each perfect power F_n = base^k with n ≥ 3, plus F₁ = F₂ = 1 (k = 0). */
  powers: [number, bigint, number][];
  /** For each prime exponent k tried: how many n ≥ 3 survived the residue tests, and the primes used. */
  byExponent: { k: number; survivors: number; moduli: number[] }[];
  /** How many exact integer roots were taken. */
  exactChecks: number;
}

/**
 * The Fibonacci numbers F_n, n ≤ N, that are perfect powers (n ≥ 1; F₁ = F₂ = 1 count as 1 = 1^k).
 * Each candidate exponent k (a prime) is first filtered by a power-residue test modulo several
 * primes p ≡ 1 (mod k), with F_n mod p computed by the recurrence, and only survivors get an exact
 * integer k-th root. Returns the powers and how much the residue tests cut away.
 */
export function fibonacciPowerSieve(N: number): FibPowerSieve {
  const fib = fibonacci(N);
  const n = fib.length - 1;
  const maxK = Math.max(2, fib[n].toString(2).length);
  const ks = primesUpTo(maxK);
  const isPower = new Map<number, [bigint, number]>();
  const byExponent: FibPowerSieve['byExponent'] = [];
  let exactChecks = 0;
  for (const k of ks) {
    const mods: number[] = [];
    for (let p = 2 * k + 1; mods.length < 8 && p < 5_000_000; p += 2 * k) if (isPrimeSmall(p)) mods.push(p);
    const alive = new Uint8Array(n + 1).fill(1);
    for (const p of mods) {
      let a = 0;
      let b = 1;
      const e = (p - 1) / k;
      for (let i = 0; i <= n; i++) {
        if (alive[i] && a !== 0 && modPowNum(a, e, p) !== 1) alive[i] = 0;
        [a, b] = [b, (a + b) % p];
      }
    }
    let survivors = 0;
    for (let i = 3; i <= n; i++) {
      if (!alive[i]) continue;
      survivors++;
      if (isPower.has(i)) continue;
      exactChecks++;
      const r = iroot(fib[i], k);
      if (r ** BigInt(k) === fib[i]) isPower.set(i, [r, k]);
    }
    byExponent.push({ k, survivors, moduli: mods });
  }
  const powers: [number, bigint, number][] = n >= 2 ? [[1, ONE, 0], [2, ONE, 0]] : [[1, ONE, 0]];
  for (const [i, [r, k]] of [...isPower.entries()].sort((x, y) => x[0] - y[0])) powers.push([i, r, k]);
  return { powers, byExponent, exactChecks };
}

/** The perfect powers among F₁ … F_N, as [n, base, k] triples (see fibonacciPowerSieve). */
export function fibonacciPowers(N: number): [number, bigint, number][] {
  return fibonacciPowerSieve(N).powers;
}

function isPrimeSmall(p: number): boolean {
  if (p < 2) return false;
  for (let d = 2; d * d <= p; d++) if (p % d === 0) return false;
  return true;
}

/** Whether D (negative, ≡ 0 or 1 mod 4) is a fundamental discriminant. */
export function isFundamental(D: number): boolean {
  if (D >= 0) return false;
  const squarefree = (n: number) => {
    for (let p = 2; p * p <= n; p++) if (n % (p * p) === 0) return false;
    return true;
  };
  const n = -D;
  if (D % 4 === -3 || D % 4 === 1) return squarefree(n);
  if (n % 4 !== 0) return false;
  const m = n / 4;
  return (m % 4 === 1 || m % 4 === 2) && squarefree(m);
}

/** h(D): the number of reduced primitive forms ax² + bxy + cy² of discriminant D < 0. */
export function classNumber(D: number): number {
  let h = 0;
  const n = -D;
  for (let a = 1; 3 * a * a <= n; a++) {
    for (let b = -a + 1; b <= a; b++) {
      const num = b * b - D;
      if (num % (4 * a) !== 0) continue;
      const c = num / (4 * a);
      if (c < a) continue;
      if (b < 0 && a === c) continue;
      if (gcd3(a, Math.abs(b), c) !== 1) continue;
      h++;
    }
  }
  return h;
}

function gcd3(a: number, b: number, c: number): number {
  const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
  return g(g(a, b), c);
}

export const MAX_CLASS_LIMIT = 50_000;

/**
 * [D, h(D)] for every fundamental discriminant −limit ≤ D < 0 (limit clamped to [3, MAX_CLASS_LIMIT]).
 * With `from`, only |D| ≥ from, so a caller can extend a list it already has instead of starting again.
 */
export function classNumbers(limit: number, from = 3): [number, number][] {
  const n = Math.max(3, Math.min(MAX_CLASS_LIMIT, Math.floor(Number.isFinite(limit) ? limit : 3)));
  const start = Math.max(3, Math.floor(Number.isFinite(from) ? from : 3));
  const out: [number, number][] = [];
  for (let k = start; k <= n; k++) if (isFundamental(-k)) out.push([-k, classNumber(-k)]);
  return out;
}

/** Fundamental discriminants −|D| ≥ −limit with class number 1 (limit capped at 200 000). */
export function classNumberOne(limit: number): number[] {
  const n = Math.max(3, Math.min(200_000, Math.floor(Number.isFinite(limit) ? limit : 3)));
  const out: number[] = [];
  for (let k = 3; k <= n; k++) {
    const D = -k;
    if (isFundamental(D) && classNumber(D) === 1) out.push(D);
  }
  return out;
}

/** e^(π√d) to `digits` decimals after the point, as a string. */
export function expPiSqrt(d: number, digits = 30): string {
  const work = digits + 60;
  const pi = computePi(work);
  const s = pow10(work);
  const root = iroot(BigInt(d) * s * s, 2);
  const x = (((pi.lo + pi.hi) / TWO) * root) / s; // π√d · 10^work
  // exp by halving 2^20 times, a Taylor series, and squaring back.
  const K = 20;
  const y = x >> BigInt(K);
  let term = s;
  let sum = s;
  for (let k = 1; term !== ZERO; k++) {
    term = (term * y) / (s * BigInt(k));
    sum += term;
  }
  for (let i = 0; i < K; i++) sum = (sum * sum) / s;
  const str = sum.toString();
  const intLen = str.length - work;
  return `${str.slice(0, intLen)}.${str.slice(intLen, intLen + digits)}`;
}
