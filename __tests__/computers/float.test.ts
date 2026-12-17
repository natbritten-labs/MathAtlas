import { describe, expect, it } from 'vitest';
import {
  BINARY16,
  BINARY32,
  BINARY64,
  bitFields,
  bitsHex,
  bitsToNumber,
  decodeBits,
  encodeNumber,
  encodeReal,
  exactDecimal,
  floatOp,
  nextUp,
  numberToBits64,
  parseReal,
  ulp,
  type FloatFormat,
} from '@/lib/computers/float';
import { f16bitsOf, f16round, referenceF16round } from './f16-reference';

const f32bits = (x: number) => {
  const v = new DataView(new ArrayBuffer(4));
  v.setFloat32(0, x);
  return BigInt(v.getUint32(0));
};
const f16bits = f16bitsOf;

/** Many doubles: special values, powers of two, boundaries and seeded random bit patterns. */
function sampleDoubles(): number[] {
  const out = [0, -0, 1, -1, 0.1, 0.2, 0.3, 1 / 3, Math.PI, 1e-7, 1e10, 65504, 65520, 65519.99, 6e-8, 5.960464477539063e-8, 2.98e-8, 3e-8, 1.401298464324817e-45, 3.4028235677973366e38, 3.4028236e38, Number.MIN_VALUE, Number.MAX_VALUE, 2.2250738585072014e-308, 2.225073858507201e-308, Infinity, -Infinity];
  for (let k = -1080; k <= 1030; k += 7) out.push(2 ** k, -(2 ** k) * 1.5);
  let s = BigInt(987654321);
  const view = new DataView(new ArrayBuffer(8));
  for (let i = 0; i < 4000; i++) {
    s = (s * BigInt(6364136223846793005) + BigInt(1442695040888963407)) & BigInt(0xffffffffffffffff);
    view.setBigUint64(0, s);
    const x = view.getFloat64(0);
    if (!Number.isNaN(x)) out.push(x);
    // Values near the binary32 and binary16 ranges too.
    out.push(x / 2 ** Math.round(Math.log2(Math.abs(x) || 1)) * 2 ** ((i % 60) - 30));
  }
  return out.filter((x) => !Number.isNaN(x));
}

describe('IEEE 754 encoding', () => {
  const xs = sampleDoubles();

  it('binary64 matches the engine bit for bit', () => {
    for (const x of xs) {
      const r = encodeReal(parseReal(String(x === 0 && Object.is(x, -0) ? '-0' : x))!, BINARY64);
      expect(r, String(x)).toBe(numberToBits64(x));
      expect(Object.is(bitsToNumber(r, BINARY64), x)).toBe(true);
    }
  });

  it('binary32 matches Math.fround and Float32Array', () => {
    for (const x of xs) {
      const bits = encodeNumber(x, BINARY32);
      expect(bits, String(x)).toBe(f32bits(x));
      expect(Object.is(bitsToNumber(bits, BINARY32), Math.fround(x)), String(x)).toBe(true);
    }
  });

  it.skipIf(typeof (Math as unknown as { f16round?: unknown }).f16round !== 'function')('has a binary16 reference that agrees with Math.f16round', () => {
    const builtin = (Math as unknown as { f16round: (x: number) => number }).f16round;
    for (const x of sampleDoubles()) expect(Object.is(referenceF16round(x), builtin(x)) || (Number.isNaN(x) && Number.isNaN(referenceF16round(x))), String(x)).toBe(true);
  });

  it('binary16 matches Math.f16round and Float16Array', () => {
    for (const x of xs) {
      const bits = encodeNumber(x, BINARY16);
      expect(bits, String(x)).toBe(f16bits(x));
      expect(Object.is(bitsToNumber(bits, BINARY16), f16round(x)), String(x)).toBe(true);
    }
  });

  it('parses decimals exactly, so "0.1" rounds once, as the engine does', () => {
    for (const s of ['0.1', '0.2', '0.3', '1e23', '9007199254740993', '2.5e-324', '1.7976931348623157e308', '1.8e308', '-0.0', '123456789.123456789e-20']) {
      expect(encodeReal(parseReal(s)!, BINARY64), s).toBe(numberToBits64(Number(s)));
      expect(encodeReal(parseReal(s)!, BINARY32), s).toBe(f32bits(Math.fround(Number(s))));
    }
  });

  it('handles NaN, infinities and signed zero', () => {
    for (const f of [BINARY16, BINARY32, BINARY64]) {
      expect(decodeBits(encodeNumber(NaN, f), f).kind).toBe('nan');
      expect(decodeBits(encodeNumber(Infinity, f), f).kind).toBe('infinity');
      expect(decodeBits(encodeNumber(-Infinity, f), f).sign).toBe(1);
      const nz = decodeBits(encodeNumber(-0, f), f);
      expect([nz.kind, nz.sign]).toEqual(['zero', 1]);
    }
    expect(parseReal('nan')).toEqual({ kind: 'nan' });
    expect(parseReal('-inf')).toEqual({ kind: 'infinity', negative: true });
    expect(parseReal('1/0')).toBeNull();
    expect(parseReal('abc')).toBeNull();
    expect(parseReal('1e999999')).not.toBeNull();
  });

  it('classifies subnormals and shows the fields', () => {
    const tiny = decodeBits(BigInt(1), BINARY32);
    expect(tiny.kind).toBe('subnormal');
    expect(bitsToNumber(BigInt(1), BINARY32)).toBe(1.401298464324817e-45);
    expect(bitsToNumber(BigInt(1), BINARY16)).toBe(2 ** -24);
    const one = encodeNumber(1, BINARY32);
    expect(bitFields(one, BINARY32)).toEqual({ sign: '0', exponent: '01111111', fraction: '0'.repeat(23) });
    expect(bitsHex(encodeNumber(0.1, BINARY32), BINARY32)).toBe('3DCCCCCD');
    expect(bitsHex(encodeNumber(0.1, BINARY64), BINARY64)).toBe('3FB999999999999A');
  });

  it('rounds by each mode, overflowing to infinity or the largest finite value', () => {
    const r = parseReal('0.1')!;
    const ne = encodeReal(r, BINARY32, 'nearest-even');
    const tz = encodeReal(r, BINARY32, 'toward-zero');
    const up = encodeReal(r, BINARY32, 'up');
    const dn = encodeReal(r, BINARY32, 'down');
    expect(ne).toBe(up); // 0.1 rounds up to the nearest
    expect(tz).toBe(dn);
    expect(up - dn).toBe(BigInt(1));
    const big = parseReal('1e40')!;
    expect(decodeBits(encodeReal(big, BINARY32, 'nearest-even'), BINARY32).kind).toBe('infinity');
    expect(bitsToNumber(encodeReal(big, BINARY32, 'toward-zero'), BINARY32)).toBe(3.4028234663852886e38);
    const negBig = parseReal('-1e40')!;
    expect(decodeBits(encodeReal(negBig, BINARY32, 'up'), BINARY32).kind).toBe('normal');
    expect(decodeBits(encodeReal(negBig, BINARY32, 'down'), BINARY32).kind).toBe('infinity');
    // Ties to even: 2^24 + 1 is halfway between 2^24 and 2^24 + 2 in binary32.
    expect(bitsToNumber(encodeNumber(2 ** 24 + 1, BINARY32), BINARY32)).toBe(2 ** 24);
    expect(bitsToNumber(encodeNumber(2 ** 24 + 3, BINARY32), BINARY32)).toBe(2 ** 24 + 4);
  });
});

