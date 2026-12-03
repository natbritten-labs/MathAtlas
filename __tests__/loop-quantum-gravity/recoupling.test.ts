import { describe, it, expect } from 'vitest';
import { wigner6j, ponzanoRegge, reggeAction, tetrahedronFromEdgeLengths } from '@/lib/loop-quantum-gravity/recoupling';
import { recouplingBasis } from '@/lib/loop-quantum-gravity/spin-network';

describe('Wigner 6j symbol', () => {
  it('vanishes when a triad violates the triangle inequality', () => {
    expect(wigner6j(1, 1, 5, 1, 1, 1)).toBe(0);
    expect(wigner6j(0.5, 0.5, 0.5, 1, 1, 1)).toBe(0);
  });

  it('matches the closed form for a zero entry', () => {
    // {a b c; 0 c b} = (-1)^(a+b+c) / sqrt((2b+1)(2c+1))
    const cases: [number, number, number][] = [
      [1, 1, 1],
      [1.5, 1, 0.5],
      [2, 1.5, 2.5],
      [3, 2, 2],
    ];
    for (const [a, b, c] of cases) {
      const expected =
        (-1) ** Math.round(a + b + c) / Math.sqrt((2 * b + 1) * (2 * c + 1));
      expect(wigner6j(a, b, c, 0, c, b)).toBeCloseTo(expected, 10);
    }
  });

  it('is invariant under permuting columns', () => {
    // Columns of the symbol are (j1,j4), (j2,j5), (j3,j6).
    const s = wigner6j(1, 2, 2, 3, 2, 2);
    expect(s).not.toBe(0);
    expect(wigner6j(2, 1, 2, 2, 3, 2)).toBeCloseTo(s, 12);
    expect(wigner6j(2, 2, 1, 2, 2, 3)).toBeCloseTo(s, 12);
  });

  it('is invariant under flipping two columns upside down', () => {
    const s = wigner6j(1, 2, 2, 3, 2, 2);
    expect(wigner6j(3, 2, 2, 1, 2, 2)).toBeCloseTo(s, 12);
    expect(wigner6j(3, 2, 2, 1, 2, 2)).not.toBe(0);
  });

  it('reproduces two known closed-form values', () => {
    expect(wigner6j(1, 1, 1, 1, 1, 1)).toBeCloseTo(1 / 6, 12);
    expect(wigner6j(0.5, 0.5, 1, 0.5, 0.5, 1)).toBeCloseTo(1 / 6, 12);
  });

  it('satisfies the orthogonality relation', () => {
    const a = 1.5;
    const b = 1;
    const c = 2;
    const d = 1.5;
    for (const y of recouplingBasis(a, d, c, b)) {
      for (const yPrime of recouplingBasis(a, d, c, b)) {
        let sum = 0;
        for (const x of recouplingBasis(a, b, c, d)) {
          sum +=
            (2 * x + 1) *
            (2 * y + 1) *
            wigner6j(a, b, x, c, d, y) *
            wigner6j(a, b, x, c, d, yPrime);
        }
        expect(sum).toBeCloseTo(y === yPrime ? 1 : 0, 8);
      }
    }
  });
});

describe('Regge action and the Ponzano-Regge asymptotics', () => {
  it('builds a regular tetrahedron and gets its volume and dihedral angles right', () => {
    const L = 2;
    const vertices = tetrahedronFromEdgeLengths(L, L, L, L, L, L)!;
    const regge = reggeAction(vertices);
    expect(regge.volume).toBeCloseTo((L * L * L) / (6 * Math.SQRT2), 9);
    for (const angle of regge.interiorAngles) {
      expect(angle).toBeCloseTo(Math.acos(1 / 3), 9);
    }
    for (const angle of regge.normalAngles) {
      expect(angle).toBeCloseTo(Math.PI - Math.acos(1 / 3), 9);
    }
    expect(regge.action).toBeCloseTo(6 * L * (Math.PI - Math.acos(1 / 3)), 9);
  });

  it('refuses edge lengths that cannot close into a tetrahedron', () => {
    expect(tetrahedronFromEdgeLengths(1, 1, 1, 1, 1, 5)).toBeNull();
    // A flat triangle leaves nowhere for the fourth vertex to lift to.
    expect(tetrahedronFromEdgeLengths(1, 1, 1, 2, 1, 1)).toBeNull();
  });

  it('tracks the exact symbol at large spins', () => {
    // The Ponzano-Regge formula should reproduce both the size and the sign of
    // the exact symbol, and get better as the spins grow.
    for (const j of [20, 30, 40, 60]) {
      const { exact, asymptotic, geometric, volume } = ponzanoRegge(j, j, j, j, j, j);
      expect(geometric).toBe(true);
      expect(volume).toBeGreaterThan(0);
      expect(asymptotic).toBeCloseTo(exact, 4);
    }
  });

  it('reports the volume and action alongside the exact symbol', () => {
    const result = ponzanoRegge(8, 8, 8, 8, 8, 8);
    expect(result.geometric).toBe(true);
    expect(result.volume).toBeCloseTo(8.5 ** 3 / (6 * Math.SQRT2), 8);
    expect(result.action).toBeCloseTo(6 * 8.5 * (Math.PI - Math.acos(1 / 3)), 8);
  });
});
