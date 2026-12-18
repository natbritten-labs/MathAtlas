/**
 * Principal component analysis (Pearson, 1901; Hotelling, 1933): centre the data, form the
 * covariance matrix, and take its eigenvectors. The first component is the direction of greatest
 * variance; projecting onto the first k components is the best k-dimensional linear
 * approximation in squared error.
 */

import { symmetricEigen } from './linalg';

export function columnMeans(data: readonly ArrayLike<number>[]): number[] {
  const d = data[0]?.length ?? 0;
  const m = new Array(d).fill(0);
  for (const row of data) for (let j = 0; j < d; j++) m[j] += row[j];
  return m.map((v) => v / Math.max(1, data.length));
}

/** Sample covariance (dividing by n − 1). */
export function covariance(data: readonly ArrayLike<number>[]): number[][] {
  const n = data.length;
  const d = data[0]?.length ?? 0;
  const m = columnMeans(data);
  const C = Array.from({ length: d }, () => new Array(d).fill(0));
  for (const row of data) {
    for (let i = 0; i < d; i++) {
      const ai = row[i] - m[i];
      if (ai === 0) continue;
      for (let j = i; j < d; j++) C[i][j] += ai * (row[j] - m[j]);
    }
  }
  for (let i = 0; i < d; i++)
    for (let j = i; j < d; j++) {
      C[i][j] /= Math.max(1, n - 1);
      C[j][i] = C[i][j];
    }
  return C;
}

export interface Pca {
  mean: number[];
  /** Unit principal directions, by decreasing variance. */
  components: number[][];
  /** Variance along each component (the covariance eigenvalues), never negative. */
  variances: number[];
}

export function pca(data: readonly ArrayLike<number>[]): Pca {
  const { values, vectors } = symmetricEigen(covariance(data));
  // Fix each sign so the largest-magnitude entry is positive: stable pictures between runs.
  const components = vectors.map((v) => {
    const big = v.reduce((bi, x, i) => (Math.abs(x) > Math.abs(v[bi]) ? i : bi), 0);
    return v[big] < 0 ? v.map((x) => -x) : v;
  });
  return { mean: columnMeans(data), components, variances: values.map((v) => Math.max(0, v)) };
}

/** Coordinates of a point along the first k components. */
export function project(p: Pca, x: ArrayLike<number>, k: number): number[] {
  return p.components.slice(0, k).map((c) => c.reduce((s, cj, j) => s + cj * (x[j] - p.mean[j]), 0));
}

/** The point rebuilt from its first k coordinates: mean + Σ zᵢ cᵢ. */
export function reconstruct(p: Pca, z: readonly number[]): number[] {
  const out = p.mean.slice();
  z.forEach((zi, i) => p.components[i].forEach((c, j) => (out[j] += zi * c)));
  return out;
}

/** Fraction of total variance captured by the first k components, for k = 0 … d. */
export function cumulativeExplained(p: Pca): number[] {
  const total = p.variances.reduce((a, b) => a + b, 0) || 1;
  const out = [0];
  p.variances.forEach((v) => out.push(out[out.length - 1] + v / total));
  return out;
}

/** Variance of the data projected onto a unit direction u: uᵀ C u. */
export function varianceAlong(C: readonly (readonly number[])[], u: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < u.length; i++) for (let j = 0; j < u.length; j++) s += u[i] * C[i][j] * u[j];
  return s;
}
