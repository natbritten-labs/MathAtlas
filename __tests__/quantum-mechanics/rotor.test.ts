import { describe, expect, it } from 'vitest';
import { ATOM_MASS, CO_LINES, DIATOMICS } from '@/lib/quantum-mechanics/data/molecules';
import { rotationConstant, rotationLine, stretching, tumbling } from '@/lib/quantum-mechanics/rotor';

const mu = (ATOM_MASS.C12 * ATOM_MASS.O16) / (ATOM_MASS.C12 + ATOM_MASS.O16);

describe('carbon monoxide tumbling', () => {
  it('matches all eight radio lines with one bond length, to 0.05%', () => {
    const co = DIATOMICS.find((d) => d.formula === 'CO')!;
    const miss = (r: number) => {
      const B = rotationConstant(r, mu);
      return Math.max(...CO_LINES.map((f, i) => Math.abs(rotationLine(i + 1, B, stretching(B, co.we)) / f - 1)));
    };
    const best = Array.from({ length: 261 }, (_, i) => 0.1 + i / 1e4).reduce((a, b) => (miss(b) < miss(a) ? b : a));
    expect(best).toBeCloseTo(0.1131, 6);
    expect(miss(best)).toBeLessThan(5e-4);
    // The stretching term matters: without it the eighth line is 0.04% off.
    expect(stretching(57.636, co.we) * 1e6).toBeGreaterThan(178);
    expect(stretching(57.636, co.we) * 1e6).toBeLessThan(186);
  });

  it('shares the molecules out by Boltzmann’s law', () => {
    expect(tumbling(57.636, 20, 400).reduce((a, b) => a + b)).toBeCloseTo(1, 12);
    expect(tumbling(57.636, 3, 4)[0]).toBeGreaterThan(0.6);
  });
});
