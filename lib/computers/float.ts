/**
 * IEEE 754 binary floating point, bit-exact, for the binary16, binary32 and binary64 formats.
 *
 * Everything is computed with exact rationals (BigInt numerator and denominator) and then rounded
 * once, which is exactly what the standard asks of encoding and of +, −, ×, ÷: the result is the
 * exact answer rounded to the format by the chosen rounding mode. The tests check the encoder
 * against the JavaScript engine's Float64Array, Math.fround and Math.f16round.
 */

export interface FloatFormat {
  name: 'binary16' | 'binary32' | 'binary64';
  expBits: number;
  fracBits: number;
}

export const BINARY16: FloatFormat = { name: 'binary16', expBits: 5, fracBits: 10 };
export const BINARY32: FloatFormat = { name: 'binary32', expBits: 8, fracBits: 23 };
export const BINARY64: FloatFormat = { name: 'binary64', expBits: 11, fracBits: 52 };

export type RoundingMode = 'nearest-even' | 'toward-zero' | 'up' | 'down';

export const totalBits = (f: FloatFormat) => 1 + f.expBits + f.fracBits;
export const bias = (f: FloatFormat) => (1 << (f.expBits - 1)) - 1;
const maxBiased = (f: FloatFormat) => (1 << f.expBits) - 1;

/** A non-negative exact rational. */
export interface Rational {
  num: bigint;
  den: bigint;
}

/** A real number as sign and magnitude, or a special value. */
export type Real = { kind: 'finite'; negative: boolean; value: Rational } | { kind: 'infinity'; negative: boolean } | { kind: 'nan' };

const gcd = (a: bigint, b: bigint): bigint => {
  while (b) [a, b] = [b, a % b];
  return a < BigInt(0) ? -a : a;
};

export function reduce(r: Rational): Rational {
  if (r.num === BigInt(0)) return { num: BigInt(0), den: BigInt(1) };
  const g = gcd(r.num, r.den);
  return { num: r.num / g, den: r.den / g };
}

const bitLength = (n: bigint) => (n === BigInt(0) ? 0 : n.toString(2).length);

/** floor(log2(num/den)) for a positive rational. */
function floorLog2(r: Rational): number {
  let e = bitLength(r.num) - bitLength(r.den);
  // 2^e ≤ num/den < 2^(e+1), adjusting by one if needed.
  const ge = (k: number) => (k >= 0 ? r.num >= r.den << BigInt(k) : r.num << BigInt(-k) >= r.den);
  if (!ge(e)) e--;
  else if (ge(e + 1)) e++;
  return e;
}

export interface Decoded {
  sign: 0 | 1;
  /** The biased exponent field. */
  exponent: number;
  /** The fraction (trailing significand) field. */
  fraction: bigint;
  kind: 'zero' | 'subnormal' | 'normal' | 'infinity' | 'nan';
  /** The unbiased exponent E, so the value is ±1.f × 2^E (normal) or ±0.f × 2^(1−bias) (subnormal). */
  unbiased: number;
  /** Exact magnitude for finite values. */
  value: Rational | null;
}

/** Split a bit pattern into its fields and its exact value. */
export function decodeBits(bits: bigint, f: FloatFormat): Decoded {
  const b = BigInt.asUintN(totalBits(f), bits);
  const fraction = b & ((BigInt(1) << BigInt(f.fracBits)) - BigInt(1));
  const exponent = Number((b >> BigInt(f.fracBits)) & BigInt(maxBiased(f)));
  const sign = Number(b >> BigInt(f.expBits + f.fracBits)) as 0 | 1;
  const bs = bias(f);
  if (exponent === maxBiased(f)) return { sign, exponent, fraction, kind: fraction === BigInt(0) ? 'infinity' : 'nan', unbiased: exponent - bs, value: null };
  if (exponent === 0) {
    const E = 1 - bs;
    const value = reduce(scale({ num: fraction, den: BigInt(1) }, E - f.fracBits));
    return { sign, exponent, fraction, kind: fraction === BigInt(0) ? 'zero' : 'subnormal', unbiased: E, value };
  }
  const E = exponent - bs;
  const sig = (BigInt(1) << BigInt(f.fracBits)) | fraction;
  return { sign, exponent, fraction, kind: 'normal', unbiased: E, value: reduce(scale({ num: sig, den: BigInt(1) }, E - f.fracBits)) };
}

/** r × 2^k. */
function scale(r: Rational, k: number): Rational {
  return k >= 0 ? { num: r.num << BigInt(k), den: r.den } : { num: r.num, den: r.den << BigInt(-k) };
}

