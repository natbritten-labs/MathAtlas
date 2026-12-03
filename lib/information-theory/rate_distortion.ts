/**
 * Rate-distortion theory utilities.
 *
 * The rate-distortion function R(D) gives the minimum bits per symbol needed
 * to reconstruct a source within average distortion D. For a Gaussian source
 * N(0, σ²) with squared-error distortion the closed-form answer is
 *
 *   R(D) = (1/2) log₂(σ²/D)   for  0 < D ≤ σ²
 *   R(D) = 0                  for  D > σ²
 *
 * which we use directly. For general sources we approximate R(D) by vector
 * quantization (Lloyd / k-means iterations on samples) and by a transform-coder
 * style demo built on a tiny 8×8 DCT.
 */
type Vec2 = readonly [number, number];

/** Closed-form rate-distortion function for a one-dimensional Gaussian source.
 *  Variance σ² > 0; distortion D ≥ 0. Returns bits per sample. */
export function gaussianRateDistortion(distortion: number, variance: number): number {
  if (variance <= 0) return 0;
  if (distortion <= 0) return Infinity;
  if (distortion >= variance) return 0;
  return 0.5 * Math.log2(variance / distortion);
}

/** Inverse of the Gaussian R(D) curve: given a target rate R (bits/sample) and
 *  source variance σ², returns the achievable distortion D = σ² · 2^(-2R). */
export function gaussianDistortionFromRate(rate: number, variance: number): number {
  if (variance <= 0) return 0;
  if (rate <= 0) return variance;
  return variance * Math.pow(2, -2 * rate);
}

// --------------------------------------------------------------------------
// 2D point clouds — toy sources for the vector-quantization demo
// --------------------------------------------------------------------------

/** Mulberry32 PRNG. Lets the demos stay deterministic across renders. */
function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller standard normal sample using a uniform RNG. */
function gaussSample(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export type SourceShape = 'gaussian' | 'ring' | 'blobs';

/** Sample a 2D point cloud. Coordinates are in roughly the unit box for the
 *  Voronoi demo; scaled at draw time. */
export function sampleSource(
  shape: SourceShape,
  n: number,
  seed = 1
): Vec2[] {
  const rng = seededRng(seed);
  const out: Vec2[] = [];
  if (shape === 'gaussian') {
    for (let i = 0; i < n; i++) {
      out.push([gaussSample(rng) * 0.22, gaussSample(rng) * 0.22]);
    }
  } else if (shape === 'ring') {
    for (let i = 0; i < n; i++) {
      const theta = 2 * Math.PI * rng();
      const r = 0.45 + gaussSample(rng) * 0.04;
      out.push([Math.cos(theta) * r, Math.sin(theta) * r]);
    }
  } else {
    // 4 blobs at corners of a square
    const centers: Vec2[] = [
      [-0.32, -0.32],
      [0.32, -0.32],
      [-0.32, 0.32],
      [0.32, 0.32],
    ];
    for (let i = 0; i < n; i++) {
      const c = centers[Math.floor(rng() * centers.length)];
      out.push([c[0] + gaussSample(rng) * 0.07, c[1] + gaussSample(rng) * 0.07]);
    }
  }
  return out;
}

// --------------------------------------------------------------------------
// k-means / Lloyd iterations
// --------------------------------------------------------------------------

function dist2(a: Vec2, b: Vec2): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return dx * dx + dy * dy;
}

/** Pick k initial centers using a k-means++ -lite seeding. */
function seedCenters(samples: Vec2[], k: number, seed = 1): Vec2[] {
  if (samples.length === 0 || k <= 0) return [];
  const rng = seededRng(seed);
  const centers: Vec2[] = [];
  centers.push(samples[Math.floor(rng() * samples.length)]);
  while (centers.length < k) {
    const d2 = samples.map((s) => {
      let best = Infinity;
      for (const c of centers) best = Math.min(best, dist2(s, c));
      return best;
    });
    const total = d2.reduce((a, b) => a + b, 0);
    if (total === 0) {
      centers.push(samples[Math.floor(rng() * samples.length)]);
      continue;
    }
    let pick = rng() * total;
    let idx = 0;
    for (; idx < d2.length; idx++) {
      pick -= d2[idx];
      if (pick <= 0) break;
    }
    centers.push(samples[Math.min(idx, samples.length - 1)]);
  }
  return centers;
}

