/** Linear algebra for the solvers: banded Cholesky, conjugate gradients, and the lowest modes of a pair of matrices. */

/** A symmetric matrix with the same few entries in every row, stored by rows. */
export interface Sparse {
  n: number;
  start: Int32Array;
  column: Int32Array;
  value: Float64Array;
}
export function sparseFrom(n: number, entries: readonly (readonly [number, number, number])[]): Sparse {
  const rows: Map<number, number>[] = Array.from({ length: n }, () => new Map());
  for (const [i, j, v] of entries) rows[i].set(j, (rows[i].get(j) ?? 0) + v);
  const start = new Int32Array(n + 1);
  rows.forEach((r, i) => (start[i + 1] = start[i] + r.size));
  const column = new Int32Array(start[n]);
  const value = new Float64Array(start[n]);
  rows.forEach((r, i) => {
    let k = start[i];
    for (const [j, v] of [...r].sort((a, b) => a[0] - b[0])) {
      column[k] = j;
      value[k++] = v;
    }
  });
  return { n, start, column, value };
}
export function times(a: Sparse, x: ArrayLike<number>, out: Float64Array = new Float64Array(a.n)): Float64Array {
  for (let i = 0; i < a.n; i++) {
    let s = 0;
    for (let k = a.start[i]; k < a.start[i + 1]; k++) s += a.value[k] * x[a.column[k]];
    out[i] = s;
  }
  return out;
}
export const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

/** The factor of A + shift·B, for solving again and again. `negative` counts the pivots below zero, which is how many modes of the pair lie below −shift. */
export interface Factor {
  solve: (b: ArrayLike<number>) => Float64Array;
  negative: number;
}
/** LDLᵀ within the band. Number the unknowns so that neighbours have close numbers. */
export function factorise(a: Sparse, b?: Sparse, shift = 0): Factor {
  const n = a.n;
  let band = 0;
  for (const m of b ? [a, b] : [a]) for (let i = 0; i < n; i++) for (let k = m.start[i]; k < m.start[i + 1]; k++) band = Math.max(band, i - m.column[k]);
  const w = band + 1;
  // l[i·w + (j − i + band)] holds the entry in row i, column j ≤ i.
  const l = new Float64Array(n * w);
  const put = (m: Sparse, f: number) => {
    for (let i = 0; i < n; i++) for (let k = m.start[i]; k < m.start[i + 1]; k++) if (m.column[k] <= i) l[i * w + m.column[k] - i + band] += f * m.value[k];
  };
  put(a, 1);
  if (b && shift) put(b, shift);
  const d = new Float64Array(n);
  let negative = 0;
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - band);
    const ri = i * w + band - i;
    for (let j = lo; j < i; j++) {
      const rj = j * w + band - j;
      let s = l[ri + j];
      for (let k = Math.max(lo, j - band); k < j; k++) s -= l[ri + k] * l[rj + k];
      l[ri + j] = s; // still multiplied by d[j]
    }
    let s = l[ri + i];
    for (let j = lo; j < i; j++) {
      const v = l[ri + j] / d[j];
      s -= v * l[ri + j];
      l[ri + j] = v;
    }
    d[i] = s === 0 ? 1e-300 : s;
    if (d[i] < 0) negative++;
  }
  return {
    negative,
    solve: (rhs) => {
      const x = Float64Array.from(rhs);
      for (let i = 0; i < n; i++) {
        const r = i * w + band - i;
        let s = x[i];
        for (let j = Math.max(0, i - band); j < i; j++) s -= l[r + j] * x[j];
        x[i] = s;
      }
      for (let i = 0; i < n; i++) x[i] /= d[i];
      for (let i = n - 1; i >= 0; i--) {
        const r = i * w + band - i;
        const v = x[i];
        for (let j = Math.max(0, i - band); j < i; j++) x[j] -= l[r + j] * v;
      }
      return x;
    },
  };
}

/** Conjugate gradients for a symmetric positive operator given as a function. Goes on from `x`. */
export function conjugate(apply: (x: Float64Array, out: Float64Array) => void, b: Float64Array, x: Float64Array, tolerance = 1e-8, most = 2000): { steps: number; residual: number } {
  const n = b.length;
  const r = new Float64Array(n);
  const q = new Float64Array(n);
  apply(x, r);
  for (let i = 0; i < n; i++) r[i] = b[i] - r[i];
  const p = r.slice();
  let rr = dot(r, r);
  const goal = tolerance * tolerance * Math.max(1e-300, dot(b, b));
  let steps = 0;
  while (rr > goal && steps < most) {
    apply(p, q);
    const pq = dot(p, q);
    if (!(pq > 0)) break;
    const a = rr / pq;
    for (let i = 0; i < n; i++) {
      x[i] += a * p[i];
      r[i] -= a * q[i];
    }
    const next = dot(r, r);
    const beta = next / rr;
    for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i];
    rr = next;
    steps++;
  }
  return { steps, residual: Math.sqrt(rr / Math.max(1e-300, dot(b, b))) };
}

