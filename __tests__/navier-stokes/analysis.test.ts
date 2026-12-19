import { describe, expect, it } from 'vitest';
import {
  bumpIntegrals,
  classify,
  concentratedReynolds,
  criticalSpaces,
  enstrophyBound,
  guaranteedTime,
  ladyzhenskayaRatios,
  lerayEventualTime,
  normExponent,
  quantityExponents,
  smallData,
} from '@/lib/navier-stokes/scaling';
import { bkmIntegral, boxDimension, candidateSet, dyadicRadii, parabolicCounts, scaledDissipation, trapezoid } from '@/lib/navier-stokes/regularity';
import { FLOW_EXAMPLES, kolmogorovScales, kolmogorovSpectrum } from '@/lib/navier-stokes/turbulence';
import { jumpEntropyProduction, weakResidual } from '@/lib/navier-stokes/burgers';
import { logClockSolution, negativeNorm, oscillationStages, peanoNumerical, peanoSolution, periodicAverage, twoJumpSolution } from '@/lib/navier-stokes/nonuniqueness';
import { forcingNorms } from '@/lib/navier-stokes/forcing';
import { CLAY_STATEMENTS, STATUS_ENTRIES, clayVerdict, type ResultShape } from '@/lib/navier-stokes/status';

describe('scaling', () => {
  it('classifies the standard norms', () => {
    expect(classify(normExponent('Lp', 2, 2))).toBe('critical');
    expect(classify(normExponent('Lp', 2, 3))).toBe('supercritical');
    expect(classify(normExponent('Lp', 3, 3))).toBe('critical');
    expect(classify(normExponent('Hs', 0.5, 3))).toBe('critical');
    expect(classify(normExponent('Hs', 1, 3))).toBe('subcritical');
    expect(classify(normExponent('Lp', Infinity, 3))).toBe('subcritical');
    expect(criticalSpaces(3)).toEqual({ p: 3, s: 0.5 });
    expect(quantityExponents(3)).toEqual({ energy: -1, dissipation: -1, enstrophy: 1 });
    expect(quantityExponents(2).energy).toBe(0);
  });

  it('a concentrating lump of fixed energy keeps its Reynolds number in 2D and gains in 3D', () => {
    expect(concentratedReynolds(1, 0.01, 0.1, 2)).toBeCloseTo(concentratedReynolds(1, 1, 0.1, 2), 12);
    expect(concentratedReynolds(1, 0.01, 0.1, 3) / concentratedReynolds(1, 1, 0.1, 3)).toBeCloseTo(10, 10);
  });

  it('measures Ladyzhenskaya’s ratios: the 2D form is scale-free in 2D and blows up for concentrating 3D bumps', () => {
    // Exact values for a Gaussian: 2D form = 1/(2π) in 2D.
    const r2a = ladyzhenskayaRatios(bumpIntegrals('gaussian', 1, 2));
    const r2b = ladyzhenskayaRatios(bumpIntegrals('gaussian', 0.1, 2));
    expect(r2a.form2).toBeCloseTo(1 / (2 * Math.PI), 4);
    expect(r2b.form2).toBeCloseTo(r2a.form2, 4);
    const r3a = ladyzhenskayaRatios(bumpIntegrals('gaussian', 1, 3, 40));
    const r3b = ladyzhenskayaRatios(bumpIntegrals('gaussian', 0.25, 3, 40));
    expect(r3b.form2 / r3a.form2).toBeCloseTo(4, 2);
    expect(r3b.form3 / r3a.form3).toBeCloseTo(1, 3);
  });

  it('the enstrophy bound guarantees smoothness only up to ν³/(2Z₀²); Leray’s time and small data', () => {
    expect(guaranteedTime(2, 1)).toBeCloseTo(1 / 8, 12);
    expect(enstrophyBound(2, 1, 0.1)).toBeCloseTo(2 / Math.sqrt(1 - 0.8), 12);
    expect(enstrophyBound(2, 1, 0.2)).toBe(Infinity);
    expect(lerayEventualTime(2, 1)).toBeCloseTo(2, 12);
    expect(smallData(0.1, 0.1, 1)).toBe(true);
    expect(smallData(10, 10, 1)).toBe(false);
  });
});

