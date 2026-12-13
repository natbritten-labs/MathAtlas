/**
 * The discrete cosine transform and a baseline-JPEG-style compressor for
 * grayscale images: 8×8 blocks, orthonormal 2D DCT-II, the standard
 * luminance quantisation table scaled by quality, and a size estimate that
 * follows how baseline JPEG entropy-codes each block.
 */

export const BLOCK = 8;

/** DCT-II basis C[u][x] = c(u) cos((2x + 1)uπ / 2N), orthonormal (c(0) = √(1/N), else √(2/N)). */
function basis(n: number): Float64Array {
  const c = new Float64Array(n * n);
  for (let u = 0; u < n; u++) {
    const scale = u === 0 ? Math.sqrt(1 / n) : Math.sqrt(2 / n);
    for (let x = 0; x < n; x++) c[u * n + x] = scale * Math.cos(((2 * x + 1) * u * Math.PI) / (2 * n));
  }
  return c;
}

const BASIS8 = basis(BLOCK);

/** Orthonormal 1D DCT-II of any length (O(N²); fine for the sizes used here). */
export function dct(x: ArrayLike<number>): Float64Array {
  const n = x.length;
  const c = n === BLOCK ? BASIS8 : basis(n);
  const out = new Float64Array(n);
  for (let u = 0; u < n; u++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += c[u * n + i] * x[i];
    out[u] = s;
  }
  return out;
}

/** Inverse of `dct` (the DCT-III), since the basis is orthonormal. */
export function idct(X: ArrayLike<number>): Float64Array {
  const n = X.length;
  const c = n === BLOCK ? BASIS8 : basis(n);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let u = 0; u < n; u++) s += c[u * n + i] * X[u];
    out[i] = s;
  }
  return out;
}

/** 2D DCT of one 8×8 block (row-major, 64 values). */
export function dct8x8(block: ArrayLike<number>): Float64Array {
  return separable(block, false);
}

/** Inverse 2D DCT of one 8×8 block. */
export function idct8x8(coeffs: ArrayLike<number>): Float64Array {
  return separable(coeffs, true);
}

function separable(input: ArrayLike<number>, inverse: boolean): Float64Array {
  const n = BLOCK;
  const tmp = new Float64Array(64);
  const out = new Float64Array(64);
  // rows
  for (let y = 0; y < n; y++) {
    for (let u = 0; u < n; u++) {
      let s = 0;
      for (let x = 0; x < n; x++) s += (inverse ? BASIS8[x * n + u] : BASIS8[u * n + x]) * input[y * n + x];
      tmp[y * n + u] = s;
    }
  }
  // columns
  for (let x = 0; x < n; x++) {
    for (let v = 0; v < n; v++) {
      let s = 0;
      for (let y = 0; y < n; y++) s += (inverse ? BASIS8[y * n + v] : BASIS8[v * n + y]) * tmp[y * n + x];
      out[v * n + x] = s;
    }
  }
  return out;
}

/** The example luminance quantisation table from the JPEG standard (Annex K), quality 50. */
export const LUMA_QUANT = Uint8Array.from([
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
]);

/** The table at a quality from 1 to 100, using the libjpeg (IJG) scaling rule. */
export function quantTable(quality: number): Uint16Array {
  const q = Math.min(100, Math.max(1, Math.round(quality)));
  const scale = q < 50 ? 5000 / q : 200 - 2 * q;
  return Uint16Array.from(LUMA_QUANT, (v) => Math.min(255, Math.max(1, Math.floor((v * scale + 50) / 100))));
}

/** Zig-zag scan order: ZIGZAG[i] is the row-major index of the i-th coefficient sent. */
export const ZIGZAG: Uint8Array = (() => {
  const order: number[] = [];
  for (let s = 0; s < 2 * BLOCK - 1; s++) {
    const cells: number[] = [];
    for (let y = 0; y < BLOCK; y++) {
      const x = s - y;
      if (x >= 0 && x < BLOCK) cells.push(y * BLOCK + x);
    }
    // even diagonals run bottom-left to top-right, odd ones the other way
    if (s % 2 === 0) cells.reverse();
    order.push(...cells);
  }
  return Uint8Array.from(order);
})();

/** Bits needed for a nonzero value's magnitude: the JPEG "size category". */
export function sizeCategory(v: number): number {
  const a = Math.abs(v);
  return a === 0 ? 0 : Math.floor(Math.log2(a)) + 1;
}

