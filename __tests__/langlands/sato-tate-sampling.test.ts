import { describe, expect, it } from 'vitest';
import { getCurve } from '@/lib/langlands/elliptic';
import {
  chebyshevU,
  cmMoment,
  frobeniusAngles,
  histogram,
  satoTateMoment,
  semicircleDensity,
  symmetricPowerAverage,
  traceMoment,
} from '@/lib/langlands/satotate';
import {
  AngleAccumulator,
  CM_LAW,
  MAX_SYM,
  SATO_TATE_LAW,
  lawBinMass,
  lawDistance,
  binCounts,
  chordLength,
  chordPoint,
  cmCdf,
  cmCdfLeft,
  cmSymmetricLimit,
  haarSamples,
  ksDistance,
  seededRandom,
  semicircleCdf,
  symmetricPowerEigenvalues,
  symmetricPowerTrace,
  traceMomentOf,
} from '@/lib/langlands/sato-tate-sampling';

const LIMIT = 20000;
const angles = {
  '11a': frobeniusAngles(getCurve('11a').curve, LIMIT),
  '37a': frobeniusAngles(getCurve('37a').curve, LIMIT),
  '32a': frobeniusAngles(getCurve('32a').curve, LIMIT),
};
const xsOf = (label: keyof typeof angles, limit: number) => angles[label].filter((a) => a.p <= limit).map((a) => a.x);

describe('AngleAccumulator', () => {
  it('reproduces frobeniusAngles exactly when advanced in arbitrary slices', () => {
    for (const label of ['11a', '32a'] as const) {
      const acc = new AngleAccumulator(getCurve(label).curve, 3000);
      const slices = [1, 7, 2, 40, 1, 133, 5];
      let i = 0;
      let total = 0;
      while (!acc.done) {
        const want = slices[i++ % slices.length];
        const added = acc.advance(want);
        expect(added).toBeLessThanOrEqual(want);
        total += added;
        expect(acc.count).toBe(total);
      }
      expect(acc.advance(10)).toBe(0);
      expect(acc.progress).toBe(1);
      expect(acc.angles).toEqual(angles[label].filter((a) => a.p <= 3000));
    }
  });

  it('skips the bad primes and stops at the limit', () => {
    const acc = new AngleAccumulator(getCurve('11a').curve, 100);
    acc.advance();
    expect(acc.angles.map((a) => a.p)).not.toContain(11);
    expect(acc.count).toBe(24);
    expect(acc.reached).toBe(97);
  });

  it('makes progress under a time budget and respects the cap', () => {
    const acc = new AngleAccumulator(getCurve('37a').curve, 2000);
    expect(acc.advanceFor(0)).toBe(1);
    expect(acc.advanceFor(50, 10)).toBe(10);
    expect(acc.count).toBe(11);
    while (!acc.done) acc.advanceFor(5);
    expect(acc.angles).toEqual(angles['37a'].filter((a) => a.p <= 2000));
  });

  it('advances through a given prime, keeping two curves in step', () => {
    const a = new AngleAccumulator(getCurve('11a').curve, 3000);
    const b = new AngleAccumulator(getCurve('37a').curve, 3000);
    a.advance(50);
    expect(b.advanceThrough(a.reached)).toBe(b.count);
    expect(b.reached).toBe(a.reached);
    expect(b.angles).toEqual(angles['37a'].filter((x) => x.p <= a.reached));
    expect(b.advanceThrough(a.reached)).toBe(0);
    expect(b.isThrough(a.reached)).toBe(true);
    // with a time budget it may stop early, and finishes over several calls
    const c = new AngleAccumulator(getCurve('37a').curve, 3000);
    expect(c.isThrough(a.reached)).toBe(false);
    expect(c.advanceThrough(a.reached, 0)).toBe(1);
    let calls = 0;
    while (!c.isThrough(a.reached)) {
      c.advanceThrough(a.reached, 1);
      calls++;
    }
    expect(calls).toBeGreaterThan(0);
    expect(c.angles).toEqual(b.angles);
    b.advanceThrough(1e9);
    expect(b.done).toBe(true);
  });

  it('keeps running moments and symmetric power averages that match a direct sum', () => {
    const acc = new AngleAccumulator(getCurve('37a').curve, 5000, { historyStride: 16 });
    acc.advance();
    const direct = angles['37a'].filter((a) => a.p <= 5000);
    for (let k = 0; k <= MAX_SYM; k++) {
      expect(acc.moment(k)).toBeCloseTo(traceMoment(direct, k), 9);
      expect(acc.symAverage(k)).toBeCloseTo(symmetricPowerAverage(direct, k), 9);
    }
    // the history is a record of the same averages along the way
    const last = acc.history[acc.history.length - 1];
    expect(last.n).toBe(direct.length);
    expect(last.p).toBe(direct[direct.length - 1].p);
    const mid = acc.history[Math.floor(acc.history.length / 2)];
    const prefix = direct.slice(0, mid.n);
    expect(prefix[prefix.length - 1].p).toBe(mid.p);
    for (let k = 1; k <= MAX_SYM; k++) expect(mid.averages[k]).toBeCloseTo(symmetricPowerAverage(prefix, k), 9);
    expect(acc.history.map((h) => h.n)).toEqual([...acc.history.map((h) => h.n)].sort((a, b) => a - b));
  });

  it('counts the primes with a_p = 0: about half of them for a CM curve', () => {
    const acc = new AngleAccumulator(getCurve('32a').curve, 5000);
    acc.advance();
    expect(acc.zeroTraces).toBe(acc.angles.filter((a) => a.ap === 0).length);
    // a_p = 0 exactly when p ≡ 3 mod 4
    expect(acc.zeroTraces).toBe(acc.angles.filter((a) => a.p % 4 === 3).length);
    expect(acc.zeroFraction).toBeGreaterThan(0.48);
    expect(acc.zeroFraction).toBeLessThan(0.52);
  });
});

