/**
 * Two real failures of computer arithmetic, recomputed exactly, and a demonstration of
 * catastrophic cancellation, for the floating-point lesson.
 *
 * PATRIOT, DHAHRAN, 25 FEBRUARY 1991. US General Accounting Office, "Patriot Missile Defense:
 * Software Problem Led to System Failure at Dhahran, Saudi Arabia", GAO/IMTEC-92-26, 4 February
 * 1992. The system counted time in tenths of a second as an integer and converted it to seconds
 * in 24-bit registers. Robert Skeel ("Roundoff error and the Patriot missile", SIAM News 25(4),
 * July 1992) explains the arithmetic: 1/10 has no finite binary expansion, and the value used was
 * 1/10 chopped (truncated) to 23 bits after the binary point, about 9.5 × 10⁻⁸ too small. Over
 * 100 hours that error, multiplied by the 3,600,000 ticks counted, reaches 0.3433 seconds, which
 * is the figure in the GAO report's Appendix II; recomputing that table is a test of this file.
 *
 * ARIANE 5 FLIGHT 501, 4 JUNE 1996. "ARIANE 5 Flight 501 Failure: Report by the Inquiry Board"
 * (chairman Prof. J. L. Lions), Paris, 19 July 1996. The inertial reference software, reused from
 * Ariane 4, converted a 64-bit floating-point value related to the horizontal bias (BH) to a
 * 16-bit signed integer. On Ariane 5's faster trajectory the value was larger than a 16-bit
 * signed integer can hold; the conversion was not protected, the resulting Operand Error stopped
 * both inertial reference computers about 37 seconds after main engine ignition (H0 + 36.7 s, about
 * 30 seconds after lift-off), and the launcher began to break up at about H0 + 39 s. The report does not publish the value of BH, so the lesson lets the reader choose it.
 */
import {
  BINARY32,
  bitsToNumber,
  bitsToReal,
  encodeReal,
  errorOf,
  floatOp,
  parseReal,
  rationalToDecimal,
  rationalToNumber,
  reduce,
  ulp,
  type FloatFormat,
  type FloatOp,
  type Rational,
  type Real,
} from './float';

/** r chopped (truncated toward zero) to `fracBits` bits after the binary point. */
export function chop(r: Rational, fracBits: number): Rational {
  const scaled = (r.num << BigInt(fracBits)) / r.den;
  return reduce({ num: scaled, den: BigInt(1) << BigInt(fracBits) });
}

/** The first `n` bits after the binary point of a rational in [0, 1). */
export function binaryDigits(r: Rational, n: number): string {
  let rem = r.num % r.den;
  let out = '';
  for (let i = 0; i < n; i++) {
    rem *= BigInt(2);
    out += rem >= r.den ? '1' : '0';
    if (rem >= r.den) rem -= r.den;
  }
  return out;
}

export const TENTH: Rational = { num: BigInt(1), den: BigInt(10) };

/** Bits after the binary point kept by the Patriot's 24-bit register (one bit is the sign). */
const PATRIOT_FRACTION_BITS = 23;

/** The value the Patriot used for 1/10. */
export const PATRIOT_TENTH = chop(TENTH, PATRIOT_FRACTION_BITS);

/** 1/10 minus the stored value: the error in every tick, in seconds (exact). */
export const PATRIOT_TICK_ERROR: Rational = reduce({
  num: TENTH.num * PATRIOT_TENTH.den - PATRIOT_TENTH.num * TENTH.den,
  den: TENTH.den * PATRIOT_TENTH.den,
});

const toNumber = (r: Rational) => Number(r.num) / Number(r.den);

/** Ticks of a tenth of a second in `hours` of running. */
export const ticksIn = (hours: number) => Math.round(hours * 36_000);

/** The clock error after `hours` of continuous operation, in seconds. */
export function patriotDrift(hours: number): number {
  return ticksIn(hours) * toNumber(PATRIOT_TICK_ERROR);
}

