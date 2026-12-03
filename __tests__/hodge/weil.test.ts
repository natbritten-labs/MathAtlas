import { describe, expect, it, vi } from 'vitest';
import {
  analyseWeil,
  cnorm,
  coefficientCounts,
  complexStructure,
  derivationMatrix,
  FOUR_SUBSETS,
  invert,
  kAction,
  kLinearCoordinates,
  matMul,
  maxDiff,
  randomBasisChange,
  typeComponents,
  wedge4,
} from '@/lib/hodge/weil';
import { abelianDiamond, binomial } from '@/lib/hodge/hodge-numbers';

vi.setConfig({ testTimeout: 30_000 });

const DS = [1, 2, 3, 7];
const TYPE_INDEX: Record<string, number> = { '4,0': 0, '3,1': 1, '2,2': 2, '1,3': 3, '0,4': 4 };

describe('exterior algebra on ℝ⁸', () => {
  it('has 70 basis 4-forms', () => {
    expect(FOUR_SUBSETS.length).toBe(binomial(8, 4));
    expect(FOUR_SUBSETS.length).toBe(70);
  });

  it('wedges coordinate 1-forms to a single basis form', () => {
    const unit = (i: number) => ({ re: Array.from({ length: 8 }, (_, j) => (j === i ? 1 : 0)), im: new Array(8).fill(0) });
    const w = wedge4([unit(2), unit(0), unit(5), unit(7)]);
    const idx = FOUR_SUBSETS.findIndex((s) => s.join() === '0,2,5,7');
    // (2, 0, 5, 7) is one swap from sorted order.
    expect(w.re[idx]).toBe(-1);
    expect(cnorm(w)).toBe(1);
    expect(cnorm(wedge4([unit(1), unit(1), unit(3), unit(4)]))).toBe(0);
  });

  it('the derivation of the identity is 4 times the identity', () => {
    const I = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0)));
    const D = derivationMatrix(I);
    for (let i = 0; i < 70; i++) for (let j = 0; j < 70; j++) expect(D[i][j]).toBe(i === j ? 4 : 0);
  });
});

describe('the complex structure', () => {
  it('J² = −1 and J commutes with √−d, for every d and signature', () => {
    for (const d of DS)
      for (let a = 0; a <= 4; a++) {
        const J = complexStructure(d, a);
        const P = kAction(d);
        const minusI = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? -1 : 0)));
        expect(maxDiff(matMul(J, J), minusI)).toBeLessThan(1e-14);
        expect(maxDiff(matMul(J, P), matMul(P, J))).toBeLessThan(1e-13);
        // √−d squares to −d.
        expect(maxDiff(matMul(P, P), minusI.map((r) => r.map((x) => d * x)))).toBe(0);
      }
  });

  it('splits 4-forms into pieces whose sizes match the Hodge numbers of ∧⁴ of a 4-dimensional space', () => {
    // The (p, q) part of ∧⁴(ℂ⁸)* has dimension C(4, p)·C(4, q): the H⁴ row of an abelian fourfold.
    const h = abelianDiamond(4);
    const D = derivationMatrix(complexStructure(2, 2));
    const rank = (k: number) => {
      // dimension of the eigenspace: 70 minus the rank of (D − ik), found from projections of basis forms.
      let count = 0;
      const basis = FOUR_SUBSETS.map((_, i) => ({ re: Array.from({ length: 70 }, (_, j) => (j === i ? 1 : 0)), im: new Array(70).fill(0) }));
      const projected = basis.map((v) => typeComponents(D, v)[k]);
      // trace of a projection is its rank
      for (let i = 0; i < 70; i++) count += projected[i].re[i];
      return Math.round(count);
    };
    for (const [p, q] of [
      [4, 0],
      [3, 1],
      [2, 2],
      [1, 3],
      [0, 4],
    ])
      expect(rank(TYPE_INDEX[`${p},${q}`])).toBe(h[p][q]);
  });
});