/** Assign each sample to its nearest center. Returns the index array. */
function assignToNearest(samples: Vec2[], centers: Vec2[]): number[] {
  const out = new Array<number>(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let best = 0;
    let bestD = Infinity;
    for (let j = 0; j < centers.length; j++) {
      const d = dist2(samples[i], centers[j]);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    out[i] = best;
  }
  return out;
}

/** One Lloyd update: recompute each center as the mean of its assigned samples.
 *  Empty cells are reseeded to a random sample. */
function lloydStep(
  samples: Vec2[],
  centers: Vec2[],
  assignments: number[],
  seed = 1
): Vec2[] {
  const k = centers.length;
  const sums: [number, number][] = Array.from({ length: k }, () => [0, 0]);
  const counts = new Array(k).fill(0);
  for (let i = 0; i < samples.length; i++) {
    const a = assignments[i];
    sums[a][0] += samples[i][0];
    sums[a][1] += samples[i][1];
    counts[a]++;
  }
  const rng = seededRng(seed);
  const next: Vec2[] = [];
  for (let j = 0; j < k; j++) {
    if (counts[j] === 0) {
      next.push(samples[Math.floor(rng() * samples.length)]);
    } else {
      next.push([sums[j][0] / counts[j], sums[j][1] / counts[j]]);
    }
  }
  return next;
}

/** Run a fixed number of Lloyd iterations from a k-means++ seeding. */
export function runLloyd(
  samples: Vec2[],
  k: number,
  iterations = 12,
  seed = 1
): { centers: Vec2[]; assignments: number[] } {
  let centers = seedCenters(samples, k, seed);
  let assignments = assignToNearest(samples, centers);
  for (let it = 0; it < iterations; it++) {
    centers = lloydStep(samples, centers, assignments, seed + it + 1);
    assignments = assignToNearest(samples, centers);
  }
  return { centers, assignments };
}

/** Mean-squared distortion of a quantizer: average squared distance from each
 *  sample to its nearest center. */
export function meanDistortion(
  samples: Vec2[],
  centers: Vec2[],
  assignments?: number[]
): number {
  if (samples.length === 0 || centers.length === 0) return 0;
  const a = assignments ?? assignToNearest(samples, centers);
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    total += dist2(samples[i], centers[a[i]]);
  }
  return total / samples.length;
}

/** Bits per sample for an index code with k codewords. */
export function quantizerRate(k: number): number {
  return Math.log2(Math.max(1, k));
}

// --------------------------------------------------------------------------
// 8×8 DCT — the heart of JPEG-style transform coding
// --------------------------------------------------------------------------

const DCT_N = 8;

/** Cosine basis matrix C[k][n] for the type-II DCT of length N. */
function buildDctMatrix(N: number): number[][] {
  const M: number[][] = [];
  for (let k = 0; k < N; k++) {
    const row: number[] = [];
    const alpha = k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
    for (let n = 0; n < N; n++) {
      row.push(alpha * Math.cos((Math.PI * (2 * n + 1) * k) / (2 * N)));
    }
    M.push(row);
  }
  return M;
}

const DCT8 = buildDctMatrix(DCT_N);

/** 2D type-II DCT of an 8×8 block (in row-major order, length 64). */
function dct8x8(block: number[]): number[] {
  // Apply 1D DCT along rows, then columns: Y = C · X · C^T
  const tmp = new Array(64).fill(0);
  // tmp = X · C^T  (i.e. tmp[i][k] = Σ_n X[i][n] · C[k][n])
  for (let i = 0; i < DCT_N; i++) {
    for (let k = 0; k < DCT_N; k++) {
      let s = 0;
      for (let n = 0; n < DCT_N; n++) s += block[i * DCT_N + n] * DCT8[k][n];
      tmp[i * DCT_N + k] = s;
    }
  }
  const out = new Array(64).fill(0);
  // out = C · tmp  (i.e. out[u][v] = Σ_i C[u][i] · tmp[i][v])
  for (let u = 0; u < DCT_N; u++) {
    for (let v = 0; v < DCT_N; v++) {
      let s = 0;
      for (let i = 0; i < DCT_N; i++) s += DCT8[u][i] * tmp[i * DCT_N + v];
      out[u * DCT_N + v] = s;
    }
  }
  return out;
}