/** Assemble a pattern from its fields. */
export function composeBits(sign: 0 | 1, exponent: number, fraction: bigint, f: FloatFormat): bigint {
  return (BigInt(sign) << BigInt(f.expBits + f.fracBits)) | (BigInt(exponent) << BigInt(f.fracBits)) | fraction;
}

export const infinityBits = (negative: boolean, f: FloatFormat) => composeBits(negative ? 1 : 0, maxBiased(f), BigInt(0), f);
/** The canonical quiet NaN (top fraction bit set). */
export const nanBits = (f: FloatFormat) => composeBits(0, maxBiased(f), BigInt(1) << BigInt(f.fracBits - 1), f);
export const maxFiniteBits = (negative: boolean, f: FloatFormat) => composeBits(negative ? 1 : 0, maxBiased(f) - 1, (BigInt(1) << BigInt(f.fracBits)) - BigInt(1), f);

/**
 * Round an exact real to the nearest representable value in the format, by the given mode,
 * handling subnormals, overflow to infinity (or to the largest finite value, for directed modes
 * pointing the other way) and signed zero.
 */
export function encodeReal(x: Real, f: FloatFormat, mode: RoundingMode = 'nearest-even'): bigint {
  if (x.kind === 'nan') return nanBits(f);
  if (x.kind === 'infinity') return infinityBits(x.negative, f);
  const sign: 0 | 1 = x.negative ? 1 : 0;
  const v = x.value;
  if (v.num === BigInt(0)) return composeBits(sign, 0, BigInt(0), f);
  const bs = bias(f);
  const emin = 1 - bs;
  const emax = bs;
  let E = Math.max(floorLog2(v), emin);
  // M = v / 2^(E − p + 1) where p − 1 = fracBits; split into integer part and remainder.
  const shift = f.fracBits - E;
  const scaled = scale(v, shift);
  let M = scaled.num / scaled.den;
  const rem = scaled.num - M * scaled.den; // remainder / den is the fraction left over
  if (rem !== BigInt(0)) {
    const twice = BigInt(2) * rem;
    let up: boolean;
    switch (mode) {
      case 'nearest-even':
        up = twice > scaled.den || (twice === scaled.den && (M & BigInt(1)) === BigInt(1));
        break;
      case 'toward-zero':
        up = false;
        break;
      case 'up':
        up = !x.negative;
        break;
      case 'down':
        up = x.negative;
        break;
    }
    if (up) M += BigInt(1);
  }
  const hidden = BigInt(1) << BigInt(f.fracBits);
  if (M === hidden << BigInt(1)) {
    M = hidden;
    E += 1;
  }
  if (E > emax) {
    const toInfinity = mode === 'nearest-even' || (mode === 'up' && !x.negative) || (mode === 'down' && x.negative);
    return toInfinity ? infinityBits(x.negative, f) : maxFiniteBits(x.negative, f);
  }
  if (M < hidden) return composeBits(sign, 0, M, f); // subnormal (or rounded to zero)
  return composeBits(sign, E + bs, M - hidden, f);
}

/** The exact real a pattern denotes. */
export function bitsToReal(bits: bigint, f: FloatFormat): Real {
  const d = decodeBits(bits, f);
  if (d.kind === 'nan') return { kind: 'nan' };
  if (d.kind === 'infinity') return { kind: 'infinity', negative: d.sign === 1 };
  return { kind: 'finite', negative: d.sign === 1, value: d.value! };
}

const view = new DataView(new ArrayBuffer(8));

/** A JavaScript number's binary64 bits. */
export function numberToBits64(x: number): bigint {
  view.setFloat64(0, x);
  return view.getBigUint64(0);
}

function bits64ToNumber(b: bigint): number {
  view.setBigUint64(0, BigInt.asUintN(64, b));
  return view.getFloat64(0);
}

/** A JavaScript number as an exact real. */
const numberToReal = (x: number): Real => bitsToReal(numberToBits64(x), BINARY64);

/** Encode a JavaScript number in a format (NaN becomes the canonical quiet NaN). */
export const encodeNumber = (x: number, f: FloatFormat, mode: RoundingMode = 'nearest-even') =>
  f === BINARY64 && mode === 'nearest-even' && !Number.isNaN(x) ? numberToBits64(x) : encodeReal(numberToReal(x), f, mode);

/** The value of a pattern as a JavaScript number (exact for all three formats). */
export const bitsToNumber = (bits: bigint, f: FloatFormat) => (f === BINARY64 ? bits64ToNumber(bits) : bits64ToNumber(encodeReal(bitsToReal(bits, f), BINARY64)));

