import { describe, expect, it } from 'vitest';
import { seededRandom } from '@/lib/hodge/dec';
import {
  classOrder, classStatus, closedCochainBasis, coboundary, countStatuses, formatFactorisation, formatGroup, gcdInt, kollarCondition,
  matMul, pairCochain, primeFactors, realBettiNumbers, smithNormalForm, solveInteger, squareComplex, squareHomology, SURFACES,
  type IntMat,
} from '@/lib/hodge/torsion';

const det = (m: IntMat): number => {
  const n = m.length;
  if (n === 0) return 1;
  if (n === 1) return m[0][0];
  let s = 0;
  for (let j = 0; j < n; j++) {
    const minor = m.slice(1).map((r) => r.filter((_, k) => k !== j));
    s += (j % 2 ? -1 : 1) * m[0][j] * det(minor);
  }
  return s;
};

describe('Smith normal form', () => {
  it('gives U·A·V = D, diagonal with d₁ | d₂ | …, and unimodular U and V, for random small matrices', () => {
    const rand = seededRandom(11);
    for (let trial = 0; trial < 300; trial++) {
      const m = 1 + Math.floor(rand() * 4);
      const n = 1 + Math.floor(rand() * 4);
      const A = Array.from({ length: m }, () => Array.from({ length: n }, () => Math.floor(rand() * 13) - 6));
      const { U, V, D, invariants, steps } = smithNormalForm(A);
      expect(matMul(matMul(U, A, m, n), V, n, n)).toEqual(D);
      expect(Math.abs(det(U))).toBe(1);
      expect(Math.abs(det(V))).toBe(1);
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) if (i !== j) expect(D[i][j]).toBe(0);
      for (let i = 0; i + 1 < invariants.length; i++) expect(invariants[i + 1] % invariants[i]).toBe(0);
      expect(invariants.every((d) => d > 0)).toBe(true);
      expect(steps[steps.length - 1].matrix).toEqual(D);
      // The invariants are a gcd invariant: d₁ is the gcd of all entries.
      const g = A.flat().reduce((x, y) => gcdInt(x, y), 0);
      if (g > 0) expect(invariants[0]).toBe(g);
      else expect(invariants.length).toBe(0);
    }
  });

  it('handles known examples and empty matrices', () => {
    expect(smithNormalForm([[2, 4, 4], [-6, 6, 12], [10, -4, -16]]).invariants).toEqual([2, 6, 12]);
    expect(smithNormalForm([[0, 0], [0, 0]]).invariants).toEqual([]);
    expect(smithNormalForm([], 0, 3).invariants).toEqual([]);
    expect(smithNormalForm([[], []], 2, 0).rank).toBe(0);
  });

  it('solves integer systems exactly, and says when there is no integer solution', () => {
    expect(solveInteger([[2], [2]], [2, 2])).toEqual([1]);
    expect(solveInteger([[2], [2]], [1, 1])).toBeNull();
    const rand = seededRandom(5);
    for (let t = 0; t < 100; t++) {
      const A = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => Math.floor(rand() * 7) - 3));
      const x = [0, 1, 2].map(() => Math.floor(rand() * 9) - 4);
      const b = A.map((r) => r.reduce((s, a, j) => s + a * x[j], 0));
      const y = solveInteger(A, b);
      expect(y).not.toBeNull();
      expect(A.map((r) => r.reduce((s, a, j) => s + a * y![j], 0))).toEqual(b);
    }
  });
});

