import { describe, expect, it } from 'vitest';
import {
  M2_PERIOD,
  MONTH_STARTS,
  S2_PERIOD,
  type Sinusoid,
  beatPeriod,
  combineSinCos,
  dayLength,
  dayLengthYear,
  dayToDate,
  evaluateSinusoid,
  ferrisHeight,
  fitSinusoid,
  formatHours,
  highWaters,
  measureSpringNeap,
  measureSpringPeriod,
  midlineCrossingsIn,
  peaksIn,
  sampleFeatures,
  sinusoidFeatures,
  solarDeclination,
  springExact,
  springNeapRatio,
  springPeriod,
  springStep,
  tideEnvelope,
  tideHeight,
  upwardCrossing,
} from '@/lib/geometry/waves';

/** A small deterministic generator, so failures can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const randomWave = (r: () => number): Sinusoid => ({
  A: (r() < 0.5 ? -1 : 1) * (0.2 + 3 * r()),
  B: (r() < 0.2 ? -1 : 1) * (0.3 + 4 * r()),
  C: -3 + 6 * r(),
  D: -2 + 4 * r(),
});

describe('sinusoid features', () => {
  it('match the values sampled off the graph, for random waves', () => {
    const r = rng(1);
    for (let i = 0; i < 60; i++) {
      const s = randomWave(r);
      const f = sinusoidFeatures(s);
      const m = sampleFeatures((x) => evaluateSinusoid(s, x), -10, 30, 20000);
      expect(f.amplitude).toBeCloseTo(Math.abs(s.A), 12);
      expect(m.max).toBeCloseTo(f.max, 4);
      expect(m.min).toBeCloseTo(f.min, 4);
      expect(m.period).not.toBeNull();
      expect(Math.abs((m.period as number) - (f.period as number))).toBeLessThan(1e-4);
      expect(f.frequency * (f.period as number)).toBeCloseTo(1, 12);
    }
  });

  it('peaks reach the maximum, midline crossings the midline, and they alternate a quarter period apart', () => {
    const r = rng(2);
    for (let i = 0; i < 60; i++) {
      const s = randomWave(r);
      const f = sinusoidFeatures(s);
      const T = f.period as number;
      const peaks = peaksIn(s, -10, 10);
      const zeros = midlineCrossingsIn(s, -10, 10);
      expect(peaks.length).toBeGreaterThan(0);
      for (const x of peaks) {
        expect(x).toBeGreaterThanOrEqual(-10);
        expect(x).toBeLessThanOrEqual(10);
        expect(evaluateSinusoid(s, x)).toBeCloseTo(f.max, 9);
      }
      for (let k = 1; k < peaks.length; k++) expect(peaks[k] - peaks[k - 1]).toBeCloseTo(T, 9);
      for (const x of zeros) expect(evaluateSinusoid(s, x)).toBeCloseTo(s.D, 9);
      for (let k = 1; k < zeros.length; k++) expect(zeros[k] - zeros[k - 1]).toBeCloseTo(T / 2, 9);
      // Every peak is a quarter period from the nearest midline crossing.
      for (const x of peaks) {
        const nearest = Math.min(...zeros.map((z) => Math.abs(z - x)));
        if (zeros.length > 2 && x > -10 + T && x < 10 - T) expect(nearest).toBeCloseTo(T / 4, 9);
      }
    }
  });

  it('the wave with A > 0 rises through its midline at x = C', () => {
    const s = { A: 2, B: 1.5, C: 0.7, D: -1 };
    expect(midlineCrossingsIn(s, 0.7 - 1e-9, 0.7 + 1e-9)[0]).toBeCloseTo(0.7, 12);
    expect(evaluateSinusoid(s, 0.7 + 1e-3)).toBeGreaterThan(-1);
    expect(peaksIn(s, 0, 2)[0]).toBeCloseTo(0.7 + Math.PI / 3, 12);
  });

  it('a flat line has no period, peaks or crossings, and no NaN anywhere', () => {
    for (const s of [
      { A: 2, B: 0, C: 1, D: 3 },
      { A: 0, B: 2, C: 1, D: 3 },
    ]) {
      const f = sinusoidFeatures(s);
      expect(f.max).toBe(3);
      expect(f.min).toBe(3);
      expect(peaksIn(s, -5, 5)).toEqual([]);
      expect(midlineCrossingsIn(s, -5, 5)).toEqual([]);
      expect(sampleFeatures((x) => evaluateSinusoid(s, x), -5, 5).period).toBeNull();
    }
    expect(sinusoidFeatures({ A: 2, B: 0, C: 1, D: 3 }).period).toBeNull();
    expect(peaksIn({ A: 1, B: 1, C: 0, D: 0 }, 5, -5)).toEqual([]);
    expect(peaksIn({ A: 1, B: 1, C: 0, D: 0 }, -Infinity, 5)).toEqual([]);
  });

  it('upwardCrossing interpolates a rising zero and ignores falling ones', () => {
    expect(upwardCrossing(0, -1, 1, 3)).toBeCloseTo(0.25, 12);
    expect(upwardCrossing(0, 1, 1, -3)).toBeNull();
    expect(upwardCrossing(0, 0, 1, 1)).toBeNull();
  });
});

describe('a sin x + b cos x = R sin(x + φ)', () => {
  it('holds over random a, b, with R = √(a² + b²)', () => {
    const r = rng(3);
    for (let i = 0; i < 200; i++) {
      const a = -5 + 10 * r();
      const b = -5 + 10 * r();
      const { R, phi } = combineSinCos(a, b);
      expect(R).toBeCloseTo(Math.sqrt(a * a + b * b), 12);
      expect(phi).toBeGreaterThan(-Math.PI - 1e-12);
      expect(phi).toBeLessThanOrEqual(Math.PI);
      for (let k = 0; k < 10; k++) {
        const x = -10 + 20 * r();
        expect(a * Math.sin(x) + b * Math.cos(x)).toBeCloseTo(R * Math.sin(x + phi), 10);
      }
    }
  });

  it('cosine is sine shifted a quarter period: 0·sin x + 1·cos x = sin(x + π/2)', () => {
    const { R, phi } = combineSinCos(0, 1);
    expect(R).toBe(1);
    expect(phi).toBeCloseTo(Math.PI / 2, 15);
    expect(combineSinCos(0, 0)).toEqual({ R: 0, phi: 0 });
  });
});

describe('least-squares fit of a sinusoid of known period', () => {
  it('recovers A, C and D of a noiseless sinusoid exactly', () => {
    const r = rng(4);
    for (let i = 0; i < 40; i++) {
      const period = 2 + 20 * r();
      const B = (2 * Math.PI) / period;
      const truth = { A: 0.3 + 5 * r(), B, C: period * r(), D: -3 + 6 * r() };
      // Uneven sample points over a little more than one period.
      const xs = Array.from({ length: 30 }, () => -period + 2.5 * period * r());
      const ys = xs.map((x) => evaluateSinusoid(truth, x));
      const fit = fitSinusoid(xs, ys, period);
      expect(fit).not.toBeNull();
      const w = fit!.wave;
      expect(w.A).toBeCloseTo(truth.A, 9);
      expect(w.D).toBeCloseTo(truth.D, 9);
      expect(w.B).toBeCloseTo(B, 12);
      expect(w.C).toBeGreaterThanOrEqual(0);
      expect(w.C).toBeLessThan(period);
      const dc = Math.abs(w.C - truth.C);
      expect(Math.min(dc, period - dc)).toBeLessThan(1e-8);
      expect(fit!.maxError).toBeLessThan(1e-9);
    }
  });

  it('recovers a noisy sinusoid to within the noise (A and D within 0.05, C within 0.02 period, for noise ±0.25)', () => {
    const r = rng(5);
    for (let i = 0; i < 20; i++) {
      const period = 365;
      const truth = { A: 2 + 3 * r(), B: (2 * Math.PI) / period, C: period * r(), D: 12 };
      const xs = Array.from({ length: 365 }, (_, d) => d);
      const ys = xs.map((x) => evaluateSinusoid(truth, x) + (r() - 0.5) * 0.5);
      const fit = fitSinusoid(xs, ys, period)!;
      expect(Math.abs(fit.wave.A - truth.A)).toBeLessThan(0.05);
      expect(Math.abs(fit.wave.D - truth.D)).toBeLessThan(0.05);
      const dc = Math.abs(fit.wave.C - truth.C);
      expect(Math.min(dc, period - dc)).toBeLessThan(0.02 * period);
      expect(fit.maxError).toBeLessThanOrEqual(0.25 + 0.1);
      expect(fit.rms).toBeGreaterThan(0.1);
      expect(fit.rms).toBeLessThan(0.2);
    }
  });

  it('returns null when the data cannot pin the wave down', () => {
    expect(fitSinusoid([1, 2], [1, 2], 10)).toBeNull();
    expect(fitSinusoid([0, 1, 2], [1, 2, 3], 0)).toBeNull();
    expect(fitSinusoid([0, 1, 2], [1, 2, 3], -3)).toBeNull();
    // All points at the same phase: x = 0, 10, 20 with period 10.
    expect(fitSinusoid([0, 10, 20], [1, 2, 3], 10)).toBeNull();
  });
});

describe('day length', () => {
  it('is 12 h at the equator all year', () => {
    for (const h of dayLengthYear(0)) expect(h).toBeCloseTo(12, 12);
  });

  it('is 12 h everywhere at the equinoxes of the model (declination zero)', () => {
    // δ = 0 when 360°/365 × (d + 10) = 90° or 270°.
    for (const d of [365 / 4 - 10, (3 * 365) / 4 - 10]) {
      expect(Math.abs(solarDeclination(d))).toBeLessThan(1e-12);
      for (const lat of [-66, -40, 10, 51.5, 64, 89]) expect(dayLength(lat, d)).toBeCloseTo(12, 9);
    }
  });

  it('is about 16 h 24 min at 51.5°N at the June solstice in this model (16.40 h; no refraction)', () => {
    const solstice = 365 / 2 - 10;
    expect(solarDeclination(solstice)).toBeCloseTo(23.44, 12);
    expect(dayLength(51.5, solstice)).toBeCloseTo(16.404, 3);
    expect(formatHours(dayLength(51.5, solstice))).toBe('16 h 24 min');
    expect(Math.max(...dayLengthYear(51.5))).toBeCloseTo(16.404, 3);
  });

  it('is 24 h or 0 h beyond the polar circles, and never leaves [0, 24]', () => {
    const solstice = 365 / 2 - 10;
    for (const lat of [67, 75, 89.9, 90]) {
      expect(dayLength(lat, solstice)).toBe(24);
      expect(dayLength(-lat, solstice)).toBe(0);
    }
    expect(dayLength(90, 365 / 4 - 10)).toBe(12);
    for (let lat = -90; lat <= 90; lat += 2.5) {
      for (let d = -20; d <= 400; d += 7) {
        const h = dayLength(lat, d);
        expect(Number.isFinite(h)).toBe(true);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThanOrEqual(24);
      }
    }
  });

  it('is symmetric between the hemispheres with a half-year shift, and the two add to 24 h on any day', () => {
    for (const lat of [10, 30, 51.5, 64]) {
      for (let d = 0; d < 365; d += 11) {
        expect(dayLength(-lat, d + 365 / 2)).toBeCloseTo(dayLength(lat, d), 9);
        expect(dayLength(-lat, d) + dayLength(lat, d)).toBeCloseTo(24, 9);
      }
    }
  });

  it('is close to a pure sine at moderate latitudes and further from one towards the poles', () => {
    const misfit = (lat: number) => {
      const ys = dayLengthYear(lat);
      return fitSinusoid(
        ys.map((_, i) => i),
        ys,
        365,
      )!.maxError;
    };
    expect(misfit(30) * 60).toBeLessThan(3);
    expect(misfit(51.5) * 60).toBeLessThan(10);
    expect(misfit(64) * 60).toBeGreaterThan(misfit(51.5) * 60);
    // The fitted midline is 12 h, since the curve is symmetric about it.
    const ys = dayLengthYear(51.5);
    expect(fitSinusoid(ys.map((_, i) => i), ys, 365)!.wave.D).toBeCloseTo(12, 6);
  });

  it('dates and months', () => {
    expect(dayToDate(0)).toBe('1 Jan');
    expect(dayToDate(31)).toBe('1 Feb');
    expect(dayToDate(172)).toBe('22 Jun');
    expect(dayToDate(364)).toBe('31 Dec');
    expect(dayToDate(365)).toBe('1 Jan');
    expect(dayToDate(-1)).toBe('31 Dec');
    expect(MONTH_STARTS).toHaveLength(12);
    expect(MONTH_STARTS[11]).toBe(334);
    expect(formatHours(Number.NaN)).toBe('—');
    expect(formatHours(24)).toBe('24 h 00 min');
  });
});

describe('tides', () => {
  it('beat period from the two periods: 1 / (1/12 − 1/12.42) hours ≈ 14.8 days', () => {
    const beat = beatPeriod(M2_PERIOD, S2_PERIOD) as number;
    expect(beat).toBeCloseTo(1 / (1 / 12 - 1 / 12.42), 9);
    expect(beat / 24).toBeCloseTo(14.79, 2);
    expect(beatPeriod(12, 12)).toBeNull();
  });

  it('the spring tides measured from the high waters come every beat period', () => {
    const beat = (beatPeriod() as number) / 24;
    for (const [a1, a2] of [
      [1.2, 0.5],
      [1, 0.9],
      [0.3, 2],
    ]) {
      const m = measureSpringNeap(a1, a2, 59);
      expect(Math.abs((m.spacingDays as number) - beat)).toBeLessThan(0.02);
    }
    expect(measureSpringNeap(1, 0, 30).spacingDays).toBeNull();
  });

  it('spring–neap ratio (a1 + a2)/(a1 − a2), and the highest over the lowest high water comes close to it', () => {
    expect(springNeapRatio(1.2, 0.5)).toBeCloseTo(1.7 / 0.7, 12);
    expect(springNeapRatio(0.5, 1.2)).toBeCloseTo(1.7 / 0.7, 12);
    expect(springNeapRatio(1, 1)).toBeNull();
    const m = measureSpringNeap(1.2, 0.5, 30);
    expect(Math.abs((m.highestOverLowest as number) / (springNeapRatio(1.2, 0.5) as number) - 1)).toBeLessThan(0.01);
  });

  it('the envelope bounds the tide and touches it at spring and neap high water', () => {
    const r = rng(6);
    for (let i = 0; i < 2000; i++) {
      const t = 720 * r();
      expect(Math.abs(tideHeight(t, 1.2, 0.5))).toBeLessThanOrEqual(tideEnvelope(t, 1.2, 0.5) + 1e-12);
    }
    expect(tideEnvelope(0, 1.2, 0.5)).toBeCloseTo(1.7, 12);
    expect(tideEnvelope((beatPeriod() as number) / 2, 1.2, 0.5)).toBeCloseTo(0.7, 12);
    expect(tideHeight(0, 1.2, 0.5)).toBeCloseTo(1.7, 12);
  });

  it('high waters come about every 12.4 hours and lie on the tide curve', () => {
    const hw = highWaters(1.2, 0.5, 240);
    expect(hw[0].t).toBeCloseTo(0, 6);
    for (let k = 1; k < hw.length; k++) {
      const gap = hw[k].t - hw[k - 1].t;
      expect(gap).toBeGreaterThan(11.5);
      expect(gap).toBeLessThan(13.2);
      expect(tideHeight(hw[k].t + 0.01, 1.2, 0.5)).toBeLessThanOrEqual(hw[k].h + 1e-9);
      expect(tideHeight(hw[k].t - 0.01, 1.2, 0.5)).toBeLessThanOrEqual(hw[k].h + 1e-9);
    }
    expect(highWaters(1, 1, 0)).toEqual([]);
  });
});

describe('a mass on a spring', () => {
  it('the period measured by integrating Newton’s law matches 2π√(m/k) within 0.5%', () => {
    for (const m of [0.2, 0.5, 1, 2, 4]) {
      for (const k of [2, 5, 10, 25, 50]) {
        const T = springPeriod(m, k) as number;
        const measured = measureSpringPeriod(m, k, 0.1) as number;
        expect(Math.abs(measured / T - 1)).toBeLessThan(0.005);
      }
    }
  });

  it('the step-by-step motion follows the circle’s shadow x0 cos ωt, and keeps its energy', () => {
    const m = 1.3;
    const k = 7;
    const h = 1 / 240;
    let s = { x: 0.15, v: 0 };
    const e0 = 0.5 * k * s.x * s.x;
    for (let i = 1; i <= 2400; i++) {
      s = springStep(s, m, k, h);
      expect(Math.abs(s.x - springExact(0.15, m, k, i * h))).toBeLessThan(1e-3 * 0.15);
    }
    // Velocity Verlet keeps the energy to a few parts in a hundred thousand at this step.
    expect(Math.abs((0.5 * m * s.v * s.v + 0.5 * k * s.x * s.x) / e0 - 1)).toBeLessThan(1e-4);
  });

  it('bad inputs give null, not NaN', () => {
    expect(springPeriod(0, 1)).toBeNull();
    expect(springPeriod(1, -1)).toBeNull();
    expect(measureSpringPeriod(1, 1, 0)).toBeNull();
    expect(springExact(0.1, 0, 1, 3)).toBe(0.1);
  });
});

describe('a Ferris wheel', () => {
  it('starts at the bottom, reaches the top half a turn later, and repeats', () => {
    expect(ferrisHeight(0, 25, 20, 8)).toBeCloseTo(5, 12);
    expect(ferrisHeight(4, 25, 20, 8)).toBeCloseTo(45, 12);
    expect(ferrisHeight(2, 25, 20, 8)).toBeCloseTo(25, 12);
    expect(ferrisHeight(11, 25, 20, 8)).toBeCloseTo(ferrisHeight(3, 25, 20, 8), 12);
    expect(ferrisHeight(3, 25, 20, 0)).toBe(5);
  });
});
