import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/qft/numerics';
import { cmul, complex, csub, type Complex } from '@/lib/qft/complex';
import {
  SI,
  acceleratedWorldline,
  blackHole,
  bogoliubovCoefficients,
  boseEinstein,
  circularProperAcceleration,
  createdDensity,
  createdQuanta,
  daviesFullingTrajectory,
  detectorRate,
  entropy,
  evolveMode,
  expansionQuanta,
  expansionQuantaExact,
  gaussianDensity,
  horizonState,
  inertialWorldline,
  intervalSquared,
  laserFieldAcceleration,
  makeMirror,
  massAtTemperature,
  massWithLifetime,
  mirrorFlux,
  mirrorPoint,
  modeFrequencies,
  modeQuanta,
  modeWidth,
  planckRate,
  profileFinalFrequency,
  profileFrequencySquared,
  profileWindow,
  pumpDepth,
  rayTrace,
  rayTracingFunction,
  reflectedRay,
  restWorldline,
  scaleFactorSquared,
  schwarzianFlux,
  signalArrival,
  suddenQuanta,
  tanhStepQuanta,
  thermalEntropy,
  thermalFlux,
  traceMode,
  traceOutHidden,
  trajectoryFlux,
  unruhTemperature,
  unruhTemperatureSI,
  vacuumMode,
  wavefunctionExponent,
  type Expansion,
  type Profile,
} from '@/lib/qft/bogoliubov';

vi.setConfig({ testTimeout: 30_000 });

