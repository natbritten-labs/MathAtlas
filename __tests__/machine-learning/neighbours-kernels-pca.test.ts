import { describe, expect, it } from 'vitest';
import { makeDataset, trainTestSplit, accuracy } from '@/lib/machine-learning/datasets';
import { forestPredict, gini, growForest, growTree, knnLeaveOneOutError, knnPredict, outOfBagError, treePredict, treeStats } from '@/lib/machine-learning/neighbours';
import { gramMatrix, kernel, linearWeights, polynomialFeatureCount, polynomialFeatures, supportVectors, svmScore, trainSvm } from '@/lib/machine-learning/kernels';
import { symmetricEigen } from '@/lib/machine-learning/linalg';
import { covariance, cumulativeExplained, pca, project, reconstruct, varianceAlong } from '@/lib/machine-learning/pca';
import { mulberry32, randn } from '@/lib/rl/random';
import { DIGITS } from '@/lib/machine-learning/data/digits';

describe('k nearest neighbours', () => {
  const pts = [
    { x: 0, y: 0, label: 0 },
    { x: 0.1, y: 0, label: 0 },
    { x: 1, y: 1, label: 1 },
    { x: 1.1, y: 1, label: 1 },
    { x: 1, y: 1.1, label: 1 },
  ];
  it('classifies by majority vote', () => {
    expect(knnPredict(pts, 0.05, 0.05, 1)).toBe(0);
    expect(knnPredict(pts, 0.05, 0.05, 5)).toBe(1);
    expect(knnPredict(pts, 0.9, 0.9, 3)).toBe(1);
  });

  it('1-NN has zero training error but leave-one-out error measures generalisation', () => {
    const data = makeDataset('moons', 120, 0.25, 3);
    expect(accuracy(data, (x, y) => knnPredict(data, x, y, 1))).toBe(1);
    expect(knnLeaveOneOutError(data, 1)).toBeGreaterThan(0);
    expect(knnLeaveOneOutError(data, 15)).toBeLessThan(0.3);
  });
});

describe('decision trees and forests', () => {
  it('computes Gini impurity', () => {
    expect(gini([5, 5])).toBeCloseTo(0.5, 12);
    expect(gini([10, 0])).toBe(0);
    expect(gini([1, 1, 1])).toBeCloseTo(2 / 3, 12);
  });

  it('a deep enough tree fits distinct training points perfectly, a stump cannot fit XOR', () => {
    const data = makeDataset('xor', 100, 0, 2);
    const deep = growTree(data, 2, { maxDepth: 20 });
    expect(accuracy(data, (x, y) => treePredict(deep, x, y))).toBe(1);
    const stump = growTree(data, 2, { maxDepth: 1 });
    expect(treeStats(stump).leaves).toBeLessThanOrEqual(2);
    expect(accuracy(data, (x, y) => treePredict(stump, x, y))).toBeLessThan(0.8);
  });

  it('a forest generalises at least as well as one deep tree on noisy moons', () => {
    const { train, test } = trainTestSplit(makeDataset('moons', 400, 0.35, 9), 0.5, 1);
    const tree = growTree(train, 2, { maxDepth: 30 });
    const forest = growForest(train, 2, 60, 30, 4);
    const accTree = accuracy(test, (x, y) => treePredict(tree, x, y));
    const accForest = accuracy(test, (x, y) => forestPredict(forest, x, y));
    expect(accForest).toBeGreaterThanOrEqual(accTree);
    const oob = outOfBagError(forest, train);
    expect(Math.abs(oob - (1 - accForest))).toBeLessThan(0.08);
  });
});

