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
import { negativeNorm, oscillationStages, peanoNumerical, peanoSolution } from '@/lib/navier-stokes/nonuniqueness';
import { forcingNorms } from '@/lib/navier-stokes/forcing';
import { CLAY_STATEMENTS, STATUS_ENTRIES } from '@/lib/navier-stokes/status';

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
