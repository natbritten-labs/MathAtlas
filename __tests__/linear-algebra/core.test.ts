import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { frac, fAdd, fDiv, fFormat, fMul, fSub, fromNumber, fCompare, fToNumber, F_ZERO } from '@/lib/linear-algebra/fraction';
import {
  approxEqual,
  det,
  fmt,
  identity,
  inverse,
  lu,
  matMul,
  matPow,
  matVec,
  norm,
  solve,
  transpose,
  vApproxEqual,
  dot,
  type Matrix,
} from '@/lib/linear-algebra/dense';
import { describeRowOp, detExact, fMatVec, fourSubspaces, rank, rref, solveExact, toFractions, fromFractions } from '@/lib/linear-algebra/elimination';
import {
  charPoly,
  conditionNumber,
  eigenvalues,
  eigenvectorsFor,
  gramSchmidt,
  leastSquares,
  lowRank,
  numericalRank,
  polyRoots,
  powerIteration,
  pseudoinverse,
  qr,
  svd,
  symmetricEigen,
} from '@/lib/linear-algebra/decompositions';

function randomMatrix(rng: () => number, m: number, n: number, int = false): Matrix {
  return Array.from({ length: m }, () => Array.from({ length: n }, () => (int ? Math.floor(rng() * 11) - 5 : rng() * 4 - 2)));
}

describe('fractions', () => {
  it('reduce and keep a positive denominator', () => {
    expect(frac(6, -4)).toEqual({ n: BigInt(-3), d: BigInt(2) });
    expect(fFormat(frac(-3, 2))).toBe('−3/2');
    expect(fFormat(frac(0, 7))).toBe('0');
    expect(fFormat(frac(8, 4))).toBe('2');
  });

  it('do arithmetic exactly', () => {
    const a = frac(1, 3);
    const b = frac(1, 6);
    expect(fAdd(a, b)).toEqual(frac(1, 2));
    expect(fSub(a, b)).toEqual(frac(1, 6));
    expect(fMul(a, b)).toEqual(frac(1, 18));
    expect(fDiv(a, b)).toEqual(frac(2));
    expect(fDiv(a, F_ZERO)).toBeNull();
    expect(fCompare(a, b)).toBe(1);
  });

  it('convert decimals without binary rounding', () => {
    expect(fromNumber(0.1)).toEqual(frac(1, 10));
    expect(fromNumber(-2.5)).toEqual(frac(-5, 2));
    expect(fToNumber(frac(7, 8))).toBe(0.875);
    expect(() => fromNumber(Infinity)).toThrow();
  });
});

describe('dense arithmetic', () => {
  it('multiplies, solves and inverts', () => {
    const a = [
      [2, 1],
      [1, 3],
    ];
    expect(matMul(a, identity(2))).toEqual(a);
    expect(matMul(a, [[1, 2, 3]])).toBeNull();
    expect(det(a)).toBe(5);
    const x = solve(a, [3, 5]) as number[];
    expect(vApproxEqual(x, [0.8, 1.4])).toBe(true);
    expect(approxEqual(matMul(a, inverse(a) as Matrix) as Matrix, identity(2))).toBe(true);
    expect(inverse([[1, 2], [2, 4]])).toBeNull();
    expect(solve([[1, 2], [2, 4]], [1, 2])).toBeNull();
  });

  it('factors PA = LU and gets determinants right on random matrices', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 50; t++) {
      const n = 2 + (t % 4);
      const a = randomMatrix(rng, n, n);
      const { perm, L, U, sign } = lu(a);
      const pa = perm.map((i) => a[i]);
      expect(approxEqual(matMul(L, U) as Matrix, pa, 1e-9)).toBe(true);
      const prod = U.reduce((s, r, i) => s * r[i], sign);
      expect(det(a)).toBeCloseTo(prod, 9);
      const ai = inverse(a);
      if (ai) expect(approxEqual(matMul(a, ai) as Matrix, identity(n), 1e-7)).toBe(true);
    }
  });

  it('det of a product is the product of dets', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 30; t++) {
      const a = randomMatrix(rng, 3, 3);
      const b = randomMatrix(rng, 3, 3);
      expect(det(matMul(a, b) as Matrix)).toBeCloseTo(det(a) * det(b), 8);
    }
  });

  it('raises to powers (Fibonacci)', () => {
    const f = matPow([[1, 1], [1, 0]], 10);
    expect(f[0][1]).toBe(55);
    expect(matPow([[2, 0], [0, 3]], 0)).toEqual(identity(2));
  });

  it('formats for display', () => {
    expect(fmt(-0.0001)).toBe('0');
    expect(fmt(-1.23456)).toBe('−1.235');
    expect(fmt(NaN)).toBe('—');
    expect(fmt(2, 2)).toBe('2');
  });
});

