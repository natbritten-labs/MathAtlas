import { describe, expect, it, vi } from 'vitest';
import { G_EARTH, rk4Step, verletStep } from '@/lib/mechanics/integrators';
import { findRoot } from '@/lib/mechanics/numerics';
import {
  type CoupledPendulums,
  type DrivenOscillator,
  agm,
  amplitudePeak,
  averagePower,
  beatPeriod,
  chainAcceleration,
  chainEnergy,
  chainFrequencies,
  chainModeAmplitudes,
  chainModeEnergies,
  chainModeShape,
  coupledAcceleration,
  coupledEnergies,
  coupledModes,
  coupledState,
  dampedState,
  dampingRegime,
  drivenDerivative,
  drivenState,
  halfPowerFrequencies,
  harmonicState,
  kickEnergy,
  lockInAdd,
  lockInResult,
  maxTransfer,
  measurePeriod,
  measureSteadyResponse,
  modeAmplitudes,
  newLockIn,
  newPeriodTimer,
  pendulumAcceleration,
  pendulumEnergy,
  pendulumLengthForPeriod,
  pendulumPeriod,
  pendulumPeriodRatio,
  pendulumPeriodSeries,
  qualityFactor,
  settlingTime,
  smallAnglePeriod,
  springAngularFrequency,
  springEnergy,
  springPeriod,
  steadyAmplitude,
  steadyPhaseLag,
  timePeriod,
} from '@/lib/mechanics/oscillators';

vi.setConfig({ testTimeout: 30_000 });

const DEG = Math.PI / 180;

describe('the mass on a spring', () => {
  it('has period 2π√(m/k) whatever the amplitude, by simulation', () => {
    const m = 1.5;
    const k = 24;
    const exact = springPeriod(m, k);
    expect(exact).toBeCloseTo((2 * Math.PI) / springAngularFrequency(k, m), 14);
    for (const amplitude of [0.01, 0.1, 1]) {
      const measured = measurePeriod((x) => (-k / m) * x, amplitude, exact / 400);
      expect(Math.abs(measured / exact - 1)).toBeLessThan(1e-5);
    }
    // More mass: longer. Stiffer: shorter.
    expect(springPeriod(4 * m, k)).toBeCloseTo(2 * exact, 12);
    expect(springPeriod(m, 4 * k)).toBeCloseTo(exact / 2, 12);
  });

  it('follows the exact sine and cosine, a quarter cycle apart, and conserves energy', () => {
    const m = 1;
    const k = 16;
    const omega = springAngularFrequency(k, m);
    const period = springPeriod(m, k);
    const quarter = harmonicState(0.2, 0, omega, period / 4);
    expect(quarter.x).toBeCloseTo(0, 12);
    expect(quarter.v).toBeCloseTo(-0.2 * omega, 12);
    const e0 = springEnergy(m, k, 0.2, 0).total;
    // Velocity Verlet over 100 periods.
    const q = [0.2];
    const v = [0];
    const h = period / 5000;
    let worst = 0;
    for (let i = 0; i < 500_000; i++) {
      verletStep((x, out) => {
        out[0] = (-k / m) * x[0];
      }, q, v, h);
      worst = Math.max(worst, Math.abs(springEnergy(m, k, q[0], v[0]).total / e0 - 1));
    }
    expect(worst).toBeLessThan(1e-6);
    const exact = harmonicState(0.2, 0, omega, 100 * period);
    expect(q[0]).toBeCloseTo(exact.x, 4);
    expect(harmonicState(0.2, 0.3, omega, 0.7).a).toBeCloseTo(-omega * omega * harmonicState(0.2, 0.3, omega, 0.7).x, 12);
  });

  it('is timed correctly by the live stopwatch', () => {
    const omega = 3;
    const timer = newPeriodTimer();
    const h = 1 / 240;
    let laps = 0;
    for (let i = 0; i < 2000; i++) if (timePeriod(timer, i * h, harmonicState(0.1, 0, omega, i * h).x)) laps++;
    expect(laps).toBe(timer.laps);
    expect(laps).toBeGreaterThanOrEqual(2);
    expect(timer.period).toBeCloseTo((2 * Math.PI) / omega, 6);
  });
});