/** GAO/IMTEC-92-26, Appendix II, "Effect of Extended Run Time on Patriot Operation". */
export const GAO_TABLE: readonly {
  hours: number;
  inaccuracy: number;
  shiftMetres: number;
}[] = [
  { hours: 1, inaccuracy: 0.0034, shiftMetres: 7 },
  { hours: 8, inaccuracy: 0.0275, shiftMetres: 55 },
  { hours: 20, inaccuracy: 0.0687, shiftMetres: 137 },
  { hours: 48, inaccuracy: 0.1648, shiftMetres: 330 },
  { hours: 72, inaccuracy: 0.2472, shiftMetres: 494 },
  { hours: 100, inaccuracy: 0.3433, shiftMetres: 687 },
];

/** Exact decimal of the stored tenth and of the error, for display. */
export const patriotDecimals = () => ({
  stored: rationalToDecimal(PATRIOT_TENTH),
  error: rationalToDecimal(PATRIOT_TICK_ERROR),
});

export type IntConversion = 'trap' | 'wrap' | 'saturate';

export interface Int16Result {
  /** The real value rounded to the nearest integer (ties away from zero, as Ada's conversion does). */
  rounded: number;
  fits: boolean;
  /** What the conversion produced: null when it trapped. */
  value: number | null;
}

export const INT16_MIN = -32768;
export const INT16_MAX = 32767;

/**
 * Convert a binary64 value to a 16-bit signed integer. "trap" raises an error when it does not
 * fit (Ada's Constraint_Error, which the Ariane software saw as an Operand Error); "wrap" keeps the
 * low 16 bits of the two's complement integer, as many machines' plain conversions do; "saturate"
 * clamps to the nearest end of the range. NaN never fits.
 */
export function toInt16(x: number, mode: IntConversion): Int16Result {
  if (!Number.isFinite(x))
    return {
      rounded: x,
      fits: false,
      value: mode === 'saturate' && !Number.isNaN(x) ? (x > 0 ? INT16_MAX : INT16_MIN) : mode === 'wrap' ? 0 : null,
    };
  const rounded = Math.sign(x) * Math.round(Math.abs(x));
  const fits = rounded >= INT16_MIN && rounded <= INT16_MAX;
  if (fits) return { rounded, fits, value: rounded === 0 ? 0 : rounded };
  if (mode === 'trap') return { rounded, fits, value: null };
  if (mode === 'saturate') return { rounded, fits, value: rounded > 0 ? INT16_MAX : INT16_MIN };
  const low = Number(BigInt.asIntN(16, BigInt(rounded)));
  return { rounded, fits, value: low };
}

export interface Cancellation {
  /** The exact value of x = 1 + 10^−k. */
  exact: Real;
  /** x as stored. */
  stored: bigint;
  /** The computed difference fl(x) − 1 (exact: Sterbenz's lemma). */
  difference: number;
  /** The true difference 10^−k. */
  trueDifference: number;
  /** |computed − true| / true. */
  relativeError: number;
  /** The relative error with which x itself was stored. */
  storedRelativeError: number;
}

/**
 * Catastrophic cancellation: store x = 1 + 10^−k, then subtract 1. The subtraction is exact, yet the
 * answer can be badly wrong, because the tiny rounding error in x is now compared with a tiny
 * result.
 */
export function cancellation(k: number, f: FloatFormat = BINARY32): Cancellation {
  const kk = Math.max(0, Math.min(20, Math.round(k)));
  const exact = parseReal(`1e-${kk}`)! as Extract<Real, { kind: 'finite' }>;
  const xReal: Real = {
    kind: 'finite',
    negative: false,
    value: reduce({
      num: exact.value.den + exact.value.num,
      den: exact.value.den,
    }),
  };
  const stored = encodeReal(xReal, f);
  const one = encodeReal({ kind: 'finite', negative: false, value: { num: BigInt(1), den: BigInt(1) } }, f);
  const diffBits = floatOp('−', stored, one, f);
  const difference = bitsToNumber(diffBits, f);
  const trueDifference = 10 ** -kk;
  const e = errorOf(stored, f, xReal);
  const storedErr = e ? toNumber(e.value) / (1 + trueDifference) : 0;
  return {
    exact: xReal,
    stored,
    difference,
    trueDifference,
    relativeError: Math.abs(difference - trueDifference) / trueDifference,
    storedRelativeError: storedErr,
  };
}

