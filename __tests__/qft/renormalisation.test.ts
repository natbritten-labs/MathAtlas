import { describe, expect, it, vi } from 'vitest';
import { symmetricEigen } from '@/lib/qft/numerics';
import {
  FERMI_CONSTANT,
  INTERACTIONS,
  advanceMassShiftRun,
  angularFactor,
  bareAmplitude,
  bareCoupling,
  bareQuartic,
  bareQuarticResummed,
  bindingEnergy,
  bosonDimension,
  boundStateResidual,
  bubble4,
  bubble4Asymptotic,
  bubble4Difference,
  bubbleShape,
  constantsNeeded,
  contactTermSize,
  cotPhaseShift,
  cotPhaseShiftRenormalised,
  countDiagram,
  couplingDimension,
  degreeFromDimensions,
  deltaBetaFunction,
  deltaHamiltonian,
  fermiScale,
  fermionDimension,
  firstOrderMassSquared,
  getInteraction,
  globalShiftUpdate,
  landauPoleLog10,
  latticeTadpole,
  loopDegree,
  loopGrowthExponent,
  loopIntegralClosed,
  loopIntegralNumeric,
  loopIntegrand,
  makeMassShiftRun,
  measuredMassSquared,
  phaseFromCot,
  predictedAmplitude,
  predictedAmplitudeLimit,
  sMatrix,
  verdict,
  type LoopDimension,
  type LoopKind,
} from '@/lib/qft/renormalisation';
import { makeRng } from '@/lib/qft/numerics';

vi.setConfig({ testTimeout: 30_000 });

const DIMENSIONS: LoopDimension[] = [1, 2, 3, 4];
const KINDS: LoopKind[] = ['tadpole', 'bubble'];

describe('one-loop integrals with a cutoff', () => {
  it('has the right angular factors', () => {
    expect(angularFactor(1)).toBeCloseTo(1 / Math.PI, 14);
    expect(angularFactor(2)).toBeCloseTo(1 / (2 * Math.PI), 14);
    expect(angularFactor(3)).toBeCloseTo(1 / (2 * Math.PI ** 2), 14);
    expect(angularFactor(4)).toBeCloseTo(1 / (8 * Math.PI ** 2), 14);
  });

  it('matches the closed form in every dimension to 1e-6', () => {
    for (const kind of KINDS) {
      for (const d of DIMENSIONS) {
        for (const m of [0.4, 1, 2.5]) {
          for (const cutoff of [0.3, 3, 100, 1e4]) {
            const numeric = loopIntegralNumeric(kind, d, m, cutoff);
            const closed = loopIntegralClosed(kind, d, m, cutoff);
            expect(Math.abs(numeric / closed - 1)).toBeLessThan(1e-6);
          }
        }
      }
    }
  });

  it('is the integral of its integrand', () => {
    const h = 1e-4;
    for (const kind of KINDS) {
      for (const d of DIMENSIONS) {
        const slope = (loopIntegralClosed(kind, d, 1, 7 + h) - loopIntegralClosed(kind, d, 1, 7 - h)) / (2 * h);
        expect(slope / loopIntegrand(kind, d, 1, 7)).toBeCloseTo(1, 6);
      }
    }
  });

  it('grows with the stated power of the cutoff', () => {
    // Tadpole: converges in d = 1, a logarithm in d = 2, Λ in d = 3, Λ² in d = 4.
    expect(loopIntegralClosed('tadpole', 1, 1, 1e6)).toBeCloseTo(0.5, 6);
    expect(loopGrowthExponent('tadpole', 1, 1, 1e4)).toBeLessThan(1e-3);
    expect(loopGrowthExponent('tadpole', 3, 1, 1e4)).toBeCloseTo(1, 3);
    expect(loopGrowthExponent('tadpole', 4, 1, 1e4)).toBeCloseTo(2, 3);
    // A logarithm gains the same amount every decade.
    const perDecade = (lo: number) => loopIntegralClosed('tadpole', 2, 1, 10 * lo) - loopIntegralClosed('tadpole', 2, 1, lo);
    expect(perDecade(1e3)).toBeCloseTo(Math.log(100) / (4 * Math.PI), 6);
    expect(perDecade(1e5)).toBeCloseTo(perDecade(1e3), 6);
    // Bubble: converges below four dimensions and is a logarithm in four.
    for (const d of [1, 2, 3] as LoopDimension[]) expect(loopGrowthExponent('bubble', d, 1, 1e4)).toBeLessThan(1e-3);
    const bubbleDecade = loopIntegralClosed('bubble', 4, 1, 1e5) - loopIntegralClosed('bubble', 4, 1, 1e4);
    expect(bubbleDecade).toBeCloseTo(Math.log(100) / (16 * Math.PI ** 2), 8);
    // Power counting agrees.
    expect(DIMENSIONS.map((d) => loopDegree('tadpole', d))).toEqual([-1, 0, 1, 2]);
    expect(DIMENSIONS.map((d) => loopDegree('bubble', d))).toEqual([-3, -2, -1, 0]);
  });
});

