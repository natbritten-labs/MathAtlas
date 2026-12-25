/**
 * Exact arithmetic with integers of any size. Doubles stop being exact at 2^53, so everything that
 * tests, factors or solves with numbers the reader types goes through here.
 */

export const big = (n: number | bigint | string): bigint => BigInt(n);
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

export const absB = (a: bigint): bigint => (a < ZERO ? -a : a);
/** The remainder in 0..m−1, also for negative a. */
export const modB = (a: bigint, m: bigint): bigint => ((a % m) + m) % m;

export function gcdB(a: bigint, b: bigint): bigint {
  [a, b] = [absB(a), absB(b)];
  while (b) [a, b] = [b, a % b];
  return a;
}

/** x, y and g with ax + by = g = gcd(a, b). */
export function egcdB(a: bigint, b: bigint): { g: bigint; x: bigint; y: bigint } {
  let [r0, r1, x0, x1, y0, y1] = [a, b, ONE, ZERO, ZERO, ONE];
  while (r1) {
    const k = r0 / r1;
    [r0, r1, x0, x1, y0, y1] = [r1, r0 - k * r1, x1, x0 - k * x1, y1, y0 - k * y1];
  }
  return r0 < ZERO ? { g: -r0, x: -x0, y: -y0 } : { g: r0, x: x0, y: y0 };
}

/** The inverse of a modulo m, or null when they share a factor. */
export function inverseB(a: bigint, m: bigint): bigint | null {
  const { g, x } = egcdB(modB(a, m), m);
  return g === ONE ? modB(x, m) : null;
}

export function powModB(base: bigint, exponent: bigint, m: bigint): bigint {
  if (m === ONE) return ZERO;
  let result = ONE;
  let b = modB(base, m);
  for (let e = exponent; e > ZERO; e >>= ONE) {
    if (e & ONE) result = (result * b) % m;
    b = (b * b) % m;
  }
  return result;
}

/** The whole part of √n. */
export function isqrtB(n: bigint): bigint {
  if (n < ZERO) throw new RangeError('square root of a negative number');
  if (n < TWO) return n;
  let x = ONE << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> ONE;
    if (y >= x) return x;
    x = y;
  }
}

export const isSquareB = (n: bigint): boolean => n >= ZERO && isqrtB(n) ** TWO === n;

/** What a reader typed, read as a whole number: digits with optional spaces, commas, or a power such as 2^61-1. */
export function parseBig(text: string, maxDigits = 60): { value: bigint } | { error: string } {
  const s = text.replace(/[\s,_]/g, '').replace(/[−–]/g, '-').replace(/\*\*/g, '^');
  if (!s) return { error: 'type a whole number' };
  const m = /^(\d+)(?:\^(\d+))?(?:([+-])(\d+))?$/.exec(s);
  if (!m) return { error: 'use digits only, or a form such as 2^61 - 1' };
  const [, b, e, sign, c] = m;
  const digits = e ? Number(e) * Math.log10(Math.max(1, Number(b))) : b.length;
  if (!(digits <= maxDigits) || (c && c.length > maxDigits)) return { error: `keep it to ${maxDigits} digits` };
  let value = BigInt(b);
  if (e) value **= BigInt(e);
  if (c) value += sign === '+' ? BigInt(c) : -BigInt(c);
  if (value < ZERO) return { error: 'use a positive number' };
  return { value };
}