/**
 * The exact result of an operation on two stored values, before any rounding (finite operands
 * only; null otherwise or for division by zero). Comparing it with floatOp's result shows the one
 * rounding the operation performs.
 */
export function exactOp(op: FloatOp, aBits: bigint, bBits: bigint, f: FloatFormat): Real | null {
  const a = bitsToReal(aBits, f);
  const b = bitsToReal(bBits, f);
  if (a.kind !== 'finite' || b.kind !== 'finite') return null;
  const sa = a.negative ? -BigInt(1) : BigInt(1);
  const sb = b.negative ? -BigInt(1) : BigInt(1);
  let num: bigint;
  let den: bigint;
  switch (op) {
    case '+':
    case '−': {
      const s = op === '+' ? sb : -sb;
      num = sa * a.value.num * b.value.den + s * b.value.num * a.value.den;
      den = a.value.den * b.value.den;
      break;
    }
    case '×':
      num = sa * sb * a.value.num * b.value.num;
      den = a.value.den * b.value.den;
      break;
    case '÷':
      if (b.value.num === BigInt(0)) return null;
      num = sa * sb * a.value.num * b.value.den;
      den = a.value.den * b.value.num;
      break;
  }
  return {
    kind: 'finite',
    negative: num < BigInt(0),
    value: reduce({ num: num < BigInt(0) ? -num : num, den }),
  };
}

/** Where a real lies relative to a stored value, measured in units of that value's ulp. */
export function positionInUlps(x: Real, center: bigint, f: FloatFormat): number | null {
  const c = bitsToReal(center, f);
  const u = ulp(center, f);
  if (x.kind !== 'finite' || c.kind !== 'finite' || !u) return null;
  const sx = x.negative ? -BigInt(1) : BigInt(1);
  const sc = c.negative ? -BigInt(1) : BigInt(1);
  // (x − c) / u, as an exact rational, then to a number.
  const num = (sx * x.value.num * c.value.den - sc * c.value.num * x.value.den) * u.den;
  const den = x.value.den * c.value.den * u.num;
  const neg = num < BigInt(0);
  return (neg ? -1 : 1) * rationalToNumber(reduce({ num: neg ? -num : num, den }));
}

/** The Patriot's clock error after `hours` if its 1/10 had instead been the nearest value in format f. */
export function driftWithFormat(hours: number, f: FloatFormat): number {
  const stored = encodeReal({ kind: 'finite', negative: false, value: TENTH }, f);
  const e = errorOf(stored, f, {
    kind: 'finite',
    negative: false,
    value: TENTH,
  });
  return e ? ticksIn(hours) * rationalToNumber(e.value) : 0;
}

/**
 * The spacing of a format's positive values as a staircase: for each binade [2^e, 2^(e+1)) the
 * gap is 2^(e − fracBits); subnormals share the smallest normal binade's gap. Returned as
 * [log10 of the binade's start, log10 of its gap], from the smallest subnormal to the largest binade.
 */
export function spacingStaircase(f: FloatFormat): [number, number][] {
  const emin = 2 - (1 << (f.expBits - 1));
  const emax = (1 << (f.expBits - 1)) - 1;
  const L = Math.LOG10E * Math.LN2;
  const out: [number, number][] = [[(emin - f.fracBits) * L, (emin - f.fracBits) * L]];
  for (let e = emin; e <= emax; e++) out.push([e * L, (e - f.fracBits) * L]);
  out.push([(emax + 1) * L, (emax - f.fracBits) * L]);
  return out;
}

/** The smallest positive integer the format cannot represent: 2^(fracBits + 1) + 1. */
export const firstMissingInteger = (f: FloatFormat) => 2 ** (f.fracBits + 1) + 1;
