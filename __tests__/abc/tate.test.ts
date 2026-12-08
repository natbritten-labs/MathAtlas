import { describe, expect, it } from 'vitest';
import { factor } from '@/lib/abc/factor';
import { globalData, invariants, localData, shortModel, shortTwist, type Weierstrass } from '@/lib/abc/tate';

const W = (...a: number[]) => a.map((x) => BigInt(x)) as unknown as Weierstrass;
const primesOf = (n: bigint) => factor(n).factors.map((f) => f.p);
const conductor = (A: Weierstrass) => globalData(A, primesOf(invariants(A).disc)).conductor;

describe('Tate’s algorithm', () => {
  it('gives the conductors of curves in Cremona’s tables', () => {
    expect(conductor(W(0, -1, 1, -10, -20))).toBe(BigInt(11)); // 11a1
    expect(conductor(W(0, -1, 1, 0, 0))).toBe(BigInt(11)); // 11a3
    expect(conductor(W(0, 0, 1, -1, 0))).toBe(BigInt(37)); // 37a1
    expect(conductor(W(0, 1, 1, -2, 0))).toBe(BigInt(389)); // 389a1
    expect(conductor(W(0, 0, 1, -7, 6))).toBe(BigInt(5077)); // 5077a1
    expect(conductor(W(0, 0, 0, -1, 0))).toBe(BigInt(32)); // y² = x³ − x
    expect(conductor(W(0, 0, 0, 0, 1))).toBe(BigInt(36)); // y² = x³ + 1
    expect(conductor(W(0, 0, 0, -25, 0))).toBe(BigInt(800)); // y² = x³ − 25x
    expect(conductor(W(1, 0, 1, 4, -6))).toBe(BigInt(14)); // 14a1
  });

  it('handles non-minimal models and quadratic twists', () => {
    const e11 = shortModel(W(0, -1, 1, -10, -20));
    expect(conductor(shortTwist(e11.A, e11.B, BigInt(1)))).toBe(BigInt(11));
    expect(conductor(shortTwist(e11.A, e11.B, BigInt(-3)))).toBe(BigInt(99));
    expect(conductor(shortTwist(e11.A, e11.B, BigInt(-1)))).toBe(BigInt(176));
    expect(conductor(shortTwist(e11.A, e11.B, BigInt(2)))).toBe(BigInt(704));
    expect(conductor(shortTwist(e11.A, e11.B, BigInt(-11)))).toBe(BigInt(121));
    const e14 = shortModel(W(1, 0, 1, 4, -6));
    expect(conductor(shortTwist(e14.A, e14.B, BigInt(-1)))).toBe(BigInt(112));
  });

  it('agrees with Ogg’s formula f = v(Δmin) + 1 − m', () => {
    const curves = [W(0, 0, 0, -1, 0), W(0, 0, 0, 0, 1), W(0, 0, 0, -25, 0), W(1, 0, 1, 4, -6), W(0, -1, 1, -10, -20)];
    const e11 = shortModel(W(0, -1, 1, -10, -20));
    curves.push(shortTwist(e11.A, e11.B, BigInt(-1)), shortTwist(e11.A, e11.B, BigInt(2)), shortTwist(e11.A, e11.B, BigInt(-3)));
    for (const A of curves) {
      for (const p of primesOf(invariants(A).disc)) {
        const L = localData(A, p);
        expect(L.f, `${A.join(',')} at ${p}: ${L.kodaira}`).toBe(L.vMinDisc + 1 - L.components);
      }
    }
  });

  it('finds the multiplicative types of 11a1 and 14a1', () => {
    expect(localData(W(0, -1, 1, -10, -20), BigInt(11))).toMatchObject({ kodaira: 'I5', kind: 'split multiplicative', cp: 5 });
    expect(localData(W(1, 0, 1, 4, -6), BigInt(2)).kodaira).toBe('I6');
    expect(localData(W(1, 0, 1, 4, -6), BigInt(7)).kodaira).toBe('I3');
  });
});
