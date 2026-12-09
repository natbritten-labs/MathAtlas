import { describe, expect, it } from 'vitest';
import { computePi, computePolyRoot, decimalString, distanceToInteger, log10Error, precisionDigits, signAt } from '@/lib/diophantine/real';
import { approximants, cfOfInterval, cfOfRational, cfToNumber, cfValue, convergents, expandPeriodic, sqrtPeriod } from '@/lib/diophantine/cf';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { CBRT2_CF, E_CF, LOG2_CF, PI_CF, ZETA3_CF } from '@/lib/diophantine/oeis-data';

const B = (n: number | string) => BigInt(n);

describe('high-precision constants', () => {
  it('computes π to 100 digits', () => {
    expect(decimalString(computePi(120), 50)).toBe('3.14159265358979323846264338327950288419716939937510');
    expect(precisionDigits(computePi(120))).toBeGreaterThanOrEqual(119);
  });

  it('agrees with doubles for every preset', () => {
    const doubles: Record<NumberId, number> = {
      phi: (1 + Math.sqrt(5)) / 2, sqrt2: Math.SQRT2, sqrt3: Math.sqrt(3), cbrt2: Math.cbrt(2), cbrt3: Math.cbrt(3),
      root4of2: 2 ** 0.25, plastic: 1.324717957244746, pi: Math.PI, e: Math.E, log2: Math.LN2, log3: Math.log(3), zeta3: 1.2020569031595942,
    };
    for (const id of Object.keys(NUMBERS) as NumberId[]) {
      const v = numberValue(id, 60);
      expect(Number(decimalString(v, 15)), id).toBeCloseTo(doubles[id], 13);
    }
  });

  it('certifies polynomial roots by a sign change', () => {
    const r = computePolyRoot([-1, -1, 0, 1], 1.3, 1.4, 80);
    expect(signAt([-1, -1, 0, 1], r.lo, r.scale)).toBe(-1);
    expect(signAt([-1, -1, 0, 1], r.hi, r.scale)).toBe(1);
  });
});

describe('continued fractions against the OEIS', () => {
  const cases: [NumberId, readonly number[]][] = [
    ['pi', PI_CF], ['e', E_CF], ['cbrt2', CBRT2_CF], ['zeta3', ZETA3_CF], ['log2', LOG2_CF],
  ];
  for (const [id, data] of cases) {
    it(`recomputes ${id}`, () => {
      const cf = numberCF(id, 400).map(Number);
      expect(cf.length).toBeGreaterThanOrEqual(data.length);
      expect(cf.slice(0, data.length)).toEqual([...data]);
    });
  }

  it('gives √2 and φ their periodic expansions', () => {
    expect(numberCF('sqrt2', 100).slice(0, 30).map(Number)).toEqual([1, ...Array(29).fill(2)]);
    expect(numberCF('phi', 100).slice(0, 30).map(Number)).toEqual(Array(30).fill(1));
    expect(sqrtPeriod(7)).toEqual({ a0: 2, period: [1, 1, 1, 4] });
    expect(sqrtPeriod(16)).toEqual({ a0: 4, period: [] });
    expect(expandPeriodic(2, [1, 1, 1, 4], 6).map(Number)).toEqual([2, 1, 1, 1, 4, 1]);
  });
});

describe('rationals and convergents', () => {
  it('runs Euclid', () => {
    expect(cfOfRational(B(355), B(113)).map(Number)).toEqual([3, 7, 16]);
    expect(cfOfRational(B(-7), B(3)).map(Number)).toEqual([-3, 1, 2]);
    expect(cfValue(cfOfRational(B(355), B(113)))).toEqual({ p: B(355), q: B(113) });
    expect(() => cfOfRational(B(1), B(0))).toThrow();
  });

  it('builds the convergents of π', () => {
    const c = convergents(PI_CF.slice(0, 5).map(B));
    expect(c.map((f) => `${f.p}/${f.q}`)).toEqual(['3/1', '22/7', '333/106', '355/113', '103993/33102']);
    expect(cfToNumber([3, 7, 15, 1])).toBeCloseTo(355 / 113, 12);
  });

  it('lists semiconvergents between convergents', () => {
    const list = approximants(PI_CF.slice(0, 4).map(B), B(120));
    const semis = list.filter((a) => a.kind === 'semi').map((a) => `${a.p}/${a.q}`);
    expect(semis).toContain('25/8');
    expect(semis).toContain('311/99');
    expect(list.filter((a) => a.kind === 'convergent').map((a) => `${a.p}/${a.q}`)).toEqual(['3/1', '22/7', '333/106', '355/113']);
  });

  it('measures distances with high precision', () => {
    const pi = numberValue('pi', 200);
    const { p, dist } = distanceToInteger(pi, B(113));
    expect(p).toBe(B(355));
    expect(dist).toBeCloseTo(113 * Math.abs(Math.PI - 355 / 113), 12);
    expect(log10Error(pi, B(355), B(113))).toBeCloseTo(Math.log10(Math.abs(Math.PI - 355 / 113)), 6);
  });

  it('handles an interval too narrow to decide nothing gracefully', () => {
    expect(cfOfInterval({ lo: B(0), hi: B(10), scale: B(1) })).toEqual([]);
  });
});
