import { describe, expect, it, vi } from 'vitest';
import { cabs, carg, cdiv, complex } from '@/lib/qft/complex';
import { integrate, makeRng } from '@/lib/qft/numerics';
import {
  BlockAverager,
  actionCurvatures,
  coshGap,
  diluteGasSplitting,
  doubleWell,
  euclideanAction,
  findKinks,
  freeParticlePropagator,
  gaussianPhaseAverage,
  instantonAction,
  kinkAction,
  kinkProfile,
  latticeCorrelator,
  latticeDensity,
  latticeSpectrum,
  linearPotentialPropagator,
  makeSlicedPropagator,
  metropolisPathSweep,
  oscillatorLatticeX2,
  oscillatorPropagator,
  pathAction,
  pathCorrelator,
  proposalWidth,
  smoothPath,
  solveSchrodinger,
  stationaryPath,
  wellFrequency,
  type Potential,
} from '@/lib/qft/path-integral';

vi.setConfig({ testTimeout: 30_000 });

const harmonic = (omega: number): Potential => (x) => 0.5 * omega * omega * x * x;

describe('real-time paths and their action', () => {
  it('the classical path has smaller action than 200 random perturbations of it', () => {
    const omega = 1;
    const T = 1;
    const n = 10;
    const V = harmonic(omega);
    const classical = stationaryPath(-0.4, 0.9, T, n, (x) => omega * omega * x, () => omega * omega);
    const S0 = pathAction(classical, T / n, V);
    const rng = makeRng(3);
    for (let trial = 0; trial < 200; trial++) {
      const scale = trial < 100 ? 0.5 : 0.01;
      const bent = classical.map((x, j) => (j === 0 || j === n ? x : x + scale * rng.gaussian()));
      expect(pathAction(bent, T / n, V)).toBeGreaterThan(S0);
    }
  });

  it('the stationary path solves the discrete equation of motion and tends to the continuum one', () => {
    const omega = 1.3;
    const T = 1.6;
    const n = 200;
    const path = stationaryPath(0.5, -1, T, n, (x) => omega * omega * x, () => omega * omega);
    const exact = (t: number) => (0.5 * Math.sin(omega * (T - t)) - Math.sin(omega * t)) / Math.sin(omega * T);
    path.forEach((x, j) => expect(x).toBeCloseTo(exact((j * T) / n), 4));
    // A uniform force: a parabola, exactly, at any number of steps.
    const f = 0.8;
    const fall = stationaryPath(0, 1, 2, 8, () => f, () => 0);
    fall.forEach((x, j) => {
      const t = (j * 2) / 8;
      expect(x).toBeCloseTo(t / 2 + (f / 2) * t * (2 - t), 10);
    });
  });

  it('the action is quadratic in the bend, with the curvature of the softest mode', () => {
    const n = 10;
    const T = 2;
    const dt = T / n;
    const omega = 1;
    const V = harmonic(omega);
    const classical = stationaryPath(-1, 1, T, n, (x) => omega * omega * x, () => omega * omega);
    const curvature = actionCurvatures(n, dt, omega * omega);
    expect(curvature).toHaveLength(n - 1);
    expect(Math.min(...curvature)).toBeGreaterThan(0);
    const S0 = pathAction(classical, dt, V);
    for (const s of [-1.5, 0.3, 2]) {
      const bent = classical.map((x, j) => x + s * Math.sin((Math.PI * j) / n));
      expect(pathAction(bent, dt, V) - S0).toBeCloseTo(0.5 * curvature[0] * (n / 2) * s * s, 10);
    }
  });

  it('the average of e^(iδS) over Gaussian random paths matches its closed form', () => {
    const n = 6;
    const dt = 0.3;
    const curvature = actionCurvatures(n, dt, 0);
    const sigma = 0.25;
    const exact = gaussianPhaseAverage(curvature, sigma);
    const rng = makeRng(8);
    const re: number[] = [];
    const im: number[] = [];
    for (let i = 0; i < 40000; i++) {
      let dS = 0;
      for (const c of curvature) dS += 0.5 * c * (sigma * rng.gaussian()) ** 2;
      re.push(Math.cos(dS));
      im.push(Math.sin(dS));
    }
    const stats = (xs: number[]) => {
      const m = xs.reduce((a, b) => a + b, 0) / xs.length;
      const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1);
      return { m, e: Math.sqrt(v / xs.length) };
    };
    const r = stats(re);
    const i = stats(im);
    expect(Math.abs(r.m - exact.re)).toBeLessThan(4.5 * r.e);
    expect(Math.abs(i.m - exact.im)).toBeLessThan(4.5 * i.e);
    // Wide random paths: the true average is far below the 1/√N noise of any feasible sample.
    expect(cabs(gaussianPhaseAverage(actionCurvatures(10, 0.2, 0), 1.5))).toBeLessThan(1e-3);
  });
});

