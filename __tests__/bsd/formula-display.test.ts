import { describe, expect, it } from 'vitest';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { bsdTerms } from '@/lib/bsd/formula';
import {
  ISOGENY_CLASS_11,
  TERM_ORDER,
  apTable,
  balanceColumn,
  balanceProduct,
  beamAngle,
  computeBreakdown,
  computeStep,
  formatDistance,
  formatFixed,
  formatTorsionPoint,
  lmfdbValue,
  logPosition,
  solveForSha,
  summariseSha,
  termValue,
} from '@/lib/bsd/formula-display';

describe('the formula, term by term', () => {
  it('fills in the same numbers as bsdTerms for every catalogue curve', () => {
    for (const e of CATALOGUE) {
      const b = computeBreakdown(e);
      const t = bsdTerms(e);
      expect(b.analyticRank).toBe(t.analyticRank);
      expect(b.analyticRank).toBe(e.rank);
      expect(b.rankFromPoints).toBe(e.rank);
      expect(b.leading).toBeCloseTo(t.leading, 14);
      expect(b.realPeriod).toBe(t.realPeriod);
      expect(b.regulator).toBe(t.regulator);
      expect(b.tamagawa).toEqual(t.tamagawa);
      expect(b.tamagawaProduct).toBe(t.tamagawaProduct);
      expect(b.torsionOrder).toBe(t.torsionOrder);
      expect(b.shaAnalytic).not.toBeNull();
      expect(b.shaAnalytic!).toBeCloseTo(t.shaAnalytic, 10);
      expect(b.nearest!.square).toBe(e.sha);
      expect(b.nearest!.error).toBeLessThan(1e-6);
      expect(b.generatorHeights).toHaveLength(e.rank);
      for (const h of b.generatorHeights) expect(h).toBeGreaterThan(0);
      // The right side without Sha, times Sha, gives the left side back.
      expect(b.rightWithoutSha * b.shaAnalytic!).toBeCloseTo(b.leading, 12);
    }
  });

  it('agrees with the LMFDB values the catalogue holds', () => {
    for (const e of CATALOGUE) {
      const b = computeBreakdown(e);
      for (const key of TERM_ORDER) {
        const ref = lmfdbValue(e, key);
        const v = termValue(b, key);
        if (ref === null) continue;
        expect(v).not.toBeNull();
        expect(Math.abs(v! - ref)).toBeLessThan(key === 'sha' ? 1e-6 : 1e-9);
      }
    }
    expect(lmfdbValue(getEntry('571a1'), 'period')).toBeNull();
    expect(lmfdbValue(getEntry('571a1'), 'sha')).toBe(4);
  });

  it('sets a rank-0 regulator to 1 and finds the torsion of 11a1 and 15a1', () => {
    const b = computeBreakdown(getEntry('11a1'));
    expect(b.regulator).toBe(1);
    expect(b.generatorHeights).toEqual([]);
    expect(b.torsion.map(formatTorsionPoint)).toEqual(expect.arrayContaining(['O', '(5, 5)', '(16, −61)']));
    const fifteen = computeBreakdown(getEntry('15a1')).torsion.map(formatTorsionPoint);
    expect(fifteen).toContain('(−13/4, 9/8)');
    expect(fifteen).toHaveLength(8);
  });

  it('refuses to solve for Sha before the other terms exist, or with unusable ones', () => {
    const e = getEntry('37a1');
    const partial = computeStep(e, 'sha', { leading: 0.3 });
    expect(partial.shaAnalytic).toBeNull();
    expect(partial.nearest).toBeNull();
    expect(termValue(partial, 'sha')).toBeNull();
    expect(termValue({}, 'period')).toBeNull();
    expect(solveForSha(1, 0)).toBeNull();
    expect(solveForSha(NaN, 1)).toBeNull();
    expect(solveForSha(1, Infinity)).toBeNull();
    expect(solveForSha(0, 1)).toBeNull();
    expect(solveForSha(4, 1)).toBe(4);
  });
});

