import { describe, expect, it } from 'vitest';
import {
  bigFromLog,
  firstPassage,
  geometricPmf,
  logUniformBig,
  meanVariance,
  nu2,
  oddPart,
  orbitValuations,
  pairTable,
  predictedPassage,
  randomWithDigits,
  slowBoundValue,
  syracuseStep,
  totalVariation,
  valuationTable,
  valuationsOfOddRange,
} from '@/lib/collatz/syracuse';
import { advanceDensityRun, inDensitySet, lawShape, pushforward, startDensityRun } from '@/lib/collatz/density';
import { orbit, stoppingTime } from '@/lib/collatz/core';
import { mulberry32 } from '@/lib/rl/random';

const B = (n: number | string) => BigInt(n);

describe('the Syracuse map', () => {
  it('computes 2-adic valuations and odd parts', () => {
    expect(nu2(B(1))).toBe(0);
    expect(nu2(B(96))).toBe(5);
    expect(nu2(B(2) ** B(100))).toBe(100);
    expect(nu2(-B(12))).toBe(2);
    expect(() => nu2(B(0))).toThrow();
    expect(oddPart(B(96))).toBe(B(3));
  });

  it('matches the values in Tao’s paper: Syr(1) = 1, Syr(3) = 5, Syr(5) = 1, Syr(7) = 11', () => {
    expect(syracuseStep(B(1))).toEqual({ next: B(1), a: 2 });
    expect(syracuseStep(B(3))).toEqual({ next: B(5), a: 1 });
    expect(syracuseStep(B(5))).toEqual({ next: B(1), a: 4 });
    expect(syracuseStep(B(7))).toEqual({ next: B(11), a: 1 });
    expect(() => syracuseStep(B(4))).toThrow();
  });

  it('the valuations along an orbit add up to the even steps of the Collatz orbit', () => {
    const { valuations, reachedOne } = orbitValuations(B(27));
    expect(reachedOne).toBe(true);
    const o = orbit(B(27));
    expect(valuations.length).toBe(o.oddSteps);
    expect(valuations.reduce((a, b) => a + b, 0)).toBe(o.steps - o.oddSteps);
  });

  it('over 2^(k+1) consecutive odd numbers, ν₂(3N + 1) = a exactly 2^(k−a) times', () => {
    const k = 10;
    const values = valuationsOfOddRange(B(1_000_001), 2 ** (k + 1));
    for (let a = 1; a <= k; a++) expect(values.filter((v) => v === a).length).toBe(2 ** (k + 1 - a));
  });

  it('Geom(2) probabilities sum to 1 and the table has the right tail', () => {
    let s = 0;
    for (let a = 1; a < 60; a++) s += geometricPmf(a);
    expect(s).toBeCloseTo(1, 12);
    const { expected } = valuationTable([], 6);
    expect(expected.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 12);
    expect(geometricPmf(0)).toBe(0);
  });

  it('valuations along a long real orbit are close to Geom(2) and nearly independent', () => {
    // Not 2^k − 1, whose first k − 1 valuations are all 1.
    const start = randomWithDigits(mulberry32(2), 600);
    const { valuations } = orbitValuations(start);
    expect(valuations.length).toBeGreaterThan(2000);
    expect(orbitValuations(B(2) ** B(200) - B(1)).valuations.slice(0, 199).every((a) => a === 1)).toBe(true);
    const { observed, expected } = valuationTable(valuations, 8);
    expect(totalVariation(observed, expected)).toBeLessThan(0.06);
    const { mean } = meanVariance(valuations);
    expect(mean).toBeGreaterThan(1.8);
    expect(mean).toBeLessThan(2.2);
    const pairs = pairTable(valuations);
    expect(totalVariation(pairs.observed.flat(), pairs.expected.flat())).toBeLessThan(0.08);
  });

  it('draws random numbers of the requested size, reproducibly', () => {
    const r1 = mulberry32(3);
    const r2 = mulberry32(3);
    const a = randomWithDigits(r1, 50);
    expect(a.toString().length).toBe(50);
    expect(randomWithDigits(r2, 50)).toBe(a);
    const rng = mulberry32(9);
    for (let i = 0; i < 50; i++) {
      const n = logUniformBig(rng, 20, 40);
      expect(n.toString().length).toBeGreaterThanOrEqual(21);
      expect(n.toString().length).toBeLessThanOrEqual(40);
    }
  });

  it('turns logarithms into BigInts', () => {
    expect(bigFromLog(Math.log(1000))).toBe(B(999)); // floor of e^ln(1000) in floating point
    expect(bigFromLog(0)).toBe(B(1));
    const big = bigFromLog(100 * Math.log(10));
    expect(big.toString().length).toBe(101);
  });

  it('first passage below f(N) for slow f, against the random-walk prediction', () => {
    expect(firstPassage(B(27), B(27))).toEqual({ steps: stoppingTime(B(27)), value: B(23) });
    expect(firstPassage(B(27), B(2)).steps).toBe(111);
    expect(firstPassage(B(27), B(2), 50).steps).toBeNull();
    const rng = mulberry32(1);
    let ratio = 0;
    const M = 40;
    for (let i = 0; i < M; i++) {
      const n = randomWithDigits(rng, 60);
      const f = slowBoundValue('log-log', n);
      expect(f).toBeGreaterThanOrEqual(B(2));
      const p = firstPassage(n, f);
      expect(p.steps).not.toBeNull();
      expect(p.value < f).toBe(true);
      ratio += p.steps! / predictedPassage(n, f);
    }
    expect(ratio / M).toBeGreaterThan(0.8);
    expect(ratio / M).toBeLessThan(1.2);
  });
});