/** 1234567 as "1,234,567"; very long numbers as their first and last digits and their length. */
export function showBig(n: bigint, longest = 40): string {
  const s = absB(n).toString();
  const sign = n < ZERO ? '−' : '';
  if (s.length <= longest) return sign + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${s.slice(0, 12)}…${s.slice(-12)} (${s.length.toLocaleString('en-US')} digits)`;
}

/* ------------------------------------------------------------- Primality */

/** One Miller–Rabin round: the powers a^d, a^2d, a^4d… of a modulo n, and whether they expose n as composite. */
export interface MillerRound {
  base: bigint;
  /** a^d, then its repeated squares, stopping where the verdict is clear. */
  chain: bigint[];
  composite: boolean;
  /** Set when a square root of 1 other than ±1 turned up: gcd(root − 1, n) then splits n. */
  strangeRoot: bigint | null;
}

export function splitEven(n: bigint): { d: bigint; s: number } {
  let d = n - ONE;
  let s = 0;
  while (d > ZERO && !(d & ONE)) {
    d >>= ONE;
    s++;
  }
  return { d, s };
}

export function millerRound(n: bigint, base: bigint): MillerRound {
  const { d, s } = splitEven(n);
  const a = modB(base, n);
  let x = powModB(a, d, n);
  const chain = [x];
  if (x === ONE || x === n - ONE || x === ZERO) return { base, chain, composite: x === ZERO, strangeRoot: null };
  for (let i = 1; i < s; i++) {
    const y = (x * x) % n;
    chain.push(y);
    if (y === n - ONE) return { base, chain, composite: false, strangeRoot: null };
    if (y === ONE) return { base, chain, composite: true, strangeRoot: x };
    x = y;
  }
  const last = (x * x) % n;
  if (s > 0) chain.push(last);
  return { base, chain, composite: true, strangeRoot: last === ONE ? x : null };
}

export const FIRST_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41] as const;
/**
 * Below this number the bases 2 to 41 never fail (Sorenson and Webster, Strong pseudoprimes to twelve
 * prime bases, Mathematics of Computation 86, 2017).
 */
export const PROVEN_LIMIT = BigInt('3317044064679887385961981');

/** Whether n is prime. Certain below PROVEN_LIMIT; above it, "true" means it passed thirteen bases. */
export function isPrimeB(n: bigint): boolean {
  if (n < TWO) return false;
  for (const p of FIRST_PRIMES) {
    const q = BigInt(p);
    if (n === q) return true;
    if (n % q === ZERO) return false;
  }
  return FIRST_PRIMES.every((p) => !millerRound(n, BigInt(p)).composite);
}

/* ------------------------------------------------------------- Factoring */

/** One factor of a composite n by Brent's form of Pollard's rho, or null when the budget runs out. */
function rhoFactor(n: bigint, budget: { steps: number }): bigint | null {
  if (!(n & ONE)) return TWO;
  for (let c = ONE; c < BigInt(40); c += ONE) {
    let [y, r, q, g, x, ys] = [TWO, 1, ONE, ONE, ZERO, ZERO];
    do {
      x = y;
      for (let i = 0; i < r; i++) y = (y * y + c) % n;
      for (let k = 0; k < r && g === ONE; k += 64) {
        ys = y;
        for (let i = 0; i < Math.min(64, r - k); i++) {
          y = (y * y + c) % n;
          q = (q * absB(x - y)) % n;
        }
        budget.steps -= 64;
        g = gcdB(q, n);
        if (budget.steps < 0 && g === ONE) return null;
      }
      r *= 2;
    } while (g === ONE);
    if (g === n) {
      do {
        ys = (ys * ys + c) % n;
        g = gcdB(absB(x - ys), n);
      } while (g === ONE);
    }
    if (g !== n) return g;
  }
  return null;
}

export interface Factored {
  /** Prime factors in increasing order with their exponents. */
  factors: { p: bigint; e: number }[];
  /** A composite part that the budget did not split, or 1. */
  left: bigint;
}

/** Factor n ≥ 1. `budget` is the number of rho steps allowed in all. */
export function factorB(n: bigint, budget = 400_000): Factored {
  const found = new Map<string, { p: bigint; e: number }>();
  let left = ONE;
  const add = (p: bigint, e = 1) => {
    const at = found.get(p.toString());
    if (at) at.e += e;
    else found.set(p.toString(), { p, e });
  };
  for (let k = 2; k < 1000 && BigInt(k) * BigInt(k) <= n; k += k === 2 ? 1 : 2) {
    const p = BigInt(k);
    while (n % p === ZERO) {
      add(p);
      n /= p;
    }
  }
  const steps = { steps: budget };
  const stack = n > ONE ? [n] : [];
  while (stack.length) {
    const m = stack.pop()!;
    if (isPrimeB(m)) {
      add(m);
      continue;
    }
    const root = isqrtB(m);
    if (root * root === m) {
      stack.push(root, root);
      continue;
    }
    const f = rhoFactor(m, steps);
    if (f === null) left *= m;
    else stack.push(f, m / f);
  }
  return { factors: [...found.values()].sort((a, b) => (a.p < b.p ? -1 : 1)), left };
}

/** The sum of all divisors from a complete factorisation. */
export const sigmaB = (f: Factored): bigint => f.factors.reduce((s, { p, e }) => (s * (p ** BigInt(e + 1) - ONE)) / (p - ONE), ONE);

/* ------------------------------------------------------------- Squares mod n */

/** The Jacobi symbol (a/n) for odd n > 0, by reciprocity, with every step on the way. */
export function jacobiB(a: bigint, n: bigint): { value: number; steps: JacobiStep[] } {
  const steps: JacobiStep[] = [];
  let sign = 1;
  let [p, q] = [modB(a, n), n];
  if (p !== a) steps.push({ rule: 'reduce', top: p, bottom: q, sign });
  while (p) {
    let twos = 0;
    while (!(p & ONE)) {
      p >>= ONE;
      twos++;
    }
    if (twos) {
      const r = Number(q % BigInt(8));
      if (twos % 2 && (r === 3 || r === 5)) sign = -sign;
      steps.push({ rule: 'twos', top: p, bottom: q, sign, twos });
    }
    if (p === ONE) return { value: sign, steps };
    const both = Number(p % BigInt(4)) === 3 && Number(q % BigInt(4)) === 3;
    if (both) sign = -sign;
    [p, q] = [q, p];
    steps.push({ rule: 'flip', top: p, bottom: q, sign, both });
    p %= q;
    steps.push({ rule: 'reduce', top: p, bottom: q, sign });
  }
  return { value: q === ONE ? sign : 0, steps };
}
export interface JacobiStep { rule: 'reduce' | 'twos' | 'flip'; top: bigint; bottom: bigint; sign: number; twos?: number; both?: boolean }

/** A square root of a modulo an odd prime p (Tonelli and Shanks), or null when there is none. */
export function sqrtModB(a: bigint, p: bigint): bigint | null {
  a = modB(a, p);
  if (a === ZERO || p === TWO) return a;
  if (powModB(a, (p - ONE) / TWO, p) !== ONE) return null;
  const { d, s } = splitEven(p);
  let z = TWO;
  while (powModB(z, (p - ONE) / TWO, p) === ONE) z += ONE;
  let [m, c, t, r] = [s, powModB(z, d, p), powModB(a, d, p), powModB(a, (d + ONE) / TWO, p)];
  while (t !== ONE) {
    let i = 0;
    for (let u = t; u !== ONE; u = (u * u) % p) i++;
    const b = powModB(c, ONE << BigInt(m - i - 1), p);
    [m, c] = [i, (b * b) % p];
    [t, r] = [(t * c) % p, (r * b) % p];
  }
  return r;
}