describe('the catalogue table', () => {
  it('finds every order of Sha within 10⁻⁶ of a square, three of them above 1', () => {
    const rows = CATALOGUE.map((e) => ({ label: e.label, b: computeBreakdown(e) }));
    const s = summariseSha(rows);
    expect(s.count).toBe(16);
    expect(s.allSquares).toBe(true);
    expect(s.worstDistance).toBeLessThan(1e-6);
    expect(s.nontrivial).toEqual(['571a1', '182b3', '210e8']);
    expect(summariseSha([]).allSquares).toBe(false);
  });

  it('places values on the log scale and clamps the ends', () => {
    expect(logPosition(1, 1, 16)).toBe(0);
    expect(logPosition(16, 1, 16)).toBe(1);
    expect(logPosition(4, 1, 16)).toBeCloseTo(0.5, 12);
    expect(logPosition(0, 1, 16)).toBe(0);
    expect(logPosition(NaN, 1, 16)).toBe(0);
    expect(logPosition(100, 1, 16)).toBe(1);
  });

  it('formats numbers and distances without NaN', () => {
    expect(formatFixed(-0.25, 3)).toBe('−0.250');
    expect(formatFixed(-1e-9, 3)).toBe('0.000');
    expect(formatFixed(NaN, 3)).toBe('—');
    expect(formatFixed(null, 3)).toBe('—');
    expect(formatDistance(3.2e-11)).toBe('3 × 10⁻¹¹');
    expect(formatDistance(1.04e-13)).toBe('10⁻¹³');
    expect(formatDistance(9.7e-8)).toBe('10⁻⁷');
    expect(formatDistance(0)).toBe('below 10⁻¹⁵');
    expect(formatDistance(0.25)).toBe('0.250');
    expect(formatDistance(Infinity)).toBe('—');
    expect(formatDistance(-1)).toBe('—');
  });
});

describe('the isogeny class 11a', () => {
  const entries = ISOGENY_CLASS_11.map(getEntry);

  it('has the same a_p for every prime below 200', () => {
    const t = apTable(entries, 199);
    expect(t.allAgree).toBe(true);
    expect(t.primes).toHaveLength(46);
    expect(t.rows[0].slice(0, 5)).toEqual([-2, -1, 1, -2, 1]);
  });

  it('balances: Ω · ∏c / tors² equals the shared L(E, 1) on all three curves', () => {
    const cols = entries.map((e) => balanceColumn(computeBreakdown(e)));
    expect(cols.map((c) => c.torsionOrder)).toEqual([5, 1, 5]);
    expect(cols.map((c) => c.tamagawaProduct)).toEqual([5, 1, 1]);
    expect(cols[1].omega * 5).toBeCloseTo(cols[0].omega, 12);
    expect(cols[0].omega * 5).toBeCloseTo(cols[2].omega, 12);
    for (const c of cols) {
      expect(Math.abs(c.lValue - 0.25384186085591068)).toBeLessThan(1e-10);
      expect(Math.abs(c.product - c.lValue)).toBeLessThan(1e-10);
      expect(Math.abs(c.lValue - cols[0].lValue)).toBeLessThan(1e-12);
    }
  });

  it('tilts the beam the right way and only when unbalanced', () => {
    expect(beamAngle(1, 1)).toBe(0);
    expect(beamAngle(5, 1)).toBeGreaterThan(0);
    expect(beamAngle(1, 5)).toBeLessThan(0);
    expect(beamAngle(1e9, 1)).toBeLessThanOrEqual(0.35);
    expect(beamAngle(0, 1)).toBe(0);
    expect(beamAngle(NaN, 1)).toBe(0);
    expect(balanceProduct(1, 1, 0)).toBeNaN();
    expect(balanceProduct(1.2692093042795534, 5, 5)).toBeCloseTo(0.25384186085591068, 14);
  });
});