/** All eigenvalues (rising) and eigenvectors (columns) of a symmetric tridiagonal matrix, by implicit QL. */
export function tridiagonal(diagonal: ArrayLike<number>, off: ArrayLike<number>): { values: Float64Array; vectors: Float64Array[] } {
  const n = diagonal.length;
  const d = Float64Array.from(diagonal);
  const e = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) e[i] = off[i];
  const z = Array.from({ length: n }, (_, i) => {
    const v = new Float64Array(n);
    v[i] = 1;
    return v;
  });
  for (let l = 0; l < n; l++)
    for (let tries = 0; tries < 80; tries++) {
      let m = l;
      while (m < n - 1 && Math.abs(e[m]) > 1e-15 * (Math.abs(d[m]) + Math.abs(d[m + 1]))) m++;
      if (m === l) break;
      let g = (d[l + 1] - d[l]) / (2 * e[l]);
      let r = Math.hypot(g, 1);
      g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r));
      let [s, c, p] = [1, 1, 0];
      let i = m - 1;
      for (; i >= l; i--) {
        let f = s * e[i];
        const b = c * e[i];
        r = Math.hypot(f, g);
        e[i + 1] = r;
        if (r === 0) {
          d[i + 1] -= p;
          e[m] = 0;
          break;
        }
        s = f / r;
        c = g / r;
        g = d[i + 1] - p;
        r = (d[i] - g) * s + 2 * c * b;
        p = s * r;
        d[i + 1] = g + p;
        g = c * r - b;
        const [zi, zj] = [z[i], z[i + 1]];
        for (let k = 0; k < n; k++) {
          f = zj[k];
          zj[k] = s * zi[k] + c * f;
          zi[k] = c * zi[k] - s * f;
        }
      }
      if (r === 0 && i >= l) continue;
      d[l] -= p;
      e[l] = g;
      e[m] = 0;
    }
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[a] - d[b]);
  return { values: Float64Array.from(order, (i) => d[i]), vectors: order.map((i) => z[i]) };
}

/**
 * The lowest `count` solutions of A v = λ M v, by Lanczos iteration on A⁻¹M with every new vector made orthogonal to all others.
 * Vectors have length 1 in the sense of M. A start without any symmetry finds each member of a close pair.
 */
export function lowestModes(a: Sparse, m: Sparse, count: number): { values: number[]; vectors: Float64Array[] } {
  const n = a.n;
  const size = Math.min(n, Math.max(30, 3 * count + 20));
  const f = factorise(a);
  const basis: Float64Array[] = [];
  const mBasis: Float64Array[] = [];
  const [alpha, beta]: number[][] = [[], []];
  let seed = 12345;
  const noise = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648 - 0.5;
  };
  let v: Float64Array = Float64Array.from({ length: n }, noise);
  for (let k = 0; k < size; k++) {
    for (let twice = 0; twice < 2; twice++)
      for (let j = 0; j < basis.length; j++) {
        const c = dot(v, mBasis[j]);
        const b = basis[j];
        for (let i = 0; i < n; i++) v[i] -= c * b[i];
      }
    const mv = times(m, v);
    const len = Math.sqrt(dot(v, mv));
    if (!(len > 1e-13)) break;
    if (k > 0) beta.push(len);
    for (let i = 0; i < n; i++) {
      v[i] /= len;
      mv[i] /= len;
    }
    basis.push(v);
    mBasis.push(mv);
    const next = f.solve(mv);
    alpha.push(dot(next, mv));
    v = next;
  }
  const { values, vectors } = tridiagonal(alpha, beta);
  const out = { values: [] as number[], vectors: [] as Float64Array[] };
  for (let k = values.length - 1; k >= 0 && out.values.length < count; k--) {
    if (!(values[k] > 0)) break;
    const x = new Float64Array(n);
    basis.forEach((b, j) => {
      const c = vectors[k][j];
      for (let i = 0; i < n; i++) x[i] += c * b[i];
    });
    out.values.push(1 / values[k]);
    out.vectors.push(x);
  }
  return out;
}
