/**
 * "Can one hear the shape of a drum?" (Kac, 1966). A drum's pitches are the square roots of the
 * eigenvalues of −Δ on its shape with u = 0 on the rim. Gordon, Webb and Wolpert (1992) found two
 * different polygons with the same eigenvalues, so the answer is no.
 *
 * This file computes the lowest eigenvalues of both polygons on a square grid with the 5-point
 * Laplacian. Their corners lie on whole numbers and their slanted edges run at 45°, so with
 * spacing h = 1/k every edge passes exactly through grid nodes and the rim is captured exactly.
 * The eigenvalues come from block inverse iteration: repeatedly solve A Y = X by conjugate
 * gradients, orthonormalise, and take Rayleigh–Ritz values, one iteration per call so a page can
 * spread the work over several frames.
 */

export type Point = readonly [number, number];

/**
 * The two drums of Gordon, Webb and Wolpert ("Isospectral plane domains and surfaces via
 * Riemannian orbifolds", Inventiones Math. 110, 1992), each assembled from seven right isosceles
 * triangles with legs of length 2: area 14 and perimeter 12 + 6√2 ≈ 20.49. The corners were laid
 * out here from that construction, at the scale of the eigenvalues in T. A. Driscoll, "Eigenmodes
 * of isospectral drums", SIAM Review 39 (1997); the tests check the area and that the computed
 * spectra agree and approach Driscoll's values.
 */
export const GWW_DRUMS: { name: string; vertices: Point[] }[] = [
  {
    name: 'Drum 1',
    vertices: [
      [-3, -3],
      [-3, -1],
      [1, 3],
      [1, 1],
      [3, 1],
      [1, -1],
      [-1, -1],
      [-1, -3],
    ],
  },
  {
    name: 'Drum 2',
    vertices: [
      [-3, 1],
      [1, 1],
      [1, 3],
      [3, 1],
      [1, -1],
      [-1, -1],
      [-1, -3],
      [-3, -1],
    ],
  },
];

/** Shoelace area. */
export function polygonArea(v: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < v.length; i++) {
    const [x0, y0] = v[i];
    const [x1, y1] = v[(i + 1) % v.length];
    s += x0 * y1 - x1 * y0;
  }
  return Math.abs(s) / 2;
}

export function polygonPerimeter(v: readonly Point[]): number {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += Math.hypot(v[(i + 1) % v.length][0] - v[i][0], v[(i + 1) % v.length][1] - v[i][1]);
  return s;
}

/**
 * Where a point lies: 1 strictly inside, 0 on the boundary, −1 outside. Exact for integer
 * coordinates (scale the polygon and the point by k first).
 */
export function pointInPolygon(px: number, py: number, v: readonly Point[]): -1 | 0 | 1 {
  let inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const [xi, yi] = v[i];
    const [xj, yj] = v[j];
    const cross = (xj - xi) * (py - yi) - (yj - yi) * (px - xi);
    if (cross === 0 && px >= Math.min(xi, xj) && px <= Math.max(xi, xj) && py >= Math.min(yi, yj) && py <= Math.max(yi, yj)) return 0;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside ? 1 : -1;
}

export interface DrumGrid {
  /** Grid spacing 1/k. */
  h: number;
  /** Interior nodes as integer grid coordinates (in units of h). */
  nodes: Int32Array; // x0, y0, x1, y1, …
  /** For each node, the indices of its four neighbours (−1 for a boundary node, where u = 0). */
  neighbours: Int32Array;
  count: number;
}

/** The interior nodes of a polygon on the grid of spacing 1/k. */
export function drumGrid(vertices: readonly Point[], k: number): DrumGrid {
  const kk = Math.max(1, Math.round(k));
  const scaled = vertices.map(([x, y]) => [x * kk, y * kk] as Point);
  const xs = scaled.map((p) => p[0]);
  const ys = scaled.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const index = new Map<number, number>();
  const coords: number[] = [];
  const key = (x: number, y: number) => (y - y0) * (x1 - x0 + 1) + (x - x0);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (pointInPolygon(x, y, scaled) === 1) {
        index.set(key(x, y), coords.length / 2);
        coords.push(x, y);
      }
    }
  }
  const count = coords.length / 2;
  const neighbours = new Int32Array(4 * count).fill(-1);
  for (let i = 0; i < count; i++) {
    const x = coords[2 * i];
    const y = coords[2 * i + 1];
    const around: [number, number][] = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    around.forEach(([ax, ay], d) => {
      if (ax < x0 || ax > x1 || ay < y0 || ay > y1) return;
      const j = index.get(key(ax, ay));
      if (j !== undefined) neighbours[4 * i + d] = j;
    });
  }
  return { h: 1 / kk, nodes: Int32Array.from(coords), neighbours, count };
}