describe('the sliced path integral against closed-form propagators', () => {
  const compare = (
    V: Potential,
    exact: (xb: number, eta: number) => { re: number; im: number },
    xa: number,
    T: number,
    slices: number,
    eta: number,
  ) => {
    const sliced = makeSlicedPropagator(V, xa, T, slices, eta);
    expect(sliced.progress()).toBe(slices > 1 ? 0 : 1);
    while (sliced.advance(97)) {
      /* multiply kernels, a few rows at a time as the demo does */
    }
    expect(sliced.stepsDone).toBe(slices);
    expect(sliced.progress()).toBe(1);
    let worstModulus = 0;
    let worstPhase = 0;
    for (let i = 0; i < sliced.x.length; i += 7) {
      const xb = sliced.x[i];
      if (Math.abs(xb) > 2.5) continue;
      const ratio = cdiv(complex(sliced.re[i], sliced.im[i]), exact(xb, eta));
      worstModulus = Math.max(worstModulus, Math.abs(cabs(ratio) - 1));
      worstPhase = Math.max(worstPhase, Math.abs(carg(ratio)));
    }
    return { worstModulus, worstPhase };
  };

  it('free particle: exact at any number of slices and any convergence factor', () => {
    for (const [slices, eta] of [
      [1, 0.1],
      [5, 0.2],
      [12, 0.1],
    ]) {
      const r = compare(() => 0, (xb, e) => freeParticlePropagator(0.5, xb, 1.5, e), 0.5, 1.5, slices, eta);
      expect(r.worstModulus).toBeLessThan(1e-4);
      expect(r.worstPhase).toBeLessThan(1e-4);
    }
  });

  it('harmonic oscillator: converges to Mehler’s formula as the slices shrink, like ε²', () => {
    const omega = 1;
    const exact = (xb: number, e: number) => oscillatorPropagator(0.5, xb, 1.5, omega, e);
    const coarse = compare(harmonic(omega), exact, 0.5, 1.5, 8, 0.2);
    const medium = compare(harmonic(omega), exact, 0.5, 1.5, 16, 0.2);
    const fine = compare(harmonic(omega), exact, 0.5, 1.5, 32, 0.2);
    expect(fine.worstModulus).toBeLessThan(1e-3);
    expect(fine.worstPhase).toBeLessThan(1e-3);
    expect(coarse.worstPhase / medium.worstPhase).toBeGreaterThan(3.5);
    expect(coarse.worstPhase / medium.worstPhase).toBeLessThan(4.5);
    expect(medium.worstPhase / fine.worstPhase).toBeGreaterThan(3.5);
  });

  it('uniform force', () => {
    const f = 1;
    const r = compare((x) => f * x, (xb, e) => linearPotentialPropagator(-0.5, xb, 1.5, f, e), -0.5, 1.5, 32, 0.2);
    expect(r.worstModulus).toBeLessThan(1e-3);
    expect(r.worstPhase).toBeLessThan(1e-3);
  });

  it('with no convergence factor the closed forms have the textbook modulus and phase', () => {
    const K = freeParticlePropagator(0.3, 1.7, 2);
    expect(cabs(K)).toBeCloseTo(1 / Math.sqrt(4 * Math.PI), 12);
    expect(carg(K)).toBeCloseTo(1.4 ** 2 / 4 - Math.PI / 4, 12);
    // ω → 0 and f → 0 give back the free particle.
    const soft = oscillatorPropagator(0.3, 1.7, 2, 1e-5);
    expect(soft.re).toBeCloseTo(K.re, 8);
    expect(soft.im).toBeCloseTo(K.im, 8);
    const weak = linearPotentialPropagator(0.3, 1.7, 2, 0);
    expect(weak.re).toBeCloseTo(K.re, 12);
    expect(weak.im).toBeCloseTo(K.im, 12);
  });

  it('the oscillator propagator leaves the ground state alone but for the phase e^(−iωT/2)', () => {
    const T = 0.9;
    const xb = 0.7;
    const re = integrate((x) => oscillatorPropagator(x, xb, T, 1).re * Math.exp(-x * x / 2), -9, 9, 6000);
    const im = integrate((x) => oscillatorPropagator(x, xb, T, 1).im * Math.exp(-x * x / 2), -9, 9, 6000);
    const psi = Math.exp(-xb * xb / 2);
    expect(re).toBeCloseTo(psi * Math.cos(T / 2), 6);
    expect(im).toBeCloseTo(-psi * Math.sin(T / 2), 6);
  });

  it('the uniform-force propagator satisfies the Schrödinger equation', () => {
    const f = 0.7;
    const d = 1e-3;
    const K = (x: number, t: number) => linearPotentialPropagator(0.2, x, t, f);
    const x = 0.9;
    const t = 1.3;
    const dt = cdiv(complex(K(x, t + d).re - K(x, t - d).re, K(x, t + d).im - K(x, t - d).im), complex(2 * d));
    const lap = (part: 're' | 'im') => (K(x + d, t)[part] - 2 * K(x, t)[part] + K(x - d, t)[part]) / (d * d);
    // i ∂K/∂t = −½ ∂²K/∂x² + f x K
    expect(-dt.im).toBeCloseTo(-0.5 * lap('re') + f * x * K(x, t).re, 5);
    expect(dt.re).toBeCloseTo(-0.5 * lap('im') + f * x * K(x, t).im, 5);
  });
});

