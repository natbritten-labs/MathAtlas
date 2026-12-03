import { describe, expect, it, vi } from 'vitest';
import { symmetricEigen } from '@/lib/qft/numerics';
import {
  ELECTRON,
  amplitudeExactSpacelike,
  besselJ0,
  besselK0,
  bumpPacket,
  causalityReport,
  commutatorExactIm,
  confinementEnergy,
  diracHamiltonian,
  diracPacket,
  energy,
  evolveDiracFree,
  evolveScalar,
  fieldAmplitude,
  fieldCommutator,
  fieldSpacetime,
  makeDiracStepper,
  makeGrid,
  meanPositionTrace,
  negativeEnergyFraction,
  oneComponentNegativeFraction,
  packetStepTransmission,
  pairThresholdWidth,
  positionStats,
  projectEnergy,
  spinorDensity,
  spinorNorm,
  stepPotential,
  stepReflection,
  stepTransmission,
  tremblingMeanPosition,
  waveNorm,
  weightOutside,
  weightRightOf,
  wkbKleinTransmission,
  type Spinor,
} from '@/lib/qft/relativistic-waves';

vi.setConfig({ testTimeout: 30_000 });

const m = 1;

describe('Bessel functions', () => {
  it('J₀ matches known values and its first zero', () => {
    expect(besselJ0(0)).toBeCloseTo(1, 14);
    expect(besselJ0(1)).toBeCloseTo(0.7651976866, 10);
    expect(besselJ0(5)).toBeCloseTo(-0.1775967713, 10);
    expect(Math.abs(besselJ0(2.404826))).toBeLessThan(1e-6);
    expect(besselJ0(2.4)).toBeGreaterThan(0);
    expect(besselJ0(2.41)).toBeLessThan(0);
  });

  it('K₀ matches known values', () => {
    expect(besselK0(1)).toBeCloseTo(0.4210244382, 9);
    expect(besselK0(2)).toBeCloseTo(0.1138938727, 9);
    expect(besselK0(0.1)).toBeCloseTo(2.4270690247, 8);
  });
});

describe('scalar wave packets', () => {
  const grid = makeGrid(4096, 80);

  it('the bump is normalised and exactly zero outside its edges', () => {
    const psi = bumpPacket(grid, 0.5);
    expect(waveNorm(grid, psi)).toBeCloseTo(1, 12);
    expect(weightOutside(grid, psi, 0.5)).toBe(0);
  });

  it('both evolutions preserve the norm to 1e-10', () => {
    const psi = bumpPacket(grid, 0.3);
    for (const d of ['relativistic', 'non-relativistic'] as const) {
      for (const t of [0.5, 3, 9]) {
        expect(Math.abs(waveNorm(grid, evolveScalar(grid, psi, t, m, d)) - 1)).toBeLessThan(1e-10);
      }
    }
  });

  it('evolving forward then backward returns the packet', () => {
    const psi = bumpPacket(grid, 0.4);
    const back = evolveScalar(grid, evolveScalar(grid, psi, 2.5, m, 'relativistic'), -2.5, m, 'relativistic');
    let worst = 0;
    for (let j = 0; j < grid.n; j++) worst = Math.max(worst, Math.abs(back.re[j] - psi.re[j]), Math.abs(back.im[j]));
    expect(worst).toBeLessThan(1e-11);
  });

  it('the relativistic packet leaks outside its light cone: more than noise, less than Newton', () => {
    for (const w of [0.2, 0.5, 1]) {
      const psi = bumpPacket(grid, w);
      const t = 2;
      const rel = weightOutside(grid, evolveScalar(grid, psi, t, m, 'relativistic'), w + t);
      const newton = weightOutside(grid, evolveScalar(grid, psi, t, m, 'non-relativistic'), w + t);
      expect(rel).toBeGreaterThan(1e-5);
      expect(rel).toBeLessThan(0.05);
      expect(newton).toBeGreaterThan(rel * 10);
    }
  });

  it('the leak shrinks as the packet widens', () => {
    const leak = (w: number) => weightOutside(grid, evolveScalar(grid, bumpPacket(grid, w), 2, m, 'relativistic'), w + 2);
    expect(leak(0.2)).toBeGreaterThan(leak(0.6));
    expect(leak(0.6)).toBeGreaterThan(leak(2));
  });

  it('energy() gives both dispersions', () => {
    expect(energy(3, 4)).toBeCloseTo(5, 14);
    expect(energy(3, 4, 'non-relativistic')).toBeCloseTo(9 / 8, 14);
  });
});

