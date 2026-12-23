import { describe, expect, it } from 'vitest';
import { curveData, toWeierstrass } from '@/lib/fermat/forms';
import { agreements, liftTraces, LIFT_CURVES, LIFT_PRIMES } from '@/lib/fermat/lifting';

const by = (n: number) => LIFT_CURVES.find((c) => c.conductor === n)!;
const survivors = (target: number, n: number) =>
  agreements(by(target), n)
    .filter((a) => a.failsAt === null && a.curve.conductor !== target)
    .map((a) => a.curve.conductor);

describe('curves that agree modulo powers of 3', () => {
  it('states every conductor correctly', () => {
    for (const c of LIFT_CURVES) expect(curveData(toWeierstrass(c.a))!.conductor).toBe(BigInt(c.conductor));
  });

  it('writes every equation as its coefficients say', () => {
    const term = (k: number, s: string) => (k === 0 ? '' : ` ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 && s ? '' : Math.abs(k)}${s}`);
    for (const { a, equation } of LIFT_CURVES) expect(equation).toBe(`y²${term(a[0], 'xy')}${term(a[2], 'y')} = x³${term(a[1], 'x²')}${term(a[3], 'x')}${term(a[4], '')}`);
  });

  it('finds the known survivors, and fewer on every rung', () => {
    expect(survivors(33, 1).sort((a, b) => a - b)).toEqual([11, 77, 99, 121, 297]);
    expect(survivors(33, 2)).toEqual([297]);
    expect(survivors(33, 3)).toEqual([]);
    expect(survivors(37, 1)).toEqual([]);
    for (const c of LIFT_CURVES) for (let n = 2; n <= 4; n++) for (const s of survivors(c.conductor, n)) expect(survivors(c.conductor, n - 1)).toContain(s);
  });

  it('stays inside the Hasse bound and skips bad primes', () => {
    for (const c of LIFT_CURVES)
      liftTraces(c).forEach((t, i) => {
        if (t === null) expect(c.conductor % LIFT_PRIMES[i]).toBe(0);
        else expect(t * t).toBeLessThanOrEqual(4 * LIFT_PRIMES[i]);
      });
  });
});