describe('the pendulum', () => {
  it('has the small-angle period 2π√(l/g) at 1°', () => {
    const l = 2;
    const t0 = smallAnglePeriod(l, G_EARTH);
    expect(t0).toBeCloseTo(2.8375, 3);
    const measured = measurePeriod((theta) => pendulumAcceleration(l, G_EARTH, theta), 1 * DEG, t0 / 1000);
    expect(Math.abs(measured / t0 - 1)).toBeLessThan(1e-4);
    // Independent of mass by construction; four times the length doubles it; the Moon slows it.
    expect(smallAnglePeriod(4 * l, G_EARTH)).toBeCloseTo(2 * t0, 12);
    expect(smallAnglePeriod(l, 1.62)).toBeGreaterThan(2.4 * t0);
  });

  it('has the exact period given by the arithmetic–geometric mean', () => {
    expect(agm(1, 1)).toBe(1);
    expect(agm(1, Math.SQRT1_2)).toBeCloseTo(0.8472130848, 9);
    const l = 1;
    for (const degrees of [30, 90, 150]) {
      const exact = pendulumPeriod(l, G_EARTH, degrees * DEG);
      const measured = measurePeriod(
        (theta) => pendulumAcceleration(l, G_EARTH, theta),
        degrees * DEG,
        smallAnglePeriod(l, G_EARTH) / 4000,
      );
      expect(Math.abs(measured / exact - 1)).toBeLessThan(1e-6);
    }
    expect(pendulumPeriodRatio(90 * DEG)).toBeCloseTo(1.18034, 5);
    expect(pendulumPeriodRatio(150 * DEG)).toBeCloseTo(1.7622, 4);
    expect(pendulumPeriodRatio(0)).toBe(1);
  });

  it('agrees with 1 + θ₀²/16 to first order', () => {
    for (const degrees of [2, 5, 10, 20]) {
      const theta = degrees * DEG;
      const exact = pendulumPeriodRatio(theta);
      // The error of the first correction is of order θ⁴ (11θ⁴/3072).
      expect(Math.abs(exact - (1 + (theta * theta) / 16))).toBeLessThan(0.005 * theta ** 4);
      expect(Math.abs(exact - pendulumPeriodSeries(theta))).toBeLessThan(0.001 * theta ** 6 + 1e-14);
    }
  });

  it('gives a seconds pendulum of 0.9936 m at standard gravity', () => {
    const length = pendulumLengthForPeriod(2, G_EARTH);
    expect(Math.abs(length - 0.9936)).toBeLessThan(1e-3);
    expect(smallAnglePeriod(length, G_EARTH)).toBeCloseTo(2, 12);
  });

  it('conserves energy to 1e-6 on a large swing', () => {
    const m = 0.5;
    const l = 2;
    const q = [150 * DEG];
    const v = [0];
    const e0 = pendulumEnergy(m, l, G_EARTH, q[0], 0).total;
    expect(e0).toBeCloseTo(m * G_EARTH * l * (1 - Math.cos(150 * DEG)), 12);
    let worst = 0;
    for (let i = 0; i < 100_000; i++) {
      verletStep((x, out) => {
        out[0] = pendulumAcceleration(l, G_EARTH, x[0]);
      }, q, v, 1 / 2000);
      worst = Math.max(worst, Math.abs(pendulumEnergy(m, l, G_EARTH, q[0], v[0]).total / e0 - 1));
    }
    expect(worst).toBeLessThan(1e-6);
  });
});