describe('one mode with a changing frequency', () => {
  it('leaves the vacuum alone when nothing changes', () => {
    const end = evolveMode(vacuumMode(1.7, 0), () => 1.7 * 1.7, 40, 4000);
    const { alpha2, beta2 } = bogoliubovCoefficients(end, 1.7);
    expect(beta2).toBeLessThan(1e-12);
    expect(alpha2).toBeCloseTo(1, 8);
    expect(modeWidth(end)).toBeCloseTo(1 / (2 * 1.7), 8);
  });

  it('keeps |α|² − |β|² = 1 for random smooth profiles', () => {
    const rng = makeRng(11);
    for (let trial = 0; trial < 12; trial++) {
      const profile: Profile = {
        kind: (['step', 'bounce', 'pump'] as const)[trial % 3],
        omega1: 0.5 + 2 * rng.uniform(),
        omega2: 0.5 + 2 * rng.uniform(),
        tau: 0.3 + 6 * rng.uniform(),
      };
      const { alpha2, beta2 } = createdQuanta(profile);
      expect(Math.abs(alpha2 - beta2 - 1)).toBeLessThan(1e-8);
      expect(beta2).toBeGreaterThanOrEqual(0);
    }
  });

  it('reaches (ω₁ − ω₂)²/(4ω₁ω₂) for a sudden change', () => {
    for (const [w1, w2] of [
      [1, 2],
      [1.5, 0.4],
      [0.7, 3],
    ]) {
      const { beta2 } = createdQuanta({ kind: 'step', omega1: w1, omega2: w2, tau: 1e-3 });
      expect(Math.abs(beta2 - suddenQuanta(w1, w2))).toBeLessThan(1e-4);
    }
    expect(suddenQuanta(1, 2)).toBeCloseTo(0.125, 12);
  });

  it('creates almost nothing when the change is slow', () => {
    expect(createdQuanta({ kind: 'step', omega1: 1, omega2: 2, tau: 20 }).beta2).toBeLessThan(1e-6);
    expect(createdQuanta({ kind: 'bounce', omega1: 1, omega2: 2, tau: 20 }).beta2).toBeLessThan(1e-6);
  });

  it('matches the closed form for the tanh step at every speed', () => {
    for (const tau of [0.1, 0.5, 1, 2, 4]) {
      const numeric = createdQuanta({ kind: 'step', omega1: 1, omega2: 2.5, tau }).beta2;
      const exact = tanhStepQuanta(1, 2.5, 2 / tau);
      expect(Math.abs(numeric - exact)).toBeLessThan(1e-4 * exact + 1e-10);
    }
    // The closed form has the sudden limit, and does not overflow for a slow change.
    expect(tanhStepQuanta(1, 2.5, 1e6)).toBeCloseTo(suddenQuanta(1, 2.5), 8);
    expect(tanhStepQuanta(1, 2.5, 1e-3)).toBe(0);
    expect(tanhStepQuanta(2, 2, 1)).toBe(0);
  });

  it('pumping at twice the frequency creates quanta exponentially in the duration', () => {
    const quanta = (tau: number) => createdQuanta({ kind: 'pump', omega1: 1, omega2: 1.5, tau }).beta2;
    const a = quanta(40);
    const b = quanta(80);
    expect(a).toBeGreaterThan(0.5);
    expect(b).toBeGreaterThan(10 * a);
    const profile: Profile = { kind: 'pump', omega1: 1, omega2: 1.5, tau: 10 };
    expect(pumpDepth(profile)).toBeCloseTo(1.25 / 3.25, 12);
    expect(profileFrequencySquared(profile)(-1)).toBe(1);
    expect(profileFrequencySquared(profile)(11)).toBe(1);
    expect(profileFinalFrequency(profile)).toBe(1);
    expect(profileWindow(profile)).toEqual([0, 10]);
  });

  it('the wavefunction exp(−Bx²/2) obeys the Schrödinger equation and has width |χ|²', () => {
    // i dB/dt = B² − ω²(t), integrated independently of the mode equation.
    const profile: Profile = { kind: 'step', omega1: 1, omega2: 2.2, tau: 0.8 };
    const w2 = profileFrequencySquared(profile);
    const t0 = -6;
    const t1 = 5;
    const steps = 40000;
    const h = (t1 - t0) / steps;
    const rhs = (b: Complex, t: number): Complex => {
      const d = csub(cmul(b, b), complex(w2(t), 0));
      return complex(d.im, -d.re); // −i (B² − ω²)
    };
    const step = (b: Complex, k: Complex, f: number) => complex(b.re + f * k.re, b.im + f * k.im);
    let b = complex(Math.sqrt(w2(t0)), 0);
    for (let i = 0; i < steps; i++) {
      const t = t0 + i * h;
      const k1 = rhs(b, t);
      const k2 = rhs(step(b, k1, h / 2), t + h / 2);
      const k3 = rhs(step(b, k2, h / 2), t + h / 2);
      const k4 = rhs(step(b, k3, h), t + h);
      b = complex(b.re + (h / 6) * (k1.re + 2 * k2.re + 2 * k3.re + k4.re), b.im + (h / 6) * (k1.im + 2 * k2.im + 2 * k3.im + k4.im));
    }
    const mode = evolveMode(vacuumMode(Math.sqrt(w2(t0)), t0), w2, t1, steps);
    const fromMode = wavefunctionExponent(mode);
    expect(fromMode.re).toBeCloseTo(b.re, 7);
    expect(fromMode.im).toBeCloseTo(b.im, 7);
    expect(1 / (2 * fromMode.re)).toBeCloseTo(modeWidth(mode), 10);
    // After a fast change the state is squeezed: the chirp Im B is not zero.
    expect(Math.abs(fromMode.im)).toBeGreaterThan(0.05);
  });

  it('the Gaussian density is normalised with the stated variance', () => {
    let norm = 0;
    let second = 0;
    const dx = 0.01;
    for (let x = -10; x <= 10; x += dx) {
      const p = gaussianDensity(x, 0.7);
      norm += p * dx;
      second += x * x * p * dx;
    }
    expect(norm).toBeCloseTo(1, 6);
    expect(second).toBeCloseTo(0.7, 5);
  });

  it('the drawn history starts in the vacuum and ends with |β|² quanta', () => {
    const profile: Profile = { kind: 'step', omega1: 1, omega2: 2, tau: 0.5 };
    const trace = traceMode(profile, 300, 6, 12);
    expect(trace.t).toHaveLength(301);
    expect(trace.t[0]).toBeCloseTo(-2.5 * 0.5 - 6, 10);
    expect(Math.abs(trace.quanta[0])).toBeLessThan(1e-6);
    // Counting quanta from the oscillator's energy is the same as |β|².
    const [, tEnd] = profileWindow(profile);
    const w2 = profileFrequencySquared(profile);
    const end = evolveMode(vacuumMode(1, -6 * 0.5), w2, tEnd, 20000);
    expect(modeQuanta(end, 2)).toBeCloseTo(bogoliubovCoefficients(end, 2).beta2, 10);
    expect(trace.width[0]).toBeCloseTo(0.5, 5);
    expect(trace.omega[300]).toBeCloseTo(2, 6);
    const final = trace.quanta[300];
    expect(Math.abs(final - createdQuanta(profile).beta2)).toBeLessThan(1e-4);
    // Once the frequency is constant the number of quanta stays put while the width breathes.
    expect(Math.abs(trace.quanta[280] - final)).toBeLessThan(1e-5);
    const late = trace.width.slice(200);
    expect(Math.max(...late) - Math.min(...late)).toBeGreaterThan(0.05);
  });
});