describe('Haar measure on SU(2)', () => {
  const N = 200000;
  const q = haarSamples(N, 2026);
  const a = new Float64Array(N);
  for (let i = 0; i < N; i++) a[i] = q[4 * i];

  it('is seeded', () => {
    expect(Array.from(haarSamples(5, 7))).toEqual(Array.from(haarSamples(5, 7)));
    expect(Array.from(haarSamples(5, 7))).not.toEqual(Array.from(haarSamples(5, 8)));
    const rng = seededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const u = rng();
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThan(1);
    }
  });

  it('gives unit quaternions', () => {
    for (let i = 0; i < N; i += 37) {
      expect(Math.hypot(q[4 * i], q[4 * i + 1], q[4 * i + 2], q[4 * i + 3])).toBeCloseTo(1, 12);
    }
  });

  it('projects to the uniform measure on the disc: P(r ≤ R) = R²', () => {
    for (const R of [0.2, 0.4, 0.6, 0.8, 0.95]) {
      let inside = 0;
      for (let i = 0; i < N; i++) if (Math.hypot(q[4 * i], q[4 * i + 1]) <= R) inside++;
      expect(Math.abs(inside / N - R * R)).toBeLessThan(0.005);
    }
    // and the direction is uniform too
    const quadrants = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) quadrants[(q[4 * i] > 0 ? 1 : 0) + (q[4 * i + 1] > 0 ? 2 : 0)]++;
    for (const c of quadrants) expect(Math.abs(c / N - 0.25)).toBeLessThan(0.005);
  });

  it('has trace moments equal to the Catalan numbers, within sampling error', () => {
    expect(traceMomentOf(a, N, 0)).toBe(1);
    expect(Math.abs(traceMomentOf(a, N, 1))).toBeLessThan(0.01);
    expect(Math.abs(traceMomentOf(a, N, 2) - 1)).toBeLessThan(0.01);
    expect(Math.abs(traceMomentOf(a, N, 3))).toBeLessThan(0.03);
    expect(Math.abs(traceMomentOf(a, N, 4) - 2)).toBeLessThan(0.03);
    expect(Math.abs(traceMomentOf(a, N, 6) - 5)).toBeLessThan(0.1);
    expect([2, 4, 6].map(satoTateMoment)).toEqual([1, 2, 5]);
  });

  it('has a semicircular first coordinate', () => {
    expect(ksDistance(a, N, semicircleCdf)).toBeLessThan(0.005);
  });

  it('spreads a chord uniformly', () => {
    expect(chordPoint(0, 0)).toBe(-1);
    expect(chordPoint(0, 1)).toBe(1);
    expect(chordPoint(0.6, 0.5)).toBe(0);
    expect(chordPoint(0.6, 1)).toBeCloseTo(0.8, 12);
    expect(chordLength(0.6)).toBeCloseTo(1.6, 12);
    expect(chordLength(1)).toBe(0);
    // semicircular x with a uniform chord coordinate is uniform on the disc
    const rng = seededRandom(5);
    let inside = 0;
    const M = 50000;
    for (let i = 0; i < M; i++) if (Math.hypot(a[i], chordPoint(a[i], rng())) <= 0.5) inside++;
    expect(Math.abs(inside / M - 0.25)).toBeLessThan(0.01);
  });
});

