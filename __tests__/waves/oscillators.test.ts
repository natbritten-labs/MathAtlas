import { describe, expect, it } from 'vitest';
import {
  WELLS,
  agm,
  amplitudePhase,
  damped,
  dampingFromPeaks,
  dampingRegime,
  drivenAmplitude,
  drivenPhaseLag,
  flutterAcceleration,
  flutterAmplitude,
  flutterCriticalSpeed,
  harmonic,
  measuredPeriod,
  pendulumPeriodRatio,
  halfPowerPoints,
  qualityFactor,
  resonantFrequency,
  rk4,
  simulateDrivenAmplitude,
  type State,
} from '@/lib/waves/oscillators';

describe('simple harmonic motion', () => {
  it('RK4 follows the exact solution', () => {
    const omega = 2.3;
    let s: State = [1.2, -0.4];
    const h = 1e-3;
    for (let i = 0; i < 5000; i++) s = rk4((x) => -omega * omega * x, s, i * h, h);
    const exact = harmonic(1.2, -0.4, omega, 5);
    expect(s[0]).toBeCloseTo(exact[0], 9);
    expect(s[1]).toBeCloseTo(exact[1], 9);
  });

  it('the phase point stays on a circle of radius A', () => {
    const { amplitude } = amplitudePhase(0.6, 1.6, 2);
    for (const t of [0, 0.3, 1.7, 9]) {
      const [x, v] = harmonic(0.6, 1.6, 2, t);
      expect(Math.hypot(x, v / 2)).toBeCloseTo(amplitude, 12);
    }
    expect(amplitude).toBeCloseTo(1, 12);
  });
});

describe('the pendulum and other wells', () => {
  it('AGM of 1 and √2/2 matches Gauss’s constant', () => {
    expect(1 / agm(1, Math.SQRT2)).toBeCloseTo(0.8346268416740731, 12);
  });

  it('period ratio: 1 at small angles, 1.18034 at 90°, infinite at 180°', () => {
    expect(pendulumPeriodRatio(1e-6)).toBeCloseTo(1, 10);
    expect(pendulumPeriodRatio(Math.PI / 2)).toBeCloseTo(1.1803405990160962, 10);
    expect(pendulumPeriodRatio(Math.PI)).toBe(Infinity);
    // Series 1 + θ²/16 + 11θ⁴/3072 for a small angle.
    const t = 0.2;
    expect(pendulumPeriodRatio(t)).toBeCloseTo(1 + t * t / 16 + (11 * t ** 4) / 3072, 6);
  });

  it('a simulated pendulum agrees with the AGM formula', () => {
    const pendulum = WELLS.find((w) => w.id === 'pendulum')!;
    for (const theta of [0.3, 1.5, 2.8]) {
      expect(measuredPeriod(pendulum.dV, theta) / (2 * Math.PI)).toBeCloseTo(pendulumPeriodRatio(theta), 5);
    }
  });

  it('every well with curvature 1 has period 2π for small swings; the spring at any size', () => {
    for (const w of WELLS.filter((w) => w.curvature === 1)) {
      expect(measuredPeriod(w.dV, 0.01)).toBeCloseTo(2 * Math.PI, 3);
    }
    const spring = WELLS[0];
    expect(measuredPeriod(spring.dV, 2.5)).toBeCloseTo(2 * Math.PI, 6);
  });

  it('the quartic well has period inversely proportional to amplitude', () => {
    const q = WELLS.find((w) => w.id === 'quartic')!;
    const a = measuredPeriod(q.dV, 0.5);
    const b = measuredPeriod(q.dV, 1);
    expect(a / b).toBeCloseTo(2, 4);
    // Exact: T = 4√2 K(1/√2)/A = 7.4163 / A.
    expect(b).toBeCloseTo(7.416298709205487, 4);
  });

  it('wells report zero amplitude as undefined rather than looping', () => {
    expect(measuredPeriod((x) => x, 0)).toBeNaN();
  });
});