describe('free scalar field in 1+1 dimensions', () => {
  const grid = makeGrid(2048, 40);
  const smear = 0.05;

  it('each term is non-zero outside the cone, their difference vanishes there', () => {
    let worstCommutator = 0;
    let smallestTerm = Infinity;
    for (const t of [-2, 0, 1, 2.5]) {
      const a = fieldAmplitude(grid, t, m, smear, 1);
      const b = fieldAmplitude(grid, t, m, smear, -1);
      const c = fieldCommutator(grid, t, m, smear);
      for (let j = 0; j < grid.n; j++) {
        const x = Math.abs(grid.x[j]);
        if (x < Math.abs(t) + 0.5 || x > Math.abs(t) + 2.5) continue;
        worstCommutator = Math.max(worstCommutator, Math.hypot(c.re[j], c.im[j]));
        smallestTerm = Math.min(smallestTerm, Math.hypot(a.re[j], a.im[j]), Math.hypot(b.re[j], b.im[j]));
      }
    }
    expect(worstCommutator).toBeLessThan(1e-8);
    expect(smallestTerm).toBeGreaterThan(1e-3);
  });

  it('the terms match K₀/2π at spacelike separation', () => {
    const t = 1;
    const a = fieldAmplitude(grid, t, m, smear, 1);
    for (let j = 0; j < grid.n; j += 7) {
      const x = grid.x[j];
      if (Math.abs(x) < 2 || Math.abs(x) > 10) continue;
      const exact = amplitudeExactSpacelike(x, t, m);
      expect(Math.abs(a.re[j] - exact)).toBeLessThan(0.01 * exact);
      expect(Math.abs(a.im[j])).toBeLessThan(1e-10);
    }
    expect(Number.isNaN(amplitudeExactSpacelike(0.5, 1, m))).toBe(true);
  });

  it('the commutator matches −(i/2) J₀(m√(t² − x²)) inside the cone to 1e-3', () => {
    let worst = 0;
    for (const t of [3, 6, -4]) {
      const c = fieldCommutator(grid, t, m, smear);
      for (let j = 0; j < grid.n; j++) {
        const x = grid.x[j];
        if (Math.abs(x) > Math.abs(t) - 1) continue;
        worst = Math.max(worst, Math.abs(c.im[j] - commutatorExactIm(x, t, m)), Math.abs(c.re[j]));
      }
    }
    expect(worst).toBeLessThan(1e-3);
    expect(commutatorExactIm(3, 1, m)).toBe(0);
    expect(commutatorExactIm(0, 2, m)).toBeCloseTo(-0.5 * besselJ0(2), 14);
    expect(commutatorExactIm(0, -2, m)).toBeCloseTo(0.5 * besselJ0(2), 14);
  });

  it('the spacetime table reports causality: terms leak, the commutator does not', () => {
    const coarse = makeGrid(1024, 40);
    const times = Array.from({ length: 25 }, (_, i) => -6 + 0.5 * i);
    const table = fieldSpacetime(coarse, times, m, 0.1);
    const report = causalityReport(coarse, table, m, 0.8, 10);
    expect(report.particleOutside).toBeGreaterThan(0.05);
    expect(report.antiparticleOutside).toBeCloseTo(report.particleOutside, 12);
    expect(report.commutatorOutside).toBeLessThan(1e-10);
    expect(report.insideError).toBeLessThan(0.01);
  });

  it('the antiparticle term is the complex conjugate of the particle term', () => {
    const a = fieldAmplitude(grid, 1.7, m, smear, 1);
    const b = fieldAmplitude(grid, 1.7, m, smear, -1);
    let worst = 0;
    for (let j = 1; j < grid.n; j++) worst = Math.max(worst, Math.abs(a.re[j] - b.re[j]), Math.abs(a.im[j] + b.im[j]));
    expect(worst).toBeLessThan(1e-12);
  });
});

function overlap(grid: ReturnType<typeof makeGrid>, a: Spinor, b: Spinor): number {
  let re = 0;
  let im = 0;
  for (let j = 0; j < grid.n; j++) {
    re += a.ur[j] * b.ur[j] + a.ui[j] * b.ui[j] + a.lr[j] * b.lr[j] + a.li[j] * b.li[j];
    im += a.ur[j] * b.ui[j] - a.ui[j] * b.ur[j] + a.lr[j] * b.li[j] - a.li[j] * b.lr[j];
  }
  return Math.hypot(re, im) * grid.dx;
}

