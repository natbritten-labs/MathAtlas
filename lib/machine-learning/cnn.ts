/**
 * Convolutions on small images and a tiny convolutional network trained by hand-written
 * backpropagation. An image is a Float64Array of width × height values, row-major.
 *
 * A convolution slides one small kernel over every position, so shifting the input shifts the
 * output the same way: convolution is translation equivariant. (Strictly, what neural networks
 * call convolution is cross-correlation; the kernel is not flipped. The difference is a
 * relabelling of the kernel.)
 */

import { mulberry32, randn } from '@/lib/rl/random';
import { softmax } from './mlp';

export interface Img {
  w: number;
  h: number;
  data: Float64Array;
}

export const img = (w: number, h: number, data?: ArrayLike<number>): Img => ({ w, h, data: data ? Float64Array.from(data) : new Float64Array(w * h) });

/** 'Same'-size 3 × 3 (or k × k, k odd) convolution with zeros outside the image. */
export function convolve(x: Img, kernel: readonly number[]): Img {
  const k = Math.round(Math.sqrt(kernel.length));
  const r = (k - 1) / 2;
  const out = img(x.w, x.h);
  for (let i = 0; i < x.h; i++) {
    for (let j = 0; j < x.w; j++) {
      let s = 0;
      for (let u = 0; u < k; u++) {
        const ii = i + u - r;
        if (ii < 0 || ii >= x.h) continue;
        for (let v = 0; v < k; v++) {
          const jj = j + v - r;
          if (jj < 0 || jj >= x.w) continue;
          s += kernel[u * k + v] * x.data[ii * x.w + jj];
        }
      }
      out.data[i * x.w + j] = s;
    }
  }
  return out;
}

/** Shift an image by (dx, dy) pixels, filling with zeros. */
export function shift(x: Img, dx: number, dy: number): Img {
  const out = img(x.w, x.h);
  for (let i = 0; i < x.h; i++)
    for (let j = 0; j < x.w; j++) {
      const si = i - dy;
      const sj = j - dx;
      if (si >= 0 && si < x.h && sj >= 0 && sj < x.w) out.data[i * x.w + j] = x.data[si * x.w + sj];
    }
  return out;
}

/** Embed an image in the centre of a larger blank canvas. */
export function pad(x: Img, w: number, h: number): Img {
  const out = img(w, h);
  const oi = Math.floor((h - x.h) / 2);
  const oj = Math.floor((w - x.w) / 2);
  for (let i = 0; i < x.h; i++) for (let j = 0; j < x.w; j++) out.data[(i + oi) * w + j + oj] = x.data[i * x.w + j];
  return out;
}

/** 2 × 2 max pooling (odd edges dropped). */
export function maxPool(x: Img): Img {
  const w = Math.floor(x.w / 2);
  const h = Math.floor(x.h / 2);
  const out = img(w, h);
  for (let i = 0; i < h; i++)
    for (let j = 0; j < w; j++) {
      const a = x.data[2 * i * x.w + 2 * j];
      const b = x.data[2 * i * x.w + 2 * j + 1];
      const c = x.data[(2 * i + 1) * x.w + 2 * j];
      const d = x.data[(2 * i + 1) * x.w + 2 * j + 1];
      out.data[i * w + j] = Math.max(a, b, c, d);
    }
  return out;
}

/** A fully connected linear layer from w·h pixels to w·h outputs, with random weights. */
export function randomDense(n: number, seed: number): Float64Array {
  const rng = mulberry32(seed);
  const W = new Float64Array(n * n);
  for (let i = 0; i < W.length; i++) W[i] = randn(rng) / Math.sqrt(n);
  return W;
}

export function applyDense(W: Float64Array, x: Img): Img {
  const n = x.w * x.h;
  const out = img(x.w, x.h);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += W[i * n + j] * x.data[j];
    out.data[i] = s;
  }
  return out;
}

/** Relative difference |a − b| / |b| between two images (0 when equal). */
export function relativeDifference(a: Img, b: Img): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < a.data.length; i++) {
    num += (a.data[i] - b.data[i]) ** 2;
    den += b.data[i] ** 2;
  }
  return den === 0 ? (num === 0 ? 0 : 1) : Math.sqrt(num / den);
}

/**
 * A tiny CNN for 8 × 8 digits: K learned 3 × 3 filters ('valid', giving 6 × 6 maps), ReLU,
 * 2 × 2 max pooling (3 × 3 maps), then a dense layer to 10 class scores.
 */
export interface TinyCnn {
  K: number;
  filters: Float64Array; // K × 9
  fbias: Float64Array; // K
  dense: Float64Array; // 10 × 9K
  dbias: Float64Array; // 10
}

export function createTinyCnn(K: number, seed: number): TinyCnn {
  const rng = mulberry32(seed);
  const filters = new Float64Array(K * 9).map(() => randn(rng) * Math.sqrt(2 / 9));
  const dense = new Float64Array(10 * 9 * K).map(() => randn(rng) * Math.sqrt(1 / (9 * K)));
  return { K, filters, fbias: new Float64Array(K), dense, dbias: new Float64Array(10) };
}