const MAX_DECIMAL_EXPONENT = 5000;

/**
 * Parse a decimal numeral ("0.1", "-2.5e-3", ".5", "1e400"), a fraction ("1/3"), "inf",
 * "-infinity" or "nan" into an exact real. Null if malformed.
 */
export function parseReal(text: string): Real | null {
  const t = text.trim().toLowerCase().replace(/_/g, '').replace(/−/g, '-');
  if (!t || t.length > 400) return null;
  const sp = /^([+-]?)(inf|infinity|∞)$/.exec(t);
  if (sp) return { kind: 'infinity', negative: sp[1] === '-' };
  if (t === 'nan' || t === '+nan' || t === '-nan') return { kind: 'nan' };
  const frac = /^([+-]?)(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (frac) {
    const den = BigInt(frac[3]);
    if (den === BigInt(0)) return null;
    return { kind: 'finite', negative: frac[1] === '-', value: reduce({ num: BigInt(frac[2]), den }) };
  }
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/.exec(t);
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) return null;
  const digits = (m[2] || '') + (m[3] || '');
  let exp10 = (m[4] ? parseInt(m[4], 10) : 0) - (m[3] ?? '').length;
  if (!Number.isFinite(exp10) || Math.abs(exp10) > MAX_DECIMAL_EXPONENT) {
    // Far beyond any format: round to an extreme rather than build an enormous number.
    if (/^0*$/.test(digits)) return { kind: 'finite', negative: m[1] === '-', value: { num: BigInt(0), den: BigInt(1) } };
    exp10 = Math.sign(exp10) * MAX_DECIMAL_EXPONENT;
  }
  const n = BigInt(digits || '0');
  const value = exp10 >= 0 ? { num: n * BigInt(10) ** BigInt(exp10), den: BigInt(1) } : { num: n, den: BigInt(10) ** BigInt(-exp10) };
  return { kind: 'finite', negative: m[1] === '-', value: reduce(value) };
}

/**
 * The exact decimal expansion of a finite pattern (every binary fraction ends in decimal). Long
 * expansions are cut to `maxDigits` significant digits with "…".
 */
export function exactDecimal(bits: bigint, f: FloatFormat, maxDigits = 120): string {
  const r = bitsToReal(bits, f);
  if (r.kind === 'nan') return 'NaN';
  if (r.kind === 'infinity') return r.negative ? '−∞' : '∞';
  return (r.negative ? '−' : '') + rationalToDecimal(r.value, maxDigits);
}

/** Exact decimal of a rational whose denominator is a power of two (or any terminating one). */
export function rationalToDecimal(v: Rational, maxDigits = 120): string {
  const intPart = v.num / v.den;
  let rem = v.num % v.den;
  if (rem === BigInt(0)) return intPart.toString();
  let digits = '';
  let significant = intPart === BigInt(0) ? 0 : intPart.toString().length;
  let started = intPart !== BigInt(0);
  while (rem !== BigInt(0)) {
    rem *= BigInt(10);
    const d = rem / v.den;
    rem %= v.den;
    digits += d.toString();
    if (d !== BigInt(0)) started = true;
    if (started) significant++;
    if (significant >= maxDigits && rem !== BigInt(0)) return `${intPart}.${digits}…`;
    if (digits.length > 4000) return `${intPart}.${digits}…`;
  }
  return `${intPart}.${digits}`;
}

/** The gap from this value to the next larger magnitude in the format (one unit in the last place). */
export function ulp(bits: bigint, f: FloatFormat): Rational | null {
  const d = decodeBits(bits, f);
  if (d.kind === 'nan' || d.kind === 'infinity') return null;
  const E = d.kind === 'normal' ? d.unbiased : 1 - bias(f);
  return scale({ num: BigInt(1), den: BigInt(1) }, E - f.fracBits);
}

/** The next representable value towards +∞. */
export function nextUp(bits: bigint, f: FloatFormat): bigint {
  const d = decodeBits(bits, f);
  if (d.kind === 'nan') return bits;
  if (d.kind === 'infinity') return d.sign ? maxFiniteBits(true, f) : bits;
  if (d.kind === 'zero') return BigInt(1); // smallest positive subnormal
  return d.sign === 0 ? bits + BigInt(1) : bits - BigInt(1);
}

