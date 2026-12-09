import { describe, expect, it } from 'vitest';
import { decideStart, escapeSteps, positiveRealRootCount, realEigenDirections2, realTermination, rowMinimalPolynomial, runLoop, terminatesOnRationals2 } from '@/lib/skolem/loops';
import { toMatrix, toVector } from '@/lib/skolem/matrix';
import { fromNumbers, mul } from '@/lib/skolem/poly';

describe('running the loop', () => {
  it('counts iterations until the guard fails', () => {
    // A quarter turn: c·x = x₁; from (3, 1) the next state (−1, 3) fails the guard.
    expect(runLoop(toMatrix([[0, -1], [1, 0]]), toVector([1, 0]), toVector([3, 1]), 20).exitStep).toBe(1);
    expect(runLoop(toMatrix([[0, -1], [1, 0]]), toVector([1, 0]), toVector([-3, 1]), 20).exitStep).toBe(0);
    expect(runLoop(toMatrix([[1, 1], [1, 0]]), toVector([1, 0]), toVector([1, 1]), 50).exitStep).toBeNull();
    expect(escapeSteps([[0, -1], [1, 0]], [1, 0], [3, 1], 20)).toBe(1);
    // Rescaling keeps huge growth finite.
    expect(escapeSteps([[10, 0], [0, 10]], [1, 0], [1, 0], 5000)).toBeNull();
  });

  it('decides a start exactly as a strict positivity question', () => {
    const fib = toMatrix([[1, 1], [1, 0]]);
    expect(decideStart(fib, toVector([1, 0]), toVector([1, 0])).status).toBe('runs-forever');
    // c = (1, −1): c·Aⁿx = F(n) for x = (1, 0)... u(0) = 1, u(1) = 0: stops after one step.
    expect(decideStart(fib, toVector([1, -1]), toVector([1, 0]))).toMatchObject({ status: 'terminates', step: 1 });
    // A rotation by an irrational angle always exits eventually.
    const rot = toMatrix([[3, -4], [4, 3]]);
    const d = decideStart(rot, toVector([1, 0]), toVector([1, 0]));
    expect(d.status).toBe('terminates');
    // (1, 0) → (3, 4) → (−7, 24): the guard fails at the second step.
    expect(d.step).toBe(2);
  });
});

describe('exact algebra', () => {
  it('counts positive real roots with a Sturm sequence', () => {
    expect(positiveRealRootCount(fromNumbers([-2, 0, 1]))).toBe(1);
    expect(positiveRealRootCount(fromNumbers([1, 0, 1]))).toBe(0);
    expect(positiveRealRootCount(fromNumbers([-6, 11, -6, 1]))).toBe(3);
    // x³ − 4x² − x + 6 = (x + 1)(x − 2)(x − 3).
    expect(positiveRealRootCount(fromNumbers([6, -1, -4, 1]))).toBe(2);
    expect(positiveRealRootCount(fromNumbers([0, 0, -2, 0, 1]))).toBe(1);
    // Repeated and close roots: (x − 1)²(x − 2)(x² + 1)(x + 3).
    const p = mul(mul(mul(fromNumbers([1, -2, 1]), fromNumbers([-2, 1])), fromNumbers([1, 0, 1])), fromNumbers([3, 1]));
    expect(positiveRealRootCount(p)).toBe(2);
    // Roots 1000 and 1001.
    expect(positiveRealRootCount(fromNumbers([1001000, -2001, 1]))).toBe(2);
    expect(positiveRealRootCount(fromNumbers([5]))).toBe(0);
  });

  it('finds the minimal polynomial of the row sequence c, cA, cA², …', () => {
    // c is a left eigenvector: μ_c = x − 1.
    expect(rowMinimalPolynomial(toMatrix([[1, 1], [0, 1]]), toVector([0, 1])).map(Number)).toEqual([-1, 1]);
    // A permutation of order 3 seen by c ⊥ (1, 1, 1): μ_c = x² + x + 1.
    expect(rowMinimalPolynomial(toMatrix([[0, 0, 1], [1, 0, 0], [0, 1, 0]]), toVector([1, 1, -2])).map(Number)).toEqual([1, 1, 1]);
    expect(rowMinimalPolynomial(toMatrix([[1, 2], [3, 4]]), toVector([0, 0])).map(Number)).toEqual([1]);
  });
});