describe('IEEE 754 arithmetic', () => {
  const fmts: [FloatFormat, (x: number) => number][] = [
    [BINARY64, (x) => x],
    [BINARY32, Math.fround],
    [BINARY16, f16round],
  ];

  it('0.1 + 0.2 is not 0.3 in binary64, and is in binary32', () => {
    const a = encodeNumber(0.1, BINARY64);
    const b = encodeNumber(0.2, BINARY64);
    const s = floatOp('+', a, b, BINARY64);
    expect(bitsToNumber(s, BINARY64)).toBe(0.1 + 0.2);
    expect(s).not.toBe(encodeNumber(0.3, BINARY64));
    expect(s - encodeNumber(0.3, BINARY64)).toBe(BigInt(1)); // one ulp apart
    const a32 = encodeNumber(0.1, BINARY32);
    const b32 = encodeNumber(0.2, BINARY32);
    expect(floatOp('+', a32, b32, BINARY32)).toBe(encodeNumber(0.3, BINARY32));
    expect(exactDecimal(a, BINARY64)).toBe('0.1000000000000000055511151231257827021181583404541015625');
  });

  it('matches the engine for +, −, × and ÷ (single rounding, as the standard requires)', () => {
    const vals = [0.1, 0.2, 3, -7.5, 1e-310, 1e300, 2 ** -1074, 1 / 3, -0, 0, Infinity, -Infinity, 123.456, 65504, 1e-5];
    for (const [f, round] of fmts) {
      for (const x of vals) {
        for (const y of vals) {
          const a = encodeNumber(x, f);
          const b = encodeNumber(y, f);
          const ax = bitsToNumber(a, f);
          const by = bitsToNumber(b, f);
          // For binary32 and binary16 operands, rounding the double result again is exact: double
          // has more than 2p + 2 bits, so double rounding cannot change the answer.
          const checks: [string, number][] = [
            ['+', ax + by],
            ['−', ax - by],
            ['×', ax * by],
            ['÷', ax / by],
          ];
          for (const [op, expected] of checks) {
            const got = bitsToNumber(floatOp(op as '+', a, b, f), f);
            if (f === BINARY64) expect(Object.is(got, expected) || (Number.isNaN(got) && Number.isNaN(expected)), `${x} ${op} ${y}`).toBe(true);
            else expect(Object.is(got, round(expected)) || (Number.isNaN(got) && Number.isNaN(expected)), `${f.name} ${x} ${op} ${y}`).toBe(true);
          }
        }
      }
    }
  });

  it('x − x is +0, except when rounding down', () => {
    const a = encodeNumber(5, BINARY32);
    expect(decodeBits(floatOp('−', a, a, BINARY32), BINARY32).sign).toBe(0);
    expect(decodeBits(floatOp('−', a, a, BINARY32, 'down'), BINARY32).sign).toBe(1);
  });

  it('gaps between floats double with each power of two', () => {
    const g = (x: number) => ulp(encodeNumber(x, BINARY32), BINARY32)!;
    expect(g(1)).toEqual({ num: BigInt(1), den: BigInt(1) << BigInt(23) });
    expect(g(2)).toEqual({ num: BigInt(1), den: BigInt(1) << BigInt(22) });
    expect(g(2 ** 24)).toEqual({ num: BigInt(2), den: BigInt(1) });
    expect(bitsToNumber(nextUp(encodeNumber(1, BINARY32), BINARY32), BINARY32)).toBe(1 + 2 ** -23);
    expect(bitsToNumber(nextUp(encodeNumber(-0, BINARY32), BINARY32), BINARY32)).toBe(2 ** -149);
  });
});