describe('free Dirac equation', () => {
  const grid = makeGrid(1024, 64);

  it('the spectrum is ±√(p² + m²)', () => {
    for (const p of [0, 0.3, -1.2, 5]) {
      const values = symmetricEigen(diracHamiltonian(p, 0.7), false).values.slice().sort((a, b) => a - b);
      const e = Math.sqrt(p * p + 0.49);
      expect(values[0]).toBeCloseTo(-e, 10);
      expect(values[1]).toBeCloseTo(e, 10);
    }
  });

  it('the projectors are complementary, idempotent and orthogonal', () => {
    const s = diracPacket(grid, { sigma: 0.4, m, kind: 'one-component', p0: 0.6 });
    const plus = projectEnergy(grid, s, m, 1);
    const minus = projectEnergy(grid, s, m, -1);
    expect(spinorNorm(grid, plus) + spinorNorm(grid, minus)).toBeCloseTo(1, 12);
    expect(overlap(grid, plus, minus)).toBeLessThan(1e-12);
    let worst = 0;
    const twice = projectEnergy(grid, plus, m, 1);
    for (let j = 0; j < grid.n; j++) {
      worst = Math.max(worst, Math.abs(plus.ur[j] + minus.ur[j] - s.ur[j]), Math.abs(plus.li[j] + minus.li[j] - s.li[j]));
      worst = Math.max(worst, Math.abs(twice.ur[j] - plus.ur[j]), Math.abs(twice.lr[j] - plus.lr[j]));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('a projected part evolves with one sign of energy only', () => {
    // e^(−iHt) on a negative-energy state, then projecting, loses nothing.
    const minus = projectEnergy(grid, diracPacket(grid, { sigma: 0.5, m, kind: 'one-component' }), m, -1);
    const later = evolveDiracFree(grid, minus, 3.3, m);
    expect(spinorNorm(grid, projectEnergy(grid, later, m, 1))).toBeLessThan(1e-20);
  });

  it('free evolution preserves the norm to 1e-10', () => {
    for (const kind of ['positive', 'one-component', 'quarter-turn'] as const) {
      const s = diracPacket(grid, { sigma: 0.5, m, kind });
      expect(spinorNorm(grid, s)).toBeCloseTo(1, 12);
      expect(Math.abs(spinorNorm(grid, evolveDiracFree(grid, s, 7.3, m)) - 1)).toBeLessThan(1e-10);
    }
  });

  it('negative-energy weight: none, (E − m)/2E averaged, and exactly one half', () => {
    expect(negativeEnergyFraction(grid, diracPacket(grid, { sigma: 1, m, kind: 'positive' }), m)).toBeLessThan(1e-20);
    for (const sigma of [0.3, 1, 3]) {
      expect(negativeEnergyFraction(grid, diracPacket(grid, { sigma, m, kind: 'quarter-turn' }), m)).toBeCloseTo(0.5, 12);
    }
    // One component: the average of (E − m)/2E over the packet's momenta.
    for (const sigma of [0.25, 0.5, 2]) {
      const one = negativeEnergyFraction(grid, diracPacket(grid, { sigma, m, kind: 'one-component' }), m);
      expect(one).toBeCloseTo(oneComponentNegativeFraction(sigma, m), 8);
    }
    // Negligible for a wide packet, unavoidable for a narrow one.
    expect(negativeEnergyFraction(grid, diracPacket(grid, { sigma: 4, m, kind: 'one-component' }), m)).toBeLessThan(0.005);
    expect(negativeEnergyFraction(grid, diracPacket(grid, { sigma: 0.2, m, kind: 'one-component' }), m)).toBeGreaterThan(0.2);
  });

  it('a positive-energy packet sits still; the mixed packet trembles at about 2m', () => {
    const sigma = 4;
    const still = diracPacket(grid, { sigma, m, kind: 'positive' });
    const mixed = diracPacket(grid, { sigma, m, kind: 'quarter-turn' });
    const dt = 0.02;
    const xs: number[] = [];
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 500; i++) {
      const a = positionStats(grid, evolveDiracFree(grid, still, i * dt, m)).mean;
      lo = Math.min(lo, a);
      hi = Math.max(hi, a);
      xs.push(positionStats(grid, evolveDiracFree(grid, mixed, i * dt, m)).mean);
    }
    expect(hi - lo).toBeLessThan(1e-6);
    // Angular frequency from the spacing of successive minima of ⟨x⟩(t).
    const minima: number[] = [];
    for (let i = 1; i < xs.length - 1; i++) {
      if (xs[i] < xs[i - 1] && xs[i] <= xs[i + 1]) minima.push(i * dt);
    }
    expect(minima.length).toBeGreaterThanOrEqual(3);
    const period = (minima[minima.length - 1] - minima[0]) / (minima.length - 1);
    const omega = (2 * Math.PI) / period;
    expect(Math.abs(omega - 2 * m)).toBeLessThan(0.05 * 2 * m);
    // Peak-to-peak excursion close to 1/m: amplitude of half a reduced Compton wavelength.
    const range = Math.max(...xs) - Math.min(...xs);
    expect(range).toBeGreaterThan(0.9);
    expect(range).toBeLessThan(1.01);
  });

  it('the trembling of the mean matches the interference formula', () => {
    for (const sigma of [0.5, 2]) {
      const mixed = diracPacket(grid, { sigma, m, kind: 'quarter-turn' });
      for (const t of [0.4, 1.5, 3.1, 7]) {
        const measured = positionStats(grid, evolveDiracFree(grid, mixed, t, m)).mean;
        expect(measured).toBeCloseTo(tremblingMeanPosition(t, sigma, m), 7);
      }
    }
    expect(tremblingMeanPosition(Math.PI / 2, 40, m)).toBeCloseTo(-1, 3);
  });

  it('the mode-by-mode trace of ⟨x⟩ agrees with evolving the wave and measuring', () => {
    const times = [0, 0.3, 1.1, 2.9, 6.5, 12];
    const cases = [
      { sigma: 0.4, kind: 'quarter-turn' as const, p0: 0 },
      { sigma: 1, kind: 'one-component' as const, p0: 0.8 },
      { sigma: 2, kind: 'positive' as const, p0: 0.5 },
      { sigma: 0.3, kind: 'quarter-turn' as const, p0: -0.6 },
    ];
    for (const c of cases) {
      const s = diracPacket(grid, { ...c, x0: 1, m });
      const trace = meanPositionTrace(grid, s, times, m);
      times.forEach((t, i) => {
        expect(trace[i]).toBeCloseTo(positionStats(grid, evolveDiracFree(grid, s, t, m)).mean, 6);
      });
    }
  });

  it('a one-component packet at rest keeps its centre, but trembles once it moves', () => {
    const rest = diracPacket(grid, { sigma: 1, m, kind: 'one-component' });
    const moving = diracPacket(grid, { sigma: 2, m, kind: 'one-component', p0: 0.7 });
    let worst = 0;
    const vs: number[] = [];
    let previous = 0;
    for (let i = 0; i <= 160; i++) {
      const t = i * 0.05;
      worst = Math.max(worst, Math.abs(positionStats(grid, evolveDiracFree(grid, rest, t, m)).mean));
      const x = positionStats(grid, evolveDiracFree(grid, moving, t, m)).mean;
      if (i > 0) vs.push((x - previous) / 0.05);
      previous = x;
    }
    expect(worst).toBeLessThan(1e-9);
    // The velocity swings between about 0 and 2pm/E²: not a steady drift.
    expect(Math.max(...vs) - Math.min(...vs)).toBeGreaterThan(0.3);
  });

  it('positionStats and spinorDensity agree with a Gaussian', () => {
    const s = diracPacket(grid, { sigma: 1.5, x0: 2, m, kind: 'one-component' });
    const stats = positionStats(grid, s);
    expect(stats.mean).toBeCloseTo(2, 10);
    expect(stats.width).toBeCloseTo(1.5, 8);
    const d = spinorDensity(s);
    let total = 0;
    for (let j = 0; j < grid.n; j++) total += d[j] * grid.dx;
    expect(total).toBeCloseTo(1, 12);
  });
});

describe('the potential step', () => {
  it('plane-wave coefficients: R + T = 1, a gap, and Klein’s limit 2p/(E + p)', () => {
    const e = 1.5;
    const p = Math.sqrt(e * e - 1);
    expect(stepTransmission(e, 0, m)).toBeCloseTo(1, 14);
    for (const v of [0.1, 0.3, 0.49, 2.51, 3, 5, 40]) {
      const t = stepTransmission(e, v, m);
      expect(t).toBeGreaterThan(0);
      expect(t).toBeLessThanOrEqual(1);
      expect(t + stepReflection(e, v, m)).toBeCloseTo(1, 12);
    }
    for (const v of [0.5, 1, 1.5, 2.5]) {
      expect(stepTransmission(e, v, m)).toBe(0);
      expect(stepReflection(e, v, m)).toBe(1);
    }
    expect(stepTransmission(e, 1e7, m)).toBeCloseTo((2 * p) / (e + p), 5);
  });

  it('the naive choice of wave gives a reflection coefficient above one beyond E + m', () => {
    expect(stepReflection(1.5, 4, m, true)).toBeGreaterThan(1);
    expect(stepReflection(1.5, 4, m, false)).toBeLessThan(1);
    // Below the gap the two choices agree.
    expect(stepReflection(1.5, 0.3, m, true)).toBeCloseTo(stepReflection(1.5, 0.3, m, false), 14);
  });

  const grid = makeGrid(1024, 128);
  const e = 1.5;
  const p0 = Math.sqrt(e * e - 1);
  const sigma = 3;
  const run = (v: number, rise: number) => {
    const s = diracPacket(grid, { sigma, x0: -15, p0, m, kind: 'positive' });
    const dt = 0.025;
    const step = makeDiracStepper(grid, stepPotential(grid, v, rise), dt, m);
    step(s, Math.round((34 * e) / p0 / dt));
    return s;
  };

  it('the simulation matches the formula in all three regimes, and keeps the norm', () => {
    for (const v of [0.3, 0.45, 1.5, 2.6, 3, 4]) {
      const s = run(v, 0);
      expect(Math.abs(spinorNorm(grid, s) - 1)).toBeLessThan(1e-10);
      const measured = weightRightOf(grid, s, 0);
      const predicted = packetStepTransmission(p0, sigma, v, m);
      expect(Math.abs(measured - predicted)).toBeLessThan(0.03 * Math.max(predicted, 0.05));
      // What gets through a Klein step is entirely in negative-kinetic-energy states.
      if (v > e + m) expect(negativeEnergyFraction(grid, s, m)).toBeCloseTo(measured, 3);
      else expect(negativeEnergyFraction(grid, s, m)).toBeLessThan(1e-3);
    }
  });

  it('a gentle rise suppresses Klein tunnelling, as the semiclassical estimate says', () => {
    const sharp = weightRightOf(grid, run(4, 0), 0);
    const gentle = weightRightOf(grid, run(4, 2), 0);
    const gentler = weightRightOf(grid, run(4, 4), 0);
    expect(gentle).toBeLessThan(0.3 * sharp);
    expect(gentler).toBeLessThan(0.2 * gentle);
    const wkb = wkbKleinTransmission(e, 4, 4, m);
    expect(Math.abs(Math.log(gentler / wkb))).toBeLessThan(0.3);
    expect(wkbKleinTransmission(e, 2, 1, m)).toBe(0);
  });

  it('the semiclassical exponent for a constant slope F is πm²/F', () => {
    // In the middle of a tall step the slope is height/rise.
    const height = 400;
    const rise = 800;
    const wkb = wkbKleinTransmission(height / 2, height, rise, m);
    expect(-Math.log(wkb)).toBeCloseTo((Math.PI * rise) / height, 3);
  });

  it('the packet average tends to the plane-wave value for a wide packet', () => {
    expect(packetStepTransmission(p0, 60, 4, m)).toBeCloseTo(stepTransmission(e, 4, m), 3);
  });

  it('stepPotential rises from 0 to the height', () => {
    const v = stepPotential(grid, 3, 2);
    expect(v[grid.n / 2]).toBeCloseTo(1.5, 12);
    expect(v[grid.n / 2 - 200]).toBeLessThan(1e-8);
    expect(v[grid.n / 2 + 200]).toBeCloseTo(3, 8);
    const sharp = stepPotential(grid, 3, 0);
    expect(sharp[grid.n / 2 - 1]).toBe(0);
    expect(sharp[grid.n / 2 + 1]).toBe(3);
  });
});

describe('the energy budget', () => {
  it('reaches 3m at Δx = 1/(√8 m)', () => {
    expect(confinementEnergy(pairThresholdWidth(m), m)).toBeCloseTo(3 * m, 12);
    expect(confinementEnergy(pairThresholdWidth(2.5), 2.5)).toBeCloseTo(7.5, 12);
    expect(confinementEnergy(1e6, m)).toBeCloseTo(1, 10);
  });

  it('the electron’s scales are consistent', () => {
    // h/mc = 2π ħ/mc
    expect(ELECTRON.comptonPm * 1000).toBeCloseTo(2 * Math.PI * ELECTRON.reducedComptonFm, 1);
    // ħc = 197.327 MeV fm
    expect(ELECTRON.reducedComptonFm * ELECTRON.restEnergyMeV).toBeCloseTo(197.327, 2);
    // ħ/mc² = (ħ/mc)/c
    expect(ELECTRON.timeUnitSeconds).toBeCloseTo((ELECTRON.reducedComptonFm * 1e-15) / 299792458, 26);
  });
});