describe('exact spectra', () => {
  it('grid diagonalisation gives E_n = (n + ½)ω for the oscillator', () => {
    const omega = 1.5;
    const spec = solveSchrodinger(harmonic(omega), -7, 7, 90, 6);
    spec.energies.forEach((E, n) => expect(Math.abs(E - (n + 0.5) * omega)).toBeLessThan(1e-6));
    // Ground state: a Gaussian of variance 1/(2ω).
    const x2 = spec.x.reduce((s, x, i) => s + x * x * spec.states[0][i] ** 2 * spec.h, 0);
    expect(x2).toBeCloseTo(1 / (2 * omega), 8);
    const norm = spec.states[0].reduce((s, p) => s + p * p * spec.h, 0);
    expect(norm).toBeCloseTo(1, 10);
  });

  it('and the known ground energy of the pure quartic oscillator', () => {
    const spec = solveSchrodinger((x) => x ** 4, -5, 5, 80, 2);
    expect(Math.abs(spec.energies[0] - 0.667986)).toBeLessThan(2e-6);
  });

  it('the lattice transfer matrix reproduces the lattice oscillator exactly', () => {
    const omega = 1;
    for (const a of [0.5, 0.2]) {
      const spec = latticeSpectrum(harmonic(omega), a, -7, 7, 141, 8);
      // Gap of the lattice oscillator: cosh(a·gap) = 1 + a²ω²/2.
      const gap = Math.acosh(1 + (a * a * omega * omega) / 2) / a;
      expect(spec.energies[1] - spec.energies[0]).toBeCloseTo(gap, 8);
      expect(spec.energies[2] - spec.energies[1]).toBeCloseTo(gap, 7);
      const sites = 64;
      const c = latticeCorrelator(spec, sites, 8);
      expect(c[0]).toBeCloseTo(oscillatorLatticeX2(omega, a, sites), 8);
      expect(c[0]).toBeCloseTo(oscillatorLatticeX2(omega, a), 4);
      // The correlator is a single cosh.
      expect(coshGap(c, sites, 1, 4, 8) / a).toBeCloseTo(gap, 6);
      const density = latticeDensity(spec, sites);
      const variance = spec.x.reduce((s, x, i) => s + x * x * density[i] * spec.h, 0);
      expect(variance).toBeCloseTo(c[0], 8);
    }
  });

  it('the lattice spectrum tends to the continuum one as a → 0, with an a² error', () => {
    const V: Potential = (x) => 0.5 * x * x + x ** 4;
    const exact = solveSchrodinger(V, -5, 5, 80, 3);
    const gap = exact.energies[1] - exact.energies[0];
    const errors = [0.4, 0.2, 0.1].map((a) => {
      const spec = latticeSpectrum(V, a, -5, 5, 121, 4);
      return Math.abs(spec.energies[1] - spec.energies[0] - gap);
    });
    expect(errors[2]).toBeLessThan(0.01 * gap);
    expect(errors[0] / errors[1]).toBeGreaterThan(3);
    expect(errors[1] / errors[2]).toBeGreaterThan(3.5);
    expect(errors[1] / errors[2]).toBeLessThan(4.5);
  });
});

