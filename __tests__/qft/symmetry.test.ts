import { describe, expect, it, vi } from 'vitest';
import { makeRng, mean, symmetricEigen } from '@/lib/qft/numerics';
import { makeLattice, metropolisSweep } from '@/lib/qft/scalar-lattice';
import {
  addPacket,
  advancePhaseScan,
  chainEnergy,
  classicalMinimum,
  clusterFlip,
  effectivePotential,
  fluctuationBlock,
  fluctuationSpectrum,
  hatBallEnergy,
  hatCurvatures,
  hatGradient,
  hatHessian,
  hatPotential,
  hatVacuum,
  histogram,
  magnetisation,
  makePhaseScan,
  makeWave,
  massProfile,
  phaseSummary,
  phaseUpdate,
  spectralDerivative,
  stepHatBall,
  stepWave,
  waveDensities,
  waveScales,
  waveTotals,
  type ChainModel,
  type HatParams,
  type WaveParams,
} from '@/lib/qft/symmetry';

vi.setConfig({ testTimeout: 30_000 });

// ---------------------------------------------------------------------------
// Conserved currents
// ---------------------------------------------------------------------------

const INTACT: WaveParams = {
  m2: 1,
  lambda: 0.5,
  drive: 0,
  driveFrequency: 0.5,
  bumpHeight: 0,
  bumpCentre: 24,
  bumpWidth: 1.5,
  phaseBias: 0,
};

function twoPackets(p: WaveParams) {
  const state = makeWave(256, 0.25);
  addPacket(state, { centre: 16, width: 2.5, amplitude: 1, k: 2, charge: 1 }, p.m2);
  addPacket(state, { centre: 48, width: 2.5, amplitude: 0.75, k: 1.5, charge: -1 }, p.m2);
  return state;
}

/** Largest drift of each total over a run, as a fraction of ∫|density| at the start. */
function drifts(p: WaveParams, duration = 40, dt = 0.01) {
  const state = twoPackets(p);
  const d0 = waveDensities(state, p);
  const start = waveTotals(d0, state.dx);
  const scale = waveScales(d0, state.dx);
  const worst = { energy: 0, momentum: 0, charge: 0 };
  for (let i = 0; i < duration / dt / 20; i++) {
    stepWave(state, p, dt, 20);
    const now = waveTotals(waveDensities(state, p), state.dx);
    worst.energy = Math.max(worst.energy, Math.abs(now.energy - start.energy) / scale.energy);
    worst.momentum = Math.max(worst.momentum, Math.abs(now.momentum - start.momentum) / scale.momentum);
    worst.charge = Math.max(worst.charge, Math.abs(now.charge - start.charge) / scale.charge);
  }
  return worst;
}