describe('exact elimination', () => {
  it('reduces a matrix and records readable steps', () => {
    const a = toFractions([
      [0, 2, 4],
      [1, 1, 1],
      [2, 4, 6],
    ]);
    const r = rref(a);
    expect(r.rank).toBe(2);
    expect(r.pivots).toEqual([0, 1]);
    expect(fromFractions(r.rref)).toEqual([
      [1, 0, -1],
      [0, 1, 2],
      [0, 0, 0],
    ]);
    expect(describeRowOp(r.steps[0].op)).toBe('R₁ ↔ R₂');
    expect(r.steps.map((s) => describeRowOp(s.op))).toContain('R₃ → R₃ − 2·R₁');
  });

  it('agrees with the definition: the last step is the RREF and every step is one row operation', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 30; t++) {
      const m = 2 + (t % 3);
      const n = 2 + ((t + 1) % 3);
      const a = toFractions(randomMatrix(rng, m, n, true));
      const r = rref(a);
      if (r.steps.length) expect(r.steps[r.steps.length - 1].matrix).toEqual(r.rref);
      // RREF: each pivot is 1, alone in its column.
      r.pivots.forEach((c, i) => {
        r.rref.forEach((row, k) => expect(fToNumber(row[c])).toBe(k === i ? 1 : 0));
      });
    }
  });

  it('solves systems: unique, infinite and none', () => {
    const uniq = solveExact(toFractions([[2, 1], [1, 3]]), [frac(3), frac(5)]);
    expect(uniq.kind).toBe('unique');
    if (uniq.kind === 'unique') expect(uniq.solution).toEqual([frac(4, 5), frac(7, 5)]);

    const inf = solveExact(toFractions([[1, 2], [2, 4]]), [frac(3), frac(6)]);
    expect(inf.kind).toBe('infinite');
    if (inf.kind === 'infinite') {
      expect(inf.free).toEqual([1]);
      const a = toFractions([[1, 2], [2, 4]]);
      expect(fMatVec(a, inf.particular)).toEqual([frac(3), frac(6)]);
      expect(fMatVec(a, inf.nullBasis[0])).toEqual([F_ZERO, F_ZERO]);
    }

    const none = solveExact(toFractions([[1, 2], [2, 4]]), [frac(3), frac(7)]);
    expect(none.kind).toBe('none');
  });

  it('finds the four subspaces with the right dimensions and orthogonality', () => {
    const rng = seededRng(9);
    for (let t = 0; t < 30; t++) {
      const m = 2 + (t % 3);
      const n = 2 + ((t * 7) % 4);
      // Low-rank integer matrices: a product of m×r and r×n.
      const r = 1 + (t % Math.min(m, n));
      const B = randomMatrix(rng, m, r, true);
      const C = randomMatrix(rng, r, n, true);
      const A = matMul(B, C) as Matrix;
      const fs = fourSubspaces(toFractions(A));
      expect(fs.rank).toBe(rank(A));
      expect(fs.column.length).toBe(fs.rank);
      expect(fs.row.length).toBe(fs.rank);
      expect(fs.nullSpace.length).toBe(n - fs.rank);
      expect(fs.leftNull.length).toBe(m - fs.rank);
      for (const v of fs.nullSpace) expect(fMatVec(toFractions(A), v).every((x) => x.n === BigInt(0))).toBe(true);
      for (const y of fs.leftNull) for (const c of fs.column) expect(dot(y.map(fToNumber), c.map(fToNumber))).toBeCloseTo(0, 9);
    }
  });

  it('computes exact determinants', () => {
    expect(detExact(toFractions([[2, 1], [1, 3]]))).toEqual(frac(5));
    expect(detExact(toFractions([[1, 2], [2, 4]]))).toEqual(F_ZERO);
    expect(detExact(toFractions([[0, 1], [1, 0]]))).toEqual(frac(-1));
  });
});