describe('the divergence on a lattice', () => {
  it('G(0) in two dimensions grows by ln 2/(2π) per halving of the spacing', () => {
    const expected = Math.LN2 / (2 * Math.PI);
    for (const N of [32, 64, 128]) {
      const gain = latticeTadpole(2 * N, 4) - latticeTadpole(N, 4);
      expect(Math.abs(gain / expected - 1)).toBeLessThan(0.03);
    }
  });

  it('first-order mass squared is 1 + (λ/2) G(0)', () => {
    expect(firstOrderMassSquared(0, 0.7)).toBe(1);
    expect(firstOrderMassSquared(2, 0.25)).toBeCloseTo(1.25, 14);
  });

  it('the global shift leaves the free zero mode with the right variance', () => {
    // With only the shift move, the mean of a uniform field samples exp(−½ m² V c²).
    const rng = makeRng(3);
    const phi = new Float64Array(16);
    const params = { m2: 0.25, lambda: 0 };
    let sum = 0;
    const n = 40000;
    for (let k = 0; k < n; k++) {
      globalShiftUpdate(phi, params, rng, 1);
      sum += phi[0] * phi[0];
    }
    expect(sum / n).toBeGreaterThan(0.22);
    expect(sum / n).toBeLessThan(0.28); // exact 1/(m² V) = 0.25
  });

  it('Monte Carlo recovers the free mass and the first-order shift', () => {
    const free = makeMassShiftRun(8, 4, 0, 11);
    advanceMassShiftRun(free, 30000);
    const f = measuredMassSquared(free);
    expect(Math.abs(f.value - 1)).toBeLessThan(4.5 * f.error);
    expect(f.error).toBeLessThan(0.04);

    const lambda = 1;
    const run = makeMassShiftRun(8, 4, lambda, 12);
    advanceMassShiftRun(run, 40000);
    const est = measuredMassSquared(run);
    const predicted = firstOrderMassSquared(lambda, latticeTadpole(8, 4));
    expect(est.value - 1).toBeGreaterThan(4 * est.error); // the mass really is shifted
    // First order, so allow the second-order term (a few per cent of the shift) on top of the noise.
    expect(Math.abs(est.value - predicted)).toBeLessThan(4.5 * est.error + 0.02);
  });
});