describe('an expanding universe', () => {
  const universe: Expansion = { aIn: 1, aOut: 2, rho: 1, mass: 1 };

  it('has the stated scale factor and frequencies', () => {
    expect(scaleFactorSquared(universe, -30)).toBeCloseTo(1, 12);
    expect(scaleFactorSquared(universe, 30)).toBeCloseTo(4, 12);
    expect(scaleFactorSquared(universe, 0)).toBeCloseTo(2.5, 12);
    const { omegaIn, omegaOut } = modeFrequencies(universe, 2);
    expect(omegaIn).toBeCloseTo(Math.sqrt(5), 12);
    expect(omegaOut).toBeCloseTo(Math.sqrt(8), 12);
  });

  it('numerical |β_k|² matches the Bernard–Duncan formula', () => {
    for (const e of [universe, { aIn: 1, aOut: 3, rho: 2.5, mass: 0.6 }, { aIn: 1, aOut: 1.5, rho: 0.7, mass: 2 }]) {
      for (const k of [0, 0.3, 1, 2]) {
        const numeric = expansionQuanta(e, k);
        const exact = expansionQuantaExact(e, k);
        expect(Math.abs(numeric - exact)).toBeLessThan(1e-4 * exact + 1e-10);
      }
    }
    expect(expansionQuantaExact({ aIn: 1, aOut: 3, rho: 3, mass: 1 }, 0)).toBeGreaterThan(0.05);
  });

  it('a massless field creates no particles', () => {
    const massless = { ...universe, mass: 0 };
    for (const k of [0, 0.2, 1, 3]) {
      expect(Math.abs(expansionQuanta(massless, k))).toBeLessThan(1e-10);
      expect(expansionQuantaExact(massless, k)).toBe(0);
    }
    expect(createdDensity(massless)).toBe(0);
  });

  it('the density of created particles is the integral of the spectrum', () => {
    let sum = 0;
    const dk = 0.01;
    for (let k = dk / 2; k < 40; k += dk) sum += expansionQuantaExact(universe, k) * dk;
    expect(createdDensity(universe)).toBeCloseTo(sum / Math.PI, 6);
    expect(createdDensity({ ...universe, rho: 3 })).toBeGreaterThan(createdDensity(universe));
  });
});

