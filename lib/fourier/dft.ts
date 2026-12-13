/**
 * The discrete Fourier transform written out the slow way, and the fast way taken apart.
 *
 * Convention (as in fft.ts): X[k] = Σₙ x[n] ω^(kn) with ω = e^(−2πi/N). The DFT matrix W has
 * entries W[k][n] = ω^(kn); it satisfies W·Wᴴ = N·I (Wᴴ the conjugate transpose), so its
 * inverse is Wᴴ divided by N.
 *
 * `butterflyStages` runs the iterative radix-2 Cooley–Tukey algorithm one stage at a time and
 * records every butterfly, so a demo can draw the diagram and the numbers flowing through it.
 * `dftRows` computes a slice of rows of the naive transform, so a timing race can be cut into
 * small pieces and the page stays responsive.
 */

import type { Complex } from './types';
import { fftInPlace, isPowerOfTwo } from './fft';

/** The angle of W[k][n] = e^(−2πi·kn/N), reduced to (−π, π]. */
export function dftAngle(n: number, k: number, j: number): number {
  const r = ((k * j) % n) / n; // using kn mod N keeps the angle exact for large products
  const a = -2 * Math.PI * r;
  return a <= -Math.PI ? a + 2 * Math.PI : a;
}

/** The N × N DFT matrix as complex entries. */
export function dftMatrix(n: number): Complex[][] {
  const out: Complex[][] = [];
  for (let k = 0; k < n; k++) {
    const row: Complex[] = [];
    for (let j = 0; j < n; j++) {
      const a = dftAngle(n, k, j);
      row.push({ re: Math.cos(a), im: Math.sin(a) });
    }
    out.push(row);
  }
  return out;
}

/** Largest entry of W·Wᴴ − N·I in modulus: zero up to rounding, because the rows are orthogonal. */
export function unitarityDefect(n: number): number {
  const w = dftMatrix(n);
  let worst = 0;
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) {
      let re = 0;
      let im = 0;
      for (let j = 0; j < n; j++) {
        // w[a][j] · conj(w[b][j])
        re += w[a][j].re * w[b][j].re + w[a][j].im * w[b][j].im;
        im += w[a][j].im * w[b][j].re - w[a][j].re * w[b][j].im;
      }
      worst = Math.max(worst, Math.hypot(re - (a === b ? n : 0), im));
    }
  }
  return worst;
}

/** The terms x[n]·ω^(kn) of row k, the arrows whose sum is X[k]. */
export function rowTerms(x: readonly Complex[], k: number): Complex[] {
  const n = x.length;
  return x.map((v, j) => {
    const a = dftAngle(n, k, j);
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { re: v.re * c - v.im * s, im: v.re * s + v.im * c };
  });
}

/**
 * Rows k0 ≤ k < k1 of the naive DFT, written into outRe/outIm. O(N) work per row, O(N²) in all.
 * Uses a cosine/sine table of length N so the race measures arithmetic, not Math.cos.
 */
function dftRows(
  re: ArrayLike<number>,
  im: ArrayLike<number>,
  outRe: Float64Array,
  outIm: Float64Array,
  k0: number,
  k1: number,
  table?: { cos: Float64Array; sin: Float64Array },
): void {
  const n = re.length;
  const t = table ?? twiddleTable(n);
  for (let k = Math.max(0, k0); k < Math.min(n, k1); k++) {
    let sr = 0;
    let si = 0;
    let idx = 0;
    for (let j = 0; j < n; j++) {
      const c = t.cos[idx];
      const s = t.sin[idx];
      sr += re[j] * c + im[j] * s;
      si += im[j] * c - re[j] * s;
      idx += k;
      if (idx >= n) idx -= n;
    }
    outRe[k] = sr;
    outIm[k] = si;
  }
}

/** cos and sin of 2πm/N for m = 0 … N − 1. */
function twiddleTable(n: number): { cos: Float64Array; sin: Float64Array } {
  const cos = new Float64Array(n);
  const sin = new Float64Array(n);
  for (let m = 0; m < n; m++) {
    cos[m] = Math.cos((2 * Math.PI * m) / n);
    sin[m] = Math.sin((2 * Math.PI * m) / n);
  }
  return { cos, sin };
}