describe('damping', () => {
  const omega0 = 2 * Math.PI;

  it('names the three regimes', () => {
    expect(dampingRegime(0, omega0)).toBe('undamped');
    expect(dampingRegime(0.5 * omega0, omega0)).toBe('underdamped');
    expect(dampingRegime(2 * omega0, omega0)).toBe('critical');
    expect(dampingRegime(5 * omega0, omega0)).toBe('overdamped');
    expect(qualityFactor(omega0, omega0 / 20)).toBeCloseTo(20, 12);
  });

  it('matches a direct simulation in every regime', () => {
    for (const gamma of [0.3, 2 * omega0, 30]) {
      const f = drivenDerivative({ omega0, gamma, drive: 0 }, 1);
      let y = [0.1, -0.2];
      const h = 1e-3;
      for (let i = 0; i < 1500; i++) y = rk4Step(f, i * h, y, h);
      const exact = dampedState(0.1, -0.2, gamma, omega0, 1.5);
      expect(y[0]).toBeCloseTo(exact.x, 9);
      expect(y[1]).toBeCloseTo(exact.v, 8);
    }
  });

  it('decays in amplitude as e^(−γt/2) when underdamped', () => {
    const gamma = 0.4;
    const wd = Math.sqrt(omega0 * omega0 - 0.25 * gamma * gamma);
    // Successive peaks on the same side are one damped period apart.
    const period = (2 * Math.PI) / wd;
    for (let n = 1; n <= 5; n++) {
      const x = dampedState(1, 0, gamma, omega0, n * period).x;
      expect(x).toBeCloseTo(Math.exp((-gamma * n * period) / 2), 10);
    }
  });

  it('returns to rest fastest at critical damping', () => {
    const critical = settlingTime(2 * omega0, omega0);
    // (1 + ω₀t)e^(−ω₀t) = 0.01 at ω₀t = 6.638.
    expect(critical * omega0).toBeCloseTo(6.638, 2);
    expect(dampedState(1, 0, 2 * omega0, omega0, critical).x).toBeCloseTo(0.01, 8);
    for (const ratio of [0.1, 0.4, 1, 4, 8]) expect(settlingTime(ratio * omega0, omega0)).toBeGreaterThan(1.3 * critical);
    // The honest small print: with a 1% tolerance, damping a little below critical overshoots by
    // less than 1% and so counts as settled sooner. Critical is the fastest with no overshoot at all.
    expect(settlingTime(1.66 * omega0, omega0)).toBeLessThan(critical);
    // Critical damping never overshoots; light damping does.
    let lowest = 1;
    for (let t = 0; t < 5; t += 0.001) lowest = Math.min(lowest, dampedState(1, 0, 2 * omega0, omega0, t).x);
    expect(lowest).toBeGreaterThan(0);
    expect(dampedState(1, 0, 0.4 * omega0, omega0, 0.5).x).toBeLessThan(0);
    // The fastest 1% settling is near 0.83 of critical, where the overshoot is just under 1%.
    expect(settlingTime(1.66 * omega0, omega0)).toBeLessThan(settlingTime(1.5 * omega0, omega0));
    expect(settlingTime(1.66 * omega0, omega0)).toBeLessThan(settlingTime(1.8 * omega0, omega0));
  });
});

