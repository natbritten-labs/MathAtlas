import { describe, expect, it } from 'vitest';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { countExponentSolutions } from '@/lib/diophantine/approx';
import { siegelExponent, bestExponentBy, countAbove, RACE, rothSolutions, ROTH_MU_MIN } from '@/lib/diophantine/roth';
import { liouvilleConstant, liouvilleInterval, liouvilleRows, truncationFraction, truncations } from '@/lib/diophantine/liouville';
import { log10Error } from '@/lib/diophantine/real';
import { convergents } from '@/lib/diophantine/cf';
import { NUMBERS } from '@/lib/diophantine/numbers';

describe('the exponent race', () => {
  it('orders the exponents for every degree', () => {
    for (let d = 3; d <= 50; d++) {
      const v = RACE.map((r) => r.exponent(d));
      expect(v[1]).toBeLessThan(v[0]); // Thue beats Liouville
      expect(v[4]).toBeLessThan(v[3]); // Roth beats Dyson
      expect(v[2]).toBeLessThanOrEqual(v[1]);
      if (d >= 7) expect(v[2]).toBeLessThan(v[1]); // Siegel beats Thue from d = 7
      expect(v[2]).toBeCloseTo(2 * Math.sqrt(d), -0.5);
      expect(v[3]).toBeLessThan(v[2]);
    }
    expect(siegelExponent(3)).toBe(2.5);
    expect(siegelExponent(10)).toBeCloseTo(16 / 3, 12);
    expect(bestExponentBy(1900, 3).entry.id).toBe('liouville');
    expect(bestExponentBy(1910, 3).value).toBe(2.5);
    expect(bestExponentBy(1960, 7).value).toBe(2);
    expect(Number.isFinite(bestExponentBy(Number.NaN, Number.NaN).value)).toBe(true);
  });
});

describe('counting solutions of |α − p/q| < q^(−μ)', () => {
  const a = numberValue('cbrt2', 260);
  const t = numberCF('cbrt2', 260);
  const search = rothSolutions(a, t, ROTH_MU_MIN, 100);

  it('covers the whole horizon', () => {
    expect(search.complete).toBe(true);
    expect(search.reachedLog10).toBeGreaterThan(90);
    for (const s of search.solutions) {
      expect(s.exponent).toBeGreaterThan(ROTH_MU_MIN);
      expect(-log10Error(a, s.p, s.q) / s.log10q).toBeCloseTo(s.exponent, 9);
    }
  });

  it('agrees with the plain search', () => {
    for (const mu of [2.1, 2.2, 2.5]) {
      const plain = countExponentSolutions(a, t, mu, 60).solutions.map((s) => `${s.p}/${s.q}`);
      const ours = search.solutions.filter((s) => s.exponent > mu && s.log10q <= 60).map((s) => `${s.p}/${s.q}`);
      expect(ours).toEqual(plain);
      expect(countAbove(search.solutions, mu, 60)).toBe(plain.length);
    }
  });

  it('never has more solutions for a larger μ', () => {
    let prev = Infinity;
    for (let mu = 2.05; mu < 3.5; mu += 0.05) {
      const c = countAbove(search.solutions, mu, 100);
      expect(c).toBeLessThanOrEqual(prev);
      prev = c;
    }
  });

  it('survives junk input and short precision', () => {
    const r = rothSolutions(a, t, Number.NaN, Number.NaN);
    expect(r.solutions.every((s) => Number.isFinite(s.exponent))).toBe(true);
    const short = rothSolutions(numberValue('cbrt2', 40), numberCF('cbrt2', 40), 3, 100);
    expect(short.complete).toBe(false);
    expect(rothSolutions(a, t, 1, 1e9).muMin).toBe(ROTH_MU_MIN);
  });

  it('works for each algebraic number offered', () => {
    for (const id of ['cbrt3', 'root4of2', 'plastic', 'sqrt2'] as const) {
      const r = rothSolutions(numberValue(id, 260), numberCF(id, 260), ROTH_MU_MIN, 100);
      expect(r.complete, id).toBe(true);
    }
  });
});

describe('Liouville’s constant', () => {
  it('bounds every convergent from below', () => {
    for (const id of ['sqrt2', 'cbrt2', 'root4of2', 'plastic', 'phi'] as const) {
      const info = NUMBERS[id];
      const a = numberValue(id, 300);
      const c = liouvilleConstant(info.poly!, Math.sqrt(2));
      const rows = liouvilleRows(a, info.poly!, convergents(numberCF(id, 300)).slice(0, 40));
      for (const r of rows) expect(r.log10scaled, `${id} ${r.p}/${r.q}`).toBeGreaterThanOrEqual(Math.log10(c));
    }
    expect(liouvilleConstant([-2, 0, 0, 1], Number.NaN)).toBeGreaterThan(0);
  });

  it('checks the truncations of Σ10^(−k!) exactly', () => {
    const L = liouvilleInterval('factorial', 800);
    const t = truncations('factorial', 10, 5);
    for (let k = 1; k <= 5; k++) {
      const { p, q } = truncationFraction('factorial', k);
      const exact = -log10Error(L, p, q) / (q.toString().length - 1);
      expect(exact).toBeCloseTo(t[k - 1].exponent, 6);
    }
    expect(truncationFraction('factorial', Number.NaN).q).toBe(BigInt(10));
    expect(liouvilleInterval('square', Number.NaN).scale).toBe(BigInt(10) ** BigInt(100));
  });
});
