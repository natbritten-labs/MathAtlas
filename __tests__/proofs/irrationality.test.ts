import { describe, expect, it } from 'vitest';
import { bestLogApproximations, isEven, isPerfectSquare, isqrt, log10Big, powerRace, rationalLog, rootDescent, sqrtConvergents } from '@/lib/proofs/irrationality';

const B = (x: number | string) => BigInt(x);

describe('integer square roots', () => {
  it('is exact far beyond floating point', () => {
    for (let n = 0; n <= 2000; n++) expect(Number(isqrt(B(n)))).toBe(Math.floor(Math.sqrt(n)));
    const big = B('123456789012345678901234567890');
    const r = isqrt(big * big + B(5));
    expect(r).toBe(big);
    expect(isPerfectSquare(big * big)).toBe(true);
    expect(isPerfectSquare(big * big + B(1))).toBe(false);
    expect(() => isqrt(B(-1))).toThrow();
  });
});

describe('the descent for √n', () => {
  it('walks 99/70 down through the convergents of √2 and stops at 1/1', () => {
    const d = rootDescent(B(2), B(99), B(70));
    expect(d.steps.map((s) => `${s.p}/${s.q}`)).toEqual(['99/70', '41/29', '17/12', '7/5', '3/2', '1/1']);
    expect(d.steps.map((s) => Number(s.gap))).toEqual([1, -1, 1, -1, 1, -1]);
    expect(d.end).toBe('left-interval');
  });

  it('multiplies p² − nq² by a² − n at every step and keeps denominators decreasing', () => {
    for (const n of [2, 3, 5, 7, 10, 13, 61, 99]) {
      for (const { p, q } of sqrtConvergents(B(n), B(10) ** B(12))) {
        const d = rootDescent(B(n), p, q);
        const factor = d.a * d.a - B(n);
        for (let i = 1; i < d.steps.length; i++) {
          expect(d.steps[i].gap).toBe(d.steps[i - 1].gap * factor);
          expect(d.steps[i].q < d.steps[i - 1].q).toBe(true);
          expect(d.steps[i].q > B(0)).toBe(true);
        }
        expect(d.end).not.toBe('cap');
      }
    }
  });

  it('stops at once for a fraction outside (a, a + 1) and reports perfect squares', () => {
    expect(rootDescent(B(2), B(5), B(1)).steps).toHaveLength(1);
    expect(rootDescent(B(9), B(3), B(1))).toMatchObject({ end: 'square' });
    expect(rootDescent(B(9), B(3), B(1)).steps[0].gap).toBe(B(0));
    expect(() => rootDescent(B(2), B(0), B(1))).toThrow();
  });

  it('handles 40-digit candidates and the step cap', () => {
    const p = B('9'.repeat(40));
    const d = rootDescent(B(2), p, B('7'.repeat(40)));
    expect(d.steps.length).toBeGreaterThanOrEqual(1);
    const [best] = sqrtConvergents(B(2), B(10) ** B(39)).slice(-1);
    const long = rootDescent(B(2), best.p, best.q, 5);
    expect(long.end).toBe('cap');
    expect(long.steps).toHaveLength(6);
  });

  it('lists the convergents of √2 and √3', () => {
    expect(sqrtConvergents(B(2), B(70)).map((c) => `${c.p}/${c.q}`)).toEqual(['1/1', '3/2', '7/5', '17/12', '41/29', '99/70']);
    expect(sqrtConvergents(B(3), B(15)).map((c) => `${c.p}/${c.q}`)).toEqual(['1/1', '2/1', '5/3', '7/4', '19/11', '26/15']);
    expect(sqrtConvergents(B(16), B(100))).toEqual([{ p: B(4), q: B(1) }]);
    for (const { p, q } of sqrtConvergents(B(7), B(10) ** B(15))) {
      const g = p * p - B(7) * q * q;
      expect(g >= B(-3) && g <= B(3)).toBe(true);
    }
  });
});

describe('logarithms', () => {
  it('decides when log_a b is rational', () => {
    expect(rationalLog(4, 8)).toEqual({ p: 3, q: 2 });
    expect(rationalLog(8, 4)).toEqual({ p: 2, q: 3 });
    expect(rationalLog(6, 36)).toEqual({ p: 2, q: 1 });
    expect(rationalLog(5, 5)).toEqual({ p: 1, q: 1 });
    expect(rationalLog(2, 3)).toBeNull();
    expect(rationalLog(12, 18)).toBeNull();
    expect(rationalLog(6, 12)).toBeNull();
    for (let a = 2; a <= 12; a++) {
      for (let b = 2; b <= 12; b++) {
        const r = rationalLog(a, b);
        if (r) expect(powerRace(a, b, r.p, r.q).compare).toBe(0);
        else for (let q = 1; q <= 20; q++) for (let p = 1; p <= 80; p++) expect(powerRace(a, b, p, q).compare).not.toBe(0);
      }
    }
  });

  it('finds the musical near misses for log₂ 3', () => {
    const best = bestLogApproximations(2, 3, 60).map((r) => `${r.p}/${r.q}`);
    expect(best).toContain('19/12');
    expect(best).toContain('65/41');
    const race = powerRace(2, 3, 19, 12);
    expect(race.ap).toBe(B(524288));
    expect(race.bq).toBe(B(531441));
    expect(isEven(race.ap)).toBe(true);
    expect(isEven(race.bq)).toBe(false);
  });

  it('takes log₁₀ of numbers too large for floating point', () => {
    expect(log10Big(B(10) ** B(400))).toBeCloseTo(400, 9);
    expect(log10Big(B(524288))).toBeCloseTo(Math.log10(524288), 12);
    expect(Number.isFinite(log10Big(B(12) ** B(150)))).toBe(true);
  });
});