describe('the driven oscillator', () => {
  const omega0 = 2 * Math.PI;
  const p: DrivenOscillator = { omega0, gamma: omega0 / 8, drive: 0.02 };

  it('settles to the predicted amplitude and phase at ten frequencies', () => {
    for (let i = 1; i <= 10; i++) {
      const omega = omega0 * 0.2 * i;
      const measured = measureSteadyResponse(p, omega);
      const amplitude = steadyAmplitude(p, omega);
      expect(Math.abs(measured.amplitude / amplitude - 1)).toBeLessThan(1e-3);
      expect(Math.abs(measured.phaseLag - steadyPhaseLag(p, omega))).toBeLessThan(1e-3);
    }
  });

  it('follows the support when driven slowly and lags by 90° at ω₀, 180° far above', () => {
    expect(steadyAmplitude(p, 1e-4)).toBeCloseTo(p.drive, 9);
    expect(steadyPhaseLag(p, 1e-4)).toBeLessThan(1e-4);
    expect(steadyPhaseLag(p, omega0)).toBeCloseTo(Math.PI / 2, 12);
    expect(steadyPhaseLag(p, 100 * omega0)).toBeGreaterThan(0.99 * Math.PI);
    expect(steadyAmplitude(p, 100 * omega0)).toBeLessThan(p.drive / 5000);
  });

  it('has a peak of height Q and width f₀/Q for Q ≥ 10', () => {
    for (const q of [10, 25, 80]) {
      const sharp: DrivenOscillator = { omega0, gamma: omega0 / q, drive: 0.01 };
      const peak = amplitudePeak(sharp);
      expect(Math.abs(peak.amplitude / sharp.drive / q - 1)).toBeLessThan(0.02);
      expect(steadyAmplitude(sharp, peak.omega * 1.001)).toBeLessThan(peak.amplitude);
      expect(steadyAmplitude(sharp, peak.omega * 0.999)).toBeLessThan(peak.amplitude);
      // Full width at half maximum of the absorbed power, found numerically.
      const top = averagePower(sharp, omega0, 1);
      const lo = findRoot((w) => averagePower(sharp, w, 1) - top / 2, 0.5 * omega0, omega0);
      const hi = findRoot((w) => averagePower(sharp, w, 1) - top / 2, omega0, 2 * omega0);
      expect(Math.abs((hi - lo) / (omega0 / q) - 1)).toBeLessThan(0.02);
      const [a, b] = halfPowerFrequencies(sharp);
      expect(a).toBeCloseTo(lo, 8);
      expect(b).toBeCloseTo(hi, 8);
    }
    expect(amplitudePeak({ omega0, gamma: 3 * omega0, drive: 0.01 })).toEqual({ omega: 0, amplitude: 0.01 });
  });

  it('absorbs as much power as it dissipates in the steady state', () => {
    const m = 1.3;
    for (const omega of [0.6 * omega0, omega0, 1.5 * omega0]) {
      const measured = measureSteadyResponse(p, omega, m);
      const exact = averagePower(p, omega, m);
      expect(Math.abs(measured.powerIn / exact - 1)).toBeLessThan(1e-3);
      expect(Math.abs(measured.powerOut / exact - 1)).toBeLessThan(1e-3);
    }
    // Absorbed power peaks exactly at ω₀.
    expect(averagePower(p, omega0, m)).toBeGreaterThan(averagePower(p, 0.99 * omega0, m));
    expect(averagePower(p, omega0, m)).toBeGreaterThan(averagePower(p, 1.01 * omega0, m));
  });

  it('has an exact solution with a transient that matches the simulation', () => {
    const omega = 0.8 * omega0;
    const f = drivenDerivative(p, omega);
    let y = [0, 0];
    const h = 1e-3;
    for (let i = 0; i < 3000; i++) y = rk4Step(f, i * h, y, h);
    const exact = drivenState(p, omega, 0, 0, 3);
    expect(y[0]).toBeCloseTo(exact.x, 9);
    expect(y[1]).toBeCloseTo(exact.v, 8);
    expect(drivenState(p, omega, 0.03, 0.1, 0).x).toBeCloseTo(0.03, 14);
    expect(drivenState(p, omega, 0.03, 0.1, 0).v).toBeCloseTo(0.1, 14);
  });

  it('reads amplitude and lag with the lock-in, and scores a push by its direction', () => {
    const acc = newLockIn();
    const n = 500;
    for (let i = 0; i < n; i++) {
      const phase = (2 * Math.PI * i) / n;
      lockInAdd(acc, 0.3 * Math.cos(phase - 1.1), phase, 1 / n);
    }
    const result = lockInResult(acc);
    expect(result.amplitude).toBeCloseTo(0.3, 12);
    expect(result.phaseLag).toBeCloseTo(1.1, 12);
    // A push along the motion adds energy; against it, removes energy.
    expect(kickEnergy(20, 1, 0.1)).toBeCloseTo(0.5 * 20 * (1.21 - 1), 12);
    expect(kickEnergy(20, -1, 0.1)).toBeLessThan(0);
  });
});

