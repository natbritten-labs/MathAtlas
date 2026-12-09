/**
 * BigInt helpers for the Skolem Problem module. The target is ES2017, so BigInt literals are not
 * available: the constants below stand in for 0n, 1n and so on.
 */

export const ZERO = BigInt(0);
export const ONE = BigInt(1);
export const TWO = BigInt(2);
export const NEG_ONE = BigInt(-1);
const TEN = BigInt(10);

export const big = (n: number | bigint): bigint => (typeof n === 'bigint' ? n : BigInt(Math.trunc(n)));

export const abs = (x: bigint): bigint => (x < ZERO ? -x : x);

export const sign = (x: bigint): -1 | 0 | 1 => (x > ZERO ? 1 : x < ZERO ? -1 : 0);

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

/** Floor division for BigInt, which truncates toward zero by default. */
export function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return (a % b !== ZERO && (a < ZERO) !== (b < ZERO)) ? q - ONE : q;
}

/** The least non-negative residue of a modulo m (m > 0). */
export function mod(a: bigint, m: bigint): bigint {
  const r = a % m;
  return r < ZERO ? r + m : r;
}

/** Number of decimal digits of |x| (1 for zero). */
export function digitCount(x: bigint): number {
  return abs(x).toString().length;
}

/** log₁₀|x| as a float, accurate for numbers of any size; −Infinity for zero. */
export function log10Abs(x: bigint): number {
  const s = abs(x).toString();
  if (s === '0') return -Infinity;
  if (s.length <= 15) return Math.log10(Number(s));
  return Math.log10(Number(s.slice(0, 15))) + (s.length - 15);
}

/** x as a float when it fits, else ±Infinity. */
export function toFloat(x: bigint): number {
  return Number(x);
}

/**
 * x for display: in full when it has at most `maxDigits` digits, otherwise the leading and trailing
 * digits with the length, e.g. "−35422…48447 (112 digits)".
 */
export function formatBig(x: bigint, maxDigits = 24): string {
  const neg = x < ZERO;
  const s = abs(x).toString();
  const body = s.length <= maxDigits ? groupDigits(s) : `${s.slice(0, 6)}…${s.slice(-5)} (${s.length.toLocaleString('en-US')} digits)`;
  return neg ? `−${body}` : body;
}

/** Thin-space-free thousands grouping for numbers up to 9 digits; longer ones stay ungrouped. */
function groupDigits(s: string): string {
  if (s.length <= 4 || s.length > 9) return s;
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** p-adic valuation v_p(x) of a nonzero integer; Infinity for zero. */
export function valuation(x: bigint, p: bigint): number {
  if (x === ZERO) return Infinity;
  let v = 0;
  let y = abs(x);
  while (y % p === ZERO) {
    y /= p;
    v++;
  }
  return v;
}

export function pow(base: bigint, e: number): bigint {
  let result = ONE;
  let b = base;
  let n = e;
  while (n > 0) {
    if (n & 1) result *= b;
    b *= b;
    n = Math.floor(n / 2);
  }
  return result;
}

/** Modular exponentiation for BigInt. */
export function powMod(base: bigint, e: bigint, m: bigint): bigint {
  let result = ONE % m;
  let b = mod(base, m);
  let n = e;
  while (n > ZERO) {
    if (n & ONE) result = (result * b) % m;
    b = (b * b) % m;
    n >>= ONE;
  }
  return result;
}

export const tenTo = (e: number): bigint => pow(TEN, e);