describe('regularity tools', () => {
  const radii = dyadicRadii(3, 7);
  const dim = (k: Parameters<typeof candidateSet>[0]) => boxDimension(radii, parabolicCounts(candidateSet(k), radii));
  it('parabolic dimensions: point 0, space segment 1, time segment 2, Cantor dust in time 2 log 2/log 3', () => {
    expect(dim('point')).toBeCloseTo(0, 6);
    expect(Math.abs(dim('space-segment') - 1)).toBeLessThan(0.1);
    expect(Math.abs(dim('time-segment') - 2)).toBeLessThan(0.1);
    expect(Math.abs(dim('cantor-time') - (2 * Math.log(2)) / Math.log(3))).toBeLessThan(0.12);
    expect(Math.abs(dim('cantor-space') - Math.log(2) / Math.log(3))).toBeLessThan(0.12);
  });

  it('the BKM integral converges for β < 1 and diverges for β ≥ 1', () => {
    expect(bkmIntegral(0.5, 1, 1)).toBeCloseTo(2, 12);
    expect(bkmIntegral(1, 1, 1)).toBe(Infinity);
    expect(bkmIntegral(1, 1, 1 - 1e-6)).toBeCloseTo(Math.log(1e6), 6);
    expect(bkmIntegral(1.5, 1, 0.99)).toBeGreaterThan(15);
    const samples = Array.from({ length: 101 }, (_, i) => ({ t: i / 100, value: 2 }));
    expect(trapezoid(samples)).toBeCloseTo(2, 12);
  });

  it('the CKN quantity is scale-invariant at γ = ½ and vanishes below it', () => {
    const a = scaledDissipation(0.5, 0.1);
    const b = scaledDissipation(0.5, 0.001);
    expect(b / a).toBeCloseTo(1, 3);
    expect(scaledDissipation(0.3, 0.001)).toBeLessThan(0.2 * scaledDissipation(0.3, 0.1));
    expect(scaledDissipation(0.7, 0.001)).toBeGreaterThan(5 * scaledDissipation(0.7, 0.1));
  });
});

describe('Kolmogorov scales', () => {
  it('computes η, Re and the grid cost, with grid points ~ Re^(9/4)', () => {
    const s = kolmogorovScales(1, 1, 1e-6);
    expect(s.reynolds).toBeCloseTo(1e6, 6);
    expect(s.eta).toBeCloseTo(1e-6 ** 0.75, 12);
    expect(s.gridPoints).toBeCloseTo(1e6 ** 2.25, -6);
    for (const f of FLOW_EXAMPLES) expect(Number.isFinite(kolmogorovScales(f.speed, f.size, f.nu).eta)).toBe(true);
    expect(kolmogorovSpectrum(1, 8) / kolmogorovSpectrum(1, 1)).toBeCloseTo(8 ** (-5 / 3), 12);
  });
});

describe('non-uniqueness mechanisms', () => {
  it('oscillations leave an error that shrinks like 1/λ in H⁻¹ while the waves do not shrink', () => {
    const target = (x: number) => 1 + 0.5 * Math.sin(x);
    const a = oscillationStages(target, 8, 2, 1)[0];
    const b = oscillationStages(target, 32, 2, 1)[0];
    expect(a.errorNorm / b.errorNorm).toBeCloseTo(4, 0);
    expect(b.amplitude).toBeCloseTo(a.amplitude, 6);
    expect(b.slope / a.slope).toBeCloseTo(4, 6);
    const stages = oscillationStages(target, 4, 3, 4);
    for (let q = 1; q < stages.length; q++) expect(stages[q].errorNorm).toBeLessThan(stages[q - 1].errorNorm);
    expect(negativeNorm(new Float64Array(64).fill(2))).toBeCloseTo(2, 12);
  });

  it('y′ = 2√|y| branches: the computer stays at 0 from 0, and follows (t + √y₀)² from y₀ > 0', () => {
    expect(peanoSolution(1, 0.5)).toBe(0);
    expect(peanoSolution(1, 3)).toBe(4);
    expect(peanoNumerical(0, 2).at(-1)!.y).toBe(0);
    expect(peanoNumerical(1e-6, 2).at(-1)!.y).toBeCloseTo((2 + 1e-3) ** 2, 4);
  });
});

describe('the force a shrinking vortex needs', () => {
  it('grows without bound as the core collapses', () => {
    const early = forcingNorms(0, 0.5, 0.01);
    const late = forcingNorms(0.999, 0.5, 0.01);
    expect(late.max).toBeGreaterThan(1000 * early.max);
    expect(late.peakVorticity).toBeCloseTo(1000 / Math.PI, 6);
  });
});