/** The naive O(N²) DFT of a complex signal. Any length. */
export function dftNaive(re: ArrayLike<number>, im?: ArrayLike<number>): { re: Float64Array; im: Float64Array } {
  const n = re.length;
  const outRe = new Float64Array(n);
  const outIm = new Float64Array(n);
  dftRows(re, im ?? new Float64Array(n), outRe, outIm, 0, n);
  return { re: outRe, im: outIm };
}

/** i with its lowest `bits` bits reversed. */
export function bitReverse(i: number, bits: number): number {
  let r = 0;
  for (let b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1);
  return r;
}

/** One butterfly: a ← a + ωᵏb, b ← a − ωᵏb, with ω = e^(−2πi/size). */
interface Butterfly {
  top: number;
  bottom: number;
  /** The twiddle exponent k and the block size, so the twiddle is e^(−2πik/size). */
  k: number;
  size: number;
}

export interface FftStage {
  /** The values on the wires after this stage (stage 0: the input in bit-reversed order). */
  values: Complex[];
  /** The butterflies that produced them (empty for stage 0). */
  butterflies: Butterfly[];
  /** Complex multiplications by a twiddle so far (counting ω⁰ = 1 as free). */
  multiplications: number;
}

/**
 * The iterative radix-2 FFT, stage by stage: stage 0 is the input permuted into bit-reversed
 * order, and stage s (1 ≤ s ≤ log₂N) combines blocks of size 2ˢ. The last stage is the DFT.
 */
export function butterflyStages(x: readonly Complex[]): FftStage[] {
  const n = x.length;
  if (!isPowerOfTwo(n)) throw new Error(`length must be a power of two (got ${n})`);
  const bits = Math.round(Math.log2(n));
  let values = x.map((_, i) => ({ ...x[bitReverse(i, bits)] }));
  const stages: FftStage[] = [{ values: values.map((v) => ({ ...v })), butterflies: [], multiplications: 0 }];
  let mults = 0;
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const next = values.map((v) => ({ ...v }));
    const butterflies: Butterfly[] = [];
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const a = start + k;
        const b = a + half;
        const ang = (-2 * Math.PI * k) / size;
        const wr = Math.cos(ang);
        const wi = Math.sin(ang);
        const tr = values[b].re * wr - values[b].im * wi;
        const ti = values[b].re * wi + values[b].im * wr;
        next[a] = { re: values[a].re + tr, im: values[a].im + ti };
        next[b] = { re: values[a].re - tr, im: values[a].im - ti };
        butterflies.push({ top: a, bottom: b, k, size });
        if (k !== 0) mults++;
      }
    }
    values = next;
    stages.push({ values: values.map((v) => ({ ...v })), butterflies, multiplications: mults });
  }
  return stages;
}

/** Operation counts: complex multiply-adds for the naive DFT, butterflies for the FFT. */
export function operationCounts(n: number): { naive: number; butterflies: number; ratio: number } {
  const naive = n * n;
  const butterflies = n <= 1 ? 0 : (n / 2) * Math.log2(n);
  return { naive, butterflies, ratio: butterflies > 0 ? naive / butterflies : 1 };
}

/** Largest |a − b| over two complex sequences. */
export function maxComplexDifference(a: readonly Complex[], b: readonly Complex[]): number {
  let worst = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) worst = Math.max(worst, Math.hypot(a[i].re - b[i].re, a[i].im - b[i].im));
  return worst;
}

/* ---------- The timing race ---------- */

export interface RaceResult {
  n: number;
  /** Milliseconds per transform. */
  naiveMs: number;
  fftMs: number;
  /** Largest difference between the two answers, relative to the largest coefficient. */
  agreement: number;
}

/**
 * A timing race cut into slices. Each call to `step(budgetMs)` does at most about that much work
 * and returns; the caller schedules the next call (setTimeout), so the page never freezes. The
 * naive transform of one size is itself split into blocks of rows. The FFT of each size is
 * repeated until it has run for a measurable time.
 */
