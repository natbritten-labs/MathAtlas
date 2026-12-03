/**
 * Convolution and pooling primitives for the Convolutions & Equivariance lesson.
 *
 * Conventions:
 *   - 1D and 2D convolutions use 'valid' mode: no padding, output is smaller.
 *   - Cross-correlation form (no kernel flip), which is what every deep-learning
 *     library calls "convolution" in practice. It still satisfies translation
 *     equivariance, which is the point of the lesson.
 *   - 2D images are stored as Float32Array in row-major order (idx = y * width + x).
 */

export type Kernel1D = number[];
export interface Kernel2D {
  /** Square odd-sized matrix of weights, row-major */
  values: number[];
  /** Side length (e.g. 3 for a 3x3 kernel) */
  size: number;
  /** Optional display name */
  name?: string;
}

/**
 * 1D 'valid' convolution (cross-correlation): output[i] = Σ_k input[i+k] * kernel[k].
 * Output length is input.length - kernel.length + 1.
 */
export function conv1dValid(input: number[], kernel: Kernel1D): number[] {
  const n = input.length;
  const k = kernel.length;
  const m = n - k + 1;
  if (m <= 0) return [];
  const out = new Array(m).fill(0);
  for (let i = 0; i < m; i++) {
    let sum = 0;
    for (let j = 0; j < k; j++) {
      sum += input[i + j] * kernel[j];
    }
    out[i] = sum;
  }
  return out;
}

/**
 * Compute the dot product of the kernel with input at a given position.
 * Used for animating the sliding window.
 */
export function conv1dAt(input: number[], kernel: Kernel1D, pos: number): number {
  let sum = 0;
  for (let j = 0; j < kernel.length; j++) {
    const idx = pos + j;
    if (idx < 0 || idx >= input.length) continue;
    sum += input[idx] * kernel[j];
  }
  return sum;
}

/**
 * 2D 'valid' convolution (cross-correlation):
 *   output[y, x] = Σ_{ky,kx} input[y+ky, x+kx] * kernel[ky, kx].
 * Returns a Float32Array of size (height - k + 1) * (width - k + 1).
 */
export function conv2dValid(
  input: Float32Array,
  width: number,
  height: number,
  kernel: Kernel2D
): { data: Float32Array; width: number; height: number } {
  const k = kernel.size;
  const ow = width - k + 1;
  const oh = height - k + 1;
  if (ow <= 0 || oh <= 0) {
    return { data: new Float32Array(0), width: 0, height: 0 };
  }
  const out = new Float32Array(ow * oh);
  const kv = kernel.values;
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      let sum = 0;
      for (let ky = 0; ky < k; ky++) {
        for (let kx = 0; kx < k; kx++) {
          sum += input[(y + ky) * width + (x + kx)] * kv[ky * k + kx];
        }
      }
      out[y * ow + x] = sum;
    }
  }
  return { data: out, width: ow, height: oh };
}

/**
 * Translate an image by (dx, dy). Pixels falling outside become zero.
 * Used to demonstrate equivariance: T(f) ∗ g === T(f ∗ g).
 */
export function translate2d(
  input: Float32Array,
  width: number,
  height: number,
  dx: number,
  dy: number
): Float32Array {
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = x - dx;
      const sy = y - dy;
      if (sx < 0 || sx >= width || sy < 0 || sy >= height) continue;
      out[y * width + x] = input[sy * width + sx];
    }
  }
  return out;
}

export type PoolMode = 'max' | 'avg';

/**
 * 2D pooling with given pool size and stride. Reduces a feature map by taking
 * the max (or mean) over each pool window. This is what gives CNNs a controlled
 * amount of *translation invariance*: small input shifts often leave the
 * pooled output unchanged.
 */
export function pool2d(
  input: Float32Array,
  width: number,
  height: number,
  poolSize: number,
  stride: number,
  mode: PoolMode
): { data: Float32Array; width: number; height: number } {
  const ow = Math.floor((width - poolSize) / stride) + 1;
  const oh = Math.floor((height - poolSize) / stride) + 1;
  if (ow <= 0 || oh <= 0) {
    return { data: new Float32Array(0), width: 0, height: 0 };
  }
  const out = new Float32Array(ow * oh);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      const y0 = y * stride;
      const x0 = x * stride;
      let acc = mode === 'max' ? -Infinity : 0;
      let count = 0;
      for (let py = 0; py < poolSize; py++) {
        for (let px = 0; px < poolSize; px++) {
          const v = input[(y0 + py) * width + (x0 + px)];
          if (mode === 'max') {
            if (v > acc) acc = v;
          } else {
            acc += v;
          }
          count++;
        }
      }
      out[y * ow + x] = mode === 'max' ? acc : acc / count;
    }
  }
  return { data: out, width: ow, height: oh };
}

