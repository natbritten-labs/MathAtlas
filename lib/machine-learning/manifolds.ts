/**
 * Manifold-learning utilities for the Manifold Hypothesis lesson.
 *
 * The lesson illustrates a single big idea: real-world high-dimensional data
 * is concentrated near a much lower-dimensional manifold inside the ambient
 * space. PCA finds the best linear approximation; nonlinear methods (Isomap,
 * t-SNE, UMAP, autoencoders) recover curved manifolds.
 *
 * Implementations here are simplified for pedagogy and animation, not for
 * benchmarking. They are deterministic when seeded and small enough to run
 * inside an animation frame.
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

// ---------------------------------------------------------------------------
// Seeded RNG — deterministic point clouds across re-renders.
// ---------------------------------------------------------------------------

/** Mulberry32 — small, fast, decent statistical quality for visual demos. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller transform on a seeded RNG. */
function gaussian(rng: () => number): number {
  const u = Math.max(1e-9, rng());
  const v = Math.max(1e-9, rng());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ---------------------------------------------------------------------------
// Swiss roll — the canonical 2D-manifold-in-3D dataset.
// ---------------------------------------------------------------------------

export interface SwissRollPoint {
  /** Ambient 3D coordinates. */
  position: Vec3;
  /** Intrinsic 2D parameters (t along the spiral, h along the height). */
  param: Vec2;
  /** A scalar in [0,1] used for coloring along the unfolding direction. */
  color: number;
}

interface SwissRollOptions {
  count?: number;
  /** Number of half-turns of the spiral (radians ≈ tMax). */
  tMin?: number;
  tMax?: number;
  /** Roll height (Y axis range). */
  heightMin?: number;
  heightMax?: number;
  /** Tiny isotropic noise added in ambient space. */
  noise?: number;
  seed?: number;
}

/**
 * Generate a Swiss roll point cloud.
 *
 * Parametrization:
 *   x =  t * cos(t)
 *   z =  t * sin(t)
 *   y =  h
 * The (t, h) plane is the intrinsic 2D manifold; (x, y, z) is the embedding.
 */
export function generateSwissRoll(opts: SwissRollOptions = {}): SwissRollPoint[] {
  const {
    count = 600,
    tMin = 1.5 * Math.PI,
    tMax = 4.5 * Math.PI,
    heightMin = -8,
    heightMax = 8,
    noise = 0.05,
    seed = 7,
  } = opts;

  const rng = makeRng(seed);
  const points: SwissRollPoint[] = [];
  for (let i = 0; i < count; i++) {
    const tFrac = rng();
    const t = tMin + (tMax - tMin) * tFrac;
    const h = heightMin + (heightMax - heightMin) * rng();
    const x = t * Math.cos(t) + noise * gaussian(rng);
    const z = t * Math.sin(t) + noise * gaussian(rng);
    const y = h + noise * gaussian(rng);
    points.push({
      position: [x, y, z],
      param: [t, h],
      color: tFrac, // 0..1 along the spiral
    });
  }
  return points;
}

/**
 * Project a Swiss roll point onto its "unfolded" 2D location.
 *
 * The unfolded x is the arc length along the spiral; y is unchanged.
 * Arc length of x = t cos t, z = t sin t between tMin..t is
 *   ∫ sqrt(1 + t²) dt = ½(t·sqrt(1+t²) + asinh(t))
 * which we use directly for an honest geodesic-coordinate unfolding.
 */
export function swissRollUnfoldedXY(p: SwissRollPoint, tMin: number): Vec2 {
  const arc = (t: number) =>
    0.5 * (t * Math.sqrt(1 + t * t) + Math.asinh(t));
  const x = arc(p.param[0]) - arc(tMin);
  const y = p.param[1];
  return [x, y];
}

// ---------------------------------------------------------------------------
// PCA via the power method — first two principal components, no SVD library.
// ---------------------------------------------------------------------------

interface PCAResult {
  /** Mean of input vectors (centering offset). */
  mean: number[];
  /** Top-k principal axes as row vectors. */
  axes: number[][];
  /** Variance captured by each axis. */
  variances: number[];
}

/**
 * Compute the top-k principal components by deflated power iteration on the
 * sample covariance matrix. For our small demos (n ≤ a few thousand, d ≤ 20)
 * this is more than fast enough.
 */
export function pca(data: number[][], k: number, iterations = 80): PCAResult {
  const n = data.length;
  const d = data[0].length;
  const mean = new Array(d).fill(0);
  for (const row of data) for (let j = 0; j < d; j++) mean[j] += row[j];
  for (let j = 0; j < d; j++) mean[j] /= n;

  // Centered copy of the data
  const X: number[][] = data.map((row) => row.map((v, j) => v - mean[j]));

  // Covariance matrix C = (1/n) X^T X
  const C: number[][] = Array.from({ length: d }, () => new Array(d).fill(0));
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < d; a++) {
      const xa = X[i][a];
      if (xa === 0) continue;
      for (let b = 0; b < d; b++) C[a][b] += xa * X[i][b];
    }
  }
  for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) C[a][b] /= n;

  const axes: number[][] = [];
  const variances: number[] = [];
  // Work on a deflated copy of C.
  const M = C.map((row) => row.slice());

  for (let comp = 0; comp < k; comp++) {
    // Random init
    let v = new Array(d).fill(0).map(() => Math.random() - 0.5);
    v = normalize(v);
    let lambda = 0;
    for (let it = 0; it < iterations; it++) {
      const w = matVec(M, v);
      lambda = norm(w);
      if (lambda < 1e-12) break;
      v = w.map((x) => x / lambda);
    }
    axes.push(v);
    variances.push(lambda);
    // Deflate: M ← M − λ v vᵀ
    for (let a = 0; a < d; a++)
      for (let b = 0; b < d; b++) M[a][b] -= lambda * v[a] * v[b];
  }

  return { mean, axes, variances };
}