/** Run a Metropolis simulation and collect ⟨x²⟩, the correlator and the mean position. */
function simulate(V: Potential, a: number, sites: number, sweeps: number, tMax: number, seed: number, start = 0) {
  const rng = makeRng(seed);
  const x = new Float64Array(sites).fill(start);
  const delta = proposalWidth(a);
  const acc = new BlockAverager(tMax + 2, 64);
  const c = new Float64Array(tMax + 1);
  const row = new Float64Array(tMax + 2);
  let accepted = 0;
  const thermalise = Math.floor(sweeps / 10);
  for (let s = 0; s < thermalise; s++) metropolisPathSweep(x, a, V, rng, delta);
  for (let s = 0; s < sweeps; s++) {
    accepted += metropolisPathSweep(x, a, V, rng, delta);
    if (s % 4 !== 0) continue;
    pathCorrelator(x, tMax, c);
    row.set(c);
    let m = 0;
    for (let j = 0; j < sites; j++) m += x[j];
    row[tMax + 1] = m / sites;
    acc.add(row);
  }
  return { acc, x, acceptance: accepted / (sweeps * sites) };
}

describe('Metropolis sampling of Euclidean paths', () => {
  it('the proposal changes the action by what the acceptance test assumes', () => {
    const V: Potential = (x) => 0.5 * x * x + 0.3 * x ** 4;
    const rng = makeRng(2);
    const x = Float64Array.from({ length: 12 }, () => rng.gaussian());
    // With a huge step every move is uphill and rejected: the path is untouched.
    const before = Float64Array.from(x);
    const S = euclideanAction(x, 0.5, V);
    metropolisPathSweep(x, 0.5, V, makeRng(5), 1e4);
    expect(euclideanAction(x, 0.5, V)).toBeLessThanOrEqual(S + 1e-9);
    expect(Array.from(x).filter((v, j) => v !== before[j]).length).toBeLessThan(3);
  });

  it('a correlator sampled at every second separation is the same correlator', () => {
    const rng = makeRng(12);
    const x = Float64Array.from({ length: 16 }, () => rng.gaussian());
    const all = pathCorrelator(x, 8);
    const strided = pathCorrelator(x, 4, undefined, 2);
    strided.forEach((c, k) => expect(c).toBeCloseTo(all[2 * k], 12));
    expect(all[3]).toBeCloseTo(x.reduce((s, v, j) => s + v * x[(j + 3) % 16], 0) / 16, 12);
    // and a cosh sampled at every second step has twice the gap per step
    const sites = 32;
    const cosh = Array.from({ length: 17 }, (_, t) => Math.cosh(0.21 * (t - sites / 2)));
    expect(coshGap(cosh, sites, 1, 5, 12)).toBeCloseTo(0.21, 9);
    const every2 = cosh.filter((_, t) => t % 2 === 0);
    expect(coshGap(every2, sites / 2, 1, 3, 6)).toBeCloseTo(0.42, 9);
  });

  it('⟨x²⟩ matches the exact lattice value at two lattice spacings', () => {
    const omega = 1;
    const results = [
      { a: 1, sites: 16, sweeps: 60000 },
      { a: 0.5, sites: 32, sweeps: 120000 },
    ].map(({ a, sites, sweeps }) => {
      const run = simulate(harmonic(omega), a, sites, sweeps, 4, 17);
      const x2 = run.acc.meanAndError(0);
      const exact = oscillatorLatticeX2(omega, a, sites);
      expect(run.acceptance).toBeGreaterThan(0.3);
      expect(run.acceptance).toBeLessThan(0.7);
      expect(x2.error).toBeLessThan(0.02);
      expect(Math.abs(x2.value - exact)).toBeLessThan(4.5 * x2.error);
      return { x2, exact };
    });
    // The spacing error is real: the coarse lattice is well below the continuum ½.
    expect(results[0].exact).toBeLessThan(0.46);
    expect(Math.abs(results[0].x2.value - 0.5)).toBeGreaterThan(4.5 * results[0].x2.error);
  });

  it('the fitted gap matches the exact one for an anharmonic oscillator', () => {
    const V: Potential = (x) => 0.5 * x * x + x ** 4;
    const a = 0.25;
    const sites = 32;
    const spec = latticeSpectrum(V, a, -4, 4, 81, 8);
    const run = simulate(V, a, sites, 150000, 8, 23);
    const fit = run.acc.estimate((means) => coshGap(means, sites, 1, 4, 8) / a);
    const exactCorrelator = latticeCorrelator(spec, sites, 8);
    const sameEstimator = coshGap(exactCorrelator, sites, 1, 4, 8) / a;
    const latticeGap = spec.energies[1] - spec.energies[0];
    expect(fit.error).toBeLessThan(0.08);
    expect(Math.abs(fit.value - sameEstimator)).toBeLessThan(4.5 * fit.error);
    expect(Math.abs(sameEstimator - latticeGap)).toBeLessThan(0.01 * latticeGap);
    // And the whole correlator sits on the exact one.
    for (const t of [0, 1, 2, 4]) {
      const c = run.acc.meanAndError(t);
      expect(Math.abs(c.value - exactCorrelator[t])).toBeLessThan(4.5 * c.error);
    }
  });

  it('block averaging recovers a known autocorrelation time', () => {
    // An AR(1) series with correlation ρ per step has τ = ½(1 + ρ)/(1 − ρ).
    const rho = 0.9;
    const rng = makeRng(31);
    const acc = new BlockAverager(1, 64);
    let y = 0;
    for (let i = 0; i < 400000; i++) {
      y = rho * y + rng.gaussian();
      acc.add([y]);
    }
    expect(acc.count).toBe(400000);
    expect(acc.blockCount).toBeGreaterThanOrEqual(32);
    expect(acc.blockCount).toBeLessThan(64);
    const tau = acc.autocorrelationTime(0);
    expect(tau).toBeGreaterThan(0.7 * 9.5);
    expect(tau).toBeLessThan(1.4 * 9.5);
    const m = acc.meanAndError(0);
    expect(Math.abs(m.value)).toBeLessThan(4.5 * m.error);
    expect(acc.mean(0)).toBeCloseTo(m.value, 1);
  });
});

