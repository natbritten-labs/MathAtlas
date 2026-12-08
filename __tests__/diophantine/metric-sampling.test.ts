import { describe, expect, it } from 'vitest';
import {
  createSampler,
  expectedCount,
  expectedReducedCount,
  khintchineCounts,
  PSI,
  randomAlpha15,
  runningGeometricMean,
  sampleContinuedFractions,
  sampleOne,
  seededRandom,
} from '@/lib/diophantine/metric';
import { numberValue } from '@/lib/diophantine/numbers';
import { E_CF, PI_CF } from '@/lib/diophantine/oeis-data';

describe('streaming sampler', () => {
  it('produces the same numbers as the batch sampler', () => {
    const next = createSampler(11, 80);
    const batch = sampleContinuedFractions(11, 5, 80);
    for (let i = 0; i < 5; i++) expect(next().terms).toEqual(batch[i].terms);
  });

  it('survives junk digits and gives finite logs', () => {
    const s = createSampler(1, Number.NaN)();
    expect(s.terms.length).toBeGreaterThan(10);
    expect(s.logQ.every(Number.isFinite)).toBe(true);
    expect(createSampler(1, 1e9)().terms.length).toBeGreaterThan(100);
  });

  it('reads π and e from their values, matching the OEIS', () => {
    expect(sampleOne(numberValue('pi', 200)).terms.slice(0, 40)).toEqual(PI_CF.slice(1, 41));
    expect(sampleOne(numberValue('e', 200)).terms.slice(0, 40)).toEqual(E_CF.slice(1, 41));
  });
});

describe('Duffin–Schaeffer expectation', () => {
  it('weights by φ(q)/q, which averages 6/π²', () => {
    const psi = PSI['one-over-q'].psi;
    const all = expectedCount(psi, 100_000);
    const red = expectedReducedCount(psi, 100_000);
    expect(red).toBeLessThan(all);
    expect(red / all).toBeGreaterThan(0.55);
    expect(red / all).toBeLessThan(0.65);
    expect(Number.isFinite(expectedReducedCount(psi, Number.NaN))).toBe(true);
    expect(Number.isFinite(expectedReducedCount(psi, 1e12))).toBe(true);
  });

  it('counts reduced solutions near the reduced expectation', () => {
    const rand = seededRandom(5);
    const alphas = Array.from({ length: 20 }, () => randomAlpha15(rand));
    const psi = PSI['one-over-q'].psi;
    const red = khintchineCounts(alphas, psi, 100_000, [100_000], true);
    const mean = red.reduce((s, c) => s + c[0], 0) / red.length;
    const ratio = mean / expectedReducedCount(psi, 100_000);
    expect(ratio).toBeGreaterThan(0.5);
    expect(ratio).toBeLessThan(1.5);
  });
});

describe('running geometric mean', () => {
  it('tracks the mean after each term', () => {
    expect(runningGeometricMean([1, 4, 2])).toEqual([1, 2, 2]);
    expect(runningGeometricMean([])).toEqual([]);
  });
});

describe('expected curves and checkpoints', () => {
  it('agree with the plain sums and stay in range', async () => {
    const { expectedCurve, logCheckpoints } = await import('@/lib/diophantine/metric');
    const psi = PSI['one-over-q-log-q'].psi;
    const cps = logCheckpoints(1e6);
    expect(cps[0]).toBe(10);
    expect(cps[cps.length - 1]).toBe(1_000_000);
    expect(cps.every((c, i) => i === 0 || c > cps[i - 1])).toBe(true);
    const curve = expectedCurve(psi, cps);
    expect(curve[curve.length - 1]).toBeCloseTo(expectedCount(psi, 1e6), 6);
    expect(expectedCurve(psi, cps, true).at(-1)).toBeCloseTo(expectedReducedCount(psi, 1e6), 6);
    expect(logCheckpoints(Number.NaN)).toEqual([10]);
    expect(logCheckpoints(1e12).at(-1)).toBe(1_000_000);
    // A convergent ψ has a bounded expectation; a divergent one keeps growing.
    const conv = expectedCurve(PSI['one-over-q-log2-q'].psi, cps);
    expect(conv.at(-1)! - conv[Math.floor(cps.length / 2)]).toBeLessThan(0.5);
    expect(curve.at(-1)! - curve[Math.floor(cps.length / 2)]).toBeGreaterThan(0.5);
  });
});