describe('the delta-function potential in two dimensions', () => {
  it('the closed-form binding energy solves the cutoff condition to 1e-10', () => {
    for (const g of [1, 2, 5]) {
      for (const cutoff of [3, 10, 100]) {
        expect(Math.abs(boundStateResidual(g, cutoff, bindingEnergy(g, cutoff)))).toBeLessThan(1e-10);
      }
    }
  });

  it('agrees with diagonalising the cut-off Hamiltonian', () => {
    const g = 3;
    const cutoff = 6;
    const lowest = symmetricEigen(deltaHamiltonian(g, cutoff, 160), false).values[0];
    expect(lowest / -bindingEnergy(g, cutoff)).toBeCloseTo(1, 2);
  });

  it('at fixed coupling the binding energy quadruples when the cutoff doubles', () => {
    for (const g of [0.8, 2, 6]) {
      expect(bindingEnergy(g, 200) / bindingEnergy(g, 100)).toBeCloseTo(4, 12);
      // E_b = Λ² e^(−4π/g) up to the −1 in the denominator.
      expect(bindingEnergy(g, 50) / (2500 * Math.exp((-4 * Math.PI) / g))).toBeCloseTo(1 / (1 - Math.exp((-4 * Math.PI) / g)), 10);
    }
  });

  it('the tuned coupling holds the binding energy fixed and obeys the beta function', () => {
    for (const Eb of [0.3, 1, 4]) {
      for (const cutoff of [5, 1e2, 1e5]) {
        const g = bareCoupling(Eb, cutoff);
        expect(bindingEnergy(g, cutoff) / Eb).toBeCloseTo(1, 9);
        const h = 1e-5;
        const numeric = (bareCoupling(Eb, cutoff * Math.exp(h)) - bareCoupling(Eb, cutoff * Math.exp(-h))) / (2 * h);
        expect(numeric / deltaBetaFunction(g)).toBeCloseTo(1, 7);
      }
    }
    // Far above the bound-state scale the beta function is −g²/(2π), and g falls to zero.
    const g = bareCoupling(1, 1e8);
    expect(deltaBetaFunction(g) / (-(g * g) / (2 * Math.PI))).toBeCloseTo(1, 10);
    expect(bareCoupling(1, 1e12)).toBeLessThan(bareCoupling(1, 1e6));
  });

  it('the S matrix is unitary and gives the stated phase shift', () => {
    for (const g of [1, 3]) {
      for (const E of [0.05, 1, 20]) {
        const s = sMatrix(g, 10, E);
        expect(s.re * s.re + s.im * s.im).toBeCloseTo(1, 12);
        const delta = phaseFromCot(cotPhaseShift(g, 10, E));
        expect(delta).toBeGreaterThan(0);
        expect(delta).toBeLessThan(Math.PI);
        expect(s.re).toBeCloseTo(Math.cos(2 * delta), 12);
        expect(s.im).toBeCloseTo(Math.sin(2 * delta), 12);
      }
    }
  });

  it('renormalised phase shifts forget the cutoff', () => {
    const Eb = 1.7;
    for (const E of [0.1, 1, 1.7, 10, 30]) {
      const exact = phaseFromCot(cotPhaseShiftRenormalised(Eb, E));
      const at = (cutoff: number) => phaseFromCot(cotPhaseShift(bareCoupling(Eb, cutoff), cutoff, E));
      expect(Math.abs(at(1e3) - at(1e6))).toBeLessThan(1e-4);
      expect(Math.abs(at(1e3) - exact)).toBeLessThan(1e-4);
      expect(Math.abs(at(1e6) - exact)).toBeLessThan(1e-10);
      // The error falls as 1/Λ².
      expect((at(10) - exact) / (at(100) - exact)).toBeGreaterThan(80);
      expect((at(10) - exact) / (at(100) - exact)).toBeLessThan(125);
    }
    // At the bound-state energy the phase shift is exactly π/2.
    expect(phaseFromCot(cotPhaseShiftRenormalised(Eb, Eb))).toBeCloseTo(Math.PI / 2, 14);
  });

  it('unrenormalised phase shifts never settle', () => {
    const at = (cutoff: number) => phaseFromCot(cotPhaseShift(2, cutoff, 1));
    expect(at(1e3) - at(1e2)).toBeGreaterThan(0.05);
    expect(at(1e6) - at(1e3)).toBeGreaterThan(0.05);
  });
});

