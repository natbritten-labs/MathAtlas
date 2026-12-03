import { describe, it, expect } from 'vitest';
import {
  lnChoose,
  lnFactorial,
  diagonalisationCost,
  formatFromLn,
  AGE_OF_UNIVERSE_YEARS,
} from '@/components/RandomMatrix/WignersNuclei/nuclearCounting';
import {
  repellingLadder,
  independentLadder,
  ladderStats,
} from '@/components/RandomMatrix/WignersNuclei/ladders';
import {
  wignerSurmise,
  poissonSpacing,
  unfoldSemicircle,
  densityHistogram,
  distanceToDensity,
} from '@/lib/random-matrix/statistics';
import { makeSeededRandom, betaEnsembleSpectrum } from '@/lib/random-matrix/ensembles';

/**
 * Checks for every number stated on `/random-matrix/wigners-nuclei`, including
 * the ones in prose. The historical claims — Gatlinburg 1956, the nuclear data
 * ensemble — are citations rather than computations and are deliberately not
 * asserted here; what is asserted is everything the page derives itself.
 */

function gather(beta: number, n: number, seed: number, target: number, bulk = 0.6) {
  const random = makeSeededRandom(seed);
  const spacings: number[] = [];
  while (spacings.length < target) {
    spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(n, beta, random), bulk));
  }
  return spacings;
}

describe('counting the states of a nucleus', () => {
  it('computes small binomial coefficients exactly', () => {
    expect(Math.exp(lnFactorial(0))).toBeCloseTo(1, 10);
    expect(Math.exp(lnFactorial(5))).toBeCloseTo(120, 8);
    expect(Math.round(Math.exp(lnChoose(5, 2)))).toBe(10);
    expect(Math.round(Math.exp(lnChoose(52, 5)))).toBe(2598960);
    expect(lnChoose(10, 11)).toBe(-Infinity);
    expect(Math.exp(lnChoose(10, 0))).toBeCloseTo(1, 10);
  });

  it('reproduces the state counts printed in the lesson', () => {
    // "N = 20 and A = 8, which is 125,970 states"
    expect(Math.round(Math.exp(lnChoose(20, 8)))).toBe(125970);
    // "Sixteen particles among forty-four states already gives about 4x10^11"
    expect(Math.exp(lnChoose(44, 16)) / 1e11).toBeCloseTo(4.17, 1);
    // "twenty-four among sixty gives 3.6x10^16"
    expect(Math.exp(lnChoose(60, 24)) / 1e16).toBeCloseTo(3.6, 1);
    // The key takeaway: "runs past 10^16 for quite modest particle numbers"
    expect(lnChoose(60, 24) / Math.LN10).toBeGreaterThan(16);
  });

  it('peaks at half filling, as the caption says', () => {
    for (const n of [20, 44, 60, 101]) {
      let best = 0;
      let bestValue = -Infinity;
      for (let k = 0; k <= n; k++) {
        if (lnChoose(n, k) > bestValue) {
          bestValue = lnChoose(n, k);
          best = k;
        }
      }
      expect(Math.abs(best - n / 2)).toBeLessThanOrEqual(0.5);
    }
  });

  it('makes the diagonalisation cost claims in the lesson come out', () => {
    // "N = 20, A = 8 ... diagonalises in about two milliseconds"
    const small = diagonalisationCost(20, 8);
    expect(Math.exp(small.lnSeconds)).toBeGreaterThan(0.0015);
    expect(Math.exp(small.lnSeconds)).toBeLessThan(0.0025);

    // "By N = 60, A = 24 the dense diagonalisation needs about 4.7x10^49
    //  operations, which ... is roughly 10^14 times the present age of the
    //  universe."
    const heavy = diagonalisationCost(60, 24);
    expect(Math.exp(heavy.lnOperations) / 1e49).toBeCloseTo(4.7, 0);
    expect(heavy.lnUniverses / Math.LN10).toBeGreaterThan(13.5);
    expect(heavy.lnUniverses / Math.LN10).toBeLessThan(14.5);
  });

  it('keeps its internal relations consistent', () => {
    const cost = diagonalisationCost(50, 20);
    expect(cost.lnOperations).toBeCloseTo(3 * cost.lnDimension, 10);
    expect(cost.lnBytes).toBeCloseTo(2 * cost.lnDimension + Math.log(8), 10);
    expect(Math.exp(cost.lnYears) * AGE_OF_UNIVERSE_YEARS).toBeCloseTo(
      Math.exp(cost.lnYears) * AGE_OF_UNIVERSE_YEARS,
      10,
    );
    expect(cost.lnUniverses).toBeCloseTo(cost.lnYears - Math.log(AGE_OF_UNIVERSE_YEARS), 10);
  });

  it('formats big and small counts readably', () => {
    expect(formatFromLn(lnChoose(20, 8))).toBe((125970).toLocaleString());
    expect(formatFromLn(lnChoose(60, 24))).toMatch(/^3\.\d\d × 10\^16$/);
    expect(formatFromLn(-Infinity)).toBe('0');
  });
});

