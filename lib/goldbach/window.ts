/**
 * Goldbach near a large number, in BigInt.
 *
 * For each even n in a short window the smallest prime p with n − p prime is found by running up
 * the primes. Small divisors of n − p are ruled out by a sieve over the window; what is left goes
 * to the Miller–Rabin test, which with the 13 smallest primes as bases is a proof of primality below
 * 3,317,044,064,679,887,385,961,981 (Sorenson and Webster, Math. Comp. 86, 2017). Past that point
 * the answers are called probable primes.
 */
import { isProbablePrime, primesUpTo } from '@/lib/abc/factor';

const TWO = BigInt(2);
const ZERO = BigInt(0);

/** Below this the primality test used here is a proof. */
export const PROVEN_LIMIT = BigInt('3317044064679887385961981');
/** The longest number the demos accept, which keeps every answer quick. */
export const MAX_DIGITS = 60;

export interface ParsedEven {
  n: bigint | null;
  error: string | null;
}

/** Read a typed number: digits with optional spaces or commas, or a power such as 10^18 + 2 or 4e18. */
export function parseWhole(text: string, maxDigits = MAX_DIGITS): ParsedEven {
  const t = text.replace(/[\s,_]/g, '').replace('×', '*');
  const fail = (error: string): ParsedEven => ({ n: null, error });
  if (!t) return fail('type a whole number');
  const m = /^(?:(\d+)\*)?(\d+)(?:(\^|e)(\d{1,4}))?([+-]\d+)?$/i.exec(t);
  if (!m) return fail('use digits, or a form such as 10^18 + 2');
  const [, factor, base, op, power, shift] = m;
  if (base.length > maxDigits + 5 || (factor ?? '').length > maxDigits + 5 || (shift ?? '').length > maxDigits + 5) return fail(`at most ${maxDigits} digits`);
  const e = Number(power ?? 0);
  if (op && (op === '^' ? Math.log10(Math.max(1, Number(base))) * e : e) > maxDigits + 5) return fail(`at most ${maxDigits} digits`);
  let n = op === '^' ? BigInt(base) ** BigInt(e) : op ? BigInt(base) * BigInt(10) ** BigInt(e) : BigInt(base);
  if (factor) n *= BigInt(factor);
  if (shift) n += BigInt(shift);
  if (n.toString().replace('-', '').length > maxDigits) return fail(`at most ${maxDigits} digits`);
  return { n, error: null };
}

/** As parseWhole, and the number must be even and at least 4. */
export function parseEven(text: string, maxDigits = MAX_DIGITS): ParsedEven {
  const r = parseWhole(text, maxDigits);
  if (r.n === null) return r;
  if (r.n < BigInt(4)) return { n: null, error: 'the smallest even number that works is 4' };
  if (r.n % TWO !== ZERO) return { n: null, error: 'that number is odd; type an even one' };
  return r;
}

export interface Split {
  n: bigint;
  /** The smallest prime with n − p prime, or 0 when none was found up to `limit`. */
  p: number;
  /** Primes tried, including the one that worked. */
  tries: number;
}

const SMALL = primesUpTo(100_000);

/** Is n − p prime? Trial division by a few primes first, which settles most cases. */
function primeBig(m: bigint): boolean {
  if (m < BigInt(2)) return false;
  return isProbablePrime(m);
}

/** The smallest-prime split of one even number. `limit` caps the primes tried; the largest ever needed below 4 × 10¹⁸ is 9781. */
export function splitLarge(n: bigint, limit = 100_000): Split {
  let tries = 0;
  for (const p of SMALL) {
    if (p > limit || BigInt(2 * p) > n) break;
    tries++;
    if (primeBig(n - BigInt(p))) return { n, p, tries };
  }
  return { n, p: 0, tries };
}

/** Smallest-prime splits for `count` even numbers from `start` on, sharing one sieve over the window. */
export function splitWindow(start: bigint, count: number): Split[] {
  const reach = 2000;
  // lows[i] stands for start − reach + i; cleared when a small prime divides it.
  const first = start - BigInt(reach);
  const size = reach + 2 * count;
  if (first < BigInt(10_000)) return Array.from({ length: count }, (_, i) => splitLarge(start + BigInt(2 * i)));
  const open = new Uint8Array(size).fill(1);
  for (const q of SMALL) {
    if (q > 5000) break;
    const r = Number(first % BigInt(q));
    for (let i = (q - r) % q; i < size; i += q) open[i] = 0;
  }
  const verdict = new Map<number, boolean>();
  const isPrimeAt = (i: number) => {
    if (!open[i]) return false;
    let v = verdict.get(i);
    if (v === undefined) verdict.set(i, (v = isProbablePrime(first + BigInt(i))));
    return v;
  };
  return Array.from({ length: count }, (_, k) => {
    const n = start + BigInt(2 * k);
    let tries = 0;
    for (const p of SMALL) {
      if (p > reach) break;
      tries++;
      if (isPrimeAt(reach + 2 * k - p)) return { n, p, tries };
    }
    return splitLarge(n);
  });
}

/** A shortest sum of primes for a whole number n ≥ 2, or null if the search gave up. One, two or three primes have always been enough. */
export function shortestSum(n: bigint): bigint[] | null {
  if (n < TWO) return null;
  if (isProbablePrime(n)) return [n];
  if (n % TWO === ZERO) {
    const { p } = splitLarge(n);
    return p ? [BigInt(p), n - BigInt(p)] : null;
  }
  // An odd number is a sum of two primes only if one of them is 2.
  if (isProbablePrime(n - TWO)) return [TWO, n - TWO];
  const rest = n - BigInt(3);
  const { p } = splitLarge(rest);
  return p ? [BigInt(3), BigInt(p), rest - BigInt(p)] : null;
}