describe('a classical complex field and its three conserved quantities', () => {
  it('differentiates a periodic function exactly', () => {
    const n = 64;
    const dx = 0.3;
    const q = (2 * Math.PI * 5) / (n * dx);
    const f = Array.from({ length: n }, (_, i) => Math.sin(q * i * dx) + 0.5 * Math.cos(2 * q * i * dx));
    const d = spectralDerivative(f, dx);
    for (let i = 0; i < n; i++) {
      expect(d[i]).toBeCloseTo(q * Math.cos(q * i * dx) - q * Math.sin(2 * q * i * dx), 10);
    }
  });

  it('gives a positive-frequency packet positive charge and a negative-frequency packet negative charge', () => {
    for (const charge of [1, -1] as const) {
      const state = makeWave(256, 0.25);
      addPacket(state, { centre: 32, width: 2.5, amplitude: 1, k: 2, charge }, 1);
      const free = { ...INTACT, lambda: 0 };
      const totals = waveTotals(waveDensities(state, free), state.dx);
      let norm = 0;
      for (let i = 0; i < state.n; i++) norm += (state.a[i] ** 2 + state.b[i] ** 2) * state.dx;
      // Q = ±2ω∫|φ|² for a narrow band of waves with frequency ω (lattice dispersion).
      const khat = (2 / state.dx) * Math.sin((2 * state.dx) / 2);
      const omega = Math.sqrt(khat * khat + 1);
      expect(totals.charge / (2 * omega * norm)).toBeCloseTo(charge, 1);
      // Both packets have k > 0, so the one of negative frequency travels backwards.
      expect(Math.sign(totals.momentum)).toBe(charge);
    }
  });

  it('moves a free packet at the group velocity', () => {
    const free = { ...INTACT, lambda: 0 };
    const state = makeWave(256, 0.25);
    addPacket(state, { centre: 20, width: 2.5, amplitude: 1, k: 2, charge: 1 }, 1);
    const centre = () => {
      const d = waveDensities(state, free);
      let s = 0;
      let w = 0;
      for (let i = 0; i < state.n; i++) {
        s += d.energy[i] * i * state.dx;
        w += d.energy[i];
      }
      return s / w;
    };
    const x0 = centre();
    stepWave(state, free, 0.01, 1500);
    const khat = (2 / state.dx) * Math.sin((2 * state.dx) / 2);
    const group = Math.sin(2 * state.dx) / state.dx / Math.sqrt(khat * khat + 1);
    expect((centre() - x0) / 15).toBeCloseTo(group, 2);
  });

  it('conserves energy, momentum and charge when every symmetry is intact', () => {
    const d = drifts(INTACT);
    expect(d.energy).toBeLessThan(1e-4);
    expect(d.momentum).toBeLessThan(1e-10);
    expect(d.charge).toBeLessThan(1e-10);
  });

  it('loses only energy when the laws change in time', () => {
    const d = drifts({ ...INTACT, drive: 0.3 });
    expect(d.energy).toBeGreaterThan(1e-2);
    expect(d.momentum).toBeLessThan(1e-10);
    expect(d.charge).toBeLessThan(1e-10);
  });

  it('loses only momentum when space has a bump in it', () => {
    const d = drifts({ ...INTACT, bumpHeight: 3 });
    expect(d.momentum).toBeGreaterThan(1e-2);
    expect(d.energy).toBeLessThan(1e-4);
    expect(d.charge).toBeLessThan(1e-10);
  });

  it('loses only charge when a phase is preferred', () => {
    const d = drifts({ ...INTACT, phaseBias: 0.4 });
    expect(d.charge).toBeGreaterThan(1e-2);
    expect(d.energy).toBeLessThan(1e-4);
    // Translation symmetry survives up to aliasing of the quartic term on the lattice.
    expect(d.momentum).toBeLessThan(1e-5);
  });

  it('changes the charge at the rate dQ/dt = 2h ∫ Re φ Im φ dx', () => {
    const p = { ...INTACT, phaseBias: 0.4 };
    const state = twoPackets(p);
    stepWave(state, p, 0.01, 700);
    const rate = () => {
      let s = 0;
      for (let i = 0; i < state.n; i++) s += state.a[i] * state.b[i];
      return 2 * p.phaseBias * s * state.dx;
    };
    const q = () => waveTotals(waveDensities(state, p), state.dx).charge;
    const q0 = q();
    const r0 = rate();
    stepWave(state, p, 0.001, 10);
    const predicted = 0.5 * (r0 + rate()) * 0.01;
    expect(Math.abs(predicted)).toBeGreaterThan(1e-4);
    expect((q() - q0) / predicted).toBeCloseTo(1, 3);
  });

  it('builds m²(x, t) from the drive and the bump', () => {
    const state = makeWave(64, 0.5);
    state.t = Math.PI / (2 * 0.5);
    const profile = massProfile(state, { ...INTACT, drive: 0.3, bumpHeight: 2, bumpCentre: 8, bumpWidth: 1 });
    expect(profile[16]).toBeCloseTo(1.3 + 2, 12);
    expect(profile[48]).toBeCloseTo(1.3, 12);
  });
});

// ---------------------------------------------------------------------------
// The phase transition
// ---------------------------------------------------------------------------

function sampleM(L: number, m2: number, lambda: number, updates: number, seed: number, clusters = 2) {
  const lat = makeLattice([L, L]);
  const phi = new Float64Array(lat.volume);
  const rng = makeRng(seed);
  for (let i = 0; i < 400; i++) phaseUpdate(lat, phi, { m2, lambda }, rng, clusters);
  const series = new Float64Array(updates);
  for (let i = 0; i < updates; i++) {
    phaseUpdate(lat, phi, { m2, lambda }, rng, clusters);
    series[i] = magnetisation(phi);
  }
  return { series, volume: lat.volume };
}

