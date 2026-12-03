import { describe, expect, it, vi } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { approxEqual, det, frobenius, matMul, matSub, transpose, type Matrix } from '@/lib/linear-algebra/dense';
import { lowRank, svd } from '@/lib/linear-algebra/decompositions';
import { bytesToMatrix, columnStd, compression, errorCurve, pca, rankOneLayer, svd2, svd2Factors, svdStage } from '@/lib/linear-algebra/svd-apps';
import { PHOTO_HEIGHT, PHOTO_WIDTH, photoBytes } from '@/lib/linear-algebra/data/photo';
import { IRIS_DATA, IRIS_SPECIES_INDEX } from '@/lib/linear-algebra/data/iris';

vi.setConfig({ testTimeout: 30_000 });

const random2 = (rng: () => number, spread = 6): Matrix => [
  [(rng() - 0.5) * spread, (rng() - 0.5) * spread],
  [(rng() - 0.5) * spread, (rng() - 0.5) * spread],
];

const product = (a: Matrix, b: Matrix) => matMul(a, b) as Matrix;

describe('svd2: rotate, stretch, rotate', () => {
  it('reconstructs A = UΣVᵀ with orthonormal U and V over many random matrices', () => {
    const rng = seededRng(12);
    for (let trial = 0; trial < 500; trial++) {
      const a = random2(rng);
      const s = svd2(a);
      const { U, Sigma, Vt } = svd2Factors(s);
      expect(approxEqual(product(product(U, Sigma), Vt), a, 1e-9)).toBe(true);
      expect(approxEqual(product(transpose(U), U), [[1, 0], [0, 1]], 1e-9)).toBe(true);
      expect(approxEqual(product(Vt, transpose(Vt)), [[1, 0], [0, 1]], 1e-9)).toBe(true);
      expect(s.sigma1).toBeGreaterThanOrEqual(s.sigma2);
      expect(s.sigma2).toBeGreaterThanOrEqual(0);
      // V is a rotation; U is a reflection exactly when det A < 0
      expect(det(transpose(Vt))).toBeCloseTo(1, 9);
      expect(s.reflect).toBe(det(a) < 0);
      expect(s.det).toBeCloseTo(det(a), 9);
      expect(s.thetaV).toBeGreaterThan(-Math.PI / 2 - 1e-12);
      expect(s.thetaV).toBeLessThanOrEqual(Math.PI / 2 + 1e-12);
    }
  });

  it('the animation starts at the identity and ends at A, and the stages are Vᵀ then ΣVᵀ', () => {
    const rng = seededRng(5);
    for (let trial = 0; trial < 200; trial++) {
      const a = random2(rng);
      const s = svd2(a);
      const { Sigma, Vt } = svd2Factors(s);
      expect(approxEqual(svdStage(s, 0), [[1, 0], [0, 1]], 1e-12)).toBe(true);
      expect(approxEqual(svdStage(s, 1), Vt, 1e-9)).toBe(true);
      expect(approxEqual(svdStage(s, 2), product(Sigma, Vt), 1e-9)).toBe(true);
      expect(approxEqual(svdStage(s, 3), a, 1e-9)).toBe(true);
      expect(approxEqual(svdStage(s, 7), a, 1e-9)).toBe(true);
    }
  });

  it('a symmetric positive definite matrix has U = V', () => {
    const rng = seededRng(9);
    for (let trial = 0; trial < 100; trial++) {
      const b = random2(rng);
      const a = product(transpose(b), b).map((r, i) => r.map((v, j) => v + (i === j ? 0.1 : 0)));
      const s = svd2(a);
      expect(s.u1[0]).toBeCloseTo(s.v1[0], 8);
      expect(s.u1[1]).toBeCloseTo(s.v1[1], 8);
      expect(s.u2[0]).toBeCloseTo(s.v2[0], 8);
      expect(s.u2[1]).toBeCloseTo(s.v2[1], 8);
    }
  });

  it('closed forms: a rotation, a diagonal matrix and a shear', () => {
    const c = Math.cos(0.7);
    const sn = Math.sin(0.7);
    const r = svd2([
      [c, -sn],
      [sn, c],
    ]);
    expect(r.sigma1).toBeCloseTo(1, 12);
    expect(r.sigma2).toBeCloseTo(1, 12);
    const d = svd2([
      [3, 0],
      [0, -2],
    ]);
    expect(d.sigma1).toBeCloseTo(3, 12);
    expect(d.sigma2).toBeCloseTo(2, 12);
    expect(d.reflect).toBe(true);
    expect(d.condition).toBeCloseTo(1.5, 12);
    // The shear [[1, 1], [0, 1]] has σ = golden ratio and its reciprocal.
    const phi = (1 + Math.sqrt(5)) / 2;
    const sh = svd2([
      [1, 1],
      [0, 1],
    ]);
    expect(sh.sigma1).toBeCloseTo(phi, 12);
    expect(sh.sigma2).toBeCloseTo(1 / phi, 12);
    expect(sh.condition).toBeCloseTo(phi * phi, 10);
  });

  it('degenerate inputs give zeros and null, never NaN', () => {
    const z = svd2([
      [0, 0],
      [0, 0],
    ]);
    expect([z.sigma1, z.sigma2, z.det, z.thetaU, z.thetaV]).toEqual([0, 0, 0, 0, 0]);
    expect(z.condition).toBeNull();
    expect(approxEqual(svdStage(z, 3), [[0, 0], [0, 0]], 0)).toBe(true);
    const singular = svd2([
      [1, 2],
      [2, 4],
    ]);
    expect(singular.sigma2).toBe(0);
    expect(singular.sigma1).toBeCloseTo(5, 12);
    expect(singular.condition).toBeNull();
    expect(singular.det).toBe(0);
    expect(approxEqual(svdStage(singular, 3), [[1, 2], [2, 4]], 1e-9)).toBe(true);
    for (const a of [
      [
        [0, 3],
        [0, 0],
      ],
      [
        [1e-9, 0],
        [0, 1e9],
      ],
      [
        [-4, 0],
        [0, 0],
      ],
    ]) {
      const s = svd2(a);
      const vals = [s.sigma1, s.sigma2, s.thetaU, s.thetaV, ...s.u1, ...s.u2, ...s.v1, ...s.v2];
      expect(vals.every(Number.isFinite)).toBe(true);
      expect(approxEqual(svdStage(s, 3), a, 1e-6 * Math.max(1, s.sigma1))).toBe(true);
    }
  });
});