describe('distance to the semicircle', () => {
  it('has distribution functions that match their densities', () => {
    expect(semicircleCdf(-1)).toBe(0);
    expect(semicircleCdf(0)).toBeCloseTo(0.5, 12);
    expect(semicircleCdf(1)).toBe(1);
    // the derivative of the distribution function is the density
    for (const x of [-0.9, -0.3, 0.2, 0.75]) {
      const h = 1e-5;
      expect((semicircleCdf(x + h) - semicircleCdf(x - h)) / (2 * h)).toBeCloseTo(semicircleDensity(x), 6);
    }
    expect(cmCdf(-1)).toBe(0);
    expect(cmCdfLeft(0)).toBe(0.25);
    expect(cmCdf(0)).toBe(0.75);
    expect(cmCdf(1)).toBe(1);
    expect(cmCdf(-0.5)).toBeCloseTo(1 / 6, 12);
  });

  it('computes the Kolmogorov–Smirnov distance exactly on small samples', () => {
    const uniform = (x: number) => Math.min(1, Math.max(0, (x + 1) / 2));
    // one point at 0: the empirical function jumps from 0 to 1 where the law is ½
    expect(ksDistance([0], 1, uniform)).toBeCloseTo(0.5, 12);
    // points at the quartiles
    expect(ksDistance([0.5, -0.5, 0], 3, uniform)).toBeCloseTo(0.25, 12);
    // ties count once
    expect(ksDistance([0, 0, 0, 0], 4, uniform)).toBeCloseTo(0.5, 12);
    // only the first n values are used
    expect(ksDistance([0, 0.9, 0.9], 1, uniform)).toBeCloseTo(0.5, 12);
    // an atom in the law matched by an atom in the data: the gap at 0 closes,
    // leaving the gap of 1/6 just below −0.5 (and without cdfLeft it would be ¼)
    expect(ksDistance([0, 0, -0.5, 0.5], 4, cmCdf, cmCdfLeft)).toBeCloseTo(1 / 6, 12);
    expect(ksDistance([0, 0, -0.5, 0.5], 4, cmCdf)).toBeCloseTo(0.5, 12);
  });

  it('shrinks from 1,000 to 20,000 for curves without CM', () => {
    for (const label of ['11a', '37a'] as const) {
      const early = xsOf(label, 1000);
      const late = xsOf(label, LIMIT);
      const d1 = ksDistance(early, early.length, semicircleCdf);
      const d2 = ksDistance(late, late.length, semicircleCdf);
      expect(d2).toBeLessThan(d1);
      expect(d2).toBeLessThan(0.03);
    }
  });

  it('stays large for the CM curve 32a, which instead approaches the CM law', () => {
    const early = xsOf('32a', 1000);
    const late = xsOf('32a', LIMIT);
    expect(ksDistance(early, early.length, semicircleCdf)).toBeGreaterThan(0.2);
    expect(ksDistance(late, late.length, semicircleCdf)).toBeGreaterThan(0.2);
    expect(ksDistance(late, late.length, cmCdf, cmCdfLeft)).toBeLessThan(0.02);
    expect(ksDistance(late, late.length, cmCdf, cmCdfLeft)).toBeLessThan(
      ksDistance(early, early.length, cmCdf, cmCdfLeft),
    );
    // and its moments are ½·C(k, k/2), not the Catalan numbers
    expect([2, 4, 6].map(cmMoment)).toEqual([1, 3, 10]);
    expect(Math.abs(traceMomentOf(late, late.length, 4) - 3)).toBeLessThan(0.15);
    expect(Math.abs(traceMomentOf(late, late.length, 6) - 10)).toBeLessThan(0.6);
  });

  it('gives each histogram bin its share of a law, in x and in the angle', () => {
    for (const law of [SATO_TATE_LAW, CM_LAW]) {
      for (const bins of [21, 41, 81]) {
        let inX = 0;
        let inTheta = 0;
        for (let b = 0; b < bins; b++) {
          inX += lawBinMass(law, 'x', -1 + (2 * b) / bins, b === bins - 1 ? 1 : -1 + (2 * (b + 1)) / bins);
          inTheta += lawBinMass(law, 'theta', (Math.PI * b) / bins, b === bins - 1 ? Math.PI : (Math.PI * (b + 1)) / bins);
        }
        expect(inX).toBeCloseTo(1, 12);
        expect(inTheta).toBeCloseTo(1, 12);
        // with an odd number of bins the atom sits inside the middle one
        const mid = (bins - 1) / 2;
        const midX = lawBinMass(law, 'x', -1 + (2 * mid) / bins, -1 + (2 * (mid + 1)) / bins);
        const midTheta = lawBinMass(law, 'theta', (Math.PI * mid) / bins, (Math.PI * (mid + 1)) / bins);
        expect(midX).toBeGreaterThan(law.atom);
        expect(midX).toBeLessThan(law.atom + 0.1);
        expect(midTheta).toBeGreaterThan(law.atom);
        expect(midTheta).toBeLessThan(law.atom + 0.1);
      }
    }
    // a bin's mass is the integral of the density across it (midpoint rule)
    const integrate = (f: (v: number) => number, lo: number, hi: number) => {
      let sum = 0;
      for (let i = 0; i < 2000; i++) sum += f(lo + ((i + 0.5) * (hi - lo)) / 2000);
      return (sum * (hi - lo)) / 2000;
    };
    expect(lawBinMass(SATO_TATE_LAW, 'x', 0.2, 0.5)).toBeCloseTo(integrate(SATO_TATE_LAW.density, 0.2, 0.5), 7);
    expect(lawBinMass(SATO_TATE_LAW, 'theta', 0.4, 1.1)).toBeCloseTo(integrate(SATO_TATE_LAW.angleDensity, 0.4, 1.1), 7);
    expect(lawBinMass(CM_LAW, 'x', 0.2, 0.5)).toBeCloseTo(integrate(CM_LAW.density, 0.2, 0.5), 7);
    expect(lawBinMass(CM_LAW, 'theta', 0.4, 1.1)).toBeCloseTo(integrate(CM_LAW.angleDensity, 0.4, 1.1), 7);
    // the two laws are a quarter apart, at the atom
    expect(lawDistance(SATO_TATE_LAW, CM_LAW)).toBeCloseTo(0.25, 9);
    expect(lawDistance(CM_LAW, CM_LAW)).toBe(0);
    expect([2, 4, 6].map(SATO_TATE_LAW.moment)).toEqual([1, 2, 5]);
    expect([2, 4, 6].map(CM_LAW.moment)).toEqual([1, 3, 10]);
  });

  it('bins values the same way as the shared histogram', () => {
    const xs = xsOf('11a', 5000);
    expect(binCounts(xs, xs.length, -1, 1, 21)).toEqual(histogram(xs, 21));
    expect(binCounts(xs, 100, -1, 1, 8).reduce((s, c) => s + c, 0)).toBe(100);
    expect(binCounts([0, Math.PI / 2, Math.PI], 3, 0, Math.PI, 3)).toEqual([1, 1, 1]);
  });
});