describe('two coupled pendulums', () => {
  const same: CoupledPendulums = { g: G_EARTH, l1: 1, l2: 1, k: 0.4, m: 1 };
  const detuned: CoupledPendulums = { ...same, l2: 1.1 };

  const simulate = (p: CoupledPendulums, x0: [number, number], time: number, each?: (q: number[], v: number[], t: number) => void) => {
    const q = [...x0];
    const v = [0, 0];
    const h = 1 / 2000;
    const a = coupledAcceleration(p);
    const steps = Math.round(time / h);
    for (let i = 0; i < steps; i++) {
      verletStep(a, q, v, h);
      each?.(q, v, (i + 1) * h);
    }
    return { q, v };
  };

  it('has mode frequencies √(g/l) and √(g/l + 2k/m)', () => {
    const modes = coupledModes(same);
    expect(modes.omega[0]).toBeCloseTo(Math.sqrt(G_EARTH), 12);
    expect(modes.omega[1]).toBeCloseTo(Math.sqrt(G_EARTH + 0.8), 12);
    expect(modes.shapes[0][0]).toBeCloseTo(Math.SQRT1_2, 12);
    expect(modes.shapes[0][1]).toBeCloseTo(Math.SQRT1_2, 12);
    expect(modes.shapes[1][1]).toBeCloseTo(-Math.SQRT1_2, 12);
    // With no spring the modes are the separate pendulums.
    const free = coupledModes({ ...detuned, k: 0 });
    expect(free.omega[0]).toBeCloseTo(Math.sqrt(G_EARTH / 1.1), 12);
    expect(free.omega[1]).toBeCloseTo(Math.sqrt(G_EARTH), 12);
  });

  it('keeps the in-phase and out-of-phase shapes for ever', () => {
    let worstSame = 0;
    simulate(same, [0.1, 0.1], 60, (q) => {
      worstSame = Math.max(worstSame, Math.abs(q[0] - q[1]));
    });
    expect(worstSame).toBeLessThan(1e-6);
    let worstOpposite = 0;
    simulate(same, [0.1, -0.1], 60, (q) => {
      worstOpposite = Math.max(worstOpposite, Math.abs(q[0] + q[1]));
    });
    expect(worstOpposite).toBeLessThan(1e-6);
    // Each is timed at its own mode frequency.
    const modes = coupledModes(same);
    const slow = newPeriodTimer();
    const fast = newPeriodTimer();
    simulate(same, [0.1, 0], 30, (q, _v, t) => {
      const [a, b] = modeAmplitudes(modes, q);
      timePeriod(slow, t, a);
      timePeriod(fast, t, b);
    });
    expect(slow.period).toBeCloseTo((2 * Math.PI) / modes.omega[0], 5);
    expect(fast.period).toBeCloseTo((2 * Math.PI) / modes.omega[1], 5);
    // The beat period worked out from the two timed periods matches the formula.
    const beat = 1 / (1 / fast.period - 1 / slow.period);
    expect(Math.abs(beat / beatPeriod(modes.omega[0], modes.omega[1]) - 1)).toBeLessThan(1e-4);
  });

  it('matches the exact sum of two modes and conserves energy', () => {
    const p = detuned;
    const e0 = coupledEnergies(p, [0.1, 0], [0, 0]).total;
    let worst = 0;
    const { q, v } = simulate(p, [0.1, 0], 40, (x, u) => {
      worst = Math.max(worst, Math.abs(coupledEnergies(p, x, u).total / e0 - 1));
    });
    expect(worst).toBeLessThan(1e-6);
    const exact = coupledState(p, [0.1, 0], [0, 0], 40);
    expect(q[0]).toBeCloseTo(exact.x[0], 5);
    expect(q[1]).toBeCloseTo(exact.x[1], 5);
    expect(v[1]).toBeCloseTo(exact.v[1], 4);
  });

  it('hands the energy over completely after half a beat when identical', () => {
    const modes = coupledModes(same);
    const beat = beatPeriod(modes.omega[0], modes.omega[1]);
    const half = coupledState(same, [0.1, 0], [0, 0], beat / 2);
    const energy = coupledEnergies(same, half.x, half.v);
    const e0 = coupledEnergies(same, [0.1, 0], [0, 0]);
    expect(energy.first / e0.total).toBeLessThan(0.02);
    expect(energy.second / e0.total).toBeGreaterThan(0.95);
    const full = coupledState(same, [0.1, 0], [0, 0], beat);
    expect(coupledEnergies(same, full.x, full.v).first / e0.total).toBeGreaterThan(0.95);
    expect(maxTransfer(same)).toBe(1);
  });

  it('hands over only part of the energy when detuned', () => {
    let peak = 0;
    let least = Infinity;
    const e0 = coupledEnergies(detuned, [0.1, 0], [0, 0]).total;
    simulate(detuned, [0.1, 0], 60, (q, v) => {
      peak = Math.max(peak, Math.abs(q[1]));
      least = Math.min(least, coupledEnergies(detuned, q, v).first / e0);
    });
    const predicted = maxTransfer(detuned);
    expect(predicted).toBeLessThan(0.6);
    expect(predicted).toBeGreaterThan(0.3);
    expect((peak / 0.1) ** 2).toBeCloseTo(predicted, 2);
    expect(least).toBeGreaterThan(0.3);
  });
});