describe('kernels', () => {
  it('the explicit polynomial feature map reproduces (1 + a·b)^d', () => {
    const a = [0.3, -1.2];
    const b = [1.1, 0.4];
    for (const d of [1, 2, 3, 5]) {
      const fa = polynomialFeatures(a, d);
      const fb = polynomialFeatures(b, d);
      expect(fa.length).toBe(polynomialFeatureCount(2, d));
      expect(fa.reduce((s, v, i) => s + v * fb[i], 0)).toBeCloseTo(kernel({ kind: 'polynomial', degree: d }, a, b), 10);
    }
    expect(polynomialFeatureCount(784, 3)).toBe(80931145);
  });

  it('RBF and polynomial Gram matrices are positive semidefinite; the sigmoid one is not', () => {
    const rng = mulberry32(3);
    const pts = Array.from({ length: 15 }, () => [randn(rng), randn(rng)]);
    for (const spec of [{ kind: 'rbf' as const, gamma: 1 }, { kind: 'polynomial' as const, degree: 3 }]) {
      const { values } = symmetricEigen(gramMatrix(spec, pts));
      expect(Math.min(...values)).toBeGreaterThan(-1e-8);
    }
    const { values } = symmetricEigen(gramMatrix({ kind: 'sigmoid' }, pts));
    expect(Math.min(...values)).toBeLessThan(-1e-3);
  });

  it('a hard-margin linear SVM finds the maximum margin', () => {
    const pts = [[-1, 0], [-2, 1], [-2, -1], [1, 0], [2, 1], [2, -1]];
    const y = [-1, -1, -1, 1, 1, 1];
    const m = trainSvm(pts, y, { kind: 'linear' }, 1e6);
    const w = linearWeights(m);
    expect(w[0]).toBeCloseTo(1, 4);
    expect(w[1]).toBeCloseTo(0, 4);
    expect(m.b).toBeCloseTo(0, 4);
    expect(supportVectors(m).sort()).toEqual([0, 3]);
    pts.forEach((p, i) => expect(y[i] * svmScore(m, p)).toBeGreaterThanOrEqual(1 - 1e-3));
  });

  it('an RBF SVM separates rings that no line can', () => {
    const data = makeDataset('rings', 120, 0.05, 2);
    const m = trainSvm(data.map((p) => [p.x, p.y]), data.map((p) => (p.label ? 1 : -1)), { kind: 'rbf', gamma: 2 }, 10);
    expect(accuracy(data, (x, y) => (svmScore(m, [x, y]) > 0 ? 1 : 0))).toBeGreaterThan(0.97);
    const lin = trainSvm(data.map((p) => [p.x, p.y]), data.map((p) => (p.label ? 1 : -1)), { kind: 'linear' }, 10);
    expect(accuracy(data, (x, y) => (svmScore(lin, [x, y]) > 0 ? 1 : 0))).toBeLessThan(0.75);
  });
});

describe('PCA', () => {
  it('recovers the axes of a known covariance', () => {
    const rng = mulberry32(1);
    const c = Math.cos(0.5);
    const s = Math.sin(0.5);
    const data = Array.from({ length: 20000 }, () => {
      const a = 3 * randn(rng);
      const b = 1 * randn(rng);
      return [c * a - s * b, s * a + c * b];
    });
    const p = pca(data);
    expect(p.variances[0]).toBeCloseTo(9, 0);
    expect(p.variances[1]).toBeCloseTo(1, 0);
    expect(Math.abs(p.components[0][0] * c + p.components[0][1] * s)).toBeGreaterThan(0.999);
  });

  it('the first component maximises projected variance', () => {
    const rng = mulberry32(2);
    const data = Array.from({ length: 500 }, () => [randn(rng), 0.5 * randn(rng) + 0.3 * randn(rng), randn(rng) * 2]);
    const C = covariance(data);
    const p = pca(data);
    const best = varianceAlong(C, p.components[0]);
    expect(best).toBeCloseTo(p.variances[0], 10);
    for (let t = 0; t < 50; t++) {
      const u = [randn(rng), randn(rng), randn(rng)];
      const n = Math.hypot(...u);
      expect(varianceAlong(C, u.map((v) => v / n))).toBeLessThanOrEqual(best + 1e-12);
    }
  });

  it('on the digits, all 64 components reconstruct exactly and the explained fraction rises to 1', () => {
    const data = DIGITS.slice(0, 300).map((d) => d.pixels);
    const p = pca(data);
    const cum = cumulativeExplained(p);
    expect(cum[64]).toBeCloseTo(1, 10);
    for (let k = 1; k < cum.length; k++) expect(cum[k]).toBeGreaterThanOrEqual(cum[k - 1] - 1e-12);
    const x = data[5];
    const back = reconstruct(p, project(p, x, 64));
    back.forEach((v, i) => expect(v).toBeCloseTo(x[i], 8));
    expect(cum[10]).toBeGreaterThan(0.7);
  });

  it('decodes the bundled digits', () => {
    expect(DIGITS.length).toBe(800);
    const counts = new Array(10).fill(0);
    for (const d of DIGITS) {
      counts[d.label]++;
      expect(d.pixels.length).toBe(64);
      for (const v of d.pixels) expect(v >= 0 && v <= 1).toBe(true);
    }
    expect(counts).toEqual(new Array(10).fill(80));
  });
});