describe('the double well and its kinks', () => {
  it('S₀ = (4/3)√(2λ)v³ is the action of the kink, two ways', () => {
    for (const [lambda, v] of [
      [1, 1.2],
      [0.4, 1.7],
    ]) {
      const V = doubleWell(lambda, v);
      const S0 = kinkAction(lambda, v);
      expect(instantonAction(V, -v, v)).toBeCloseTo(S0, 8);
      // Integrate ½ẋ² + V along the kink itself.
      const d = 1e-5;
      const lagrangian = (tau: number) => {
        const velocity = (kinkProfile(lambda, v, tau + d) - kinkProfile(lambda, v, tau - d)) / (2 * d);
        return 0.5 * velocity * velocity + V(kinkProfile(lambda, v, tau));
      };
      const span = 40 / wellFrequency(lambda, v);
      expect(integrate(lagrangian, -span, span, 8000)).toBeCloseTo(S0, 6);
    }
  });

  it('the dilute-gas formula approaches the exact splitting as S₀ grows', () => {
    const ratios = [1.3, 1.6, 1.9].map((v) => {
      const spec = solveSchrodinger(doubleWell(1, v), -v - 2.6, v + 2.6, 110, 2);
      return diluteGasSplitting(1, v) / (spec.energies[1] - spec.energies[0]);
    });
    // Corrections are of relative order 1/S₀ and shrink monotonically.
    expect(Math.abs(ratios[2] - 1)).toBeLessThan(Math.abs(ratios[1] - 1));
    expect(Math.abs(ratios[1] - 1)).toBeLessThan(Math.abs(ratios[0] - 1));
    expect(Math.abs(ratios[2] - 1)).toBeLessThan(0.12);
    expect(kinkAction(1, 1.9)).toBeGreaterThan(12);
  });

  it('finds the kinks of a path and ignores jitter', () => {
    const sites = 200;
    const rng = makeRng(4);
    const clean = Array.from({ length: sites }, (_, j) => (j >= 50 && j < 130 ? 1 : -1));
    const noisy = Float64Array.from(clean, (x) => x + 0.45 * rng.gaussian());
    expect(findKinks(clean, 0.5)).toHaveLength(2);
    const smoothed = smoothPath(noisy, 6);
    const kinks = findKinks(smoothed, 0.5);
    expect(kinks).toHaveLength(2);
    expect(Math.min(...kinks.map((k) => Math.abs(k - 50)))).toBeLessThanOrEqual(3);
    expect(Math.min(...kinks.map((k) => Math.abs(k - 130)))).toBeLessThanOrEqual(3);
    expect(findKinks(new Float64Array(sites).fill(0.9), 0.5)).toHaveLength(0);
    expect(findKinks(new Float64Array(sites), 0.5)).toHaveLength(0);
    // Smoothing keeps the mean of the path.
    const total = (xs: ArrayLike<number>) => Array.from(xs).reduce((s, x) => s + x, 0);
    expect(total(smoothed)).toBeCloseTo(total(noisy), 9);
  });

  it('kinks become rarer as the barrier rises, at about half the level splitting per unit time', () => {
    const a = 0.2;
    const sites = 128;
    const density = [1.1, 1.35].map((v, i) => {
      const V = doubleWell(1, v);
      const rng = makeRng(40 + i);
      const x = new Float64Array(sites).fill(v);
      const acc = new BlockAverager(1, 64);
      for (let s = 0; s < 3000; s++) metropolisPathSweep(x, a, V, rng, proposalWidth(a));
      for (let s = 0; s < 60000; s++) {
        metropolisPathSweep(x, a, V, rng, proposalWidth(a));
        if (s % 5 === 0) acc.add([findKinks(smoothPath(x, 4), 0.5 * v).length / (sites * a)]);
      }
      const spec = latticeSpectrum(V, a, -v - 2.5, v + 2.5, 121, 4);
      return { ...acc.meanAndError(0), half: (spec.energies[1] - spec.energies[0]) / 2 };
    });
    expect(density[0].value - density[1].value).toBeGreaterThan(5 * Math.hypot(density[0].error, density[1].error));
    for (const d of density) {
      // Half the splitting is the dilute-gas value; at these modest barriers kinks crowd, so only roughly.
      expect(d.value / d.half).toBeGreaterThan(0.35);
      expect(d.value / d.half).toBeLessThan(1.5);
    }
  });

  it('the sampled splitting agrees with the exact one for a moderate barrier', () => {
    const v = 1.1;
    const a = 0.2;
    const sites = 128;
    const V = doubleWell(1, v);
    const spec = latticeSpectrum(V, a, -v - 2.5, v + 2.5, 121, 8);
    const tMax = sites / 2;
    const run = simulate(V, a, sites, 200000, tMax, 51, v);
    const window: [number, number, number] = [5, 15, 30];
    const fit = run.acc.estimate((means) => coshGap(means, sites, ...window) / a);
    const sameEstimator = coshGap(latticeCorrelator(spec, sites, tMax), sites, ...window) / a;
    const exact = spec.energies[1] - spec.energies[0];
    expect(kinkAction(1, v)).toBeGreaterThan(2.4);
    expect(fit.error).toBeLessThan(0.2 * exact);
    expect(Math.abs(fit.value - sameEstimator)).toBeLessThan(4.5 * fit.error);
    expect(Math.abs(sameEstimator - exact)).toBeLessThan(0.03 * exact);
    // The mean position averages to zero only because the path tunnels between the wells.
    const mean = run.acc.meanAndError(tMax + 1);
    expect(Math.abs(mean.value)).toBeLessThan(4.5 * mean.error);
  });
});
