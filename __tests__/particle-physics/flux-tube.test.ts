import { describe, expect, it } from 'vitest';
import { fluxTubeEnergy, stringBreakingDistance } from '@/lib/particle-physics/qcd';

describe('flux tube', () => {
  it('breaks near the 1.2 fm found in lattice QCD', () => {
    expect(stringBreakingDistance()).toBeCloseTo(1.2, 10);
  });

  it('stores energy that rises all the way from the starting separation to the break', () => {
    const energies = [0.5, 0.7, 0.9, 1.1, 1.2].map((r) => fluxTubeEnergy(r));
    expect(energies[0]).toBeGreaterThan(0);
    for (let i = 1; i < energies.length; i++) expect(energies[i]).toBeGreaterThan(energies[i - 1]);
    expect(energies[0] / energies[4]).toBeLessThan(0.5);
  });

  it('grows by the string tension per femtometre at long range', () => {
    expect(fluxTubeEnergy(21) - fluxTubeEnergy(20)).toBeCloseTo(1, 3);
  });

  it('stays finite when the quarks touch', () => {
    expect(Number.isFinite(fluxTubeEnergy(0))).toBe(true);
  });
});