describe('damping', () => {
  it('classifies the regimes', () => {
    expect(dampingRegime(1, 0)).toBe('none');
    expect(dampingRegime(1, 0.5)).toBe('under');
    expect(dampingRegime(1, 2)).toBe('critical');
    expect(dampingRegime(1, 5)).toBe('over');
  });

  it('the exact solution matches RK4 in all regimes', () => {
    for (const gamma of [0, 0.3, 2, 6]) {
      let s: State = [1, 0.5];
      const h = 1e-3;
      for (let i = 0; i < 4000; i++) s = rk4((x, v) => -x - gamma * v, s, i * h, h);
      const e = damped(1, 0.5, 1, gamma, 4);
      expect(s[0]).toBeCloseTo(e[0], 8);
      expect(s[1]).toBeCloseTo(e[1], 8);
    }
  });

  it('recovers γ from the peaks of a ringing signal', () => {
    const gamma = 0.2;
    const peaks: { t: number; x: number }[] = [];
    let prev = damped(1, 0, 1, gamma, 0)[1];
    for (let i = 1; i < 40000; i++) {
      const t = i * 1e-3;
      const [x, v] = damped(1, 0, 1, gamma, t);
      if (prev > 0 && v <= 0) peaks.push({ t, x });
      prev = v;
    }
    expect(dampingFromPeaks(peaks)).toBeCloseTo(gamma, 3);
    expect(dampingFromPeaks([])).toBeNaN();
  });
});

describe('resonance', () => {
  it('amplitude, phase and peak follow the closed forms', () => {
    expect(drivenAmplitude(1, 0.1, 1)).toBeCloseTo(10, 12);
    expect(drivenPhaseLag(1, 0.1, 1)).toBeCloseTo(Math.PI / 2, 12);
    expect(drivenPhaseLag(1, 0.1, 0.01)).toBeLessThan(0.01);
    expect(drivenPhaseLag(1, 0.1, 50)).toBeGreaterThan(Math.PI - 0.01);
    expect(resonantFrequency(1, 0.2)).toBeCloseTo(Math.sqrt(0.98), 12);
    expect(resonantFrequency(1, 2)).toBe(0);
  });

  it('half-power points have half the peak power and sit either side of the peak', () => {
    for (const gamma of [0.05, 0.3, 0.5]) {
      const [lo, hi] = halfPowerPoints(1, gamma)!;
      const peak = resonantFrequency(1, gamma);
      expect(lo).toBeLessThan(peak);
      expect(hi).toBeGreaterThan(peak);
      for (const w of [lo, hi]) expect(drivenAmplitude(1, gamma, w) ** 2 / drivenAmplitude(1, gamma, peak) ** 2).toBeCloseTo(0.5, 9);
    }
    expect(halfPowerPoints(1, 1)).toBeNull();
    expect(halfPowerPoints(1, 2)).toBeNull();
  });

  it('the power curve is γ wide, so Q ≈ ω₀/width', () => {
    const width = (gamma: number) => {
      const [lo, hi] = halfPowerPoints(1, gamma)!;
      return hi - lo;
    };
    for (const gamma of [0.02, 0.05, 0.1]) {
      expect(width(gamma)).toBeCloseTo(gamma, 3);
      expect(qualityFactor(1, gamma)).toBeCloseTo(1 / gamma, 9);
    }
  });

  it('a simulated driven oscillator settles to the predicted amplitude', () => {
    for (const w of [0.5, 0.95, 1, 1.4]) {
      expect(simulateDrivenAmplitude(1, 0.2, w)).toBeCloseTo(drivenAmplitude(1, 0.2, w), 3);
    }
  });
});

describe('flutter', () => {
  const p = { omega0: 1, gamma: 0.05, alpha: 0.01, beta: 0.4 };
  it('dies away below the critical wind speed and grows to the predicted size above it', () => {
    expect(flutterCriticalSpeed(p)).toBeCloseTo(5, 12);
    const run = (U: number) => {
      let s: State = [0.05, 0];
      const a = flutterAcceleration(p, U);
      let peak = 0;
      for (let i = 0; i < 400000; i++) {
        s = rk4(a, s, i * 0.01, 0.01);
        if (i > 360000) peak = Math.max(peak, Math.abs(s[0]));
      }
      return peak;
    };
    expect(run(3)).toBeLessThan(1e-3);
    expect(run(8)).toBeCloseTo(flutterAmplitude(p, 8), 1);
    expect(flutterAmplitude(p, 3)).toBe(0);
  });
});