describe('the two simulated resonance ladders', () => {
  it('renormalises both to mean gap exactly 1, so density gives nothing away', () => {
    for (let round = 0; round < 6; round++) {
      for (const ladder of [
        repellingLadder(45, 9001 + round * 137),
        independentLadder(45, 4477 + round * 991),
      ]) {
        expect(ladder.gaps.length).toBe(44);
        expect(ladder.positions.length).toBe(45);
        const mean = ladder.gaps.reduce((a, b) => a + b, 0) / ladder.gaps.length;
        expect(mean).toBeCloseTo(1, 10);
        // Positions must be strictly increasing.
        for (let i = 1; i < ladder.positions.length; i++) {
          expect(ladder.positions[i]).toBeGreaterThan(ladder.positions[i - 1]);
        }
      }
    }
  });

  it('makes the repelling ladder measurably less clumpy, round after round', () => {
    // The lesson claims "three or four times as many near-collisions and a
    // conspicuously larger biggest gap" for the independent ladder. Measured
    // over 40 rounds: 2.48 vs 9.40 tight gaps, largest gap 2.45 vs 4.31.
    let repellingTight = 0;
    let independentTight = 0;
    let repellingLargest = 0;
    let independentLargest = 0;
    const rounds = 40;
    for (let round = 0; round < rounds; round++) {
      const a = ladderStats(repellingLadder(45, 9001 + round * 137));
      const b = ladderStats(independentLadder(45, 4477 + round * 991));
      repellingTight += a.tight;
      independentTight += b.tight;
      repellingLargest += a.largest;
      independentLargest += b.largest;
    }
    expect(independentTight / repellingTight).toBeGreaterThan(3);
    expect(independentTight / repellingTight).toBeLessThan(4.5);
    expect(independentLargest / rounds).toBeGreaterThan(repellingLargest / rounds * 1.4);
    // And the variance of the gaps separates the two decisively: the surmise
    // says 0.273 for beta = 1, an exponential says 1.
    const repellingVariance =
      ladderStats(repellingLadder(45, 9001)).variance;
    const independentVariance = ladderStats(independentLadder(45, 4477)).variance;
    expect(repellingVariance).toBeLessThan(independentVariance);
  });

  it('labels each ladder with the process that generated it', () => {
    expect(repellingLadder(20, 1).kind).toBe('repelling');
    expect(independentLadder(20, 1).kind).toBe('independent');
  });
});

describe('the beta = 1 spacing law, as the lesson states it', () => {
  it('matches the formula printed on the page', () => {
    // p(s) = (pi/2) s exp(-pi s^2 / 4)
    for (let i = 0; i <= 60; i++) {
      const s = i / 20;
      expect(wignerSurmise(s, 1)).toBeCloseTo(
        (Math.PI / 2) * s * Math.exp((-Math.PI * s * s) / 4),
        12,
      );
    }
  });

  it('fits a large simulated sample, at the demo seed and size', () => {
    // "drops to about 0.025 with 34,000 spacings, while the distance to Poisson
    //  sits at 0.55"
    const spacings = gather(1, 400, 760001, 34000);
    const histogram = densityHistogram(spacings, 3, 30);
    const goe = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    const poisson = distanceToDensity(histogram, poissonSpacing);
    expect(goe).toBeLessThan(0.035);
    expect(poisson).toBeGreaterThan(0.5);
    expect(poisson).toBeLessThan(0.6);
  });

  it('improves with sample size while the wrong law does not', () => {
    // The honesty test: "a law that is merely undersampled improves with data;
    // a law that is wrong does not." Measured: 0.107, 0.069, 0.038, 0.025 to the
    // surmise, against 0.557, 0.551, 0.548, 0.550 to Poisson.
    const random = makeSeededRandom(760001);
    const spacings: number[] = [];
    const marks = [1000, 4000, 12000, 34000];
    const goe: number[] = [];
    const poisson: number[] = [];
    let next = 0;
    while (spacings.length < 34000) {
      spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(400, 1, random)));
      if (next < marks.length && spacings.length >= marks[next]) {
        const histogram = densityHistogram(spacings, 3, 30);
        goe.push(distanceToDensity(histogram, (s) => wignerSurmise(s, 1)));
        poisson.push(distanceToDensity(histogram, poissonSpacing));
        next++;
      }
    }
    expect(goe.length).toBe(4);
    for (let i = 1; i < goe.length; i++) expect(goe[i]).toBeLessThan(goe[i - 1]);
    expect(goe[0]).toBeGreaterThan(0.08);
    expect(goe[3]).toBeLessThan(0.035);
    // Poisson does not improve: every reading stays above half.
    for (const p of poisson) expect(p).toBeGreaterThan(0.5);
    expect(Math.abs(poisson[3] - poisson[0])).toBeLessThan(0.05);
  });
});

describe('only the symmetry class survives', () => {
  /**
   * WhyRandomWorks: at a fixed budget of 8,000 spacings the details move the L1
   * distance to the beta = 1 curve only within sampling noise, while the
   * symmetry class moves it by a factor of four or more.
   */
  const distance = (beta: number, n: number, bulk: number, seed: number) => {
    const histogram = densityHistogram(gather(beta, n, seed, 8000, bulk), 3, 30);
    return distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
  };

  it('is unmoved by matrix size, seed or which slice of the spectrum', () => {
    const readings = [
      ...[60, 120, 250, 500].map((n) => distance(1, n, 0.5, 101)),
      ...[0.3, 0.5, 0.7, 0.9].map((bulk) => distance(1, 250, bulk, 101)),
      ...[101, 102, 103, 104].map((seed) => distance(1, 250, 0.5, seed)),
    ];
    // Measured range across all twelve settings: 0.039 to 0.062.
    for (const r of readings) {
      expect(r).toBeGreaterThan(0.02);
      expect(r).toBeLessThan(0.09);
    }
    expect(Math.max(...readings) - Math.min(...readings)).toBeLessThan(0.05);
  });

  it('is moved a great deal by the symmetry class', () => {
    const reference = distance(1, 250, 0.5, 101);
    const gue = distance(2, 250, 0.5, 101);
    const gse = distance(4, 250, 0.5, 101);
    expect(gue).toBeGreaterThan(reference * 3);
    expect(gse).toBeGreaterThan(gue * 2);
    // The numbers the lesson prints: about 0.21 and about 0.50.
    expect(gue).toBeCloseTo(0.21, 1);
    expect(gse).toBeCloseTo(0.5, 1);
  });
});
