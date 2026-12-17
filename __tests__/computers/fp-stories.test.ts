import { describe, expect, it } from 'vitest';
import { BINARY32, BINARY64, bitsToNumber } from '@/lib/computers/float';
import { GAO_TABLE, PATRIOT_TENTH, PATRIOT_TICK_ERROR, TENTH, binaryDigits, cancellation, chop, patriotDecimals, patriotDrift, toInt16 } from '@/lib/computers/fp-stories';

describe('the Patriot clock', () => {
  it('chops 1/10 to 23 binary places', () => {
    expect(binaryDigits(TENTH, 24)).toBe('000110011001100110011001');
    expect(binaryDigits(PATRIOT_TENTH, 24)).toBe('000110011001100110011000');
    expect(PATRIOT_TENTH).toEqual({ num: BigInt(838860) / BigInt(4), den: BigInt(8388608) / BigInt(4) }); // 838860 / 2²³, reduced
    expect(chop({ num: BigInt(1), den: BigInt(3) }, 4)).toEqual({ num: BigInt(5), den: BigInt(16) });
  });
  it('loses about 9.5e-8 seconds per tick', () => {
    expect(Number(PATRIOT_TICK_ERROR.num) / Number(PATRIOT_TICK_ERROR.den)).toBeCloseTo(9.5367431640625e-8, 20);
    expect(patriotDecimals().error).toBe('0.000000095367431640625');
  });
  it('reproduces the GAO table of time inaccuracies', () => {
    for (const row of GAO_TABLE) expect(patriotDrift(row.hours).toFixed(4)).toBe(row.inaccuracy.toFixed(4));
  });
  it('the GAO range-gate shifts are about 2 km per second of error', () => {
    for (const row of GAO_TABLE) expect(row.shiftMetres / row.inaccuracy).toBeGreaterThan(1950);
    for (const row of GAO_TABLE) expect(row.shiftMetres / row.inaccuracy).toBeLessThan(2100);
  });
});

describe('converting to a 16-bit integer', () => {
  it('fits, traps, wraps and saturates', () => {
    expect(toInt16(32767.4, 'trap')).toEqual({
      rounded: 32767,
      fits: true,
      value: 32767,
    });
    expect(toInt16(32767.5, 'trap')).toEqual({
      rounded: 32768,
      fits: false,
      value: null,
    });
    expect(toInt16(32768, 'wrap').value).toBe(-32768);
    expect(toInt16(40000, 'wrap').value).toBe(40000 - 65536);
    expect(toInt16(-40000, 'saturate').value).toBe(-32768);
    expect(toInt16(-2.5, 'trap').value).toBe(-3);
    expect(toInt16(Number.NaN, 'trap').value).toBeNull();
    expect(toInt16(Infinity, 'saturate').value).toBe(32767);
  });
});

describe('catastrophic cancellation', () => {
  it('is exact while 10^-k is far above the spacing near 1', () => {
    const c = cancellation(2, BINARY32);
    expect(c.relativeError).toBeLessThan(1e-5);
  });
  it('loses everything in binary32 at k = 8', () => {
    const c = cancellation(8, BINARY32);
    expect(c.difference).toBe(0);
    expect(c.relativeError).toBe(1);
  });
  it('k = 7 in binary32 gives 2^-23', () => {
    const c = cancellation(7, BINARY32);
    expect(c.difference).toBe(2 ** -23);
    expect(c.relativeError).toBeCloseTo(0.192, 3);
    expect(c.storedRelativeError).toBeLessThan(2 ** -24);
  });
  it('agrees with JavaScript in binary64', () => {
    for (let k = 1; k <= 17; k++) {
      const c = cancellation(k, BINARY64);
      expect(c.difference).toBe(bitsToNumber(c.stored, BINARY64) - 1);
    }
  });
});

describe('0.1 + 0.2', () => {
  it('rounds the exact sum up in binary64 but not toward zero', async () => {
    const { encodeReal, parseReal, floatOp, exactDecimal, BINARY64: F } = await import('@/lib/computers/float');
    const { exactOp, positionInUlps } = await import('@/lib/computers/fp-stories');
    const a = encodeReal(parseReal('0.1')!, F);
    const b = encodeReal(parseReal('0.2')!, F);
    const point3 = encodeReal(parseReal('0.3')!, F);
    const sum = floatOp('+', a, b, F);
    expect(bitsToNumber(sum, F)).toBe(0.1 + 0.2);
    expect(exactDecimal(sum, F)).toBe('0.3000000000000000444089209850062616169452667236328125');
    expect(sum - point3).toBe(BigInt(1));
    expect(floatOp('+', a, b, F, 'toward-zero')).toBe(point3);
    const exact = exactOp('+', a, b, F)!;
    expect(positionInUlps(exact, sum, F)).toBeCloseTo(-0.5, 10);
    expect(positionInUlps(parseReal('0.3')!, sum, F)).toBeLessThan(-0.5);
    expect(exactOp('÷', a, encodeReal(parseReal('0')!, F), F)).toBeNull();
    expect(exactOp('×', a, b, F)!.kind).toBe('finite');
  });
  it('happens to give 0.3 in binary32', async () => {
    const { encodeReal, parseReal, floatOp } = await import('@/lib/computers/float');
    const a = encodeReal(parseReal('0.1')!, BINARY32);
    const b = encodeReal(parseReal('0.2')!, BINARY32);
    expect(floatOp('+', a, b, BINARY32)).toBe(encodeReal(parseReal('0.3')!, BINARY32));
    expect(Math.fround(Math.fround(0.1) + Math.fround(0.2))).toBe(Math.fround(0.3));
  });
  it('a binary64 tenth would have drifted by about 2e-11 s in 100 hours', async () => {
    const { driftWithFormat } = await import('@/lib/computers/fp-stories');
    expect(driftWithFormat(100, BINARY64)).toBeGreaterThan(1e-11);
    expect(driftWithFormat(100, BINARY64)).toBeLessThan(3e-11);
    expect(driftWithFormat(100, BINARY32)).toBeLessThan(0.02);
  });
});

describe('spacing', () => {
  it('the staircase matches ulp at powers of two', async () => {
    const { spacingStaircase, firstMissingInteger } = await import('@/lib/computers/fp-stories');
    const { ulp, encodeNumber, rationalToNumber, BINARY16: H } = await import('@/lib/computers/float');
    const s = spacingStaircase(BINARY32);
    const at1 = s.find(([x]) => Math.abs(x) < 1e-12)!;
    expect(10 ** at1[1] / 2 ** -23).toBeCloseTo(1, 12);
    expect(rationalToNumber(ulp(encodeNumber(1, BINARY32), BINARY32)!)).toBe(2 ** -23);
    expect(s.length).toBe(254 + 2);
    expect(spacingStaircase(H)[0][0]).toBeCloseTo(-24 * Math.log10(2));
    expect(firstMissingInteger(BINARY32)).toBe(16_777_217);
    expect(Math.fround(16_777_217)).toBe(16_777_216);
    expect(firstMissingInteger(BINARY64)).toBe(2 ** 53 + 1);
  });
});
