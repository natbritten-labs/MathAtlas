import { describe, expect, it } from 'vitest';
import {
  burnPlan,
  coneEdges,
  horizonToSingularity,
  ingoingRay,
  kruskalFall,
  kruskalProduct,
  outgoingRay,
  outgoingSlope,
  penrose,
  properTimeToSingularity,
  radiusFromProduct,
  relativeGamma,
} from '@/lib/black-holes/inside';
import { f, properFallTime } from '@/lib/black-holes/schwarzschild';

/** The EF line element −f dt̃² + (4/r) dt̃ dr + (1 + 2/r) dr² for a direction (dr, dt̃). */
const efInterval = (r: number, dr: number, dt: number) => -f(r) * dt * dt + (4 / r) * dt * dr + (1 + 2 / r) * dr * dr;

describe('light cones in Eddington–Finkelstein coordinates', () => {
  it('both cone edges are null, and both point inwards inside the horizon', () => {
    for (const r of [0.5, 1, 1.9, 2.1, 3, 8]) {
      const { ingoing, outgoing } = coneEdges(r);
      expect(efInterval(r, ...ingoing)).toBeCloseTo(0, 12);
      expect(efInterval(r, ...outgoing)).toBeCloseTo(0, 12);
      expect(outgoing[0] / outgoing[1]).toBeCloseTo(1 / outgoingSlope(r), 12);
      if (r < 2) expect(outgoing[0]).toBeLessThan(0);
      else expect(outgoing[0]).toBeGreaterThan(0);
    }
    expect(coneEdges(2).outgoing[0]).toBe(0);
  });

  it('the ray formulas solve the null equations', () => {
    for (const [r0, r] of [
      [1.5, 1],
      [3, 5],
      [2.5, 2.2],
    ]) {
      const h = 1e-6;
      const slope = (outgoingRay(r0, 1, r + h) - outgoingRay(r0, 1, r - h)) / (2 * h);
      expect(slope).toBeCloseTo(outgoingSlope(r), 5);
      expect(outgoingRay(r0, 1, r0)).toBe(1);
    }
    expect(ingoingRay(3, 0, 1)).toBe(2);
    // An outgoing ray never crosses r = 2.
    expect(outgoingRay(1, 0, 3)).toBeNaN();
    expect(outgoingRay(2, 0, 1)).toBeNaN();
  });
});

describe('Kruskal coordinates', () => {
  it('UV is 1 at the singularity, 0 at the horizon and inverts', () => {
    expect(kruskalProduct(0)).toBe(1);
    expect(kruskalProduct(2)).toBe(0);
    for (const r of [0.3, 1, 1.99, 2.5, 10]) expect(radiusFromProduct(kruskalProduct(r))).toBeCloseTo(r, 9);
  });

  it('a fall from rest at R is a timelike curve with UV = (1 − r/2)e^{r/2}', () => {
    for (const R of [2.5, 4, 10, 20]) {
      const path = kruskalFall(R, 600);
      for (const p of path) expect(p.U * p.V).toBeCloseTo(kruskalProduct(p.r), 8);
      // Starts outside (U < 0), crosses U = 0 at V = 1, ends on the singularity.
      expect(path[0].U).toBeLessThan(0);
      expect(path.at(-1)!.U * path.at(-1)!.V).toBeCloseTo(1, 10);
      const cross = path.findIndex((p) => p.U > 0);
      const a = path[cross - 1];
      const b = path[cross];
      const vAtCross = a.V + ((b.V - a.V) * -a.U) / (b.U - a.U);
      expect(vAtCross).toBeCloseTo(1, 3);
      // Timelike: both U and V increase along the path (dT > |dX|).
      for (let i = 1; i < path.length; i++) {
        expect(path[i].U).toBeGreaterThan(path[i - 1].U);
        expect(path[i].V).toBeGreaterThan(path[i - 1].V);
      }
      expect(path.at(-1)!.tau).toBeCloseTo(properFallTime(R), 9);
    }
  });

  it('the Penrose map sends the singularity to y = π/2 and the horizons to y = ±x', () => {
    for (const U of [0.2, 1, 3]) expect(penrose(U, 1 / U)[1]).toBeCloseTo(Math.PI / 2, 12);
    const [x1, y1] = penrose(0, 2.5);
    expect(y1).toBeCloseTo(x1, 12);
    const [x2, y2] = penrose(-1.5, 0);
    expect(y2).toBeCloseTo(-x2, 12);
  });
});

describe('the last moments', () => {
  it('from rest at the horizon the fall takes πM, the most possible', () => {
    expect(properTimeToSingularity(0)).toBeCloseTo(Math.PI, 12);
    expect(horizonToSingularity(2)).toBeCloseTo(Math.PI, 12);
    for (const E of [0.1, 0.5, 0.9, 1, 3]) expect(properTimeToSingularity(E)).toBeLessThan(Math.PI);
    // Falling from far away (E = 1): the cycloid gives (4/3)·2^{-1/2}·2^{3/2}... directly ∫₀² √(r/2) dr = 4/3.
    expect(properTimeToSingularity(1)).toBeCloseTo(4 / 3, 12);
  });

  it('matches the cycloid for a fall from rest at R', () => {
    for (const R of [3, 6, 20]) {
      // Proper time from horizon to singularity is the total minus the part outside, from the cycloid.
      const etaH = Math.acos(4 / R - 1);
      const k = Math.sqrt(R ** 3 / 8);
      const inside = properFallTime(R) - k * (etaH + Math.sin(etaH));
      expect(horizonToSingularity(R)).toBeCloseTo(inside, 10);
    }
  });

  it('a burn helps most when it brings the energy to zero, and needs a large speed change', () => {
    const R = 10;
    const best = burnPlan(R, 1.8, 0);
    for (const E2 of [-0.5, -0.1, 0.1, 0.5, 0.9]) expect(burnPlan(R, 1.8, E2).tau).toBeLessThan(best.tau);
    expect(best.tau).toBeGreaterThan(horizonToSingularity(R));
    expect(best.tau).toBeLessThan(Math.PI);
    // No burn: γ = 1.
    const E1 = Math.sqrt(1 - 2 / R);
    expect(relativeGamma(E1, E1, 1.2)).toBeCloseTo(1, 12);
    expect(burnPlan(R, 1.8, E1).deltaV).toBeCloseTo(0, 6);
    expect(best.deltaV).toBeGreaterThan(0.5);
  });
});

describe('proper time quadrature', () => {
  it('agrees with a fine midpoint sum in r for small and large energies', () => {
    for (const E of [0.003, 0.02, 0.3, 2]) {
      for (const r of [2, 1.2]) {
        const n = 400_000;
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * r;
          sum += 1 / Math.sqrt(E * E - 1 + 2 / x);
        }
        expect(properTimeToSingularity(E, r)).toBeCloseTo((sum * r) / n, 4);
      }
    }
  });
});
