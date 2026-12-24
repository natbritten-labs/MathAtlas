import { describe, expect, it } from 'vitest';
import { bindingEnergy, electronEnergy, exactOrbital, inWavenumbers, simpleEnergy, simpleOrbital, vibrations } from '@/lib/quantum-mechanics/h2plus';
import { HARTREE } from '@/lib/quantum-mechanics/units';

describe('the hydrogen molecular ion', () => {
  it('has the known exact energies', () => {
    // Total energy at R = 2: −0.6026342144949 (many authors, e.g. H. Li et al. 2007); 2pσ at R = 2: −0.1675343922.
    expect(electronEnergy(2, 'bonding') + 0.5).toBeCloseTo(-0.6026342144949, 8);
    expect(electronEnergy(2, 'antibonding') + 0.5).toBeCloseTo(-0.1675343922, 7);
  });
  it('joins a helium ion to a hydrogen atom', () => {
    expect(electronEnergy(0.2, 'bonding')).toBeLessThan(-1.9);
    expect(electronEnergy(20, 'bonding') + 1 / 20).toBeCloseTo(-0.5, 4);
    expect(electronEnergy(20, 'antibonding') + 1 / 20).toBeCloseTo(-0.5, 4);
  });
  it('is bound more tightly than the simple sum says, at a shorter distance', () => {
    const find = (f: (R: number) => number) => {
      let best = [0, 9];
      for (let R = 1; R < 5; R += 0.005) if (f(R) < best[1]) best = [R, f(R)];
      return best;
    };
    const exact = find((R) => bindingEnergy(R, 'bonding'));
    const simple = find((R) => simpleEnergy(R, 'bonding'));
    expect(exact[0]).toBeCloseTo(1.997, 1);
    expect(exact[1]).toBeCloseTo(-0.1026342 * HARTREE, 3);
    expect(simple[0]).toBeCloseTo(2.493, 1);
    expect(simple[1]).toBeCloseTo(-1.76, 1);
    for (let R = 0.5; R < 12; R += 0.5) {
      expect(bindingEnergy(R, 'bonding')).toBeLessThanOrEqual(simpleEnergy(R, 'bonding') + 1e-9);
      expect(bindingEnergy(R, 'antibonding')).toBeLessThanOrEqual(simpleEnergy(R, 'antibonding') + 1e-9);
    }
  });
  it('has normalised waves of the right symmetry that solve the equation', () => {
    for (const R of [1, 2, 4, 9])
      for (const sym of ['bonding', 'antibonding'] as const)
        for (const make of [exactOrbital, simpleOrbital]) {
          const o = make(R, sym);
          let s = 0;
          const h = 0.1;
          for (let x = h / 2; x < 14; x += h) for (let z = -16 + h / 2; z < 16; z += h) s += o.at(x, z) ** 2 * 2 * Math.PI * x * h * h;
          expect(s).toBeCloseTo(1, 1);
          expect(o.at(0.4, 0.7)).toBeCloseTo((sym === 'bonding' ? 1 : -1) * o.at(0.4, -0.7), 8);
        }
    const o = exactOrbital(2, 'bonding');
    const h = 0.02;
    const [x, z] = [0.9, 0.6];
    const c = o.at(x, z);
    const lap = (o.at(x + h, z) + o.at(x - h, z) + o.at(x, z + h) + o.at(x, z - h) - 4 * c) / h ** 2 + (o.at(x + h, z) - o.at(x - h, z)) / (2 * h * x);
    const V = -1 / Math.hypot(x, z - 1) - 1 / Math.hypot(x, z + 1);
    expect(-0.5 * lap + V * c).toBeCloseTo(electronEnergy(2, 'bonding') * c, 3);
  });
  it('vibrates and breaks close to what is measured', () => {
    const v = vibrations(30);
    // Measured: 2191.1266 cm⁻¹ between the first two levels, 21,379.35 cm⁻¹ to break it.
    expect(Math.abs(inWavenumbers(v.levels[1].E - v.levels[0].E) - 2191.1266)).toBeLessThan(3);
    expect(Math.abs(inWavenumbers(-v.levels[0].E) - 21379.35)).toBeLessThan(12);
    // Twenty levels without rotation, the last held by less than a wavenumber.
    expect(v.levels.length).toBe(20);
    expect(inWavenumbers(-v.levels[19].E)).toBeLessThan(1);
  });
});