describe('image compression', () => {
  it('the stored photograph decodes to 128 × 128 grey levels', () => {
    const bytes = photoBytes();
    expect(bytes.length).toBe(PHOTO_WIDTH * PHOTO_HEIGHT);
    let sum = 0;
    let max = 0;
    for (const b of bytes) {
      sum += b;
      max = Math.max(max, b);
    }
    // Measured when the file was made: mean 99.40, darkest 0 (space), brightest 254 (cloud).
    expect(sum / bytes.length).toBeCloseTo(99.4, 1);
    expect(max).toBe(254);
    expect(bytes[0]).toBe(0);
  });

  it('Eckart–Young: the rank-k error in the Frobenius norm is √(σ_{k+1}² + …), and it matches the formula', () => {
    const rng = seededRng(3);
    const a: Matrix = Array.from({ length: 9 }, () => Array.from({ length: 6 }, () => rng() * 2 - 1));
    const d = svd(a);
    const curve = errorCurve(d.S);
    const norm = frobenius(a);
    expect(curve[0]).toBeCloseTo(1, 12);
    expect(curve[d.S.length]).toBeCloseTo(0, 12);
    for (let k = 0; k <= d.S.length; k++) {
      const err = frobenius(matSub(a, lowRank(d, k)) as Matrix);
      const tail = Math.sqrt(d.S.slice(k).reduce((acc, s) => acc + s * s, 0));
      expect(err).toBeCloseTo(tail, 9);
      expect(compression(d.S, k, 9, 6).relativeError).toBeCloseTo(err / norm, 9);
      expect(curve[k]).toBeCloseTo(err / norm, 9);
    }
  });

  it('truncation beats other rank-k matrices (random competitors never do better)', () => {
    const rng = seededRng(21);
    const a: Matrix = Array.from({ length: 6 }, () => Array.from({ length: 5 }, () => rng() * 2 - 1));
    const d = svd(a);
    const best = frobenius(matSub(a, lowRank(d, 2)) as Matrix);
    for (let trial = 0; trial < 300; trial++) {
      const x: Matrix = Array.from({ length: 6 }, () => [rng() - 0.5, rng() - 0.5]);
      const y: Matrix = [Array.from({ length: 5 }, () => rng() - 0.5), Array.from({ length: 5 }, () => rng() - 0.5)];
      // an arbitrary matrix of rank at most 2
      const competitor = matMul(x, y) as Matrix;
      // rank-2 competitor built from the truncation's own column space but other weights
      const other = lowRank({ U: d.U, S: d.S.map((s, i) => (i < 2 ? s * (0.5 + rng()) : 0)), V: d.V }, 2);
      expect(frobenius(matSub(a, competitor) as Matrix)).toBeGreaterThanOrEqual(best - 1e-12);
      expect(frobenius(matSub(a, other) as Matrix)).toBeGreaterThanOrEqual(best - 1e-12);
    }
  });

  it('the layers add up to the picture, and storage is k(m + n + 1)', () => {
    const a = bytesToMatrix(photoBytes(), PHOTO_WIDTH, PHOTO_HEIGHT);
    const d = svd(a);
    expect(d.S.length).toBe(128);
    let sum: Matrix = a.map((r) => r.map(() => 0));
    for (let k = 1; k <= 10; k++) {
      const layer = rankOneLayer(d, k);
      sum = sum.map((r, i) => r.map((v, j) => v + layer[i][j]));
    }
    expect(approxEqual(sum, lowRank(d, 10), 1e-9)).toBe(true);
    expect(approxEqual(lowRank(d, 128), a, 1e-8)).toBe(true);
    const c = compression(d.S, 20, 128, 128);
    expect(c.stored).toBe(20 * 257);
    expect(c.storageRatio).toBeCloseTo(5140 / 16384, 12);
    // a real photograph: a handful of layers already carry most of the energy
    expect(compression(d.S, 20, 128, 128).energy).toBeGreaterThan(0.97);
    expect(compression(d.S, 128, 128, 128).relativeError).toBe(0);
    expect(rankOneLayer(d, 0).every((r) => r.every((v) => v === 0))).toBe(true);
    expect(rankOneLayer(d, 129).every((r) => r.every((v) => v === 0))).toBe(true);
  });

  it('a zero image has no error and no NaN', () => {
    const c = compression([0, 0, 0], 1, 3, 3);
    expect(c.relativeError).toBe(0);
    expect(c.energy).toBe(1);
    expect(errorCurve([0, 0])).toEqual([0, 0, 0]);
    expect(compression([], 5, 0, 0).storageRatio).toBe(0);
    expect(compression([3, 2, 1], Number.NaN, 3, 3).k).toBe(0);
    // no overflow or underflow when squaring huge or tiny singular values
    expect(errorCurve([1e200, 1e200])[1]).toBeCloseTo(Math.SQRT1_2, 12);
    expect(errorCurve([1e-300, 1e-310])[0]).toBeCloseTo(1, 12);
  });
});

