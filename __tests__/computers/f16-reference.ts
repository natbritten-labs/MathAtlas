/**
 * Binary16 reference for engines without Math.f16round and Float16Array (Node 20, which CI runs).
 * It lists every finite binary16 value from its bit pattern, independently of lib/computers/float.ts,
 * and rounds to the nearest with ties to even, as IEEE 754 requires. Newer engines use the built-ins.
 */

const BIAS = 15;

function decode16(bits: number): number {
  const sign = bits & 0x8000 ? -1 : 1;
  const exp = (bits >> 10) & 0x1f;
  const frac = bits & 0x3ff;
  if (exp === 0x1f) return frac ? NaN : sign * Infinity;
  if (exp === 0) return sign * frac * 2 ** (1 - BIAS - 10);
  return sign * (1024 + frac) * 2 ** (exp - BIAS - 10);
}

// Non-negative finite values in increasing order: bit patterns 0x0000 to 0x7bff.
const POSITIVE = Array.from({ length: 0x7c00 }, (_, b) => decode16(b));
const MAX = POSITIVE[POSITIVE.length - 1];
// Halfway between the largest finite value and the next power of two: at or above it, round to infinity.
const OVERFLOW = MAX + (MAX - POSITIVE[POSITIVE.length - 2]) / 2;

/** Bit pattern of x rounded to binary16 (round to nearest, ties to even). */
function referenceBits(x: number): number {
  if (Number.isNaN(x)) return 0x7e00;
  const neg = x < 0 || Object.is(x, -0);
  const a = Math.abs(x);
  const sign = neg ? 0x8000 : 0;
  if (a >= OVERFLOW) return sign | 0x7c00;
  let lo = 0;
  let hi = POSITIVE.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (POSITIVE[mid] <= a) lo = mid;
    else hi = mid - 1;
  }
  if (POSITIVE[lo] === a || lo === POSITIVE.length - 1) return sign | lo;
  const below = a - POSITIVE[lo];
  const above = POSITIVE[lo + 1] - a;
  const pick = below < above ? lo : above < below ? lo + 1 : lo % 2 === 0 ? lo : lo + 1;
  return sign | pick;
}

type F16Math = { f16round?: (x: number) => number };
type F16ArrayCtor = new (values: number[]) => { buffer: ArrayBufferLike };

/** The reference rounding itself, for checking against engines that have Math.f16round. */
export const referenceF16round = (x: number) => decode16(referenceBits(x));

/** Math.f16round where the engine has it, otherwise the reference above. */
export const f16round: (x: number) => number =
  (Math as unknown as F16Math).f16round ?? referenceF16round;

/** The binary16 bit pattern of x, from Float16Array where the engine has it. */
export function f16bitsOf(x: number): bigint {
  const Ctor = (globalThis as unknown as { Float16Array?: F16ArrayCtor }).Float16Array;
  if (Ctor) return BigInt(new Uint16Array(new Ctor([x]).buffer)[0]);
  return BigInt(referenceBits(x));
}