export function createRace(sizes: readonly number[], now: () => number, seed = 1) {
  const results: RaceResult[] = [];
  let index = 0;
  let row = 0;
  let naiveElapsed = 0;
  let warmedUp = false;
  let current: {
    n: number;
    re: Float64Array;
    im: Float64Array;
    outRe: Float64Array;
    outIm: Float64Array;
    table: { cos: Float64Array; sin: Float64Array };
  } | null = null;

  const setup = (n: number) => {
    // A fixed pseudo-random input (a linear congruential sequence), the same on every run.
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    let s = (seed * 2654435761) >>> 0;
    for (let i = 0; i < n; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      re[i] = s / 4294967296 - 0.5;
    }
    return { n, re, im, outRe: new Float64Array(n), outIm: new Float64Array(n), table: twiddleTable(n) };
  };

  const finishSize = () => {
    const c = current!;
    // Time the FFT: one untimed run first (it builds the twiddle and bit-reversal tables and lets
    // the JIT compile), then repeat until at least 4 ms have passed (or 4096 repetitions).
    const fr = new Float64Array(c.n);
    const fi = new Float64Array(c.n);
    fr.set(c.re);
    fi.set(c.im);
    fftInPlace(fr, fi);
    let reps = 0;
    const t0 = now();
    let elapsed = 0;
    do {
      fr.set(c.re);
      fi.set(c.im);
      fftInPlace(fr, fi);
      reps++;
      elapsed = now() - t0;
    } while (elapsed < 4 && reps < 4096);
    let worst = 0;
    let scale = 1e-300;
    for (let k = 0; k < c.n; k++) {
      worst = Math.max(worst, Math.hypot(fr[k] - c.outRe[k], fi[k] - c.outIm[k]));
      scale = Math.max(scale, Math.hypot(fr[k], fi[k]));
    }
    results.push({ n: c.n, naiveMs: naiveElapsed, fftMs: elapsed / reps, agreement: worst / scale });
    current = null;
    index++;
    row = 0;
    naiveElapsed = 0;
  };

  return {
    results,
    /** True once every size has been timed. */
    get done() {
      return index >= sizes.length;
    },
    /** The size being timed now, and how far through its naive transform the race is (0–1). */
    progress(): { n: number | null; fraction: number } {
      if (index >= sizes.length) return { n: null, fraction: 1 };
      return { n: sizes[index], fraction: current ? row / current.n : 0 };
    },
    /** Do roughly `budgetMs` of work. */
    step(budgetMs: number): void {
      const start = now();
      if (!warmedUp) {
        // An untimed small transform first, so the first size timed is not paying for compilation.
        const w = setup(64);
        for (let r = 0; r < 20; r++) dftRows(w.re, w.im, w.outRe, w.outIm, 0, w.n, w.table);
        warmedUp = true;
      }
      while (index < sizes.length && now() - start < budgetMs) {
        if (!current) current = setup(sizes[index]);
        const c = current;
        // Rows per block: aim for blocks of about 2 × 10⁵ multiply-adds.
        const block = Math.max(1, Math.floor(200000 / c.n));
        if (row === 0 && block >= c.n) {
          // The whole direct transform is one short block. Browsers round performance.now() to
          // between 5 µs and 1 ms, so a single run would read as 0 or one tick: repeat it, as
          // for the FFT, until at least 4 ms have passed, and take the average.
          let reps = 0;
          const t0 = now();
          let elapsed = 0;
          do {
            dftRows(c.re, c.im, c.outRe, c.outIm, 0, c.n, c.table);
            reps++;
            elapsed = now() - t0;
          } while (elapsed < 4 && reps < 4096);
          naiveElapsed = elapsed / reps;
          row = c.n;
          finishSize();
          continue;
        }
        const t0 = now();
        dftRows(c.re, c.im, c.outRe, c.outIm, row, row + block, c.table);
        naiveElapsed += now() - t0;
        row += block;
        if (row >= c.n) finishSize();
      }
    },
  };
}