describe('squares with glued edges', () => {
  it('computes the homology of the sphere, torus, Klein bottle and projective plane', () => {
    const show = (id: keyof typeof SURFACES) => squareHomology(SURFACES[id].sides).groups.map(formatGroup);
    expect(show('sphere')).toEqual(['ℤ', '0', 'ℤ']);
    expect(show('torus')).toEqual(['ℤ', 'ℤ²', 'ℤ']);
    expect(show('klein')).toEqual(['ℤ', 'ℤ ⊕ ℤ/2', '0']);
    expect(show('projective')).toEqual(['ℤ', 'ℤ/2', '0']);
  });

  it('has Euler characteristic V − E + F = Σ (−1)ᵏ bₖ, and real Betti numbers that miss the torsion', () => {
    const expected: Record<string, number> = { sphere: 2, torus: 0, klein: 0, projective: 1 };
    for (const s of Object.values(SURFACES)) {
      const { complex, groups } = squareHomology(s.sides);
      const chi = complex.vertices - complex.edges.length + 1;
      expect(chi).toBe(expected[s.id]);
      const betti = realBettiNumbers(complex);
      expect(betti).toEqual(groups.map((g) => g.free));
      expect(betti[0] - betti[1] + betti[2]).toBe(chi);
    }
    expect(squareComplex(SURFACES.sphere.sides).vertices).toBe(3);
    expect(squareComplex(SURFACES.projective.sides).vertices).toBe(2);
    expect(squareComplex(SURFACES.torus.sides).vertices).toBe(1);
  });

  it('the projective plane: the loop round once has order 2, and twice it bounds the square', () => {
    const cx = squareComplex(SURFACES.projective.sides);
    const once = [1, 1]; // a + b, the loop once across
    expect(classOrder(cx, once)).toBe(2);
    expect(solveInteger(cx.d2, once, 2, 1)).toBeNull();
    expect(solveInteger(cx.d2, [2, 2], 2, 1)).toEqual([1]); // 2(a + b) = ∂(square)
    expect(classOrder(cx, [2, 2])).toBe(1);
    expect(classOrder(cx, [1, 0])).toBeNull(); // a alone is not closed
    // Every closed flow integrates to zero round the loop, however it is chosen.
    const basis = closedCochainBasis(cx);
    const rand = seededRandom(3);
    for (let t = 0; t < 50; t++) {
      const omega = [0, 0];
      for (const k of basis) {
        const r = rand() * 4 - 2;
        omega[0] += r * k[0];
        omega[1] += r * k[1];
      }
      const exact = coboundary(cx, [rand(), rand()]);
      const w = omega.map((x, j) => x + exact[j]);
      expect(Math.abs(pairCochain(w, once))).toBeLessThan(1e-12);
      expect(pairCochain(w, [2, 2])).toBeCloseTo(2 * pairCochain(w, once), 12);
    }
  });

  it('orders on the torus and the Klein bottle', () => {
    const torus = squareComplex(SURFACES.torus.sides);
    expect(classOrder(torus, [1, 0])).toBe(Infinity);
    expect(classOrder(torus, [0, 0])).toBe(1);
    expect(closedCochainBasis(torus).length).toBe(2);
    const klein = squareComplex(SURFACES.klein.sides);
    expect(classOrder(klein, [0, 1])).toBe(2);
    expect(classOrder(klein, [1, 1])).toBe(Infinity);
    const kb = closedCochainBasis(klein);
    expect(kb.length).toBe(1);
    expect(pairCochain(kb[0], [0, 1])).toBe(0); // closed flows never see b
    expect(Math.abs(pairCochain(kb[0], [1, 0]))).toBe(1);
  });
});

describe('Kollár’s condition', () => {
  it('holds for 125, 250, 343 and fails for 64, 27, 100', () => {
    expect(kollarCondition(125)).toEqual({ primes: [5], modulus: 5 });
    expect(kollarCondition(250)).toEqual({ primes: [5], modulus: 5 });
    expect(kollarCondition(343)).toEqual({ primes: [7], modulus: 7 });
    expect(kollarCondition(125 * 343)).toEqual({ primes: [5, 7], modulus: 35 });
    for (const d of [64, 27, 100, 1, 5]) expect(kollarCondition(d)).toBeNull();
  });

  it('factors and classifies the classes k·α', () => {
    expect(primeFactors(1000)).toEqual([[2, 3], [5, 3]]);
    expect(primeFactors(0)).toEqual([]);
    expect(formatFactorisation(1000)).toBe('2³ · 5³');
    expect(formatFactorisation(1)).toBe('1');
    expect(classStatus(125, 250)).toBe('algebraic');
    expect(classStatus(125, 0)).toBe('algebraic');
    expect(classStatus(125, 1)).toBe('not-algebraic');
    expect(classStatus(125, -10)).toBe('undecided');
    expect(classStatus(100, 1)).toBe('undecided');
    expect(classStatus(5, 1)).toBe('algebraic'); // quintics contain lines
    const c = countStatuses(125, 250);
    expect(c.algebraic + c['not-algebraic'] + c.undecided).toBe(501);
    expect(c.algebraic).toBe(5); // −250, −125, 0, 125, 250
    expect(c.undecided).toBe(101 - 5); // multiples of 5 that are not multiples of 125
  });
});
