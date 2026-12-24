/**
 * Fixed-point numbers of 400 binary places, held as BigInts: enough for 120 decimal places. A deep
 * zoom needs its centre to this precision; everything else is measured from the centre in ordinary
 * doubles.
 */
export type Fixed = bigint;

export const FIXED_BITS = 400;
const BITS = BigInt(FIXED_BITS);
const ZERO = BigInt(0);
const TEN = BigInt(10);
const ONE: Fixed = BigInt(1) << BITS;

export const mulFixed = (a: Fixed, b: Fixed): Fixed => (a * b) >> BITS;

const divFixed = (a: Fixed, b: Fixed): Fixed => (a << BITS) / b;

/** Exact for every double: the mantissa is moved over whole. */
export function toFixed(x: number): Fixed {
  if (x === 0 || !Number.isFinite(x)) return ZERO;
  const e = Math.floor(Math.log2(Math.abs(x)));
  // A double has 53 significant bits, so this product is a whole number.
  const shift = 60 - e;
  const whole = shift > 1000 ? x * 2 ** 1000 * 2 ** (shift - 1000) : x * 2 ** shift;
  const m = BigInt(Math.round(whole));
  const left = FIXED_BITS - shift;
  return left >= 0 ? m << BigInt(left) : m >> BigInt(-left);
}

/** The nearest double (to within a rounding), for numbers of any size the format can hold. */
export function fromFixed(a: Fixed): number {
  if (a === ZERO) return 0;
  const neg = a < ZERO;
  const v = neg ? -a : a;
  const drop = Math.max(0, bitLength(v) - 62);
  const out = Number(v >> BigInt(drop)) * 2 ** (drop - FIXED_BITS);
  return neg ? -out : out;
}

function bitLength(v: bigint): number {
  return v.toString(16).length * 4;
}

/** Reads "-0.743643887…" with any number of places. Null if it is not a plain decimal of modest size. */
export function parseFixed(text: string): Fixed | null {
  const m = /^\s*([-+−]?)(\d{0,4})(?:\.(\d{0,140}))?(?:e([-+−]?\d{1,3}))?\s*$/i.exec(text);
  if (!m || (!m[2] && !m[3])) return null;
  const places = (m[3] ?? '').length - Number((m[4] ?? '0').replace('−', '-'));
  if (places > 400 || places < -4) return null;
  let v = BigInt((m[2] || '0') + (m[3] ?? '')) << BITS;
  if (places > 0) v /= TEN ** BigInt(places);
  else if (places < 0) v *= TEN ** BigInt(-places);
  return m[1] === '-' || m[1] === '−' ? -v : v;
}

/** A decimal with `places` figures after the point. */
export function formatFixed(a: Fixed, places: number): string {
  const p = Math.max(0, Math.min(118, Math.round(places)));
  const neg = a < ZERO;
  const v = neg ? -a : a;
  const scaled = (v * TEN ** BigInt(p) + (ONE >> BigInt(1))) >> BITS;
  const s = scaled.toString().padStart(p + 1, '0');
  const zero = /^0+$/.test(s);
  return `${neg && !zero ? '−' : ''}${s.slice(0, s.length - p)}${p ? '.' + s.slice(s.length - p) : ''}`;
}

export interface FixedPoint {
  re: Fixed;
  im: Fixed;
}

export const fixedPoint = (re: number, im: number): FixedPoint => ({ re: toFixed(re), im: toFixed(im) });

export function divFixedPoint(a: FixedPoint, b: FixedPoint): FixedPoint {
  const n = mulFixed(b.re, b.re) + mulFixed(b.im, b.im);
  if (n === ZERO) return { re: ZERO, im: ZERO };
  return { re: divFixed(mulFixed(a.re, b.re) + mulFixed(a.im, b.im), n), im: divFixed(mulFixed(a.im, b.re) - mulFixed(a.re, b.im), n) };
}
