import { describe, expect, it } from 'vitest';
import {
  BERSTEL,
  BERSTEL_REVERSED,
  advanceCensus,
  amorosoViadaTower,
  amorosoViadaWorst,
  boundTower,
  describeDigits,
  hankel3,
  isNormalised,
  iteratedLog10,
  newCensus,
  runCensus,
  towerFromLn2,
  towerFromLn3,
  towerLog10,
  trivialRelation,
  zerosBelow,
} from '@/lib/skolem/zero-count';
import { makeRecurrence, negativeZeros, terms, zerosOf } from '@/lib/skolem/recurrence';
import { ZERO_RECORDS } from '@/lib/skolem/data';

describe('iterated logarithms of huge bounds', () => {
  it('agrees with direct computation where the numbers fit', () => {
    // N = e^(e^2): log₁₀ N = e²·log₁₀e.
    const t = towerFromLn2(2);
    expect(towerLog10(t, 1)).toBeCloseTo(Math.exp(2) * Math.LOG10E, 10);
    expect(towerLog10(t, 2)).toBeCloseTo(Math.log10(Math.exp(2) * Math.LOG10E), 10);
    expect(towerLog10(t, 3)).toBeCloseTo(Math.log10(Math.log10(Math.exp(2) * Math.LOG10E)), 10);
    // Amoroso–Viada with k = 2, a = 1: 16^512 has 617 digits.
    expect(towerLog10(amorosoViadaTower(2, 1), 1)).toBeCloseTo(512 * Math.log10(16), 8);
  });

  it('stays finite where the bound itself overflows', () => {
    // Schmidt at order 3: ln ln N = 3^9 = 19683, so log₁₀ log₁₀ N = 19683·log₁₀e + log₁₀(log₁₀e).
    const s = boundTower('schmidt', 3)!;
    expect(towerLog10(s, 1)).toBe(Infinity);
    expect(towerLog10(s, 2)).toBeCloseTo(19683 * Math.LOG10E + Math.log10(Math.LOG10E), 6);
    // Order 12: only the third level is finite.
    const s12 = boundTower('schmidt', 12)!;
    expect(Number.isFinite(towerLog10(s12, 3))).toBe(true);
    expect(towerLog10(s12, 3)).toBeCloseTo(36 * Math.log10(12) + Math.log10(Math.LOG10E), 6);
    expect(describeDigits(s12)).toMatch(/^10\^\(3\.08 × 10³⁸\)$/);
    expect(describeDigits(amorosoViadaTower(2, 1))).toBe('617');
    expect(describeDigits(boundTower('schmidt', 3)!)).toBe('10^8,548');
    expect(describeDigits(boundTower('ess', 3)!)).toBe('8.61 × 10¹⁰');
  });

  it('computes each published bound and orders them as the literature says', () => {
    for (const t of [3, 4, 5, 6, 8, 10]) {
      const schmidt = towerLog10(boundTower('schmidt', t)!, 3);
      const allen = towerLog10(boundTower('allen', t)!, 3);
      const ess = towerLog10(boundTower('ess', t)!, 3);
      const av = towerLog10(boundTower('amoroso-viada', t, { simple: true })!, 3);
      // Allen improves Schmidt; Amoroso–Viada saves an exponential on Schmidt.
      expect(allen).toBeLessThan(schmidt);
      expect(av).toBeLessThan(allen);
      expect(ess).toBeLessThan(allen);
      for (const v of [schmidt, allen, ess, av]) expect(Number.isFinite(v)).toBe(true);
    }
    // ESS is stated from order 3.
    expect(boundTower('ess', 2)).toBeNull();
    // Every bound dwarfs every known record.
    for (const r of ZERO_RECORDS) {
      for (const id of ['schmidt', 'allen', 'amoroso-viada'] as const) {
        expect(towerLog10(boundTower(id, r.order)!, 1)).toBeGreaterThan(Math.log10(r.count) + 2);
      }
    }
  });

  it('takes the worst root pattern for the general Amoroso–Viada bound', () => {
    const w = amorosoViadaWorst(4);
    expect(w.k + w.a - 1).toBe(4);
    expect(towerLog10(w.tower, 2)).toBeGreaterThanOrEqual(towerLog10(amorosoViadaTower(4, 1), 2));
    expect(iteratedLog10(6, 3)).toBe(-Infinity);
    expect(towerLog10(towerFromLn3(1), 2)).toBeCloseTo(Math.log10(Math.exp(Math.E) * Math.LOG10E), 10);
  });
});

