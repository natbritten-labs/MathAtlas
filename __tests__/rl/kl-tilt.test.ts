import { describe, expect, it } from 'vitest';
import {
  BIN_Y,
  DEFAULT_BUMPS,
  bestOfN,
  bestOfNCurve,
  bestOfNKL,
  betaGrid,
  expectation,
  goldPeak,
  kl,
  klFrontier,
  nGrid,
  proxyReward,
  referencePolicy,
  tabulate,
  tilt,
  trueReward,
  type RefShape,
} from '@/lib/rl/kl-tilt';

const SHAPES: RefShape[] = ['broad', 'narrow', 'two-modes'];
const gold = tabulate(trueReward);
const proxyAt = (shrink: number) => tabulate((y) => proxyReward(y, DEFAULT_BUMPS, shrink));

describe('the KL-regularised optimum', () => {
  it('is a normalised distribution, equal to π_ref at β = ∞', () => {
    for (const shape of SHAPES) {
      const ref = referencePolicy(shape);
      expect(ref.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      for (const beta of [100, 1, 0.1, 0.01, 0.002]) {
        const p = tilt(ref, proxyAt(1), beta);
        expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
        for (const v of p) expect(v).toBeGreaterThanOrEqual(0);
      }
      expect(kl(tilt(ref, proxyAt(1), Infinity), ref)).toBe(0);
    }
  });

  it('maximises E[r] − β KL among nearby distributions', () => {
    const ref = referencePolicy('broad');
    const r = proxyAt(1);
    const beta = 0.1;
    const p = tilt(ref, r, beta);
    const J = (q: number[]) => expectation(q, r) - beta * kl(q, ref);
    const best = J(p);
    for (let k = 0; k < 50; k++) {
      const i = (k * 37) % BIN_Y.length;
      const j = (k * 53 + 11) % BIN_Y.length;
      const q = [...p];
      const eps = Math.min(q[i], 1e-3) * 0.5;
      q[i] -= eps;
      q[j] += eps;
      expect(J(q)).toBeLessThanOrEqual(best + 1e-12);
    }
  });

  it('KL grows and expected proxy reward rises monotonically as β shrinks', () => {
    for (const shape of SHAPES) {
      const front = klFrontier(referencePolicy(shape), proxyAt(1), gold, betaGrid());
      for (let i = 1; i < front.length; i++) {
        expect(front[i].kl).toBeGreaterThanOrEqual(front[i - 1].kl - 1e-9);
        expect(front[i].proxy).toBeGreaterThanOrEqual(front[i - 1].proxy - 1e-9);
      }
    }
  });

  it('true reward peaks at an interior β with the default reward model, then falls (overoptimisation)', () => {
    for (const shape of SHAPES) {
      const front = klFrontier(referencePolicy(shape), proxyAt(1), gold, betaGrid());
      const peak = goldPeak(front);
      const i = front.indexOf(peak);
      expect(i).toBeGreaterThan(0);
      expect(i).toBeLessThan(front.length - 1);
      expect(peak.gold).toBeGreaterThan(front[0].gold + 0.3);
      expect(front[front.length - 1].gold).toBeLessThan(peak.gold - 0.4);
    }
  });

  it('more preference data (smaller errors) moves the peak out to larger KL', () => {
    const ref = referencePolicy('broad');
    const peaks = [0, 1, 2, 3].map((k) => goldPeak(klFrontier(ref, proxyAt(0.8 ** k), gold, betaGrid())));
    for (let k = 1; k < peaks.length; k++) {
      expect(peaks[k].kl).toBeGreaterThan(peaks[k - 1].kl);
      expect(peaks[k].gold).toBeGreaterThan(peaks[k - 1].gold);
    }
  });
});

describe('best-of-n', () => {
  it('is a distribution and n = 1 is the reference', () => {
    const ref = referencePolicy('two-modes');
    const p1 = bestOfN(ref, proxyAt(1), 1);
    p1.forEach((v, i) => expect(v).toBeCloseTo(ref[i], 12));
    const p = bestOfN(ref, proxyAt(1), 64);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('KL matches log n − (n − 1)/n numerically on a fine grid', () => {
    const M = 20000;
    const ys = Array.from({ length: M }, (_, i) => (i + 0.5) / M);
    const ref = referencePolicy('broad', ys);
    const score = ys.map((y) => proxyReward(y, DEFAULT_BUMPS, 1) + y * 1e-9); // no ties
    for (const n of [2, 4, 16, 64]) {
      const p = bestOfN(ref, score, n);
      expect(kl(p, ref)).toBeCloseTo(bestOfNKL(n), 2);
    }
  });

  it('also overoptimises: true reward of best-of-n peaks then falls with the default reward model', () => {
    const curve = bestOfNCurve(referencePolicy('broad'), proxyAt(1), gold, nGrid());
    const peak = curve.reduce((b, p) => (p.gold > b.gold ? p : b), curve[0]);
    expect(peak.n).toBeGreaterThan(1);
    expect(curve[curve.length - 1].gold).toBeLessThan(peak.gold - 0.2);
    for (let i = 1; i < curve.length; i++) expect(curve[i].proxy).toBeGreaterThanOrEqual(curve[i - 1].proxy - 1e-9);
  });
});