describe('an Unruh–DeWitt detector', () => {
  it('proper time is the interval along inertial worldlines, and less than it along the hyperbola', () => {
    expect(intervalSquared(restWorldline, 3)).toBeCloseTo(9, 12);
    expect(intervalSquared(inertialWorldline(0.8), 3)).toBeCloseTo(9, 10);
    const a = 0.7;
    expect(intervalSquared(acceleratedWorldline(a), 3)).toBeCloseTo((4 / (a * a)) * Math.sinh((a * 3) / 2) ** 2, 10);
    const [t, x] = acceleratedWorldline(a)(1.3);
    expect(x * x - t * t).toBeCloseTo(1 / (a * a), 10);
  });

  it('signals from behind the horizon never arrive', () => {
    const a = 0.5;
    const observer = acceleratedWorldline(a);
    // Events with t > x lie beyond the future horizon t = x.
    expect(signalArrival(observer, [1, 0.5], 30 / a)).toBeNull();
    expect(signalArrival(observer, [0.2, -3], 30 / a)).toBeNull();
    const tau = signalArrival(observer, [-1, 0.5], 30 / a);
    expect(tau).not.toBeNull();
    const [t, x] = observer(tau as number);
    expect(t - -1).toBeCloseTo(Math.abs(x - 0.5), 9);
    // Every event can signal an inertial observer.
    expect(signalArrival(restWorldline, [1, 3], 100)).toBeCloseTo(4, 9);
    expect(signalArrival(inertialWorldline(0.5), [3, -8], 100)).not.toBeNull();
  });

  it('never clicks on an inertial worldline', () => {
    for (const gap of [0.2, 1, 3]) {
      expect(Math.abs(detectorRate(restWorldline, gap))).toBeLessThan(1e-6);
      expect(Math.abs(detectorRate(inertialWorldline(0.6), gap))).toBeLessThan(1e-6);
      expect(Math.abs(detectorRate(inertialWorldline(-0.9), gap))).toBeLessThan(1e-6);
    }
  });

  it('clicks at the Planck rate on an accelerated one', () => {
    for (const a of [0.5, 1, 2.5]) {
      for (const ratio of [0.1, 0.25, 0.5, 1, 1.5]) {
        const gap = ratio * a;
        const numeric = detectorRate(acceleratedWorldline(a), gap, 1 / a);
        const exact = planckRate(gap, a);
        expect(Math.abs(numeric / exact - 1)).toBeLessThan(0.02);
      }
    }
  });

  it('the Planck rate is Ω/2π times a Bose–Einstein factor at T = a/2π, and obeys detailed balance', () => {
    const a = 1.3;
    const gap = 0.9;
    const T = unruhTemperature(a);
    expect(planckRate(gap, a)).toBeCloseTo((gap / (2 * Math.PI)) * boseEinstein(gap, T), 12);
    // De-excitation (Ω < 0) is faster than excitation by e^(Ω/T): the mark of a thermal bath.
    const up = detectorRate(acceleratedWorldline(a), gap, 1 / a);
    const down = detectorRate(acceleratedWorldline(a), -gap, 1 / a);
    expect(down / up).toBeCloseTo(Math.exp(gap / T), 1);
    // An inertial detector that starts excited decays at Ω/2π.
    expect(detectorRate(restWorldline, -gap)).toBeCloseTo(gap / (2 * Math.PI), 6);
  });
});