describe('one-loop φ⁴ scattering in four dimensions', () => {
  it('the bubble at zero momentum matches the closed form', () => {
    for (const cutoff of [5, 100, 1e5]) {
      expect(bubble4(1, 0, cutoff) / loopIntegralClosed('bubble', 4, 1, cutoff)).toBeCloseTo(1, 8);
    }
  });

  it('the bubble approaches its large-cutoff form as 1/Λ²', () => {
    const gap = (cutoff: number) => bubble4(1, 9, cutoff) - bubble4Asymptotic(1, 9, cutoff);
    expect(Math.abs(gap(1e3))).toBeLessThan(1e-7);
    expect(gap(10) / gap(100)).toBeGreaterThan(80);
    expect(gap(10) / gap(100)).toBeLessThan(125);
    expect(bubbleShape(1, 0)).toBe(2);
    expect(bubbleShape(1, 1e-6)).toBeCloseTo(2, 6);
  });

  it('differences of bubbles are finite and match the closed form', () => {
    const closed = (bubbleShape(1, 25) - bubbleShape(1, 1)) / (16 * Math.PI ** 2);
    expect(bubble4Difference(1, 1, 25, 1e4)).toBeCloseTo(closed, 9);
    expect(bubble4Difference(1, 1, 25, 300)).toBeCloseTo(bubble4(1, 1, 300) - bubble4(1, 25, 300), 10);
  });

  it('with the bare coupling fixed the amplitude drifts like ln Λ', () => {
    const lambda0 = 2;
    const drift = bareAmplitude(lambda0, 1, 4, 1e4) - bareAmplitude(lambda0, 1, 4, 1e8);
    // (3λ₀²/2) (1/16π²) ln(Λ₂²/Λ₁²)
    const expected = ((1.5 * lambda0 * lambda0) / (16 * Math.PI ** 2)) * Math.log(1e8);
    expect(drift).toBeCloseTo(expected, 6);
    expect(drift).toBeGreaterThan(0.6);
  });

  it('with one measurement fixed the prediction forgets the cutoff', () => {
    const lambdaR = 2;
    const at = (cutoff: number) => predictedAmplitude(lambdaR, 1, 1, 25, cutoff);
    expect(Math.abs(at(1e4) - at(1e8))).toBeLessThan(1e-6);
    expect(at(1e4)).toBeCloseTo(predictedAmplitudeLimit(lambdaR, 1, 1, 25), 8);
    // The reference point is reproduced exactly, and the coupling grows with energy.
    expect(predictedAmplitude(lambdaR, 1, 1, 1, 50)).toBe(lambdaR);
    expect(at(1e4)).toBeGreaterThan(lambdaR);
    // With this cutoff the leftover error falls faster than 1/Λ²: as 1/Λ⁴.
    const error = (cutoff: number) => at(cutoff) - predictedAmplitudeLimit(lambdaR, 1, 1, 25);
    const exponent = Math.log(error(10) / error(30)) / Math.log(3);
    expect(exponent).toBeGreaterThan(2);
    expect(exponent).toBeLessThan(4.6);
  });

  it('the bare coupling grows with the cutoff and has a Landau pole when resummed', () => {
    expect(bareQuartic(1, 1, 0, 1e6)).toBeGreaterThan(bareQuartic(1, 1, 0, 1e3));
    // The two forms agree to the order they share.
    const lambdaR = 0.1;
    const B = bubble4(1, 0, 1e3);
    expect(bareQuarticResummed(lambdaR, 1, 0, 1e3) - bareQuartic(lambdaR, 1, 0, 1e3)).toBeCloseTo(
      lambdaR ** 3 * (1.5 * B) ** 2,
      6,
    );
    // The bare coupling reproduces the measurement up to the next order.
    const bare = bareQuartic(lambdaR, 1, 0, 1e3);
    expect(Math.abs(bareAmplitude(bare, 1, 0, 1e3) - lambdaR)).toBeLessThan(5 * lambdaR ** 3 * (1.5 * B) ** 2);
    // The pole: finite just below, gone just above.
    const lambdaBig = 8;
    const pole = landauPoleLog10(lambdaBig, 1, 0);
    expect(pole).toBeGreaterThan(2);
    expect(bareQuarticResummed(lambdaBig, 1, 0, 10 ** (pole - 0.05))).toBeGreaterThan(20 * lambdaBig);
    expect(bareQuarticResummed(lambdaBig, 1, 0, 10 ** (pole + 0.05))).toBeNaN();
    // For λ_R = 1 it sits at about 10²³ particle masses.
    expect(landauPoleLog10(1, 1, 0)).toBeCloseTo(23.08, 1);
  });
});