export const cnnParameterCount = (net: TinyCnn) => net.filters.length + net.fbias.length + net.dense.length + net.dbias.length;

interface CnnPass {
  conv: Float64Array; // K × 36, after ReLU
  pooled: Float64Array; // K × 9
  argmax: Int32Array; // K × 9, index into the 36 conv cells
  scores: Float64Array;
}

function cnnForward(net: TinyCnn, x: ArrayLike<number>): CnnPass {
  const { K } = net;
  const conv = new Float64Array(K * 36);
  for (let k = 0; k < K; k++)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        let s = net.fbias[k];
        for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) s += net.filters[k * 9 + u * 3 + v] * x[(i + u) * 8 + j + v];
        conv[k * 36 + i * 6 + j] = s > 0 ? s : 0;
      }
  const pooled = new Float64Array(K * 9);
  const argmax = new Int32Array(K * 9);
  for (let k = 0; k < K; k++)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        let best = -1;
        let bi = 0;
        for (const [di, dj] of [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ]) {
          const idx = (2 * i + di) * 6 + 2 * j + dj;
          if (conv[k * 36 + idx] > best) {
            best = conv[k * 36 + idx];
            bi = idx;
          }
        }
        pooled[k * 9 + i * 3 + j] = best;
        argmax[k * 9 + i * 3 + j] = bi;
      }
  const scores = new Float64Array(10);
  const F = 9 * K;
  for (let c = 0; c < 10; c++) {
    let s = net.dbias[c];
    for (let f = 0; f < F; f++) s += net.dense[c * F + f] * pooled[f];
    scores[c] = s;
  }
  return { conv, pooled, argmax, scores };
}

export function cnnProbabilities(net: TinyCnn, x: ArrayLike<number>): Float64Array {
  return softmax(cnnForward(net, x).scores);
}

export function cnnFeatureMaps(net: TinyCnn, x: ArrayLike<number>): Float64Array {
  return cnnForward(net, x).conv;
}

export function cnnClassify(net: TinyCnn, x: ArrayLike<number>): number {
  const s = cnnForward(net, x).scores;
  return s.reduce((bi, v, i) => (v > s[bi] ? i : bi), 0);
}

export type CnnGrads = Pick<TinyCnn, 'filters' | 'fbias' | 'dense' | 'dbias'>;

/** Mean cross-entropy (nats) over the given examples and its gradient. */
export function cnnLossAndGradient(net: TinyCnn, X: readonly ArrayLike<number>[], Y: readonly number[], idx: readonly number[]): { loss: number; grads: CnnGrads } {
  const { K } = net;
  const F = 9 * K;
  const g: CnnGrads = {
    filters: new Float64Array(net.filters.length),
    fbias: new Float64Array(K),
    dense: new Float64Array(net.dense.length),
    dbias: new Float64Array(10),
  };
  const n = Math.max(1, idx.length);
  let loss = 0;
  for (const r of idx) {
    const x = X[r];
    const pass = cnnForward(net, x);
    const p = softmax(pass.scores);
    loss -= Math.log(Math.max(p[Y[r]], 1e-300));
    p[Y[r]] -= 1;
    const dPooled = new Float64Array(F);
    for (let c = 0; c < 10; c++) {
      const d = p[c] / n;
      g.dbias[c] += d;
      for (let f = 0; f < F; f++) {
        g.dense[c * F + f] += d * pass.pooled[f];
        dPooled[f] += d * net.dense[c * F + f];
      }
    }
    for (let k = 0; k < K; k++)
      for (let q = 0; q < 9; q++) {
        const idx36 = pass.argmax[k * 9 + q];
        if (pass.conv[k * 36 + idx36] <= 0) continue; // ReLU was off
        const d = dPooled[k * 9 + q];
        const i = Math.floor(idx36 / 6);
        const j = idx36 % 6;
        g.fbias[k] += d;
        for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) g.filters[k * 9 + u * 3 + v] += d * x[(i + u) * 8 + j + v];
      }
  }
  return { loss: loss / n, grads: g };
}

export interface CnnAdam {
  m: CnnGrads;
  v: CnnGrads;
  t: number;
}

export function createCnnAdam(net: TinyCnn): CnnAdam {
  const z = (): CnnGrads => ({
    filters: new Float64Array(net.filters.length),
    fbias: new Float64Array(net.fbias.length),
    dense: new Float64Array(net.dense.length),
    dbias: new Float64Array(net.dbias.length),
  });
  return { m: z(), v: z(), t: 0 };
}

export function cnnAdamStep(net: TinyCnn, opt: CnnAdam, g: CnnGrads, lr: number): void {
  opt.t++;
  const c1 = 1 - 0.9 ** opt.t;
  const c2 = 1 - 0.999 ** opt.t;
  for (const key of ['filters', 'fbias', 'dense', 'dbias'] as const) {
    const p = net[key];
    const m = opt.m[key];
    const v = opt.v[key];
    const gp = g[key];
    for (let i = 0; i < p.length; i++) {
      m[i] = 0.9 * m[i] + 0.1 * gp[i];
      v[i] = 0.999 * v[i] + 0.001 * gp[i] * gp[i];
      p[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8);
    }
  }
}