describe('status data', () => {
  it('has four Clay statements and dated, sourced entries in order', () => {
    expect(CLAY_STATEMENTS.map((s) => s.id)).toEqual(['A', 'B', 'C', 'D']);
    const ids = new Set(STATUS_ENTRIES.map((e) => e.id));
    expect(ids.size).toBe(STATUS_ENTRIES.length);
    for (const e of STATUS_ENTRIES) {
      expect(e.source.length).toBeGreaterThan(5);
      expect(e.date).toMatch(/^\d{4}(-\d{2}-\d{2})?$/);
    }
    const dates = STATUS_ENTRIES.map((e) => e.date);
    expect([...dates].sort()).toEqual(dates);
  });
});

describe('Families of solutions from one start', () => {
  it('logClockSolution solves t y′ = y − y³ and vanishes at t = 0', () => {
    for (const C of [0, 0.5, 2, -3]) {
      expect(logClockSolution(C, 0)).toBeCloseTo(0, 15);
      for (const t of [0.01, 0.4, 2]) {
        const h = 1e-5 * t;
        const slope = (logClockSolution(C, t + h) - logClockSolution(C, t - h)) / (2 * h);
        const y = logClockSolution(C, t);
        expect(t * slope).toBeCloseTo(y - y ** 3, 7);
      }
    }
  });

  it('every two-jump solution passes the weak test and creates energy', () => {
    for (const m of [-3, -1, 0, 0.7, 1, 4]) {
      const s = twoJumpSolution(-1, 1, m);
      expect(s.creation).toBeGreaterThan(0);
      expect(s.creation).toBeCloseTo(jumpEntropyProduction(-1, m, s.speeds[0]) + jumpEntropyProduction(m, 1, s.speeds[1]), 12);
      for (const x0 of [-1, 0, 0.5, 1.5]) expect(Math.abs(weakResidual(s.u, { x0, t0: 1.5, a: 1, b: 0.9 }, 300))).toBeLessThan(0.006);
    }
  });

  it('periodicAverage keeps the mean and removes fast waves', () => {
    const n = 4096;
    const w = Float64Array.from({ length: n }, (_, j) => 1 + Math.cos((2 * Math.PI * 64 * j) / n));
    const avg = periodicAverage(w, 256);
    expect(Math.max(...avg.map((v) => Math.abs(v - 1)))).toBeLessThan(0.01);
    expect(periodicAverage([3, 3, 3, 3], 0)).toEqual(Float64Array.from([3, 3, 3, 3]));
  });
});

describe('clayVerdict', () => {
  it('counts a smoothness theorem for rough starts, which include smooth ones', () => {
    const all: ResultShape = { equation: 'navier-stokes', where: 'space', start: 'rough', force: 'none', outcome: 'every flow stays smooth' };
    expect(clayVerdict(all)).toMatchObject({ settles: 'A', refutes: null });
    expect(clayVerdict({ ...all, where: 'torus', force: 'smooth' }).settles).toBe('B');
    expect(clayVerdict({ ...all, force: 'singular' }).settles).toBeNull();
    expect(clayVerdict({ ...all, outcome: 'one flow breaks down' }).settles).toBeNull();
  });
  const base: ResultShape = { equation: 'navier-stokes', where: 'space', start: 'smooth', force: 'none', outcome: 'one flow breaks down' };
  it('follows the official description', () => {
    expect(clayVerdict(base)).toMatchObject({ settles: 'C', refutes: 'A' });
    expect(clayVerdict({ ...base, where: 'torus' })).toMatchObject({ settles: 'D', refutes: 'B' });
    expect(clayVerdict({ ...base, force: 'smooth' })).toMatchObject({ settles: 'C', refutes: null });
    expect(clayVerdict({ ...base, outcome: 'every flow stays smooth' })).toMatchObject({ settles: 'A', refutes: null });
    expect(clayVerdict({ ...base, where: 'torus', outcome: 'every flow stays smooth', force: 'smooth' }).settles).toBe('B');
  });
  it('rules out everything outside it', () => {
    const outside: Partial<ResultShape>[] = [{ equation: 'euler' }, { where: 'wall' }, { start: 'rough' }, { force: 'singular' }, { outcome: 'two solutions from one start' }];
    for (const change of outside) expect(clayVerdict({ ...base, ...change }).settles).toBeNull();
  });
});