describe('natural and logarithmic density', () => {
  it('recognises the sets', () => {
    expect(inDensitySet('leading-1', 1999)).toBe(true);
    expect(inDensitySet('leading-9', 95)).toBe(true);
    expect(inDensitySet('drops-fast', 5)).toBe(true);
    expect(inDensitySet('drops-fast', 7)).toBe(false);
    expect(inDensitySet('drops-fast', 1)).toBe(false);
  });

  it('leading digit 1 has no natural density but logarithmic density near log₁₀ 2', () => {
    const run = advanceDensityRun(startDensityRun(), 'leading-1', 2_000_000);
    const at = (x: number) => run.points.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best));
    expect(at(1_999_999).natural).toBeGreaterThan(0.5);
    expect(at(999_999).natural).toBeLessThan(0.12);
    expect(Math.abs(run.points[run.points.length - 1].logarithmic - Math.log10(2))).toBeLessThan(0.06);
    const fast = advanceDensityRun(startDensityRun(), 'drops-fast', 100_000);
    expect(fast.points[fast.points.length - 1].natural).toBeCloseTo(0.75, 3);
  });

  it('a log-uniform start keeps its shape under real Syracuse steps; a uniform start does not', () => {
    const common = { lo: 4, hi: 20, samples: 1500, steps: 12, seed: 5 };
    const log = pushforward({ ...common, law: 'logarithmic' });
    const uni = pushforward({ ...common, law: 'uniform' });
    expect(log.fitBefore.distance).toBeLessThan(0.1);
    expect(uni.fitBefore.distance).toBeLessThan(0.1);
    expect(uni.fitAfter.distance).toBeGreaterThan(log.fitAfter.distance + 0.1);
    // The mean shift is close to 12 log₁₀(3/4).
    expect(log.meanShift).toBeGreaterThan(12 * Math.log10(0.75) - 0.5);
    expect(log.meanShift).toBeLessThan(12 * Math.log10(0.75) + 0.5);
  });

  it('the ideal shapes are distributions', () => {
    for (const law of ['logarithmic', 'uniform'] as const) {
      const h = lawShape(law, 4, 20, -1.3, 48);
      expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
      expect(Math.min(...h)).toBeGreaterThanOrEqual(0);
    }
  });
});