/** y = A x for the 5-point Dirichlet Laplacian −Δ_h on the grid. */
export function applyLaplacian(grid: DrumGrid, x: Float64Array, y: Float64Array): void {
  const inv = 1 / (grid.h * grid.h);
  const nb = grid.neighbours;
  for (let i = 0; i < grid.count; i++) {
    let s = 4 * x[i];
    for (let d = 0; d < 4; d++) {
      const j = nb[4 * i + d];
      if (j >= 0) s -= x[j];
    }
    y[i] = s * inv;
  }
}

const dot = (a: Float64Array, b: Float64Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

/** Solve A x = b by conjugate gradients (A is symmetric positive definite), starting from x. */
function conjugateGradient(grid: DrumGrid, b: Float64Array, x: Float64Array, tol = 1e-12, maxIter = 2000): void {
  const n = grid.count;
  const r = new Float64Array(n);
  const p = new Float64Array(n);
  const ap = new Float64Array(n);
  applyLaplacian(grid, x, ap);
  for (let i = 0; i < n; i++) r[i] = b[i] - ap[i];
  p.set(r);
  let rr = dot(r, r);
  const stop = tol * tol * Math.max(dot(b, b), 1e-300);
  for (let it = 0; it < maxIter && rr > stop; it++) {
    applyLaplacian(grid, p, ap);
    const alpha = rr / dot(p, ap);
    for (let i = 0; i < n; i++) {
      x[i] += alpha * p[i];
      r[i] -= alpha * ap[i];
    }
    const next = dot(r, r);
    const beta = next / rr;
    rr = next;
    for (let i = 0; i < n; i++) p[i] = r[i] + beta * p[i];
  }
}

/** Modified Gram–Schmidt, in place. */
function orthonormalise(vectors: Float64Array[]): void {
  for (let a = 0; a < vectors.length; a++) {
    for (let b = 0; b < a; b++) {
      const c = dot(vectors[a], vectors[b]);
      for (let i = 0; i < vectors[a].length; i++) vectors[a][i] -= c * vectors[b][i];
    }
    const norm = Math.sqrt(dot(vectors[a], vectors[a])) || 1;
    for (let i = 0; i < vectors[a].length; i++) vectors[a][i] /= norm;
  }
}

/** Eigenvalues and eigenvectors of a small symmetric matrix (row-major m × m) by Jacobi rotations. */
export function symmetricEigen(matrix: ArrayLike<number>, m: number): { values: Float64Array; vectors: Float64Array } {
  const a = Float64Array.from(matrix);
  const v = new Float64Array(m * m);
  for (let i = 0; i < m; i++) v[i * m + i] = 1;
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let p = 0; p < m; p++) for (let q = p + 1; q < m; q++) off += a[p * m + q] ** 2;
    if (off < 1e-30) break;
    for (let p = 0; p < m; p++) {
      for (let q = p + 1; q < m; q++) {
        const apq = a[p * m + q];
        if (Math.abs(apq) < 1e-300) continue;
        const theta = (a[q * m + q] - a[p * m + p]) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < m; k++) {
          const akp = a[k * m + p];
          const akq = a[k * m + q];
          a[k * m + p] = c * akp - s * akq;
          a[k * m + q] = s * akp + c * akq;
        }
        for (let k = 0; k < m; k++) {
          const apk = a[p * m + k];
          const aqk = a[q * m + k];
          a[p * m + k] = c * apk - s * aqk;
          a[q * m + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < m; k++) {
          const vkp = v[k * m + p];
          const vkq = v[k * m + q];
          v[k * m + p] = c * vkp - s * vkq;
          v[k * m + q] = s * vkp + c * vkq;
        }
      }
    }
  }
  // sort ascending
  const order = Array.from({ length: m }, (_, i) => i).sort((i, j) => a[i * m + i] - a[j * m + j]);
  const values = Float64Array.from(order, (i) => a[i * m + i]);
  const vectors = new Float64Array(m * m);
  order.forEach((col, k) => {
    for (let r = 0; r < m; r++) vectors[r * m + k] = v[r * m + col];
  });
  return { values, vectors };
}