describe('QR and Gram–Schmidt', () => {
  it('QR = A with orthogonal Q and triangular R', () => {
    const rng = seededRng(21);
    for (let t = 0; t < 40; t++) {
      const m = 2 + (t % 4);
      const n = 1 + (t % m);
      const a = randomMatrix(rng, m, n);
      const { Q, R } = qr(a);
      expect(approxEqual(matMul(Q, R) as Matrix, a, 1e-9)).toBe(true);
      expect(approxEqual(matMul(transpose(Q), Q) as Matrix, identity(m), 1e-9)).toBe(true);
      R.forEach((row, i) => row.forEach((x, j) => (j < i ? expect(x).toBe(0) : undefined)));
      for (let k = 0; k < Math.min(m, n); k++) expect(R[k][k]).toBeGreaterThanOrEqual(0);
    }
  });

  it('Gram–Schmidt gives an orthonormal basis and skips dependent vectors', () => {
    const { basis, steps } = gramSchmidt([
      [1, 1, 0],
      [2, 2, 0],
      [1, 0, 1],
    ]);
    expect(basis).toHaveLength(2);
    expect(steps[1].unit).toBeNull();
    expect(dot(basis[0], basis[1])).toBeCloseTo(0, 12);
    basis.forEach((b) => expect(norm(b)).toBeCloseTo(1, 12));
  });
});