describe('PCA of the iris data', () => {
  it('matches R’s column means', () => {
    const mean = pca(IRIS_DATA).mean;
    [5.843333, 3.057333, 3.758, 1.199333].forEach((m, j) => expect(mean[j]).toBeCloseTo(m, 5));
    expect(IRIS_DATA.length).toBe(150);
    expect(IRIS_SPECIES_INDEX.filter((s) => s === 2).length).toBe(50);
  });

  it('matches R’s prcomp(iris[, 1:4]): proportions 0.9246, 0.0531, 0.0171, 0.0052', () => {
    const p = pca(IRIS_DATA);
    [0.9246, 0.0531, 0.0171, 0.0052].forEach((r, j) => expect(p.ratios[j]).toBeCloseTo(r, 4));
    // standard deviations reported by prcomp: 2.0563, 0.4926, 0.2797, 0.1544
    [2.0563, 0.4926, 0.2797, 0.1544].forEach((s, j) => expect(Math.sqrt(p.variances[j])).toBeCloseTo(s, 4));
    // PC1 loadings (prcomp gives them up to sign): 0.3614, −0.0845, 0.8567, 0.3583
    const pc1 = p.components.map((r) => r[0]);
    [0.3614, -0.0845, 0.8567, 0.3583].forEach((l, j) => expect(pc1[j]).toBeCloseTo(l, 4));
    expect(p.ratios.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('matches prcomp(iris[, 1:4], scale. = TRUE): proportions 0.7296, 0.2285, 0.0367, 0.0052', () => {
    const p = pca(IRIS_DATA, true);
    [0.7296, 0.2285, 0.0367, 0.0052].forEach((r, j) => expect(p.ratios[j]).toBeCloseTo(r, 4));
    expect(p.ratios.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    // standardised variances add up to the number of measurements
    expect(p.variances.reduce((a, b) => a + b, 0)).toBeCloseTo(4, 10);
  });

  it('scores are uncorrelated with the principal variances, and reconstruct the centred data', () => {
    const p = pca(IRIS_DATA);
    const n = IRIS_DATA.length;
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        const cov = p.scores.reduce((acc, row) => acc + row[a] * row[b], 0) / (n - 1);
        expect(cov).toBeCloseTo(a === b ? p.variances[a] : 0, 9);
      }
    }
    const back = matMul(p.scores, transpose(p.components)) as Matrix;
    back.forEach((row, i) => row.forEach((v, j) => expect(v + p.mean[j]).toBeCloseTo(IRIS_DATA[i][j], 9)));
  });

  it('the species separate along PC1 although PCA never saw them', () => {
    const p = pca(IRIS_DATA);
    const meanScore = [0, 1, 2].map((s) => p.scores.filter((_, i) => IRIS_SPECIES_INDEX[i] === s).reduce((acc, r) => acc + r[0], 0) / 50);
    expect(meanScore[0]).toBeLessThan(meanScore[1]);
    expect(meanScore[1]).toBeLessThan(meanScore[2]);
    const setosaMax = Math.max(...p.scores.slice(0, 50).map((r) => r[0]));
    const othersMin = Math.min(...p.scores.slice(50).map((r) => r[0]));
    expect(setosaMax).toBeLessThan(othersMin);
  });

  it('degenerate data: a constant column, two points, no points', () => {
    const p = pca([
      [1, 5],
      [2, 5],
      [3, 5],
    ], true);
    expect(p.scale[1]).toBe(1);
    expect(p.ratios[0]).toBeCloseTo(1, 12);
    expect(p.ratios[1]).toBeCloseTo(0, 12);
    const flat = pca([
      [2, 2],
      [2, 2],
    ]);
    expect(flat.ratios).toEqual([0, 0]);
    expect(flat.scores.flat().every((v) => v === 0)).toBe(true);
    expect(pca([]).components).toEqual([]);
    expect(columnStd([[4, 1]], [4, 1])).toEqual([0, 0]);
  });
});