describe('the lattice φ⁴ model across its transition', () => {
  it('flips signs only, and whole clusters of one sign', () => {
    const lat = makeLattice([12, 12]);
    const rng = makeRng(4);
    const phi = Float64Array.from({ length: lat.volume }, () => rng.gaussian());
    const before = Float64Array.from(phi);
    const size = clusterFlip(lat, phi, rng);
    let flipped = 0;
    const signs = new Set<number>();
    for (let i = 0; i < lat.volume; i++) {
      expect(Math.abs(phi[i])).toBe(Math.abs(before[i]));
      if (phi[i] !== before[i]) {
        flipped++;
        signs.add(Math.sign(before[i]));
      }
    }
    expect(flipped).toBe(size);
    expect(signs.size).toBe(1);
  });

  it('reproduces the exact zero-mode variance of the free field with cluster updates on', () => {
    // λ = 0: ⟨M²⟩ = 1/(V m²) exactly.
    const { series, volume } = sampleM(12, 0.4, 0, 6000, 21);
    const sq = Array.from(series, (m) => m * m);
    const blocks: number[] = [];
    for (let b = 0; b < 20; b++) blocks.push(mean(sq.slice(b * 300, (b + 1) * 300)));
    const m = mean(blocks);
    const err = Math.sqrt(blocks.reduce((s, x) => s + (x - m) ** 2, 0) / (20 * 19));
    expect(Math.abs(m - 1 / (volume * 0.4))).toBeLessThan(4.5 * err);
    expect(err / m).toBeLessThan(0.08);
  });

  it('agrees with plain Metropolis sampling in the symmetric phase', () => {
    const withClusters = phaseSummary(sampleM(12, -0.2, 3, 5000, 8).series, 144);
    const lat = makeLattice([12, 12]);
    const phi = new Float64Array(lat.volume);
    const rng = makeRng(9);
    for (let i = 0; i < 500; i++) metropolisSweep(lat, phi, { m2: -0.2, lambda: 3 }, rng);
    const series = new Float64Array(20000);
    for (let i = 0; i < series.length; i++) {
      metropolisSweep(lat, phi, { m2: -0.2, lambda: 3 }, rng);
      series[i] = magnetisation(phi);
    }
    const plain = phaseSummary(series, 144);
    const sigma = Math.hypot(withClusters.absM.error, plain.absM.error);
    expect(Math.abs(withClusters.absM.value - plain.absM.value)).toBeLessThan(4.5 * sigma);
  });

  it('has ⟨|M|⟩ that is small and shrinks with volume well above the transition', () => {
    const small = phaseSummary(sampleM(8, 0.5, 3, 4000, 1).series, 64);
    const large = phaseSummary(sampleM(16, 0.5, 3, 4000, 2).series, 256);
    expect(large.absM.value).toBeLessThan(0.1);
    // Independent regions: |M| falls as 1/√V = 1/L.
    const ratio = small.absM.value / large.absM.value;
    expect(ratio).toBeGreaterThan(1.7);
    expect(ratio).toBeLessThan(2.3);
    expect(Math.abs(large.binder.value)).toBeLessThan(0.05 + 4.5 * large.binder.error);
  });

  it('sits near the classical minimum, with a Binder cumulant of 2/3, well below the transition', () => {
    const s = phaseSummary(sampleM(16, -4, 3, 3000, 3).series, 256);
    const classical = classicalMinimum(-4, 3);
    expect(classical).toBeCloseTo(Math.sqrt(8), 12);
    // Fluctuations pull the field in a little from the classical minimum.
    expect(s.absM.value).toBeLessThan(classical);
    expect(s.absM.value).toBeGreaterThan(0.93 * classical);
    expect(s.binder.value).toBeGreaterThan(0.66);
    expect(s.binder.value).toBeLessThan(2 / 3 + 1e-9);
  });

  it('scans across the transition: the susceptibility peaks between the two phases', () => {
    const config = {
      sizes: [8, 16],
      lambda: 3,
      m2Values: [-0.1, -0.3, -0.5, -0.65, -0.8, -1.0, -1.3],
      thermalisation: 300,
      measurements: 2500,
      clusters: 2,
      seed: 5,
    };
    const scan = makePhaseScan(config);
    let guard = 0;
    while (!advancePhaseScan(scan, 137)) expect(guard++).toBeLessThan(10000);
    expect(scan.work).toBe(scan.totalWork);
    const big = scan.results[1].map((r) => r!);
    const chi = big.map((r) => r.susceptibility.value);
    const peak = chi.indexOf(Math.max(...chi));
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeLessThan(chi.length - 1);
    expect(chi[peak]).toBeGreaterThan(3 * chi[0]);
    expect(chi[peak]).toBeGreaterThan(3 * chi[chi.length - 1]);
    expect(big[0].binder.value).toBeLessThan(0.2);
    expect(big[big.length - 1].binder.value).toBeGreaterThan(0.64);
    // The order parameter rises through the transition, and more sharply on the larger lattice.
    const small = scan.results[0].map((r) => r!);
    expect(big[0].absM.value).toBeLessThan(small[0].absM.value);
    expect(big[big.length - 1].absM.value).toBeGreaterThan(1);
    // Slicing the work differently gives the same numbers.
    const again = makePhaseScan(config);
    while (!advancePhaseScan(again, 1000));
    expect(again.results[1][3]!.absM.value).toBe(big[3].absM.value);
  });

  it('bins a histogram and turns it into an effective potential', () => {
    const counts = histogram([-0.9, -0.1, 0.1, 0.15, 0.9, 5], -1, 1, 4);
    expect(counts).toEqual([1, 1, 2, 1]);
    const v = effectivePotential([4, 2, 0, 4]);
    expect(v[0]).toBe(0);
    expect(v[1]).toBeCloseTo(Math.log(2), 12);
    expect(Number.isNaN(v[2])).toBe(true);
    expect(classicalMinimum(0.5, 3)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Goldstone and Higgs
// ---------------------------------------------------------------------------

const HAT: HatParams = { lambda: 0.7, v: 1.3, epsilon: 0 };

/** The matrix of second derivatives of f at x, by central differences. */
function numericalHessian(f: (x: Float64Array) => number, x: Float64Array, h = 2e-3): number[][] {
  const n = x.length;
  const out = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const at = (i: number, di: number, j: number, dj: number) => {
    const y = Float64Array.from(x);
    y[i] += di;
    y[j] += dj;
    return f(y);
  };
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const d = (at(i, h, j, h) - at(i, h, j, -h) - at(i, -h, j, h) + at(i, -h, j, -h)) / (4 * h * h);
      out[i][j] = d;
      out[j][i] = d;
    }
  }
  return out;
}

function uniformConfiguration(model: ChainModel): Float64Array {
  const n = model.sites;
  const fields = new Float64Array((model.charge === null ? 2 : 5) * n);
  for (let x = 0; x < n; x++) {
    fields[x] = model.vacuum[0];
    fields[n + x] = model.vacuum[1];
  }
  return fields;
}

function expectSameSpectrum(model: ChainModel) {
  const full = symmetricEigen(numericalHessian((f) => chainEnergy(model, f), uniformConfiguration(model)), false).values;
  const blocks = fluctuationSpectrum(model)
    .map((m) => m.omega2)
    .sort((a, b) => a - b);
  expect(blocks.length).toBe(full.length);
  for (let i = 0; i < full.length; i++) expect(Math.abs(full[i] - blocks[i])).toBeLessThan(2e-5);
}

describe('the Mexican hat and its vacua', () => {
  it('has curvatures {0, 2λv²} at every point of the circle of minima', () => {
    for (const angle of [0, 0.4, 1.9, 3.3, 5.5]) {
      const [x, y] = hatVacuum(HAT, angle);
      expect(Math.hypot(x, y)).toBeCloseTo(HAT.v, 12);
      const g = hatGradient(HAT, x, y);
      expect(Math.hypot(g[0], g[1])).toBeLessThan(1e-12);
      expect(hatPotential(HAT, x, y)).toBeCloseTo(0, 12);
      const { values, vectors } = hatCurvatures(HAT, x, y);
      expect(values[0]).toBeCloseTo(0, 10);
      expect(values[1]).toBeCloseTo(2 * HAT.lambda * HAT.v ** 2, 10);
      // The flat direction runs along the valley, the stiff one up the wall.
      expect(Math.abs(vectors[0][0] * x + vectors[0][1] * y)).toBeLessThan(1e-9);
      expect(Math.abs(vectors[1][0] * x + vectors[1][1] * y)).toBeCloseTo(HAT.v, 9);
    }
  });

  it('has a gradient and a Hessian that are the derivatives of the potential', () => {
    for (const p of [HAT, { ...HAT, epsilon: 0.3 }, { ...HAT, bowl: true, epsilon: 0.1 }]) {
      const x = 0.8;
      const y = -0.5;
      const h = 1e-4;
      const g = hatGradient(p, x, y);
      expect(g[0]).toBeCloseTo((hatPotential(p, x + h, y) - hatPotential(p, x - h, y)) / (2 * h), 6);
      expect(g[1]).toBeCloseTo((hatPotential(p, x, y + h) - hatPotential(p, x, y - h)) / (2 * h), 6);
      const numeric = numericalHessian((f) => hatPotential(p, f[0], f[1]), Float64Array.from([x, y]), 1e-3);
      const exact = hatHessian(p, x, y);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) expect(exact[i][j]).toBeCloseTo(numeric[i][j], 4);
    }
  });

  it('is left with one vacuum by a tilt, and a valley curvature of exactly ε/(√2 r)', () => {
    for (const epsilon of [0.001, 0.05, 0.6]) {
      const p = { ...HAT, epsilon };
      const [r, y] = hatVacuum(p, 2.2);
      expect(y).toBe(0);
      expect(r).toBeGreaterThan(HAT.v);
      expect(Math.hypot(...hatGradient(p, r, 0))).toBeLessThan(1e-12);
      const { values } = hatCurvatures(p, r, 0);
      expect(values[0]).toBeCloseTo(epsilon / (Math.SQRT2 * r), 12);
      expect(values[1]).toBeCloseTo(HAT.lambda * (3 * r * r - HAT.v ** 2), 12);
    }
    // For a small tilt the vacuum barely moves, so the curvature is ε/(√2 v).
    const [r] = hatVacuum({ ...HAT, epsilon: 1e-4 });
    expect(1e-4 / (Math.SQRT2 * r) / (1e-4 / (Math.SQRT2 * HAT.v))).toBeCloseTo(1, 4);
  });

  it('rolls a ball up the wall at frequency √(2λ)v and round the valley without return', () => {
    const [x, y] = hatVacuum(HAT, 0.7);
    const { vectors } = hatCurvatures(HAT, x, y);
    // A push up the wall: time three returns through the vacuum radius, going outwards.
    const ball = { x, y, vx: 1e-3 * vectors[1][0], vy: 1e-3 * vectors[1][1] };
    const e0 = hatBallEnergy(ball, HAT);
    const dt = 0.002;
    const crossings: number[] = [];
    let last = 0;
    for (let i = 1; crossings.length < 4 && i < 100000; i++) {
      stepHatBall(ball, HAT, dt);
      const out = (Math.hypot(ball.x, ball.y) - HAT.v) * Math.sign(vectors[1][0] * x + vectors[1][1] * y);
      if (last < 0 && out >= 0) crossings.push(i * dt);
      last = out;
    }
    const period = (crossings[3] - crossings[0]) / 3;
    expect(period).toBeCloseTo((2 * Math.PI) / (Math.sqrt(2 * HAT.lambda) * HAT.v), 2);
    expect(Math.abs(hatBallEnergy(ball, HAT) - e0)).toBeLessThan(1e-10);
    // A push along the valley: the ball keeps going round and never comes back.
    const slider = { x, y, vx: 0.05 * vectors[0][0], vy: 0.05 * vectors[0][1] };
    let turned = 0;
    let previous = Math.atan2(slider.y, slider.x);
    let direction = 0;
    for (let i = 0; i < 20000; i++) {
      stepHatBall(slider, HAT, 0.01);
      const angle = Math.atan2(slider.y, slider.x);
      let step = angle - previous;
      step -= 2 * Math.PI * Math.round(step / (2 * Math.PI));
      if (direction === 0) direction = Math.sign(step);
      expect(Math.sign(step)).toBe(direction);
      turned += step;
      previous = angle;
      expect(Math.abs(Math.hypot(slider.x, slider.y) - HAT.v)).toBeLessThan(0.01);
    }
    expect(Math.abs(turned)).toBeGreaterThan(2 * Math.PI);
  });
});

describe('small oscillations about the vacuum on a chain', () => {
  const sites = 64;

  it('global symmetry: one gapless Goldstone branch and one Higgs branch with gap √(2λ)v', () => {
    const model: ChainModel = { potential: HAT, vacuum: hatVacuum(HAT, 1.1), charge: null, sites };
    const modes = fluctuationSpectrum(model);
    expect(modes.length).toBe(2 * sites);
    const soft = modes.filter((m) => m.omega < 1e-6);
    expect(soft.length).toBe(1);
    expect(soft[0].n).toBe(0);
    expect(soft[0].kind).toBe('goldstone');
    const goldstone = modes.filter((m) => m.kind === 'goldstone');
    const higgs = modes.filter((m) => m.kind === 'higgs');
    expect(goldstone.length).toBe(sites);
    expect(higgs.length).toBe(sites);
    for (const m of goldstone) expect(m.omega).toBeCloseTo(2 * Math.sin(m.k / 2), 10);
    const gap = Math.min(...higgs.map((m) => m.omega));
    expect(gap).toBeCloseTo(Math.sqrt(2 * HAT.lambda) * HAT.v, 10);
    for (const m of higgs) expect(m.omega2).toBeCloseTo(4 * Math.sin(m.k / 2) ** 2 + 2 * HAT.lambda * HAT.v ** 2, 10);
    // Long waves on the Goldstone branch travel at the speed of light: ω ≈ |k|.
    const longest = goldstone.filter((m) => m.n === 1)[0];
    expect(longest.omega / longest.k).toBeCloseTo(1, 3);
  });

  it('a tilt ε opens a Goldstone gap ω² = ε/(√2 r), growing like √ε', () => {
    const gaps = [0.01, 0.04].map((epsilon) => {
      const potential = { ...HAT, epsilon };
      const vacuum = hatVacuum(potential);
      const modes = fluctuationSpectrum({ potential, vacuum, charge: null, sites });
      const lowest = Math.min(...modes.map((m) => m.omega2));
      expect(lowest).toBeCloseTo(epsilon / (Math.SQRT2 * vacuum[0]), 12);
      expect(modes.filter((m) => m.omega < 1e-6).length).toBe(0);
      return Math.sqrt(lowest);
    });
    expect(gaps[1] / gaps[0]).toBeCloseTo(2, 1);
  });

  it('the blocks are the second-order expansion of the lattice energy (global)', () => {
    expectSameSpectrum({ potential: HAT, vacuum: hatVacuum(HAT, 0.9), charge: null, sites: 8 });
    const tilted = { ...HAT, epsilon: 0.2 };
    expectSameSpectrum({ potential: tilted, vacuum: hatVacuum(tilted), charge: null, sites: 8 });
  });

  it('the blocks are the second-order expansion of the lattice energy (gauged)', () => {
    expectSameSpectrum({ potential: HAT, vacuum: hatVacuum(HAT, 2.3), charge: 0.8, sites: 6 });
    const bowl = { ...HAT, bowl: true };
    expectSameSpectrum({ potential: bowl, vacuum: hatVacuum(bowl), charge: 0.8, sites: 6 });
  });

  it('the lattice energy is gauge invariant', () => {
    const model = { potential: HAT, charge: 0.8, sites: 10 };
    const rng = makeRng(12);
    const n = model.sites;
    const fields = Float64Array.from({ length: 5 * n }, () => rng.gaussian());
    const alpha = Array.from({ length: n }, () => 3 * rng.gaussian());
    const moved = Float64Array.from(fields);
    for (let x = 0; x < n; x++) {
      const c = Math.cos(model.charge * alpha[x]);
      const s = Math.sin(model.charge * alpha[x]);
      moved[x] = c * fields[x] - s * fields[n + x];
      moved[n + x] = s * fields[x] + c * fields[n + x];
      moved[2 * n + x] = fields[2 * n + x] + alpha[(x + 1) % n] - alpha[x];
    }
    expect(chainEnergy(model, moved)).toBeCloseTo(chainEnergy(model, fields), 9);
  });

  it('gauge symmetry, broken phase: the Goldstone branch is gone and the gauge field has a gap e·v', () => {
    const e = 0.8;
    const model: ChainModel = { potential: HAT, vacuum: hatVacuum(HAT, 4), charge: e, sites };
    const modes = fluctuationSpectrum(model);
    expect(modes.length).toBe(5 * sites);
    const count = (kind: string) => modes.filter((m) => m.kind === kind).length;
    // One zero mode per site, each of them a gauge transformation and nothing else.
    const zero = modes.filter((m) => Math.abs(m.omega2) < 1e-9);
    expect(zero.length).toBe(sites);
    expect(zero.every((m) => m.kind === 'pure-gauge')).toBe(true);
    expect(count('pure-gauge')).toBe(sites);
    expect(count('goldstone')).toBe(0);
    expect(count('higgs')).toBe(sites);
    // Three polarisations of a massive vector at every momentum.
    expect(count('gauge')).toBe(3 * sites);
    const gauge = modes.filter((m) => m.kind === 'gauge');
    for (const m of gauge) expect(m.omega2).toBeCloseTo(4 * Math.sin(m.k / 2) ** 2 + (e * HAT.v) ** 2, 9);
    const atRest = gauge.filter((m) => m.n === 0);
    expect(atRest.length).toBe(3);
    for (const m of atRest) expect(Math.abs(m.omega - e * HAT.v)).toBeLessThan(1e-6);
    // Every physical mode is gapped.
    const physical = modes.filter((m) => m.kind !== 'pure-gauge');
    expect(Math.min(...physical.map((m) => m.omega))).toBeCloseTo(Math.min(e, Math.sqrt(2 * HAT.lambda)) * HAT.v, 9);
  });

  it('the zero modes of the broken phase are annihilated only because they are gauge directions', () => {
    const e = 0.8;
    const model: ChainModel = { potential: HAT, vacuum: hatVacuum(HAT, 0), charge: e, sites };
    const khat = 2 * Math.sin(Math.PI * (5 / sites));
    const block = fluctuationBlock(model, khat);
    const g = [0, -e * HAT.v, khat, 0, 0];
    for (const row of block) expect(Math.abs(row.reduce((s, x, j) => s + x * g[j], 0))).toBeLessThan(1e-12);
  });

  it('gauge symmetry, symmetric phase: two massless photon polarisations and a charged scalar', () => {
    const potential = { ...HAT, bowl: true };
    const model: ChainModel = { potential, vacuum: hatVacuum(potential), charge: 0.8, sites };
    const modes = fluctuationSpectrum(model);
    const of = (kind: string) => modes.filter((m) => m.kind === kind);
    expect(of('matter').length).toBe(2 * sites);
    expect(Math.min(...of('matter').map((m) => m.omega))).toBeCloseTo(Math.sqrt(HAT.lambda) * HAT.v, 10);
    expect(of('goldstone').length).toBe(0);
    const photons = of('gauge');
    expect(photons.length).toBe(2 * sites);
    expect(photons.filter((m) => m.omega < 1e-9).length).toBe(2);
    for (const m of photons) expect(m.omega).toBeCloseTo(2 * Math.sin(m.k / 2), 10);
    expect(of('pure-gauge').length).toBe(sites - 1);
    expect(of('wilson-line').length).toBe(1);
  });

  it('switching the charge off returns the Goldstone branch', () => {
    const model: ChainModel = { potential: HAT, vacuum: hatVacuum(HAT, 0), charge: 0, sites };
    const modes = fluctuationSpectrum(model);
    const goldstone = modes.filter((m) => m.kind === 'goldstone');
    expect(goldstone.length).toBe(sites);
    for (const m of goldstone) expect(m.omega).toBeCloseTo(2 * Math.sin(m.k / 2), 10);
    // The transverse gauge field is a free massless photon again.
    const photons = modes.filter((m) => m.kind === 'gauge');
    expect(photons.length).toBe(2 * sites);
    for (const m of photons) expect(m.omega).toBeCloseTo(2 * Math.sin(m.k / 2), 10);
  });
});