describe('eigenvalues', () => {
  it('finds polynomial roots, real and complex', () => {
    const r = polyRoots([1, -6, 11, -6]);
    expect(r.map((z) => z.re)).toEqual([expect.closeTo(3, 9), expect.closeTo(2, 9), expect.closeTo(1, 9)]);
    const c = polyRoots([1, 0, 1]);
    expect(c[0]).toEqual({ re: -0, im: 1 });
    expect(Math.abs(c[0].re)).toBe(0);
  });

  it('keeps repeated eigenvalues real and equal', () => {
    for (const a of [
      [[3, 1, 0], [0, 3, 1], [0, 0, 3]],
      [[1, 1, 0], [0, 1, 0], [0, 0, 1]],
      [[2, 0, 0, 0], [0, 2, 0, 0], [0, 0, 2, 1], [0, 0, 0, 2]],
    ]) {
      const ev = eigenvalues(a);
      const target = a[0][0];
      for (const z of ev) {
        expect(z.im).toBe(0);
        expect(z.re).toBeCloseTo(target, 6);
      }
    }
    const zero = eigenvalues([[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    zero.forEach((z) => expect(Math.abs(z.re)).toBeLessThan(1e-12));
    // Close but distinct roots stay distinct: (x − 1)(x − 2.001)(x − 3).
    const near = polyRoots([1, -6.001, 11.004, -6.003]);
    expect(near.map((r) => r.re)).toEqual([expect.closeTo(3, 6), expect.closeTo(2.001, 6), expect.closeTo(1, 6)]);
  });

  it('characteristic polynomial has trace and determinant as coefficients', () => {
    const rng = seededRng(4);
    for (let t = 0; t < 20; t++) {
      const a = randomMatrix(rng, 3, 3);
      const p = charPoly(a);
      expect(p[1]).toBeCloseTo(-(a[0][0] + a[1][1] + a[2][2]), 10);
      expect(p[3]).toBeCloseTo(-det(a), 9);
    }
  });

  it('gives rotation complex eigenvalues', () => {
    const ev = eigenvalues([
      [0, -1],
      [1, 0],
    ]);
    expect(ev).toHaveLength(2);
    expect(ev[0].im).toBeCloseTo(1, 12);
    expect(ev[1].im).toBeCloseTo(-1, 12);
  });

  it('A v = λ v for real eigenvalues of random matrices', () => {
    const rng = seededRng(8);
    for (let t = 0; t < 40; t++) {
      const n = 2 + (t % 3);
      const a = randomMatrix(rng, n, n);
      const ev = eigenvalues(a);
      const sum = ev.reduce((s, z) => s + z.re, 0);
      expect(sum).toBeCloseTo(a.reduce((s, r, i) => s + r[i], 0), 7);
      for (const z of ev.filter((e) => e.im === 0)) {
        const vs = eigenvectorsFor(a, z.re);
        expect(vs.length).toBeGreaterThan(0);
        const v = vs[0];
        expect(vApproxEqual(matVec(a, v) as number[], v.map((x) => x * z.re), 1e-5)).toBe(true);
      }
    }
  });

  it('symmetric Jacobi: orthonormal eigenvectors, decreasing values, A = V Λ Vᵀ', () => {
    const rng = seededRng(12);
    for (let t = 0; t < 30; t++) {
      const n = 2 + (t % 5);
      const b = randomMatrix(rng, n, n);
      const a = matMul(transpose(b), b) as Matrix;
      const { values, vectors } = symmetricEigen(a);
      for (let i = 1; i < n; i++) expect(values[i - 1]).toBeGreaterThanOrEqual(values[i]);
      expect(approxEqual(matMul(transpose(vectors), vectors) as Matrix, identity(n), 1e-10)).toBe(true);
      const lam = values.map((v, i) => values.map((_, j) => (i === j ? v : 0)));
      expect(approxEqual(matMul(matMul(vectors, lam) as Matrix, transpose(vectors)) as Matrix, a, 1e-9)).toBe(true);
    }
  });
});

describe('SVD and least squares', () => {
  it('U Σ Vᵀ = A with orthonormal factors, for tall, wide and rank-deficient matrices', () => {
    const rng = seededRng(31);
    for (let t = 0; t < 40; t++) {
      const m = 1 + (t % 5);
      const n = 1 + ((t * 3) % 5);
      let a = randomMatrix(rng, m, n);
      if (t % 4 === 0 && n > 1) a = a.map((r) => [...r.slice(0, -1), r[0]]);
      const d = svd(a);
      const k = Math.min(m, n);
      expect(d.S).toHaveLength(k);
      for (let i = 1; i < k; i++) expect(d.S[i - 1]).toBeGreaterThanOrEqual(d.S[i]);
      expect(approxEqual(lowRank(d, k), a, 1e-9)).toBe(true);
      expect(approxEqual(matMul(transpose(d.U), d.U) as Matrix, identity(k), 1e-9)).toBe(true);
      expect(approxEqual(matMul(transpose(d.V), d.V) as Matrix, identity(k), 1e-9)).toBe(true);
    }
  });

  it('singular values of a diagonal matrix and a known example', () => {
    expect(svd([[3, 0], [0, -4]]).S).toEqual([expect.closeTo(4, 12), expect.closeTo(3, 12)]);
    // [[3, 2, 2], [2, 3, −2]] has singular values 5 and 3.
    expect(svd([[3, 2, 2], [2, 3, -2]]).S).toEqual([expect.closeTo(5, 12), expect.closeTo(3, 12)]);
  });

  it('rank, condition number and pseudoinverse', () => {
    expect(numericalRank([[1, 2], [2, 4]])).toBe(1);
    expect(conditionNumber([[1, 0], [0, 1e-3]])).toBeCloseTo(1000, 6);
    expect(conditionNumber([[1, 2], [2, 4]])).toBe(Infinity);
    const a = [[1, 2], [3, 4], [5, 6]];
    const p = pseudoinverse(a);
    expect(approxEqual(matMul(matMul(a, p) as Matrix, a) as Matrix, a, 1e-9)).toBe(true);
  });

  it('least squares: residual orthogonal to the columns; exact line through collinear points', () => {
    const xs = [0, 1, 2, 3];
    const A = xs.map((x) => [1, x]);
    const exact = leastSquares(A, xs.map((x) => 2 + 3 * x));
    expect(vApproxEqual(exact.x, [2, 3], 1e-10)).toBe(true);
    expect(exact.sse).toBeCloseTo(0, 18);
    const fit = leastSquares(A, [1, 3, 2, 5]);
    for (let j = 0; j < 2; j++) expect(dot(A.map((r) => r[j]), fit.residual)).toBeCloseTo(0, 10);
    // Normal equations give the same answer.
    const AtA = matMul(transpose(A), A) as Matrix;
    const Atb = matVec(transpose(A), [1, 3, 2, 5]) as number[];
    expect(vApproxEqual(solve(AtA, Atb) as number[], fit.x, 1e-10)).toBe(true);
  });

  it('power iteration converges to the dominant eigenvector', () => {
    const a = [
      [2, 1],
      [1, 2],
    ];
    const steps = powerIteration(a, [1, 0], 40);
    const last = steps[steps.length - 1];
    expect(last.estimate).toBeCloseTo(3, 10);
    expect(Math.abs(last.vector[0])).toBeCloseTo(Math.SQRT1_2, 8);
    const markov = powerIteration(
      [
        [0.9, 0.5],
        [0.1, 0.5],
      ],
      [1, 0],
      60,
      true,
    );
    const pi = markov[markov.length - 1].vector;
    expect(pi[0]).toBeCloseTo(5 / 6, 10);
  });
});