describe('Weil classes', () => {
  it('signature (2, 2) puts both Weil classes in type (2, 2): Hodge classes', () => {
    for (const d of DS) {
      const w = analyseWeil(d, 2);
      for (const sizes of w.sizes) {
        expect(sizes[2]).toBeCloseTo(1, 12);
        for (const k of [0, 1, 3, 4]) expect(sizes[k]).toBeLessThan(1e-12);
      }
      expect(w.reconstructionError).toBeLessThan(1e-12);
    }
  });

  it('signature (3, 1) puts them in (3, 1) + (1, 3) with no (2, 2) part', () => {
    for (const d of DS) {
      const w = analyseWeil(d, 3);
      for (const shares of w.shares) {
        expect(shares[1]).toBeCloseTo(0.5, 12);
        expect(shares[3]).toBeCloseTo(0.5, 12);
      }
      for (const sizes of w.sizes) for (const k of [0, 2, 4]) expect(sizes[k]).toBeLessThan(1e-12);
    }
  });

  it('signature (4, 0) puts them in (4, 0) + (0, 4)', () => {
    for (const d of DS) {
      const w = analyseWeil(d, 4);
      for (const shares of w.shares) {
        expect(shares[0]).toBeCloseTo(0.5, 12);
        expect(shares[4]).toBeCloseTo(0.5, 12);
      }
      for (const sizes of w.sizes) for (const k of [1, 2, 3]) expect(sizes[k]).toBeLessThan(1e-12);
    }
  });

  it('gives the same types after a random real change of basis', () => {
    for (const d of DS)
      for (const a of [2, 3, 4])
        for (const seed of [1, 7, 42]) {
          const base = analyseWeil(d, a);
          const moved = analyseWeil(d, a, seed);
          expect(moved.jSquaredError).toBeLessThan(1e-10);
          expect(moved.commutatorError).toBeLessThan(1e-10);
          expect(moved.reconstructionError).toBeLessThan(1e-10);
          for (let c = 0; c < 2; c++) for (let k = 0; k < 5; k++) expect(Math.abs(moved.shares[c][k] - base.shares[c][k])).toBeLessThan(1e-9);
          expect(moved.integerCoefficients).toBe(false);
        }
  });

  it('has integer coefficients in the lattice basis: 1, −d and d² for ω₁; 1 and −d for ω₂', () => {
    for (const d of [2, 3, 7]) {
      const w = analyseWeil(d, 2);
      expect(w.integerCoefficients).toBe(true);
      expect(coefficientCounts(w.forms[0])).toEqual([
        { value: 1, count: 1 },
        { value: -d, count: 6 },
        { value: d * d, count: 1 },
      ]);
      expect(coefficientCounts(w.forms[1])).toEqual([
        { value: 1, count: 4 },
        { value: -d, count: 4 },
      ]);
    }
  });

  it('the K-linear coordinates are complex-linear for J₀ = √−d / √d', () => {
    for (const d of DS) {
      const J0 = complexStructure(d, 4);
      for (const z of kLinearCoordinates(d))
        for (let j = 0; j < 8; j++) {
          // z(J₀ e_j) = i·z(e_j)
          const zr = J0.reduce((s, row, m) => s + z.re[m] * row[j], 0);
          const zi = J0.reduce((s, row, m) => s + z.im[m] * row[j], 0);
          expect(zr).toBeCloseTo(-z.im[j], 12);
          expect(zi).toBeCloseTo(z.re[j], 12);
        }
    }
  });

  it('inverts the basis change and rejects bad input', () => {
    const { g, inverse } = randomBasisChange(9);
    const I = Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => (i === j ? 1 : 0)));
    expect(maxDiff(matMul(g, inverse), I)).toBeLessThan(1e-12);
    expect(invert([
      [1, 2],
      [2, 4],
    ])).toBeNull();
    expect(() => analyseWeil(0, 2)).toThrow();
    expect(() => analyseWeil(2, 5)).toThrow();
  });
});