/* ------------------------------ Standard kernels ----------------------------- */

export const KERNELS_1D: { key: string; label: string; values: Kernel1D }[] = [
  { key: 'derivative', label: 'Derivative [-1, 0, 1]', values: [-1, 0, 1] },
  { key: 'blur', label: 'Blur [1, 2, 1] / 4', values: [0.25, 0.5, 0.25] },
  { key: 'sharpen', label: 'Sharpen [-1, 3, -1]', values: [-1, 3, -1] },
  { key: 'edge', label: 'Edge [1, -2, 1]', values: [1, -2, 1] },
];

export const KERNELS_2D: { key: string; label: string; kernel: Kernel2D }[] = [
  {
    key: 'identity',
    label: 'Identity',
    kernel: {
      name: 'identity',
      size: 3,
      values: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    },
  },
  {
    key: 'edge-h',
    label: 'Horizontal edge (Sobel)',
    kernel: {
      name: 'sobel-x',
      size: 3,
      values: [-1, 0, 1, -2, 0, 2, -1, 0, 1],
    },
  },
  {
    key: 'edge-v',
    label: 'Vertical edge (Sobel)',
    kernel: {
      name: 'sobel-y',
      size: 3,
      values: [-1, -2, -1, 0, 0, 0, 1, 2, 1],
    },
  },
  {
    key: 'blur',
    label: 'Box blur',
    kernel: {
      name: 'box-blur',
      size: 3,
      values: new Array(9).fill(1 / 9),
    },
  },
  {
    key: 'sharpen',
    label: 'Sharpen',
    kernel: {
      name: 'sharpen',
      size: 3,
      values: [0, -1, 0, -1, 5, -1, 0, -1, 0],
    },
  },
  {
    key: 'laplacian',
    label: 'Laplacian',
    kernel: {
      name: 'laplacian',
      size: 3,
      values: [0, 1, 0, 1, -4, 1, 0, 1, 0],
    },
  },
];

/* -------------------------- Procedural test images -------------------------- */

/**
 * Build a small grayscale test image: a soft circle on low-frequency noise.
 * Values are in [0, 1].
 */
export function makeTestImage(width: number, height: number, seed = 42): Float32Array {
  const data = new Float32Array(width * height);
  // Simple LCG so we can have reproducible noise without a dependency.
  let s = seed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(width, height) * 0.28;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      // soft disk: 1 inside r-2, 0 outside r+2, smooth in between
      const disk = Math.max(0, Math.min(1, (r - dist) / 2 + 0.5));
      const noise = 0.18 * (rand() - 0.5);
      data[y * width + x] = Math.max(0, Math.min(1, disk * 0.85 + 0.1 + noise));
    }
  }
  return data;
}

/**
 * Build an asymmetric test image (an "L" shape with a dot) — used in the
 * equivariance demo so a translation is visually obvious.
 */
export function makeAsymmetricImage(width: number, height: number): Float32Array {
  const data = new Float32Array(width * height);
  // background mid-gray
  for (let i = 0; i < data.length; i++) data[i] = 0.15;

  const drawRect = (x0: number, y0: number, w: number, h: number, v: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        data[y * width + x] = v;
      }
    }
  };
  // L-shape: vertical bar + horizontal foot, near center-left
  const cx = Math.floor(width * 0.35);
  const cy = Math.floor(height * 0.3);
  drawRect(cx, cy, 4, 14, 0.95);
  drawRect(cx, cy + 10, 12, 4, 0.95);
  // Small dot for asymmetry
  drawRect(cx + 16, cy + 2, 3, 3, 0.7);
  return data;
}

/**
 * Build an 8x8 feature map for the pooling demo: a high "activation" blob in
 * one corner, decaying outward, plus a smaller secondary blob.
 */
export function makeFeatureMap(width: number, height: number): Float32Array {
  const data = new Float32Array(width * height);
  const blob = (cx: number, cy: number, amp: number, sigma: number) => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x - cx;
        const dy = y - cy;
        data[y * width + x] += amp * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
      }
    }
  };
  blob(width * 0.3, height * 0.35, 1.0, 1.6);
  blob(width * 0.7, height * 0.7, 0.55, 1.2);
  return data;
}

/**
 * Min/max of a Float32Array, used for normalizing for display.
 */
export function arrayRange(arr: Float32Array): { min: number; max: number } {
  if (arr.length === 0) return { min: 0, max: 1 };
  let min = arr[0];
  let max = arr[0];
  for (let i = 1; i < arr.length; i++) {
    const v = arr[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return { min, max };
}