describe('symmetric powers', () => {
  it('has k + 1 eigenvalues on the unit circle whose sum is U_k(cos θ)', () => {
    for (let k = 0; k <= 12; k++) {
      for (const theta of [0.1, 0.7, 1.3, Math.PI / 2, 2.4, 3.0]) {
        const eig = symmetricPowerEigenvalues(theta, k);
        expect(eig.length).toBe(k + 1);
        expect(eig.map((e) => e.exponent)).toEqual(Array.from({ length: k + 1 }, (_, j) => k - 2 * j));
        let re = 0;
        let im = 0;
        for (const e of eig) {
          expect(Math.hypot(e.re, e.im)).toBeCloseTo(1, 12);
          re += e.re;
          im += e.im;
        }
        expect(re).toBeCloseTo(chebyshevU(k, Math.cos(theta)), 9);
        expect(im).toBeCloseTo(0, 9);
        expect(symmetricPowerTrace(theta, k)).toBeCloseTo(Math.sin((k + 1) * theta) / Math.sin(theta), 9);
      }
    }
  });

  it('averages to 0 for curves without CM (Weyl’s criterion, primes to 20,000)', () => {
    for (const label of ['11a', '37a'] as const) {
      for (let k = 1; k <= MAX_SYM; k++) {
        expect(Math.abs(symmetricPowerAverage(angles[label], k))).toBeLessThan(0.08);
      }
    }
  });

  it('averages to 1 for k = 4, 8 and to 0 for the other k on the CM curve 32a', () => {
    for (let k = 1; k <= MAX_SYM; k++) {
      const average = symmetricPowerAverage(angles['32a'], k);
      expect(Math.abs(average - cmSymmetricLimit(k))).toBeLessThan(0.05);
    }
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(cmSymmetricLimit)).toEqual([0, 0, 0, 1, 0, 0, 0, 1]);
  });
});
