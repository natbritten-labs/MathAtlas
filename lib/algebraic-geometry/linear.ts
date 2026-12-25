/** Small dense linear algebra in floating point. */

/** Eigenvalues (rising) and matching unit eigenvectors of a symmetric matrix, by Jacobi rotations. */
export function symmetricEigen(m: readonly (readonly number[])[]): { values: number[]; vectors: number[][] } {
  const n = m.length;
  const a = m.map((r) => [...r]);
  const v = a.map((_, i) => a.map((__, j) => +(i === j)));
  for (let sweep = 0; sweep < 40; sweep++) {
    let off = 0;
    let all = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      all += a[i][j] ** 2;
      if (i !== j) off += a[i][j] ** 2;
    }
    if (off <= 1e-30 * all) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta < 0 ? -1 : 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < n; k++) {
        const [x, y] = [a[k][p], a[k][q]];
        a[k][p] = c * x - s * y;
        a[k][q] = s * x + c * y;
      }
      for (let k = 0; k < n; k++) {
        const [x, y] = [a[p][k], a[q][k]];
        a[p][k] = c * x - s * y;
        a[q][k] = s * x + c * y;
        const [u, w] = [v[k][p], v[k][q]];
        v[k][p] = c * u - s * w;
        v[k][q] = s * u + c * w;
      }
    }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => v.map((r) => r[i])) };
}

/** Unit vectors spanning everything perpendicular to the rows, and how independent the rows were (the smallest pivot left after scaling). */
export function nullspace(rows: readonly (readonly number[])[], n: number): { basis: number[][]; pivot: number } {
  const kept: number[][] = [];
  let pivot = 1;
  const project = (v: number[], onto: number[][]) => {
    for (let pass = 0; pass < 2; pass++) for (const u of onto) {
      let d = 0;
      for (let i = 0; i < n; i++) d += v[i] * u[i];
      for (let i = 0; i < n; i++) v[i] -= d * u[i];
    }
    return Math.hypot(...v);
  };
  for (const r of rows) {
    const size = Math.hypot(...r) || 1;
    const v = r.map((x) => x / size);
    const left = project(v, kept);
    pivot = Math.min(pivot, left);
    if (left > 1e-11) kept.push(v.map((x) => x / left));
  }
  const basis: number[][] = [];
  const spare = Array.from({ length: n }, (_, i) => i);
  while (kept.length + basis.length < n) {
    // add the axis that sticks out most, for accuracy
    let best: { v: number[]; l: number; i: number } | null = null;
    for (const i of spare) {
      const v = Array.from({ length: n }, (_, k) => +(k === i));
      const l = project(v, [...kept, ...basis]);
      if (!best || l > best.l) best = { v, l, i };
    }
    if (!best) break;
    spare.splice(spare.indexOf(best.i), 1);
    basis.push(best.v.map((x) => x / best!.l));
  }
  return { basis, pivot };
}

/** Solves a square system by elimination with row swaps; null when it is singular to working precision. */
export function solveLinear(a: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const n = a.length;
  const m = a.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-14) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = m[r][c] / m[c][c];
      if (f) for (let j = c; j <= n; j++) m[r][j] -= f * m[c][j];
    }
  }
  return m.map((r, i) => r[n] / r[i]);
}
export function determinantOf(a: readonly (readonly number[])[]): number {
  const m = a.map((r) => [...r]);
  let d = 1;
  for (let c = 0; c < m.length; c++) {
    let p = c;
    for (let r = c + 1; r < m.length; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (m[p][c] === 0) return 0;
    if (p !== c) {
      [m[c], m[p]] = [m[p], m[c]];
      d = -d;
    }
    d *= m[c][c];
    for (let r = c + 1; r < m.length; r++) {
      const f = m[r][c] / m[c][c];
      for (let j = c; j < m.length; j++) m[r][j] -= f * m[c][j];
    }
  }
  return d;
}