function addReal(a: Real, b: Real, mode: RoundingMode): Real {
  if (a.kind === 'nan' || b.kind === 'nan') return { kind: 'nan' };
  if (a.kind === 'infinity' && b.kind === 'infinity') return a.negative === b.negative ? a : { kind: 'nan' };
  if (a.kind === 'infinity') return a;
  if (b.kind === 'infinity') return b;
  const sa = a.negative ? -BigInt(1) : BigInt(1);
  const sb = b.negative ? -BigInt(1) : BigInt(1);
  const num = sa * a.value.num * b.value.den + sb * b.value.num * a.value.den;
  const den = a.value.den * b.value.den;
  if (num === BigInt(0)) {
    // Exact zero sum: operands of the same sign (−0 + −0, +0 + +0) keep it; otherwise, as for
    // x + (−x) and (+0) + (−0), the sum is +0, or −0 when rounding down (IEEE 754 §6.3).
    const negative = a.negative === b.negative ? a.negative : mode === 'down';
    return { kind: 'finite', negative, value: { num: BigInt(0), den: BigInt(1) } };
  }
  return { kind: 'finite', negative: num < BigInt(0), value: reduce({ num: num < BigInt(0) ? -num : num, den }) };
}

export type FloatOp = '+' | '−' | '×' | '÷';

/** An exactly rounded operation on two patterns, as IEEE 754 requires. */
export function floatOp(op: FloatOp, aBits: bigint, bBits: bigint, f: FloatFormat, mode: RoundingMode = 'nearest-even'): bigint {
  const a = bitsToReal(aBits, f);
  const b0 = bitsToReal(bBits, f);
  if (op === '+' || op === '−') {
    const b = op === '−' && b0.kind !== 'nan' ? { ...b0, negative: !b0.negative } : b0;
    return encodeReal(addReal(a, b as Real, mode), f, mode);
  }
  if (a.kind === 'nan' || b0.kind === 'nan') return nanBits(f);
  const negative = a.negative !== b0.negative;
  const isZero = (r: Real) => r.kind === 'finite' && r.value.num === BigInt(0);
  if (op === '×') {
    if ((a.kind === 'infinity' && isZero(b0)) || (b0.kind === 'infinity' && isZero(a))) return nanBits(f);
    if (a.kind === 'infinity' || b0.kind === 'infinity') return infinityBits(negative, f);
    const av = (a as { value: Rational }).value;
    const bv = (b0 as { value: Rational }).value;
    return encodeReal({ kind: 'finite', negative, value: reduce({ num: av.num * bv.num, den: av.den * bv.den }) }, f, mode);
  }
  // Division.
  if (a.kind === 'infinity' && b0.kind === 'infinity') return nanBits(f);
  if (isZero(a) && isZero(b0)) return nanBits(f);
  if (a.kind === 'infinity') return infinityBits(negative, f);
  if (b0.kind === 'infinity') return composeBits(negative ? 1 : 0, 0, BigInt(0), f);
  if (isZero(b0)) return infinityBits(negative, f);
  const av = (a as { value: Rational }).value;
  const bv = (b0 as { value: Rational }).value;
  return encodeReal({ kind: 'finite', negative, value: reduce({ num: av.num * bv.den, den: av.den * bv.num }) }, f, mode);
}

/** The exact difference between a pattern's value and a real, as a rational with sign. */
export function errorOf(bits: bigint, f: FloatFormat, exact: Real): { negative: boolean; value: Rational } | null {
  const r = bitsToReal(bits, f);
  if (r.kind !== 'finite' || exact.kind !== 'finite') return null;
  const s = addReal(r, { ...exact, negative: !exact.negative }, 'nearest-even');
  if (s.kind !== 'finite') return null;
  return { negative: s.negative, value: s.value };
}

/** A rational as a JavaScript number (nearest). */
export const rationalToNumber = (r: Rational, negative = false) => bitsToNumber(encodeReal({ kind: 'finite', negative, value: r }, BINARY64), BINARY64);

/** The pattern as a binary string, split into sign, exponent and fraction. */
export function bitFields(bits: bigint, f: FloatFormat): { sign: string; exponent: string; fraction: string } {
  const s = BigInt.asUintN(totalBits(f), bits).toString(2).padStart(totalBits(f), '0');
  return { sign: s.slice(0, 1), exponent: s.slice(1, 1 + f.expBits), fraction: s.slice(1 + f.expBits) };
}

/** Hex of a pattern, padded to the format's width. */
export const bitsHex = (bits: bigint, f: FloatFormat) => BigInt.asUintN(totalBits(f), bits).toString(16).toUpperCase().padStart(totalBits(f) / 4, '0');