describe('the vacuum across a horizon', () => {
  it('has perfectly correlated pairs with amplitudes falling as e^(−πΩn/a)', () => {
    const c = horizonState(0.2, 80);
    expect(c[3][4]).toBe(0);
    expect(c[5][5] / c[4][4]).toBeCloseTo(Math.exp(-Math.PI * 0.2), 12);
    let norm = 0;
    for (const row of c) for (const v of row) norm += v * v;
    expect(norm).toBeCloseTo(1, 12);
  });

  it('reduces to a thermal state on the visible side', () => {
    for (const x of [0.1, 0.3, 1]) {
      const q = Math.exp(-2 * Math.PI * x);
      const levels = Math.ceil(Math.log(1e-15) / Math.log(q)) + 2;
      const rho = traceOutHidden(horizonState(x, levels));
      const p = rho.map((row, n) => row[n]);
      expect(p.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
      for (let n = 0; n < 6; n++) expect(p[n + 1] / p[n]).toBeCloseTo(q, 12);
      expect(rho[1][2]).toBe(0);
      // Mean occupation is Bose–Einstein at T = a/2π, and the entropy is that of a thermal oscillator.
      const meanN = p.reduce((s, v, n) => s + n * v, 0);
      expect(meanN).toBeCloseTo(boseEinstein(x, unruhTemperature(1)), 10);
      expect(entropy(p)).toBeCloseTo(thermalEntropy(q), 10);
    }
    expect(entropy([0.5, 0.5])).toBeCloseTo(Math.LN2, 12);
  });
});

describe('a moving mirror', () => {
  it('ray tracing reproduces the closed-form p(u)', () => {
    const v = 0.4;
    const drift = rayTracingFunction((t) => v * t);
    const alpha = 0.8;
    const hyperbola = rayTracingFunction((t) => (1 - Math.sqrt(1 + alpha * alpha * t * t)) / alpha);
    for (const u of [-0.9, 0, 0.7, 3, 12]) {
      expect(drift(u)).toBeCloseTo(makeMirror('drift', v).p(u), 12);
      expect(hyperbola(u)).toBeCloseTo(makeMirror('hyperbola', alpha).p(u), 12);
      expect(makeMirror('rest', 0).p(u)).toBe(u);
    }
    expect(rayTrace(() => 2, 5)).toBeCloseTo(7, 12);
    expect(makeMirror('hyperbola', alpha).horizon).toBeCloseTo(1 / alpha, 12);
  });

  it('radiates nothing at rest, at constant velocity or under uniform acceleration', () => {
    for (const u of [-0.5, 0, 1, 4]) {
      expect(Math.abs(mirrorFlux(makeMirror('rest', 0), u))).toBeLessThan(1e-8);
      expect(Math.abs(mirrorFlux(makeMirror('drift', 0.6), u))).toBeLessThan(1e-8);
      expect(Math.abs(mirrorFlux(makeMirror('drift', -0.8), u))).toBeLessThan(1e-8);
      expect(Math.abs(mirrorFlux(makeMirror('hyperbola', 1), u))).toBeLessThan(1e-8);
      expect(Math.abs(mirrorFlux(makeMirror('hyperbola', 0.4), u))).toBeLessThan(1e-8);
    }
    // The same from the trajectory: constant proper acceleration z̈/(1 − ż²)^(3/2) = −α.
    const alpha = 1.3;
    for (const t of [-1, 0, 0.5, 2]) {
      const root = Math.sqrt(1 + alpha * alpha * t * t);
      const flux = trajectoryFlux((-alpha * t) / root, -alpha / root ** 3, (3 * alpha ** 3 * t) / root ** 5);
      expect(Math.abs(flux)).toBeLessThan(1e-12);
    }
  });

  it('radiates πT²/12 at T = κ/2π on the Carlitz–Willey trajectory', () => {
    for (const kappa of [0.5, 1, 2]) {
      const mirror = makeMirror('carlitz-willey', kappa);
      const expected = thermalFlux(kappa / (2 * Math.PI));
      expect(mirror.temperature).toBeCloseTo(kappa / (2 * Math.PI), 12);
      expect(expected).toBeCloseTo((kappa * kappa) / (48 * Math.PI), 12);
      for (const u of [-2, 0, 1, 3]) {
        expect(Math.abs(mirrorFlux(mirror, u) / expected - 1)).toBeLessThan(1e-4);
      }
    }
  });

  it('the Schwarzian flux agrees with the flux computed from the trajectory', () => {
    const kappa = 1;
    const mirror = makeMirror('davies-fulling', kappa);
    const path = daviesFullingTrajectory(kappa);
    for (const u of [-6, -3, -1, 0, 1, 2, 4, 6]) {
      const t = rayTrace(path.z, u);
      const [tm, zm] = mirrorPoint(mirror, u);
      expect(tm).toBeCloseTo(t, 10);
      expect(zm).toBeCloseTo(path.z(t), 10);
      const fromPath = trajectoryFlux(path.velocity(t), path.acceleration(t), path.jerk(t));
      expect(Math.abs(mirrorFlux(mirror, u) - fromPath)).toBeLessThan(2e-6);
    }
    // At rest long before, thermal long after.
    expect(Math.abs(mirrorFlux(mirror, -10))).toBeLessThan(1e-6);
    expect(mirrorFlux(mirror, 7) / thermalFlux(kappa / (2 * Math.PI))).toBeCloseTo(1, 2);
  });

  it('the derivatives of the Davies–Fulling trajectory are consistent', () => {
    const path = daviesFullingTrajectory(0.8);
    const h = 1e-4;
    for (const t of [-2, 0, 0.3, 3]) {
      expect((path.z(t + h) - path.z(t - h)) / (2 * h)).toBeCloseTo(path.velocity(t), 7);
      expect((path.velocity(t + h) - path.velocity(t - h)) / (2 * h)).toBeCloseTo(path.acceleration(t), 7);
      expect((path.acceleration(t + h) - path.acceleration(t - h)) / (2 * h)).toBeCloseTo(path.jerk(t), 7);
    }
    expect(path.z(-40)).toBeCloseTo(0, 12);
    expect(path.z(40) + 40).toBeCloseTo(0, 12);
  });

  it('finds where an incoming ray reflects, or that it never does', () => {
    const mirror = makeMirror('carlitz-willey', 1);
    const u = reflectedRay(mirror, -0.5, -10, 30);
    expect(u).not.toBeNull();
    expect(mirror.p(u as number)).toBeCloseTo(-0.5, 10);
    expect(reflectedRay(mirror, 0.1, -10, 30)).toBeNull();
    expect(reflectedRay(makeMirror('hyperbola', 1), 1.2, -10, 1e6)).toBeNull();
    expect(reflectedRay(makeMirror('rest', 0), 2, -10, 30)).toBeCloseTo(2, 10);
    // A Schwarzian derivative vanishes for any Möbius map.
    expect(Math.abs(schwarzianFlux((x) => (2 * x + 1) / (x + 5), 0.3, 0.01))).toBeLessThan(1e-9);
  });
});

describe('SI units', () => {
  it('Unruh: 4.06 × 10⁻²¹ K per m/s²', () => {
    expect(unruhTemperatureSI(1) / 4.06e-21).toBeCloseTo(1, 2);
    expect(1 / unruhTemperatureSI(1) / 2.5e20).toBeCloseTo(1, 1);
    expect(unruhTemperatureSI(SI.earthGravity) / 3.98e-20).toBeCloseTo(1, 2);
  });

  it('the presets are computed from stated assumptions', () => {
    // 6.8 TeV protons on a circle of radius 4.3 km.
    const gamma = 6800 / SI.protonRestEnergyGeV;
    expect(gamma).toBeGreaterThan(7200);
    expect(gamma).toBeLessThan(7300);
    const lab = (SI.c * SI.c) / 4300;
    expect(lab / 2.09e13).toBeCloseTo(1, 2);
    expect(circularProperAcceleration(gamma, 4300) / (gamma * gamma * lab)).toBeCloseTo(1, 6);
    // An electron in a laser focus of 10²² W/cm².
    const a = laserFieldAcceleration(1e26);
    expect(a / 4.83e25).toBeCloseTo(1, 2);
  });

  it('Hawking: one solar mass', () => {
    const sun = blackHole(SI.solarMass);
    expect(sun.temperature / 6.17e-8).toBeCloseTo(1, 2);
    expect(sun.lifetimeYears / 2.1e67).toBeCloseTo(1, 1);
    expect(Math.abs(sun.lifetimeYears / 2.1e67 - 1)).toBeLessThan(0.02);
    expect(sun.radius / 2953).toBeCloseTo(1, 2);
    expect(sun.entropy / 1.05e77).toBeCloseTo(1, 2);
    expect(sun.power / 9.0e-29).toBeCloseTo(1, 1);
    expect(sun.peakWavelength * sun.temperature).toBeCloseTo(SI.wien, 12);
    expect(sun.lifetimeSeconds / SI.year).toBeCloseTo(sun.lifetimeYears, 0);
  });

  it('power and lifetime are consistent: dM/dt = −P/c² integrates to the lifetime', () => {
    // P ∝ 1/M² gives t = M c²/(3P).
    const hole = blackHole(1e12);
    expect((1e12 * SI.c * SI.c) / (3 * hole.power) / hole.lifetimeSeconds).toBeCloseTo(1, 10);
  });

  it('a black hole as cold as the microwave background weighs about 4.5 × 10²² kg', () => {
    const mass = massAtTemperature(SI.cmbTemperature);
    expect(Math.abs(mass / 4.5e22 - 1)).toBeLessThan(0.02);
    expect(blackHole(mass).temperature).toBeCloseTo(SI.cmbTemperature, 10);
    expect(mass).toBeLessThan(SI.moonMass);
  });

  it('lifetimes: a 10¹² kg hole outlives the universe; one of about 1.7 × 10¹¹ kg is ending now', () => {
    expect(blackHole(1e12).lifetimeYears / 2.7e12).toBeCloseTo(1, 1);
    const mass = massWithLifetime(SI.ageOfUniverseYears);
    expect(mass / 1.7e11).toBeCloseTo(1, 1);
    expect(blackHole(mass).lifetimeYears / SI.ageOfUniverseYears).toBeCloseTo(1, 10);
  });
});
