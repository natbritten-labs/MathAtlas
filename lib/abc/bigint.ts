/**
 * Whole-number helpers for the abc Conjecture module.
 *
 * The record abc triples run past 10^20, beyond the 2^53 that a JavaScript number holds exactly,
 * so everything that touches a, b or c themselves works in BigInt. Logarithms come back as
 * ordinary floating-point numbers, which is all a quality needs.
 */

export function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

export function gcdNumber(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

/** b^e mod m, for e ≥ 0 and m ≥ 1. */
export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  if (m === 1n) return 0n;
  let result = 1n;
  b = ((b % m) + m) % m;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

/** Natural logarithm of a positive BigInt, accurate to double precision. */
export function ln(n: bigint): number {
  if (n <= 0n) return Number.NaN;
  if (n <= BigInt(Number.MAX_SAFE_INTEGER)) return Math.log(Number(n));
  const digits = n.toString(2).length;
  const shift = digits - 60;
  const top = Number(n >> BigInt(shift));
  return Math.log(top) + shift * Math.LN2;
}

export function log10(n: bigint): number {
  return ln(n) / Math.LN10;
}

/** Number of decimal digits of |n| (at least 1). */
export function digitCount(n: bigint): number {
  return abs(n).toString().length;
}

/** ⌊n^(1/k)⌋ for n ≥ 0 and k ≥ 1, exactly. */
export function iroot(n: bigint, k: number): bigint {
  if (n < 0n) throw new RangeError('iroot of a negative number');
  if (n < 2n || k === 1) return n;
  const K = BigInt(k);
  // A floating-point first guess, then Newton's method from above.
  const guess = BigInt(Math.floor(Math.exp(ln(n) / k))) + 2n;
  let x = guess;
  for (;;) {
    const y = ((K - 1n) * x + n / x ** (K - 1n)) / K;
    if (y >= x) break;
    x = y;
  }
  while (x ** K > n) x -= 1n;
  while ((x + 1n) ** K <= n) x += 1n;
  return x;
}

export function isqrt(n: bigint): bigint {
  return iroot(n, 2);
}

/**
 * The largest k ≥ 2 with n = m^k, as { base, exponent }, or null when n is not a perfect power.
 * Works for n ≥ 2.
 */
export function perfectPower(n: bigint): { base: bigint; exponent: number } | null {
  if (n < 4n) return null;
  const maxK = n.toString(2).length;
  for (let k = maxK; k >= 2; k--) {
    const r = iroot(n, k);
    if (r >= 2n && r ** BigInt(k) === n) return { base: r, exponent: k };
  }
  return null;
}

/** Group digits in threes with thin spaces: 6436343 → “6 436 343”. Same on server and client. */
export function grouped(n: bigint | number): string {
  const s = (typeof n === 'bigint' ? n : BigInt(Math.round(n))).toString();
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const out = body.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return neg ? `−${out}` : out;
}

/** Short form for a big number: exact when it has at most `maxDigits` digits, else “1.234 × 10^56”. */
export function shortBig(n: bigint, maxDigits = 12): string {
  const s = abs(n).toString();
  if (s.length <= maxDigits) return grouped(n);
  const mantissa = `${s[0]}.${s.slice(1, 4)}`;
  return `${n < 0n ? '−' : ''}${mantissa} × 10^${s.length - 1}`;
}