describe('Tiwari: every real input', () => {
  it('terminates for rotations and for negative or complex spectra', () => {
    expect(realTermination(toMatrix([[0, -1], [1, 0]]), toVector([1, 0])).terminatesOnAllReals).toBe(true);
    expect(realTermination(toMatrix([[1, -1], [1, 1]]), toVector([1, 0])).terminatesOnAllReals).toBe(true);
    expect(realTermination(toMatrix([[-2, 0], [0, -1]]), toVector([1, 1])).terminatesOnAllReals).toBe(true);
    // A positive eigenvalue that c cannot see: still terminates.
    expect(realTermination(toMatrix([[0, 0, 1], [1, 0, 0], [0, 1, 0]]), toVector([1, 1, -2])).terminatesOnAllReals).toBe(true);
  });

  it('finds a real witness that runs forever when a positive eigenvalue is visible', () => {
    for (const [A, c] of [
      [[[1, 1], [1, 0]], [1, 0]],
      [[[0, 1], [1, -1]], [1, 0]],
      [[[2, 0, 0], [0, -1, -1], [0, 1, -1]], [1, 1, 1]],
    ] as const) {
      const r = realTermination(toMatrix(A.map((row) => [...row])), toVector([...c]));
      expect(r.terminatesOnAllReals).toBe(false);
      expect(r.witness).not.toBeNull();
      // In floating point a witness only survives while rounding error in the other directions stays small: for
      // [[0, 1], [1, −1]] the error grows like 2.618ⁿ relative to the witness, so check a modest number of steps.
      expect(escapeSteps(A.map((row) => [...row]), [...c], r.witness!, 25)).toBeNull();
    }
  });

  it('handles the Jordan case, where c vanishes on the eigenvector', () => {
    // A = [[2, 1], [0, 2]], c = (0, 1): c·v = 0 for the eigenvector (1, 0), but c sees the Jordan chain.
    const r = realTermination(toMatrix([[2, 1], [0, 2]]), toVector([0, 1]));
    expect(r.terminatesOnAllReals).toBe(false);
    expect(r.witness).not.toBeNull();
    expect(escapeSteps([[2, 1], [0, 2]], [0, 1], r.witness!, 300)).toBeNull();
  });
});

describe('Braverman: rational inputs, 2×2', () => {
  it('agrees with the reals when the positive eigenvalue is rational or dominant', () => {
    const fib = terminatesOnRationals2(toMatrix([[1, 1], [1, 0]]), toVector([1, 0]));
    expect(fib.terminatesOnAllRationals).toBe(false);
    expect(fib.witness).not.toBeNull();
    expect(decideStart(toMatrix([[1, 1], [1, 0]]), toVector([1, 0]), fib.witness!).status).toBe('runs-forever');
    expect(terminatesOnRationals2(toMatrix([[0, 2], [1, 0]]), toVector([1, 0])).terminatesOnAllRationals).toBe(false);
    expect(terminatesOnRationals2(toMatrix([[0, -1], [1, 0]]), toVector([1, 0])).terminatesOnAllRationals).toBe(true);
  });

  it('differs from the reals when the positive eigenvalue is irrational and not dominant', () => {
    // Eigenvalues (−1 ± √5)/2: 0.618 and −1.618.
    const A = toMatrix([[0, 1], [1, -1]]);
    const c = toVector([1, 0]);
    expect(realTermination(A, c).terminatesOnAllReals).toBe(false);
    const q = terminatesOnRationals2(A, c);
    expect(q.terminatesOnAllRationals).toBe(true);
    // Every small integer start does stop.
    for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) expect(decideStart(A, c, toVector([a, b])).status).toBe('terminates');
  });
});

describe('eigen-directions for drawing', () => {
  it('finds unit eigenvectors of real eigenvalues', () => {
    const e = realEigenDirections2([[1, 1], [1, 0]]);
    expect(e).toHaveLength(2);
    for (const { lambda, dir } of e) {
      expect(dir[0] + dir[1]).toBeCloseTo(lambda * dir[0], 10);
      expect(Math.hypot(...dir)).toBeCloseTo(1, 12);
    }
    expect(realEigenDirections2([[0, -1], [1, 0]])).toEqual([]);
    expect(realEigenDirections2([[2, 0], [0, 2]])).toHaveLength(2);
    expect(realEigenDirections2([[2, 1], [0, 2]])).toEqual([{ lambda: 2, dir: [1, 0] }]);
  });
});
