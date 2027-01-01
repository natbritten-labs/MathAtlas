import { describe, expect, it } from 'vitest';
import { finitePopulationCorrection } from '@/lib/statistics/sampling';
import { meanInterval } from '@/lib/statistics/intervals';
import { normalCdf } from '@/lib/statistics/distributions';
import { mulberry32 } from '@/lib/statistics/random';
import { chooseSquares, COLUMNS, depthAt, estimate, LAKE_DEPTH, LAKE_WIDTH, makeLake, middleOf, SAMPLE_SIZES, SIDE, squareAt, SQUARES, trueSpread } from '@/lib/statistics/flamingos';

const lake = makeLake();
const { counts, truth } = lake;
const total = (xs: ArrayLike<number>) => Array.from(xs).reduce((a, b) => a + b, 0);

/** Many seeded samples of n squares */
function many(n: number, reps: number, seed: number) {
  const rng = mulberry32(seed);
  return Array.from({ length: reps }, () => estimate(counts, chooseSquares(rng, n)));
}
const RUNS = new Map(SAMPLE_SIZES.map((n) => [n as number, many(n, 20_000, 100 + n)]));
const spreadOf = (xs: number[]) => { const m = total(xs) / xs.length; return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1)); };

describe('the lake', () => {
  it('is the same on every visit, and its true count is the number of birds', () => {
    const again = makeLake();
    expect(again.truth).toBe(truth);
    expect(again.counts).toEqual(counts);
    expect(truth).toBe(lake.places.length / 2);
    expect(total(counts)).toBe(truth);
    expect(truth).toBeGreaterThan(20_000);
  });

  it('counts each bird in the square where it stands', () => {
    const own = new Array(SQUARES).fill(0);
    for (let i = 0; i < truth; i++) {
      const [x, z] = [lake.places[2 * i], lake.places[2 * i + 1]];
      const col = Math.floor((x + LAKE_WIDTH / 2) / SIDE);
      const row = Math.floor((z + LAKE_DEPTH / 2) / SIDE);
      own[row * COLUMNS + col]++;
    }
    expect(own).toEqual(Array.from(counts));
    for (const k of [0, 39, 512, 999]) expect(squareAt(...middleOf(k))).toBe(k);
    expect(squareAt(LAKE_WIDTH, 0)).toBe(-1);
  });

  it('is clumped: the counts vary far more than chance alone would make them', () => {
    const mean = truth / SQUARES;
    const variance = total(Array.from(counts, (c) => (c - mean) ** 2)) / SQUARES;
    // Birds scattered evenly would give a variance near the mean
    expect(variance / mean).toBeGreaterThan(20);
  });
});

describe('estimating from squares chosen by chance', () => {
  it('chooses different squares, each as often as any other', () => {
    const rng = mulberry32(4);
    const hits = new Array(SQUARES).fill(0);
    const reps = 20_000;
    for (let r = 0; r < reps; r++) {
      const s = chooseSquares(rng, 20);
      if (r < 200) expect(new Set(s).size).toBe(20);
      for (const k of s) hits[k]++;
    }
    const expected = (reps * 20) / SQUARES;
    const chi = hits.reduce((sum, h) => sum + (h - expected) ** 2 / expected, 0);
    // Close to chi-squared on 999 degrees of freedom, whose standard deviation is about 45
    expect(Math.abs(chi - 999)).toBeLessThan(200);
  });

  it('is unbiased: exactly, over every pair of squares', () => {
    let sum = 0;
    let squared = 0;
    let pairs = 0;
    for (let a = 0; a < SQUARES; a++) {
      for (let b = a + 1; b < SQUARES; b++) {
        const t = SQUARES * (counts[a] + counts[b]) / 2;
        sum += t;
        squared += (t - truth) ** 2;
        pairs++;
      }
    }
    expect(sum / pairs).toBeCloseTo(truth, 4);
    // The same sweep gives the exact spread for two squares, to hold against the formula
    expect(Math.sqrt(squared / pairs) / trueSpread(counts, 2)).toBeCloseTo(1, 8);
  });

  it('spreads as σ/√n with the finite population correction of the sampling lesson says', () => {
    const mean = truth / SQUARES;
    const sigma = Math.sqrt(total(Array.from(counts, (c) => (c - mean) ** 2)) / SQUARES);
    for (const n of SAMPLE_SIZES) {
      const theory = SQUARES * (sigma / Math.sqrt(n)) * finitePopulationCorrection(SQUARES, n);
      expect(trueSpread(counts, n) / theory).toBeCloseTo(1, 10);
      const totals = RUNS.get(n)!.map((e) => e.total);
      expect(spreadOf(totals) / theory).toBeGreaterThan(0.98);
      expect(spreadOf(totals) / theory).toBeLessThan(1.02);
      expect(Math.abs(total(totals) / totals.length - truth)).toBeLessThan((4 * theory) / Math.sqrt(totals.length));
    }
  });

  it('halves the spread with four times the squares, and a little more for the correction', () => {
    for (const [n, m] of [[20, 80], [40, 160]]) {
      const ratio = trueSpread(counts, m) / trueSpread(counts, n);
      expect(ratio).toBeCloseTo(0.5 * Math.sqrt((SQUARES - m) / (SQUARES - n)), 10);
      expect(Math.abs(ratio - 0.5)).toBeLessThan(0.04);
    }
  });

  it('makes a bell: the estimates follow the normal distribution closely', () => {
    for (const n of SAMPLE_SIZES) {
      const z = RUNS.get(n)!.map((e) => (e.total - truth) / trueSpread(counts, n)).sort((a, b) => a - b);
      let gap = 0;
      z.forEach((x, i) => { gap = Math.max(gap, Math.abs((i + 0.5) / z.length - normalCdf(x))); });
      expect(gap).toBeLessThan(0.03);
    }
  });

  it('gives the range of the lesson, with the correction', () => {
    const e = RUNS.get(20)![0];
    const plain = meanInterval(e.squares.map((k) => counts[k]), 0.95, 't');
    expect((e.hi - e.lo) / 2).toBeCloseTo(SQUARES * plain.margin * Math.sqrt(1 - 20 / SQUARES), 6);
    expect(e.total).toBeCloseTo(SQUARES * plain.mean, 8);
  });

  it('catches the true count about 95 times in 100, at every size on offer', () => {
    for (const n of SAMPLE_SIZES) {
      const rate = RUNS.get(n)!.filter((e) => e.lo <= truth && truth <= e.hi).length / 20_000;
      expect(rate).toBeGreaterThan(0.942);
      expect(rate).toBeLessThan(0.958);
    }
  });
});

describe('a handy choice', () => {
  it('misleads: squares with dry ground say too few, and the thickest squares too many', () => {
    const shore = Array.from({ length: SQUARES }, (_, k) => k).filter((k) => depthAt(...middleOf(k)) < 0.02);
    expect(shore.length).toBeGreaterThan(20);
    expect(estimate(counts, shore).total).toBeLessThan(0.5 * truth);
    const thick = Array.from({ length: SQUARES }, (_, k) => k).sort((a, b) => counts[b] - counts[a]).slice(0, 50);
    expect(estimate(counts, thick).total).toBeGreaterThan(2 * truth);
  });
});