describe('the order-3 census', () => {
  it('normalises away scaling, sign and the (−1)ⁿ twist', () => {
    expect(isNormalised([2, -4, 4], [0, 0, 1])).toBe(true);
    expect(isNormalised([2, -4, 4], [0, 0, -1])).toBe(false);
    expect(isNormalised([2, -4, 4], [0, 0, 2])).toBe(false);
    expect(isNormalised([-2, -4, -4], [0, 0, 1])).toBe(false);
    expect(isNormalised([1, 1, 0], [0, 0, 1])).toBe(false);
  });

  it('counts zeros exactly, matching a direct run', () => {
    expect(zerosBelow([2, -4, 4], [0, 0, 1], 200)).toEqual([0, 1, 4, 6, 13, 52]);
    expect(zerosBelow([2, -4, 4], [0, 0, 1], 52)).toEqual([0, 1, 4, 6, 13]);
    const r = makeRecurrence([1, 0, -1], [0, 1, 0]);
    expect(zerosBelow([1, 0, -1], [0, 1, 0], 300)).toEqual(zerosOf(terms(r, 300).values));
    // A sequence of lower order is detected by its Hankel determinant.
    expect(hankel3([1, 1, 0], [1, 1, 2])).toBe(BigInt(0));
    expect(hankel3([2, -4, 4], [0, 0, 1])).not.toBe(BigInt(0));
  });

  it('finds Beukers’ bound: at most six zeros, and every six-zero sequence is Berstel’s, shifted', () => {
    const s = runCensus({ coeffRange: 4, initRange: 2, horizon: 200 });
    expect(s.histogram.length - 1).toBe(6);
    expect(s.records.length).toBeGreaterThan(0);
    for (const r of s.records) {
      expect(r.zeros).toHaveLength(6);
      const rel = trivialRelation(makeRecurrence(r.coeffs, r.init), BERSTEL);
      expect(rel, JSON.stringify(r)).not.toBeNull();
    }
    expect(s.records.some((r) => r.init.join() === '0,0,1' && r.coeffs.join() === '2,-4,4')).toBe(true);
    expect(s.degenerate).toBeGreaterThan(0);
    expect(s.examined + s.degenerate + s.lowerOrder).toBeGreaterThan(10000);
  }, 20_000);

  it('without Berstel’s coefficients in the box, nothing reaches six', () => {
    const s = runCensus({ coeffRange: 3, initRange: 2, horizon: 200 });
    expect(s.histogram.length - 1).toBe(5);
  });

  it('advances in chunks to the same result as one run', () => {
    const settings = { coeffRange: 2, initRange: 1, horizon: 60 };
    const whole = runCensus(settings);
    const s = newCensus(settings);
    const cache = new Map<string, boolean>();
    while (!s.done) advanceCensus(s, 97, cache);
    expect(s.histogram).toEqual(whole.histogram);
    expect(s.examined).toBe(whole.examined);
  });

  it('handles the smallest box and horizon', () => {
    const s = runCensus({ coeffRange: 1, initRange: 1, horizon: 1 });
    expect(s.done).toBe(true);
    expect(s.settings.horizon).toBe(8);
    expect(s.histogram.every((x) => Number.isFinite(x))).toBe(true);
  });
});

describe('trivial transformations of Berstel’s sequence', () => {
  it('recognises shifts, including shifts to before u(0), and the twist', () => {
    expect(trivialRelation(BERSTEL, BERSTEL)).toEqual({ shift: 0, twisted: false });
    expect(trivialRelation(makeRecurrence([2, -4, 4], [0, 1, 2]), BERSTEL)).toEqual({ shift: 1, twisted: false });
    // u(−1) = 1/4, u(0) = u(1) = 0: the start (1, 0, 0) is Berstel’s sequence one step earlier.
    expect(trivialRelation(makeRecurrence([2, -4, 4], [1, 0, 0]), BERSTEL)).toEqual({ shift: -1, twisted: false });
    expect(trivialRelation(makeRecurrence([-2, -4, -4], [0, 0, 3]), BERSTEL)).toEqual({ shift: 0, twisted: true });
    expect(trivialRelation(makeRecurrence([1, 0, -1], [0, 1, 0]), BERSTEL)).toBeNull();
    expect(trivialRelation(makeRecurrence([2, -4, 4], [1, 2, 3]), BERSTEL)).toBeNull();
  });

  it('runs Berstel’s sequence backwards: 2ⁿ·u(13 − n) has zeros at 13 minus Berstel’s', () => {
    expect(zerosOf(terms(BERSTEL_REVERSED, 100).values)).toEqual([0, 7, 9, 12, 13]);
    expect(negativeZeros(BERSTEL_REVERSED, 100)).toEqual([-39]);
    // Check the scaling against Berstel’s own terms: w(n)·u(13 − m) = w(m)·u(13 − n)·2^(n − m).
    const u = terms(BERSTEL, 14).values;
    const w = terms(BERSTEL_REVERSED, 14).values;
    for (let n = 0; n <= 13; n++) expect(w[n] * BigInt(2) ** BigInt(13 - n) * u[12]).toBe(w[1] * BigInt(2) ** BigInt(12) * u[13 - n]);
  });
});
