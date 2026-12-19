import { describe, expect, it } from 'vitest';
import { dot, leastSquares, pseudoInverseSolve, symmetricEigen, matVec, transpose } from '@/lib/machine-learning/linalg';
import {
  TRUTHS,
  biasVariance,
  doubleDescent,
  evalPolynomial,
  fitLine,
  fitPolynomial,
  kFoldError,
  lineGradientDescent,
  lineStepLimit,
  meanSquaredError,
  robustLine,
  robustLoss,
  sampleCurve,
} from '@/lib/machine-learning/regression';

describe('least squares', () => {
  it('solves an exactly determined system', () => {
    const w = leastSquares([[2, 1], [1, 3]], [5, 10])!;
    expect(w[0]).toBeCloseTo(1, 12);
    expect(w[1]).toBeCloseTo(3, 12);
  });

  it('leaves a residual orthogonal to the column space (the normal equations)', () => {
    const X = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]];
    const y = [1, 3, 2, 5, 4];
    const w = leastSquares(X, y)!;
    const r = y.map((v, i) => v - dot(X[i], w));
    for (const col of transpose(X)) expect(Math.abs(dot(col, r))).toBeLessThan(1e-12);
  });

  it('ridge shrinks toward zero and matches (XᵀX + λI)⁻¹Xᵀy', () => {
    const X = [[1, 2], [3, 1], [0, 1], [2, 2]];
    const y = [1, 2, 0.5, 2];
    const lambda = 0.7;
    const w = leastSquares(X, y, lambda)!;
    const XtX = transpose(X).map((col) => transpose(X).map((c2) => dot(col, c2)));
    const lhs = matVec(XtX.map((r, i) => r.map((v, j) => v + (i === j ? lambda : 0))), w);
    const rhs = transpose(X).map((col) => dot(col, y));
    lhs.forEach((v, i) => expect(v).toBeCloseTo(rhs[i], 10));
    expect(Math.hypot(...w)).toBeLessThan(Math.hypot(...leastSquares(X, y)!));
  });

  it('returns the minimum-norm interpolant when there are more unknowns than equations', () => {
    const w = leastSquares([[1, 1]], [2])!;
    expect(w[0]).toBeCloseTo(1, 12);
    expect(w[1]).toBeCloseTo(1, 12);
  });

  it('reports a rank-deficient tall system as null', () => {
    expect(leastSquares([[1, 2], [2, 4], [3, 6]], [1, 2, 3])).toBeNull();
  });
});

describe('symmetric eigendecomposition', () => {
  it('finds the eigenpairs of a known matrix', () => {
    const { values, vectors } = symmetricEigen([[2, 1], [1, 2]]);
    expect(values[0]).toBeCloseTo(3, 12);
    expect(values[1]).toBeCloseTo(1, 12);
    expect(Math.abs(vectors[0][0])).toBeCloseTo(Math.SQRT1_2, 12);
  });

  it('satisfies Av = λv on a random symmetric 6 × 6 matrix', () => {
    const A = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => Math.sin(1 + i * j + i + j)));
    const S = A.map((r, i) => r.map((v, j) => v + A[j][i]));
    const { values, vectors } = symmetricEigen(S);
    vectors.forEach((v, k) => matVec(S, v).forEach((x, i) => expect(x).toBeCloseTo(values[k] * v[i], 9)));
  });
});

describe('polynomial fitting', () => {
  it('recovers a polynomial exactly from noiseless samples', () => {
    const data = [-1, -0.5, 0, 0.3, 0.8, 1].map((x) => ({ x, y: 1 - 2 * x + 0.5 * x ** 3 }));
    const c = fitPolynomial(data, 3);
    [1, -2, 0, 0.5].forEach((v, i) => expect(c[i]).toBeCloseTo(v, 9));
  });

  it('interpolates n points with degree n − 1, so training error is zero', () => {
    const data = sampleCurve(TRUTHS.wave.f, 8, 0.3, 4);
    const c = fitPolynomial(data, 7);
    expect(meanSquaredError(data, (x) => evalPolynomial(c, x))).toBeLessThan(1e-12);
  });

  it('copes with more coefficients than points', () => {
    const data = sampleCurve(TRUTHS.wave.f, 4, 0.2, 1);
    const c = fitPolynomial(data, 12);
    expect(c.every(Number.isFinite)).toBe(true);
    expect(fitPolynomial([], 3)).toEqual([0, 0, 0, 0]);
  });

  it('training error never rises with degree; test error eventually does', () => {
    const train = sampleCurve(TRUTHS.wave.f, 15, 0.25, 7);
    const test = sampleCurve(TRUTHS.wave.f, 400, 0.25, 8);
    const errs = [1, 3, 5, 9, 13].map((d) => {
      const c = fitPolynomial(train, d);
      return { tr: meanSquaredError(train, (x) => evalPolynomial(c, x)), te: meanSquaredError(test, (x) => evalPolynomial(c, x)) };
    });
    for (let i = 1; i < errs.length; i++) expect(errs[i].tr).toBeLessThanOrEqual(errs[i - 1].tr + 1e-12);
    expect(errs[4].te).toBeGreaterThan(errs[2].te);
  });
});