describe('power counting', () => {
  it('reproduces the table of coupling dimensions', () => {
    for (let d = 2; d <= 6; d++) {
      expect(couplingDimension('phi4', d)).toBeCloseTo(4 - d, 12);
      expect(couplingDimension('phi3', d)).toBeCloseTo(3 - d / 2, 12);
      expect(couplingDimension('phi6', d)).toBeCloseTo(6 - 2 * d, 12);
      expect(couplingDimension('fourFermi', d)).toBeCloseTo(2 - d, 12);
      expect(couplingDimension('yukawa', d)).toBeCloseTo((4 - d) / 2, 12);
      expect(couplingDimension('gauge', d)).toBeCloseTo((4 - d) / 2, 12);
      expect(couplingDimension('gravity', d)).toBeCloseTo(2 - d, 12);
    }
    expect(bosonDimension(4)).toBe(1);
    expect(fermionDimension(4)).toBe(1.5);
  });

  it('gives the familiar verdicts in four dimensions', () => {
    expect(verdict(couplingDimension('phi3', 4))).toBe('super-renormalisable');
    expect(verdict(couplingDimension('phi4', 4))).toBe('renormalisable');
    expect(verdict(couplingDimension('gauge', 4))).toBe('renormalisable');
    expect(verdict(couplingDimension('yukawa', 4))).toBe('renormalisable');
    expect(verdict(couplingDimension('phi6', 4))).toBe('non-renormalisable');
    expect(verdict(couplingDimension('fourFermi', 4))).toBe('non-renormalisable');
    expect(verdict(couplingDimension('gravity', 4))).toBe('non-renormalisable');
    expect(couplingDimension('fourFermi', 4)).toBe(-2);
    expect(couplingDimension('gravity', 4)).toBe(-2);
    expect(verdict(couplingDimension('phi6', 3))).toBe('renormalisable');
    expect(verdict(couplingDimension('phi3', 6))).toBe('renormalisable');
    expect(INTERACTIONS).toHaveLength(7);
    expect(getInteraction('phi4').bosons).toBe(4);
  });

  it('counts familiar diagrams', () => {
    // The φ⁴ tadpole: one loop, one vertex, two legs, quadratically divergent in d = 4.
    expect(countDiagram('phi4', 4, 1, 1)).toMatchObject({ exists: true, degree: 2, externalBosons: 2 });
    // The φ⁴ bubble: one loop, two vertices, four legs, a logarithm.
    expect(countDiagram('phi4', 4, 1, 2)).toMatchObject({ exists: true, degree: 0, externalBosons: 4 });
    // QED: vacuum polarisation (D = 2), electron self-energy (D = 1), vertex correction (D = 0).
    expect(countDiagram('gauge', 4, 1, 2, 2)).toMatchObject({ exists: true, degree: 2, externalFermions: 0 });
    expect(countDiagram('gauge', 4, 1, 2, 0)).toMatchObject({ exists: true, degree: 1, externalFermions: 2 });
    expect(countDiagram('gauge', 4, 1, 3, 1)).toMatchObject({ exists: true, degree: 0, externalFermions: 2 });
    // Gravity in four dimensions: D = 2L + 2 whatever the number of vertices.
    expect(countDiagram('gravity', 4, 2, 5).degree).toBe(6);
    // Impossible combinations are flagged.
    expect(countDiagram('phi3', 4, 3, 1).exists).toBe(false);
    expect(countDiagram('yukawa', 4, 1, 2, 1).exists).toBe(false);
  });

  it('the two formulas for the degree of divergence agree for every diagram', () => {
    let checked = 0;
    for (const { id } of INTERACTIONS) {
      if (id === 'gravity') continue;
      for (let d = 2; d <= 6; d++) {
        for (let L = 0; L <= 4; L++) {
          for (let V = 1; V <= 8; V++) {
            for (let Eb = 0; Eb <= 8; Eb++) {
              const c = countDiagram(id, d, L, V, Eb);
              if (!c.exists) continue;
              expect(Number.isInteger(c.degree)).toBe(true);
              expect(c.degree).toBeCloseTo(degreeFromDimensions(id, d, V, c.externalBosons, c.externalFermions), 10);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('prices a non-renormalisable interaction', () => {
    expect(fermiScale()).toBeCloseTo(292.9, 0);
    expect(FERMI_CONSTANT * fermiScale() ** 2).toBeCloseTo(1, 12);
    expect(contactTermSize(0.1, 1)).toBeCloseTo(0.01, 14);
    expect(contactTermSize(0.1, 3)).toBeCloseTo(1e-6, 14);
    expect(constantsNeeded(0.1, 1e-3)).toBe(1); // 10⁻² matters, 10⁻⁴ does not
    expect(constantsNeeded(0.1, 1e-5)).toBe(2);
    expect(constantsNeeded(0.5, 1e-3)).toBe(4);
    expect(constantsNeeded(0.001, 1e-3)).toBe(0);
    expect(constantsNeeded(1, 1e-3)).toBe(Infinity);
    // Every term counted is at least as big as the precision; the next one is smaller.
    for (const ratio of [0.03, 0.2, 0.7]) {
      const n = constantsNeeded(ratio, 1e-4);
      if (n > 0) expect(contactTermSize(ratio, n)).toBeGreaterThanOrEqual(1e-4);
      expect(contactTermSize(ratio, n + 1)).toBeLessThan(1e-4);
    }
  });
});
