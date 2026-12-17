import { describe, expect, it } from 'vitest';
import {
  BINARY16,
  BINARY32,
  BINARY64,
  bitsToReal,
  decodeBits,
  encodeNumber,
  encodeReal,
  floatOp,
  maxFiniteBits,
  nextUp,
  type FloatFormat,
  type Real,
  type RoundingMode,
} from '@/lib/computers/float';
import { f16round } from './f16-reference';

/** Compare two exact reals (finite or infinite); NaN is not used here. */
function cmp(a: Real, b: Real): number {
  const key = (r: Real) => (r.kind === 'infinity' ? (r.negative ? -1 : 1) * Infinity : 0);
  if (a.kind === 'nan' || b.kind === 'nan') throw new Error('nan');
  if (a.kind === 'infinity' || b.kind === 'infinity') return Math.sign(key(a) - key(b)) || 0;
  const sa = a.negative ? -BigInt(1) : BigInt(1);
  const sb = b.negative ? -BigInt(1) : BigInt(1);
  const l = sa * a.value.num * b.value.den;
  const r = sb * b.value.num * a.value.den;
  return l < r ? -1 : l > r ? 1 : 0;
}

const nextDown = (bits: bigint, f: FloatFormat) => {
  // nextDown(x) = −nextUp(−x)
  const sign = BigInt(1) << BigInt(f.expBits + f.fracBits);
  return nextUp(bits ^ sign, f) ^ sign;
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random doubles spread over every binade, with exact, tie and near-tie cases mixed in. */
function samples(n: number): number[] {
  const r = rng(7);
  const out: number[] = [0, -0, 1, -1, 2 ** -149, 2 ** -126, 2 ** -24, 2 ** -14, 65504, 65520, 3.4028235677973366e38, 3.4028234663852886e38, 2 ** 24 + 1, -(2 ** 24 + 1), 1e-310, -1e-310];
  for (let i = 0; i < n; i++) {
    const buf = new DataView(new ArrayBuffer(8));
    buf.setUint32(0, Math.floor(r() * 2 ** 32));
    buf.setUint32(4, Math.floor(r() * 2 ** 32));
    const x = buf.getFloat64(0);
    if (Number.isFinite(x)) out.push(x);
    // A binary32 value plus exactly half an ulp (a tie), or exactly representable.
    const f = Math.fround((r() - 0.5) * 2 ** Math.floor(r() * 80 - 40));
    out.push(f, f * (1 + 2 ** -24), f * (1 - 2 ** -25));
  }
  return out;
}

describe('directed rounding is exact, not a shortcut', () => {
  const formats = [BINARY16, BINARY32, BINARY64];
  const modes: RoundingMode[] = ['nearest-even', 'toward-zero', 'up', 'down'];
  const xs = samples(1500);

  it('brackets the exact value and picks the side the mode asks for', () => {
    for (const f of formats) {
      for (const x of xs) {
        const exact = bitsToReal(encodeNumber(x, BINARY64), BINARY64);
        for (const mode of modes) {
          const bits = encodeReal(exact, f, mode);
          const got = bitsToReal(bits, f);
          const c = cmp(got, exact);
          const tag = `${f.name} ${x} ${mode}`;
          if (c === 0) {
            // Exactly representable values never move, and keep their sign (including −0).
            expect(decodeBits(bits, f).sign, tag).toBe(Object.is(x, -0) || x < 0 ? 1 : 0);
            continue;
          }
          // The neighbour on the other side must be across the exact value (for an overflow to
          // infinity, the largest finite value must fall short of it).
          if (got.kind === 'infinity') expect(Math.abs(cmp(bitsToReal(maxFiniteBits(x < 0, f), f), exact)), tag).toBe(1);
          else if (c < 0) expect(cmp(bitsToReal(nextUp(bits, f), f), exact), tag).toBe(1);
          else expect(cmp(bitsToReal(nextDown(bits, f), f), exact), tag).toBe(-1);
          if (mode === 'up') expect(c, tag).toBe(1);
          if (mode === 'down') expect(c, tag).toBe(-1);
          if (mode === 'toward-zero') expect(x < 0 ? c : -c, tag).toBe(1);
        }
        // Round to nearest agrees with the engine.
        const ne = encodeReal(exact, f, 'nearest-even');
        const engine = f === BINARY64 ? x : f === BINARY32 ? Math.fround(x) : f16round(x);
        expect(Object.is(bitsToReal(ne, f).kind === 'infinity' ? (x < 0 ? -Infinity : Infinity) : engine, engine), `${f.name} ${x}`).toBe(true);
        expect(encodeNumber(engine, f), `${f.name} ${x}`).toBe(ne);
      }
    }
  });

  it('overflows to infinity or to the largest finite value by direction', () => {
    const huge = bitsToReal(encodeNumber(1e300, BINARY64), BINARY64);
    const neg = { ...huge, negative: true } as Real;
    for (const f of [BINARY16, BINARY32]) {
      expect(decodeBits(encodeReal(huge, f, 'up'), f).kind).toBe('infinity');
      expect(encodeReal(huge, f, 'down')).toBe(maxFiniteBits(false, f));
      expect(encodeReal(huge, f, 'toward-zero')).toBe(maxFiniteBits(false, f));
      expect(encodeReal(neg, f, 'up')).toBe(maxFiniteBits(true, f));
      expect(decodeBits(encodeReal(neg, f, 'down'), f).kind).toBe('infinity');
    }
  });

  it('rounds a value below the smallest subnormal to zero or to that subnormal by mode', () => {
    const tiny = bitsToReal(encodeNumber(2 ** -160, BINARY64), BINARY64);
    expect(encodeReal(tiny, BINARY32, 'nearest-even')).toBe(BigInt(0));
    expect(encodeReal(tiny, BINARY32, 'up')).toBe(BigInt(1));
    expect(encodeReal(tiny, BINARY32, 'down')).toBe(BigInt(0));
    const negTiny = { ...tiny, negative: true } as Real;
    expect(decodeBits(encodeReal(negTiny, BINARY32, 'up'), BINARY32)).toMatchObject({ kind: 'zero', sign: 1 });
    expect(decodeBits(encodeReal(negTiny, BINARY32, 'down'), BINARY32)).toMatchObject({ kind: 'subnormal', sign: 1 });
    // Exactly half the smallest subnormal is a tie, which goes to even (zero).
    const half = bitsToReal(encodeNumber(2 ** -150, BINARY64), BINARY64);
    expect(encodeReal(half, BINARY32, 'nearest-even')).toBe(BigInt(0));
  });

  it('gives (+0) + (−0) the sign IEEE 754 asks for: +0, or −0 when rounding down', () => {
    const p = encodeNumber(0, BINARY32);
    const n = encodeNumber(-0, BINARY32);
    for (const [a, b] of [
      [p, n],
      [n, p],
    ]) {
      expect(decodeBits(floatOp('+', a, b, BINARY32), BINARY32).sign).toBe(0);
      expect(decodeBits(floatOp('+', a, b, BINARY32, 'up'), BINARY32).sign).toBe(0);
      expect(decodeBits(floatOp('+', a, b, BINARY32, 'down'), BINARY32).sign).toBe(1);
    }
    expect(decodeBits(floatOp('+', n, n, BINARY32, 'up'), BINARY32).sign).toBe(1);
    expect(decodeBits(floatOp('−', p, p, BINARY32, 'down'), BINARY32).sign).toBe(1);
    expect(decodeBits(floatOp('−', n, p, BINARY32), BINARY32).sign).toBe(1);
  });
});