export interface EigenState {
  grid: DrumGrid;
  /** Current approximate eigenvalues, ascending (block size, the first `wanted` matter). */
  values: Float64Array;
  /** Current orthonormal block of approximate eigenvectors. */
  vectors: Float64Array[];
  /** Residual norms ‖A v − λ v‖ / λ of the wanted vectors. */
  residuals: Float64Array;
  iterations: number;
  wanted: number;
}

/** Start the solver with a deterministic block of `wanted + extra` vectors. */
export function startEigen(grid: DrumGrid, wanted: number, extra = 4): EigenState {
  const size = Math.min(grid.count, wanted + extra);
  const vectors = Array.from({ length: size }, (_, b) => {
    const v = new Float64Array(grid.count);
    for (let i = 0; i < grid.count; i++) {
      const x = grid.nodes[2 * i];
      const y = grid.nodes[2 * i + 1];
      v[i] = Math.sin(0.37 * (b + 1) * x + 0.11 * b * b) + Math.cos(0.29 * (b + 2) * y + 0.7 * b) + 0.01 * ((i * (b + 7)) % 13);
    }
    return v;
  });
  orthonormalise(vectors);
  return { grid, values: new Float64Array(size), vectors, residuals: new Float64Array(Math.min(wanted, size)).fill(Infinity), iterations: 0, wanted: Math.min(wanted, size) };
}

/** One step of block inverse iteration with Rayleigh–Ritz. Returns a new state. */
export function stepEigen(state: EigenState): EigenState {
  const { grid } = state;
  const n = grid.count;
  const m = state.vectors.length;
  if (n === 0 || m === 0) return { ...state, iterations: state.iterations + 1, residuals: new Float64Array(state.wanted) };
  // Y = A⁻¹ X, warm-started from X / λ.
  const ys = state.vectors.map((x, b) => {
    const y = Float64Array.from(x, (v) => v / (state.values[b] > 0 ? state.values[b] : 1));
    conjugateGradient(grid, x, y);
    return y;
  });
  orthonormalise(ys);
  // Rayleigh–Ritz on span(Y).
  const ay = ys.map((y) => {
    const out = new Float64Array(n);
    applyLaplacian(grid, y, out);
    return out;
  });
  const t = new Float64Array(m * m);
  for (let i = 0; i < m; i++) for (let j = i; j < m; j++) t[i * m + j] = t[j * m + i] = dot(ys[i], ay[j]);
  const { values, vectors: rot } = symmetricEigen(t, m);
  const next = Array.from({ length: m }, (_, k) => {
    const v = new Float64Array(n);
    for (let i = 0; i < m; i++) {
      const c = rot[i * m + k];
      if (c !== 0) for (let r = 0; r < n; r++) v[r] += c * ys[i][r];
    }
    return v;
  });
  const residuals = new Float64Array(state.wanted);
  const av = new Float64Array(n);
  for (let k = 0; k < state.wanted; k++) {
    applyLaplacian(grid, next[k], av);
    let s = 0;
    for (let r = 0; r < n; r++) s += (av[r] - values[k] * next[k][r]) ** 2;
    residuals[k] = Math.sqrt(s) / Math.max(1e-300, Math.abs(values[k]));
  }
  return { grid, values, vectors: next, residuals, iterations: state.iterations + 1, wanted: state.wanted };
}

/** Run to convergence (for tests and small grids). */
export function drumEigenvalues(vertices: readonly Point[], k: number, wanted: number, tol = 1e-9, maxIter = 300): EigenState {
  let s = startEigen(drumGrid(vertices, k), wanted);
  for (let i = 0; i < maxIter; i++) {
    s = stepEigen(s);
    if (s.residuals.every((r) => r < tol)) break;
  }
  return s;
}

/**
 * Weyl's law with the boundary correction: the number of eigenvalues below λ is about
 * Aλ/4π − P√λ/4π. Two drums with the same spectrum must share area A and perimeter P.
 */
export function weylCount(area: number, perimeter: number, lambda: number): number {
  return (area * lambda) / (4 * Math.PI) - (perimeter * Math.sqrt(Math.max(0, lambda))) / (4 * Math.PI);
}