export interface JpegResult {
  width: number;
  height: number;
  /** Decoded pixels, 0–255. */
  pixels: Float64Array;
  /** Quantised coefficients, block by block (64 per block, row-major inside the block). */
  quantized: Int16Array;
  table: Uint16Array;
  nonzero: number;
  /** Estimated entropy-coded size in bits. */
  bits: number;
}

/**
 * Estimated bits for one block's quantised coefficients, following baseline
 * JPEG's scheme: the DC difference costs its size category plus a short
 * Huffman code; each nonzero AC coefficient costs a (run, size) Huffman code
 * plus its magnitude bits; runs of 16 zeros and the end-of-block marker cost
 * a code each. Huffman code lengths are approximated from typical tables.
 */
export function blockBits(q: ArrayLike<number>, previousDc: number): number {
  const dcSize = sizeCategory(q[0] - previousDc);
  let bits = dcSize + (dcSize <= 5 ? 3 : dcSize + 1);
  let run = 0;
  let lastNonzero = 0;
  for (let i = 1; i < 64; i++) if (q[ZIGZAG[i]] !== 0) lastNonzero = i;
  for (let i = 1; i <= lastNonzero; i++) {
    const v = q[ZIGZAG[i]];
    if (v === 0) {
      run++;
      if (run === 16) {
        bits += 11; // ZRL
        run = 0;
      }
      continue;
    }
    const s = sizeCategory(v);
    bits += s + Math.min(16, 2 + s + Math.ceil(run / 2));
    run = 0;
  }
  if (lastNonzero < 63) bits += 4; // EOB
  return bits;
}

/** Compress and decompress a grayscale image (0–255) whose sides are multiples of 8. */
export function jpegRoundTrip(pixels: ArrayLike<number>, width: number, height: number, quality: number): JpegResult {
  if (width % BLOCK || height % BLOCK) throw new Error('image sides must be multiples of 8');
  const table = quantTable(quality);
  const bx = width / BLOCK;
  const by = height / BLOCK;
  const quantized = new Int16Array(bx * by * 64);
  const out = new Float64Array(width * height);
  const block = new Float64Array(64);
  let nonzero = 0;
  let bits = 0;
  let previousDc = 0;
  for (let j = 0; j < by; j++) {
    for (let i = 0; i < bx; i++) {
      for (let y = 0; y < BLOCK; y++) {
        for (let x = 0; x < BLOCK; x++) block[y * BLOCK + x] = pixels[(j * BLOCK + y) * width + i * BLOCK + x] - 128;
      }
      const coeffs = dct8x8(block);
      const base = (j * bx + i) * 64;
      const deq = new Float64Array(64);
      for (let k = 0; k < 64; k++) {
        const v = Math.round(coeffs[k] / table[k]);
        quantized[base + k] = v;
        if (v !== 0) nonzero++;
        deq[k] = v * table[k];
      }
      bits += blockBits(quantized.subarray(base, base + 64), previousDc);
      previousDc = quantized[base];
      const rec = idct8x8(deq);
      for (let y = 0; y < BLOCK; y++) {
        for (let x = 0; x < BLOCK; x++) {
          out[(j * BLOCK + y) * width + i * BLOCK + x] = Math.min(255, Math.max(0, rec[y * BLOCK + x] + 128));
        }
      }
    }
  }
  return { width, height, pixels: out, quantized, table, nonzero, bits };
}

/** Peak signal-to-noise ratio in dB between two 0–255 images. */
export function psnr(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let se = 0;
  for (let i = 0; i < a.length; i++) se += (a[i] - b[i]) ** 2;
  const mse = se / a.length;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}

/**
 * The 8×8 basis image for coefficient (u, v): horizontal frequency u, vertical frequency v,
 * row-major. Every 8×8 block is a weighted sum of these 64 patterns.
 */
export function dctBasisImage(u: number, v: number): Float64Array {
  const out = new Float64Array(64);
  for (let y = 0; y < BLOCK; y++) for (let x = 0; x < BLOCK; x++) out[y * BLOCK + x] = BASIS8[v * BLOCK + y] * BASIS8[u * BLOCK + x];
  return out;
}

/** Estimated compressed size in bytes: the entropy-coded bits, plus about 600 bytes of headers and tables. */
export function estimatedBytes(result: JpegResult): number {
  return Math.ceil(result.bits / 8) + JPEG_OVERHEAD_BYTES;
}

/**
 * A baseline JPEG file also carries markers, one quantisation table (69 bytes) and the four
 * standard Huffman tables (about 420 bytes); rounded up for the frame and scan headers.
 */
export const JPEG_OVERHEAD_BYTES = 600;