/** Inverse 2D DCT (transpose pair of the forward). */
function idct8x8(block: number[]): number[] {
  const tmp = new Array(64).fill(0);
  // tmp = C^T · X
  for (let i = 0; i < DCT_N; i++) {
    for (let v = 0; v < DCT_N; v++) {
      let s = 0;
      for (let u = 0; u < DCT_N; u++) s += DCT8[u][i] * block[u * DCT_N + v];
      tmp[i * DCT_N + v] = s;
    }
  }
  const out = new Array(64).fill(0);
  // out = tmp · C
  for (let i = 0; i < DCT_N; i++) {
    for (let n = 0; n < DCT_N; n++) {
      let s = 0;
      for (let v = 0; v < DCT_N; v++) s += tmp[i * DCT_N + v] * DCT8[v][n];
      out[i * DCT_N + n] = s;
    }
  }
  return out;
}

/** Keep only the lowest-frequency `keep` coefficients (by diagonal order),
 *  zeroing out the rest. Returns a new length-64 array. */
function keepLowFrequencies(coeffs: number[], keep: number): number[] {
  const out = new Array(64).fill(0);
  const order: number[] = [];
  for (let d = 0; d <= 14; d++) {
    for (let u = 0; u <= d; u++) {
      const v = d - u;
      if (u < DCT_N && v < DCT_N) order.push(u * DCT_N + v);
    }
  }
  const k = Math.max(0, Math.min(64, Math.floor(keep)));
  for (let i = 0; i < k; i++) out[order[i]] = coeffs[order[i]];
  return out;
}

/** Apply forward DCT, drop coefficients, inverse DCT, on every 8×8 block of
 *  an image. `image` is row-major length width*height with values in [0, 255].
 *  Returns the reconstructed image plus per-pixel squared-error distortion. */
export function transformCodeImage(
  image: number[],
  width: number,
  height: number,
  coefficientsKept: number
): { reconstructed: number[]; distortion: number } {
  const recon = new Array(width * height).fill(0);
  for (let by = 0; by < height; by += DCT_N) {
    for (let bx = 0; bx < width; bx += DCT_N) {
      // Extract block
      const block = new Array(64).fill(0);
      for (let i = 0; i < DCT_N; i++) {
        for (let j = 0; j < DCT_N; j++) {
          block[i * DCT_N + j] = image[(by + i) * width + (bx + j)];
        }
      }
      const c = dct8x8(block);
      const cKept = keepLowFrequencies(c, coefficientsKept);
      const back = idct8x8(cKept);
      for (let i = 0; i < DCT_N; i++) {
        for (let j = 0; j < DCT_N; j++) {
          recon[(by + i) * width + (bx + j)] = back[i * DCT_N + j];
        }
      }
    }
  }
  let mse = 0;
  for (let i = 0; i < image.length; i++) {
    const d = image[i] - recon[i];
    mse += d * d;
  }
  mse /= image.length;
  return { reconstructed: recon, distortion: mse };
}

/** Build a small grayscale image: a smooth gradient with a bright disk in the
 *  middle and a sprinkle of high-frequency noise. Values in [0, 255]. */
export function syntheticImage(width: number, height: number, seed = 1): number[] {
  const out = new Array(width * height);
  const rng = seededRng(seed);
  const cx = width / 2;
  const cy = height / 2;
  const r0 = Math.min(width, height) * 0.28;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Smooth gradient base
      let v = 60 + 100 * (x / width) + 50 * (y / height) * 0.5;
      // Bright disk
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy);
      if (r < r0) v += 80 * (1 - r / r0);
      // Diagonal stripes (medium-frequency texture)
      v += 18 * Math.cos(((x + y) * Math.PI) / 6);
      // Sprinkle of noise
      v += (rng() - 0.5) * 14;
      out[y * width + x] = Math.max(0, Math.min(255, v));
    }
  }
  return out;
}

/** Bits per pixel for keeping `kept` of 64 coefficients per block, assuming
 *  each kept coefficient costs ~8 bits. A toy estimate — real JPEG uses
 *  entropy coding — but it makes the rate-distortion trade-off concrete. */
export function transformBitsPerPixel(coefficientsKept: number): number {
  return (coefficientsKept * 8) / 64;
}
