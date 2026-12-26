/**
 * Geometry of the model's vectors: cosine similarity, nearest neighbours, and the two main directions of a cloud of
 * points (principal components, by power iteration on the covariance matrix).
 */

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>, aOff = 0, bOff = 0, n = a.length): number {
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let j = 0; j < n; j++) {
    const x = a[aOff + j];
    const y = b[bOff + j];
    ab += x * y;
    aa += x * x;
    bb += y * y;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/** Rows of `table` (rows × width) most similar in direction to `query`, best first. */
export function nearest(table: ArrayLike<number>, width: number, query: ArrayLike<number>, k: number, exclude: ReadonlySet<number> = new Set()): { id: number; similarity: number }[] {
  const rows = Math.floor(table.length / width);
  const out: { id: number; similarity: number }[] = [];
  for (let r = 0; r < rows; r++) {
    if (exclude.has(r)) continue;
    const s = cosine(table, query, r * width, 0, width);
    if (out.length < k || s > out[out.length - 1].similarity) {
      out.push({ id: r, similarity: s });
      out.sort((a, b) => b.similarity - a.similarity);
      if (out.length > k) out.pop();
    }
  }
  return out;
}

/** One row of a table as its own array. */
export function row(table: ArrayLike<number>, width: number, r: number): Float64Array {
  const out = new Float64Array(width);
  for (let j = 0; j < width; j++) out[j] = table[r * width + j];
  return out;
}

/**
 * The top `k` principal directions of the rows of `table` (after subtracting their mean), each a unit vector, with
 * the variance along it, and every row's coordinates along them. Power iteration with deflation.
 */
export function principal(table: ArrayLike<number>, width: number, k = 2, iterations = 200): { directions: Float64Array[]; variances: number[]; coords: Float64Array[]; total: number } {
  const rows = Math.floor(table.length / width);
  const mean = new Float64Array(width);
  for (let r = 0; r < rows; r++) for (let j = 0; j < width; j++) mean[j] += table[r * width + j] / rows;
  const cov = new Float64Array(width * width);
  const x = new Float64Array(width);
  for (let r = 0; r < rows; r++) {
    for (let j = 0; j < width; j++) x[j] = table[r * width + j] - mean[j];
    for (let i = 0; i < width; i++) {
      const xi = x[i] / rows;
      if (xi === 0) continue;
      for (let j = 0; j < width; j++) cov[i * width + j] += xi * x[j];
    }
  }
  let total = 0;
  for (let i = 0; i < width; i++) total += cov[i * width + i];
  const directions: Float64Array[] = [];
  const variances: number[] = [];
  for (let c = 0; c < k; c++) {
    let v = new Float64Array(width).map((_, i) => Math.sin(1 + i * (c + 1.3)));
    let lambda = 0;
    for (let it = 0; it < iterations; it++) {
      const w = new Float64Array(width);
      for (let i = 0; i < width; i++) {
        let s = 0;
        for (let j = 0; j < width; j++) s += cov[i * width + j] * v[j];
        w[i] = s;
      }
      // Remove the directions already found.
      for (const d of directions) {
        let dot = 0;
        for (let i = 0; i < width; i++) dot += w[i] * d[i];
        for (let i = 0; i < width; i++) w[i] -= dot * d[i];
      }
      let n = 0;
      for (let i = 0; i < width; i++) n += w[i] * w[i];
      n = Math.sqrt(n);
      if (n === 0) break;
      lambda = n;
      v = w.map((y) => y / n);
    }
    directions.push(v);
    variances.push(lambda);
  }
  const coords = directions.map((d) => {
    const out = new Float64Array(rows);
    for (let r = 0; r < rows; r++) {
      let s = 0;
      for (let j = 0; j < width; j++) s += (table[r * width + j] - mean[j]) * d[j];
      out[r] = s;
    }
    return out;
  });
  return { directions, variances, coords, total };
}