describe('gradient descent on a line agrees with the closed form', () => {
  const data = sampleCurve(TRUTHS.line.f, 30, 0.2, 2);
  it('converges below the step-size limit', () => {
    const exact = fitLine(data);
    const lr = 0.9 * lineStepLimit(data);
    const path = lineGradientDescent(data, { b: 2, w: -2 }, lr, 3000);
    const last = path[path.length - 1];
    expect(last.b).toBeCloseTo(exact.b, 6);
    expect(last.w).toBeCloseTo(exact.w, 6);
  });

  it('diverges above it', () => {
    const path = lineGradientDescent(data, { b: 2, w: -2 }, 1.1 * lineStepLimit(data), 3000);
    expect(path[path.length - 1].loss).toBeGreaterThan(path[0].loss);
  });
});

describe('robust lines', () => {
  const data = Array.from({ length: 20 }, (_, i) => ({ x: -1 + i / 10, y: 0.5 * (-1 + i / 10) }));
  data.push({ x: 0.9, y: -3 });
  it('least absolute deviations ignores a gross outlier that drags least squares', () => {
    const l2 = robustLine(data, 'squares');
    const l1 = robustLine(data, 'absolute');
    expect(Math.abs(l1.w - 0.5)).toBeLessThan(0.02);
    expect(Math.abs(l2.w - 0.5)).toBeGreaterThan(0.2);
    expect(robustLoss(data, l1, 'absolute')).toBeLessThanOrEqual(robustLoss(data, l2, 'absolute'));
    expect(robustLoss(data, l2, 'squares')).toBeLessThanOrEqual(robustLoss(data, l1, 'squares'));
  });
});

describe('generalisation experiments', () => {
  it('bias falls and variance rises with degree', () => {
    const lo = biasVariance(TRUTHS.wave.f, 1, 20, 0.3, 60, 3);
    const hi = biasVariance(TRUTHS.wave.f, 9, 20, 0.3, 60, 3);
    expect(hi.bias2).toBeLessThan(lo.bias2);
    expect(hi.variance).toBeGreaterThan(lo.variance);
  });

  it('cross-validation prefers a moderate degree for a wave', () => {
    const data = sampleCurve(TRUTHS.wave.f, 40, 0.3, 11);
    const cv = [1, 5, 14].map((d) => kFoldError(data, 5, (tr) => (x) => evalPolynomial(fitPolynomial(tr, d), x)));
    expect(cv[1]).toBeLessThan(cv[0]);
    expect(cv[1]).toBeLessThan(cv[2]);
  });

  it('shows double descent: a test-error peak near the interpolation threshold, then a second descent', () => {
    const train = sampleCurve(TRUTHS.wave.f, 20, 0.2, 5, true);
    const test = sampleCurve(TRUTHS.wave.f, 300, 0.2, 6);
    const curve = doubleDescent(train, test, [5, 16, 19, 20, 21, 24, 30, 300], 0, 10);
    const peak = Math.max(...curve.slice(1, 7).map((c) => c.test));
    expect(peak).toBeGreaterThan(4 * curve[0].test);
    expect(peak).toBeGreaterThan(4 * curve[7].test);
    expect(curve[7].train).toBeLessThan(1e-8);
    const ridge = doubleDescent(train, test, [16, 19, 20, 21, 24, 30], 1e-2, 10);
    expect(Math.max(...ridge.map((c) => c.test))).toBeLessThan(peak / 3);
  });

  it('the pseudoinverse gives the minimum-norm solution even when rank-deficient', () => {
    const w = pseudoInverseSolve([[1, 1, 0], [2, 2, 0]], [1, 2]);
    expect(w[0]).toBeCloseTo(0.5, 10);
    expect(w[1]).toBeCloseTo(0.5, 10);
    expect(w[2]).toBe(0);
    const v = pseudoInverseSolve([[1, 0], [0, 1], [1, 1]], [1, 2, 3]);
    expect(v[0]).toBeCloseTo(1, 10);
    expect(v[1]).toBeCloseTo(2, 10);
  });
});
