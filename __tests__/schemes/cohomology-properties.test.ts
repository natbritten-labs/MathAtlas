import { describe, it, expect } from 'vitest';
import {
  cechByLinearAlgebra,
  classify,
  exponents,
  globalSections,
  h0,
  h1,
  h1Basis,
  serreDual,
} from '@/lib/schemes/cech';
import {
  CUSP,
  EXAMPLES,
  NODE_XY,
  PARABOLA,
  affineLimit,
  projectiveLimit,
  singularPointsInBox,
} from '@/lib/schemes/properties';
import {
  CONICS,
  affineConicType,
  coneDirections,
  dehomogenise,
  evalForm,
  pointsAtInfinity,
  symmetricEigen,
} from '@/lib/schemes/proj';

describe('Čech cohomology of O(n) on P¹', () => {
  it('has h⁰ = max(n+1, 0) and h¹ = max(−n−1, 0)', () => {
    expect([h0(-2), h0(-1), h0(0), h0(3)]).toEqual([0, 0, 1, 4]);
    expect([h1(-4), h1(-2), h1(-1), h1(0)]).toEqual([3, 1, 0, 0]);
  });

  it('satisfies Riemann–Roch and Serre duality', () => {
    for (let n = -10; n <= 10; n++) {
      expect(h0(n) - h1(n)).toBe(n + 1);
      expect(h1(n)).toBe(h0(-n - 2));
    }
  });

  it('agrees with an explicit rank computation of the Čech differential', () => {
    for (let n = -6; n <= 7; n++) {
      const lo = Math.min(0, n) - 4;
      const hi = Math.max(0, n) + 4;
      const r = cechByLinearAlgebra(n, lo, hi);
      expect(r.kernel, `n=${n}`).toBe(h0(n));
      expect(r.cokernel, `n=${n}`).toBe(h1(n));
    }
  });

  it('classifies monomials by the charts they extend over', () => {
    expect(classify(0, 2)).toBe('both');
    expect(classify(3, 2)).toBe('U0');
    expect(classify(-1, 2)).toBe('U1');
    expect(classify(-1, -3)).toBe('neither');
    expect(globalSections(2)).toEqual([0, 1, 2]);
    expect(h1Basis(-4)).toEqual([-3, -2, -1]);
    expect(h1Basis(-4).every((j) => classify(j, -4) === 'neither')).toBe(true);
  });

  it('pairs H¹(O(n)) with H⁰(O(−n−2)) monomial by monomial', () => {
    for (let n = -8; n <= -2; n++) {
      const duals = h1Basis(n).map((j) => serreDual(j, n));
      expect([...duals].sort((a, b) => a - b)).toEqual(globalSections(-n - 2));
      for (const j of h1Basis(n)) {
        const [a, b] = exponents(j, n);
        const [a2, b2] = exponents(serreDual(j, n), -n - 2);
        // exponents add to (−1, −1): the residue of the product against dt/t
        expect([a + a2, b + b2]).toEqual([-1, -1]);
      }
    }
  });
});

describe('properties of the gallery schemes', () => {
  it('keeps integral = reduced and irreducible, and proper ⇒ separated', () => {
    for (const ex of EXAMPLES) {
      expect(ex.has.integral, ex.id).toBe(ex.has.reduced && ex.has.irreducible);
      if (ex.has.proper) expect(ex.has.separated, ex.id).toBe(true);
      if (ex.has.smooth) expect(ex.has.reduced, ex.id).toBe(true);
    }
  });

  it('matches the valuative criteria: two limits break separatedness, none breaks properness', () => {
    for (const ex of EXAMPLES) {
      if (ex.limits === 2) expect(ex.has.separated).toBe(false);
      if (ex.limits === 0) expect(ex.has.proper).toBe(false);
      if (ex.has.proper) expect(ex.limits).toBe(1);
    }
  });

  it('finds the singular points by the Jacobian criterion', () => {
    expect(singularPointsInBox(CUSP)).toEqual([[0, 0]]);
    expect(singularPointsInBox(NODE_XY)).toEqual([[0, 0]]);
    expect(singularPointsInBox(PARABOLA)).toEqual([]);
  });

  it('computes limits of punctured discs in A¹ and P¹', () => {
    expect(affineLimit({ c: 1, k: -1 })).toBeNull(); // t ↦ 1/t escapes
    expect(affineLimit({ c: 3, k: 2 })).toBe(0);
    expect(projectiveLimit({ c: 1, k: 0 }, { c: 1, k: 1 })).toEqual([1, 0]); // [1 : t] → [1 : 0]
    expect(projectiveLimit({ c: 1, k: 0 }, { c: 1, k: -1 })).toEqual([0, 1]); // [1 : 1/t] → [0 : 1]
    expect(projectiveLimit({ c: 2, k: 1 }, { c: 3, k: 1 })).toEqual([2 / 3, 1]);
  });
});

describe('Proj of a conic', () => {
  it('dehomogenises into the expected affine conics', () => {
    const circle = CONICS[0].A;
    expect(affineConicType(circle, 2)).toBe('ellipse');
    expect(affineConicType(circle, 0)).toBe('hyperbola');
    const parabola = CONICS[1].A;
    expect(affineConicType(parabola, 2)).toBe('parabola');
    expect(affineConicType(parabola, 1)).toBe('hyperbola');
    expect(dehomogenise(circle, 2)).toMatchObject({ a: 1, b: 0, c: 1, d: 0, e: 0, f: -1 });
  });

  it('counts real points at infinity: 0 for an ellipse, 1 for a parabola, 2 for a hyperbola', () => {
    for (const { A } of CONICS) {
      for (let i = 0; i < 3; i++) {
        const t = affineConicType(A, i);
        expect(pointsAtInfinity(A, i)).toBe(t === 'ellipse' ? 0 : t === 'parabola' ? 1 : 2);
      }
    }
  });

  it('diagonalises the forms and samples directions on the cone', () => {
    for (const { A } of CONICS) {
      const { values, vectors } = symmetricEigen(A);
      for (let k = 0; k < 3; k++) {
        const v = [0, 1, 2].map((r) => vectors[r][k]);
        const Av = [0, 1, 2].map((r) => A[r][0] * v[0] + A[r][1] * v[1] + A[r][2] * v[2]);
        for (let r = 0; r < 3; r++) expect(Av[r]).toBeCloseTo(values[k] * v[r], 10);
      }
      const dirs = coneDirections(A, 24);
      expect(dirs).toHaveLength(24);
      for (const d of dirs) expect(evalForm(A, d)).toBeCloseTo(0, 10);
    }
  });
});