describe('a chain of N masses', () => {
  it('has N distinct mode frequencies 2√(k/m) sin(jπ/2(N + 1))', () => {
    const k = 50;
    const m = 0.2;
    for (const n of [1, 3, 7, 12]) {
      const omega = chainFrequencies(n, k, m);
      expect(omega).toHaveLength(n);
      for (let j = 1; j < n; j++) expect(omega[j]).toBeGreaterThan(omega[j - 1] * 1.0001);
      expect(omega[n - 1]).toBeLessThan(2 * Math.sqrt(k / m));
      // Each shape is an eigenvector: the acceleration is −ω² times the displacement.
      const a = chainAcceleration(k, m);
      const out = new Array<number>(n);
      for (let j = 1; j <= n; j++) {
        const shape = chainModeShape(n, j);
        a(shape, out, 0);
        for (let i = 0; i < n; i++) expect(out[i]).toBeCloseTo(-omega[j - 1] * omega[j - 1] * shape[i], 9);
      }
    }
    expect(chainFrequencies(1, k, m)[0]).toBeCloseTo(Math.sqrt((2 * k) / m), 12);
  });

  it('keeps a mode in shape, at its own period, and conserves energy after a pluck', () => {
    const k = 50;
    const m = 0.2;
    const n = 6;
    const omega = chainFrequencies(n, k, m);
    const a = chainAcceleration(k, m);
    const shape = chainModeShape(n, 3);
    const q = shape.map((s) => 0.01 * s);
    const v = new Array<number>(n).fill(0);
    const period = (2 * Math.PI) / omega[2];
    const steps = 4000;
    for (let i = 0; i < steps; i++) verletStep(a, q, v, period / steps);
    for (let i = 0; i < n; i++) expect(q[i]).toBeCloseTo(0.01 * shape[i], 7);

    const plucked = [0, 0, 0.02, 0, 0, 0];
    const u = new Array<number>(n).fill(0);
    const e0 = chainEnergy(k, m, plucked, u);
    expect(e0).toBeCloseTo(k * 0.02 * 0.02, 12);
    // A pluck is a mixture of modes whose energies add up to the total and stay put.
    const modes0 = chainModeEnergies(k, m, plucked, u);
    expect(modes0.reduce((sum, e) => sum + e, 0)).toBeCloseTo(e0, 12);
    expect(modes0.filter((e) => e > 0.01 * e0).length).toBeGreaterThan(3);
    const timer = newPeriodTimer();
    let worst = 0;
    for (let i = 0; i < 200_000; i++) {
      verletStep(a, plucked, u, 1 / 20_000);
      worst = Math.max(worst, Math.abs(chainEnergy(k, m, plucked, u) / e0 - 1));
      timePeriod(timer, (i + 1) / 20_000, chainModeAmplitudes(plucked)[0]);
    }
    expect(worst).toBeLessThan(1e-6);
    const modes1 = chainModeEnergies(k, m, plucked, u);
    for (let j = 0; j < n; j++) expect(modes1[j]).toBeCloseTo(modes0[j], 7);
    // Each mode amplitude is a pure sine at its own frequency, even in a mixture.
    expect(timer.period).toBeCloseTo((2 * Math.PI) / omega[0], 5);
    // The pulse has spread: the far mass has moved.
    expect(Math.abs(plucked[5]) + Math.abs(u[5])).toBeGreaterThan(0);
  });
});