/** Project a single vector onto the leading PCA axes — returns coords. */
export function pcaProject(p: number[], pcaResult: PCAResult): number[] {
  const out: number[] = [];
  for (let i = 0; i < pcaResult.axes.length; i++) {
    const axis = pcaResult.axes[i];
    let s = 0;
    for (let j = 0; j < p.length; j++) s += (p[j] - pcaResult.mean[j]) * axis[j];
    out.push(s);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Tiny linear-algebra helpers
// ---------------------------------------------------------------------------

function matVec(M: number[][], v: number[]): number[] {
  const d = M.length;
  const out = new Array(d).fill(0);
  for (let i = 0; i < d; i++) {
    let s = 0;
    for (let j = 0; j < d; j++) s += M[i][j] * v[j];
    out[i] = s;
  }
  return out;
}

function norm(v: number[]): number {
  let s = 0;
  for (const x of v) s += x * x;
  return Math.sqrt(s);
}

function normalize(v: number[]): number[] {
  const n = norm(v);
  if (n < 1e-12) return v.map(() => 0);
  return v.map((x) => x / n);
}

function squaredDistance(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return s;
}

// ---------------------------------------------------------------------------
// Synthetic clustered dataset for the PCA vs t-SNE vs UMAP comparison.
// ---------------------------------------------------------------------------

export interface ClusterPoint {
  features: number[];
  cluster: number;
}

/**
 * Generate `numClusters` Gaussian blobs in `dim` dimensions whose cluster
 * centers are nearly orthogonal — so a linear projection (PCA) onto 2D will
 * collide them, while a nonlinear method that respects local neighborhoods
 * can keep them apart.
 */
export function generateClusters(
  numClusters: number,
  pointsPerCluster: number,
  dim: number,
  spread = 0.6,
  seed = 11
): ClusterPoint[] {
  const rng = makeRng(seed);
  // One axis-aligned center per cluster, with a little offset for variety.
  const centers: number[][] = [];
  for (let c = 0; c < numClusters; c++) {
    const center = new Array(dim).fill(0);
    center[c % dim] = 4;
    if (c >= dim) center[(c + 1) % dim] = -3; // recycle dimensions if more clusters than dims
    centers.push(center);
  }

  const out: ClusterPoint[] = [];
  for (let c = 0; c < numClusters; c++) {
    for (let i = 0; i < pointsPerCluster; i++) {
      const features = new Array(dim).fill(0);
      for (let j = 0; j < dim; j++) features[j] = centers[c][j] + spread * gaussian(rng);
      out.push({ features, cluster: c });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Simplified neighborhood embedding — a tiny "t-SNE-flavored" optimizer.
//
// We use an attract/repel energy on a kNN graph: pairs that are nearest
// neighbors in the high-dimensional space attract; all others repel with a
// soft Cauchy/Student kernel. One step = one full sweep of gradients.
// ---------------------------------------------------------------------------

export interface EmbeddingState {
  /** Current 2D coordinates, [n][2]. */
  Y: number[][];
  /** Symmetric kNN adjacency: neighbors[i] is a list of indices. */
  neighbors: number[][];
}

export function buildKnnGraph(
  data: number[][],
  k: number
): number[][] {
  const n = data.length;
  const neighbors: number[][] = [];
  for (let i = 0; i < n; i++) {
    const dists: { j: number; d: number }[] = [];
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      dists.push({ j, d: squaredDistance(data[i], data[j]) });
    }
    dists.sort((a, b) => a.d - b.d);
    neighbors.push(dists.slice(0, k).map((x) => x.j));
  }
  return neighbors;
}

/**
 * Initialize an embedding by random small Gaussians.
 */
export function initEmbedding(n: number, seed = 3): number[][] {
  const rng = makeRng(seed);
  const Y: number[][] = [];
  for (let i = 0; i < n; i++) Y.push([0.01 * gaussian(rng), 0.01 * gaussian(rng)]);
  return Y;
}

interface NeighborEmbedParams {
  /** Step size for the Y update. */
  learningRate: number;
  /** Strength of the repulsion term. */
  repulsion: number;
  /** Sub-sample size for the repulsion sum (negative samples). */
  negativeSamples: number;
}

/**
 * One sweep of attract/repel on the embedding.
 *
 * Attractive force on (i, j) where j is a kNN of i:
 *   d²/dY_i ‖Y_i − Y_j‖² → grad pulls Y_i toward Y_j.
 *
 * Repulsive force uses a Student-t kernel q ∝ 1/(1 + ‖Y_i − Y_j‖²) to push
 * far-apart points further apart only weakly. We sample a few random j per i
 * to keep per-step cost O(n · (k + s)).
 */
export function neighborEmbedStep(
  state: EmbeddingState,
  params: NeighborEmbedParams
): EmbeddingState {
  const Y = state.Y.map((p) => p.slice());
  const n = Y.length;
  const grad = Array.from({ length: n }, () => [0, 0]);

  for (let i = 0; i < n; i++) {
    const yi = Y[i];

    // Attractive: pull toward each kNN
    for (const j of state.neighbors[i]) {
      const dx = yi[0] - Y[j][0];
      const dy = yi[1] - Y[j][1];
      grad[i][0] += dx;
      grad[i][1] += dy;
    }

    // Repulsive: random negative samples
    for (let s = 0; s < params.negativeSamples; s++) {
      const j = Math.floor(Math.random() * n);
      if (j === i) continue;
      const dx = yi[0] - Y[j][0];
      const dy = yi[1] - Y[j][1];
      const d2 = dx * dx + dy * dy + 1e-3;
      const w = -params.repulsion / (1 + d2);
      grad[i][0] += w * dx;
      grad[i][1] += w * dy;
    }
  }

  for (let i = 0; i < n; i++) {
    Y[i][0] -= params.learningRate * grad[i][0];
    Y[i][1] -= params.learningRate * grad[i][1];
  }
  return { Y, neighbors: state.neighbors };
}

/** Center and rescale Y so it fills a unit box, for stable display. */
export function normalizeEmbedding(Y: number[][]): number[][] {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of Y) {
    if (p[0] < minX) minX = p[0];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const scale = Math.max(maxX - minX, maxY - minY, 1e-6) / 2;
  return Y.map((p) => [(p[0] - cx) / scale, (p[1] - cy) / scale]);
}

// ---------------------------------------------------------------------------
// Toy 1D autoencoder for the AutoencoderLatentSpace demo.
//
// We model a curve in 3D: (t, sin(2t), cos(2t)/2). The "trained" autoencoder
// has hard-coded encoder + decoder weights that exactly recover the curve.
// (We don't need a training loop for the visualization to make the point.)
// ---------------------------------------------------------------------------

interface ToyManifold {
  /** True latent coordinate from ambient point — used to color the cloud. */
  encode: (p: Vec3) => number;
  /** Decoded point on the manifold from a latent coordinate z. */
  decode: (z: number) => Vec3;
  /** A finite latent range to slide over. */
  zMin: number;
  zMax: number;
}

/** A curved 1D manifold embedded in 3D — our "training distribution". */
export const TOY_CURVE: ToyManifold = {
  encode: (p) => p[0],
  decode: (z) => [z, Math.sin(2 * z) * 1.6, Math.cos(2 * z) * 0.8],
  zMin: -2.6,
  zMax: 2.6,
};

/**
 * Sample noisy training points around the toy manifold for visualization.
 */
export function sampleToyManifold(n = 220, noise = 0.18, seed = 5): {
  points: Vec3[];
  latents: number[];
}{
  const rng = makeRng(seed);
  const points: Vec3[] = [];
  const latents: number[] = [];
  for (let i = 0; i < n; i++) {
    const z = TOY_CURVE.zMin + (TOY_CURVE.zMax - TOY_CURVE.zMin) * rng();
    const p = TOY_CURVE.decode(z);
    points.push([
      p[0] + noise * gaussian(rng),
      p[1] + noise * gaussian(rng),
      p[2] + noise * gaussian(rng),
    ]);
    latents.push(z);
  }
  return { points, latents };
}

/**
 * For a query ambient point, return the closest point on the decoded curve.
 * Used in the autoencoder demo to show "the encoder snaps the input back to
 * the learned manifold." Brute-force, fine for ~200 samples.
 */
export function projectOntoCurve(
  query: Vec3,
  manifold: ToyManifold,
  samples = 200
): { projection: Vec3; z: number } {
  let best = { projection: manifold.decode(manifold.zMin), z: manifold.zMin };
  let bestD = Infinity;
  for (let i = 0; i <= samples; i++) {
    const z = manifold.zMin + ((manifold.zMax - manifold.zMin) * i) / samples;
    const p = manifold.decode(z);
    const d2 =
      (p[0] - query[0]) ** 2 + (p[1] - query[1]) ** 2 + (p[2] - query[2]) ** 2;
    if (d2 < bestD) {
      bestD = d2;
      best = { projection: p, z };
    }
  }
  return best;
}

/** A small palette for cluster coloring in the comparison demo. */
export const CLUSTER_COLORS = [
  '#34d399', // emerald
  '#22d3ee', // cyan
  '#a78bfa', // violet
  '#f472b6', // pink
  '#fbbf24', // amber
  '#fb7185', // rose
  '#60a5fa', // blue
  '#facc15', // yellow
];

/** Color along the Swiss roll spiral (t fraction in [0,1]) → CSS color. */
export function spectrumColor(t: number): string {
  const h = 200 + 160 * t; // teal → magenta
  return `hsl(${h}, 80%, 60%)`;
}
