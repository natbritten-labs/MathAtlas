/**
 * Data near a low-dimensional surface in a high-dimensional space. The Swiss roll is a flat sheet
 * rolled up in 3D. Isomap (Tenenbaum, de Silva and Langford, 2000) unrolls it by measuring
 * distances along a nearest-neighbour graph and then laying the points out by classical
 * multidimensional scaling. t-SNE (van der Maaten and Hinton, 2008) instead keeps each point's
 * near neighbours near. TwoNN (Facco, d'Errico, Rodriguez and Laio, 2017) estimates the intrinsic
 * dimension from the ratio of each point's two nearest-neighbour distances.
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';

export type Pt = number[];

export interface RollPoint {
  p: [number, number, number];
  /** Position along the roll (unrolled x) and across it (unrolled y). */
  t: number;
  h: number;
}

/** n points on a Swiss roll: angle t from 1.5π to 3.6π (about one turn), height h in [0, 10], plus noise. */
export function swissRoll(n: number, noise: number, seed: number): RollPoint[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const t = 1.5 * Math.PI * (1 + 1.4 * rng());
    const h = 10 * rng();
    return {
      p: [t * Math.cos(t) + noise * randn(rng), h + noise * randn(rng), t * Math.sin(t) + noise * randn(rng)],
      t,
      h,
    };
  });
}

const dist = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
};

/** For each point, its k nearest neighbours and their distances. */
export function knnGraph(pts: readonly ArrayLike<number>[], k: number): { j: number; d: number }[][] {
  return pts.map((a, i) =>
    pts
      .map((b, j) => ({ j, d: j === i ? Infinity : dist(a, b) }))
      .sort((x, y) => x.d - y.d)
      .slice(0, Math.max(1, Math.min(k, pts.length - 1))),
  );
}

/**
 * Shortest-path distances along the symmetrised k-nearest-neighbour graph (Dijkstra from every
 * point). Pairs in different connected pieces get Infinity.
 */
export function graphDistances(pts: readonly ArrayLike<number>[], k: number): Float64Array[] {
  const n = pts.length;
  const adj: { j: number; d: number }[][] = Array.from({ length: n }, () => []);
  knnGraph(pts, k).forEach((nbrs, i) =>
    nbrs.forEach(({ j, d }) => {
      adj[i].push({ j, d });
      adj[j].push({ j: i, d });
    }),
  );
  return Array.from({ length: n }, (_, s) => {
    const D = new Float64Array(n).fill(Infinity);
    D[s] = 0;
    // Dijkstra with a binary heap of (distance, node); stale entries are skipped.
    const heap: [number, number][] = [[0, s]];
    const push = (e: [number, number]) => {
      heap.push(e);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    while (heap.length) {
      const [du, u] = pop();
      if (du > D[u]) continue;
      for (const { j, d } of adj[u])
        if (du + d < D[j]) {
          D[j] = du + d;
          push([D[j], j]);
        }
    }
    return D;
  });
}

/** Top-2 eigenvectors of a symmetric matrix by power iteration with deflation. */
function topTwo(B: Float64Array[], rng: Rng): { vec: Float64Array; val: number }[] {
  const n = B.length;
  const out: { vec: Float64Array; val: number }[] = [];
  for (let k = 0; k < 2; k++) {
    let v = Float64Array.from({ length: n }, () => rng() - 0.5);
    let val = 0;
    for (let it = 0; it < 300; it++) {
      const w = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0;
        const row = B[i];
        for (let j = 0; j < n; j++) s += row[j] * v[j];
        w[i] = s;
      }
      for (const prev of out) {
        let c = 0;
        for (let i = 0; i < n; i++) c += w[i] * prev.vec[i];
        for (let i = 0; i < n; i++) w[i] -= c * prev.vec[i];
      }
      const norm = Math.sqrt(w.reduce((s, x) => s + x * x, 0)) || 1;
      val = norm;
      v = w.map((x) => x / norm);
    }
    out.push({ vec: v, val });
  }
  return out;
}

/**
 * Classical multidimensional scaling to two dimensions: double-centre the squared distances and
 * take the top two eigenvectors. Infinite distances (a disconnected graph) are replaced by the
 * largest finite distance.
 */
export function classicalMds(D: readonly Float64Array[], seed = 1): [number, number][] {
  const n = D.length;
  let maxFinite = 0;
  for (const r of D) for (const v of r) if (Number.isFinite(v)) maxFinite = Math.max(maxFinite, v);
  const S = D.map((r) => r.map((v) => (Number.isFinite(v) ? v : maxFinite) ** 2));
  const rowMean = S.map((r) => r.reduce((a, b) => a + b, 0) / n);
  const all = rowMean.reduce((a, b) => a + b, 0) / n;
  const B = S.map((r, i) => r.map((v, j) => -0.5 * (v - rowMean[i] - rowMean[j] + all)));
  const [a, b] = topTwo(B, mulberry32(seed));
  const sa = Math.sqrt(Math.max(0, a.val));
  const sb = Math.sqrt(Math.max(0, b.val));
  return Array.from({ length: n }, (_, i) => [a.vec[i] * sa, b.vec[i] * sb]);
}

/** Number of connected pieces of the symmetrised k-NN graph. */
export function components(D: readonly Float64Array[]): number {
  const n = D.length;
  const seen = new Uint8Array(n);
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    c++;
    for (let j = 0; j < n; j++) if (Number.isFinite(D[i][j])) seen[j] = 1;
  }
  return c;
}

/** Spearman-free check of an embedding: |Pearson correlation| between a coordinate and a target. */
export function correlation(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let ab = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < n; i++) {
    ab += (a[i] - ma) * (b[i] - mb);
    aa += (a[i] - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  }
  return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0;
}

/** For each point, μ = r₂/r₁, the ratio of its second to its first nearest-neighbour distance. */
export function twoNNRatios(pts: readonly ArrayLike<number>[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    let r1 = Infinity;
    let r2 = Infinity;
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const d = dist(pts[i], pts[j]);
      if (d < r1) {
        r2 = r1;
        r1 = d;
      } else if (d < r2) r2 = d;
    }
    if (r1 > 0 && Number.isFinite(r2)) out.push(r2 / r1);
  }
  return out;
}

/**
 * TwoNN estimate of intrinsic dimension: if the data are locally uniform on a d-dimensional
 * manifold, μ follows the Pareto law P(μ > x) = x^−d, whose maximum-likelihood d is N / Σ log μ.
 */
export function twoNN(pts: readonly ArrayLike<number>[]): number {
  const mu = twoNNRatios(pts);
  const s = mu.reduce((a, m) => a + Math.log(m), 0);
  return s > 0 ? mu.length / s : 0;
}

/** Points uniform in the unit cube of dimension d, embedded in `ambient` dimensions by a fixed rotation-free padding. */
export function uniformCube(n: number, d: number, ambient: number, seed: number): number[][] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => Array.from({ length: ambient }, (_, i) => (i < d ? rng() : 0)));
}

/**
 * Exact t-SNE for a few hundred points, advanced a few iterations at a time. Input affinities
 * come from Gaussians whose widths are set by binary search so each point has the requested
 * perplexity (roughly, its effective number of neighbours).
 */
export class Tsne {
  readonly n: number;
  readonly P: Float64Array;
  Y: Float64Array;
  private gains: Float64Array;
  private velocity: Float64Array;
  /** The perplexity each point's affinities actually reached. */
  readonly achieved: Float64Array;
  iteration = 0;

  constructor(
    data: readonly ArrayLike<number>[],
    readonly perplexity: number,
    seed: number,
    readonly learningRate = 100,
  ) {
    const n = (this.n = data.length);
    const D2 = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) D2[i * n + j] = D2[j * n + i] = dist(data[i], data[j]) ** 2;
    const P = new Float64Array(n * n);
    this.achieved = new Float64Array(n);
    const target = Math.log(Math.max(2, Math.min(perplexity, n - 1)));
    for (let i = 0; i < n; i++) {
      let lo = 0;
      let hi = Infinity;
      let beta = 1;
      const row = new Float64Array(n);
      for (let it = 0; it < 60; it++) {
        let sum = 0;
        let mn = Infinity;
        for (let j = 0; j < n; j++) if (j !== i) mn = Math.min(mn, D2[i * n + j]);
        for (let j = 0; j < n; j++) sum += row[j] = j === i ? 0 : Math.exp(-beta * (D2[i * n + j] - mn));
        let H = 0;
        for (let j = 0; j < n; j++) {
          row[j] /= sum;
          if (row[j] > 1e-300) H -= row[j] * Math.log(row[j]);
        }
        if (Math.abs(H - target) < 1e-5) break;
        if (H > target) {
          lo = beta;
          beta = hi === Infinity ? beta * 2 : (beta + hi) / 2;
        } else {
          hi = beta;
          beta = (beta + lo) / 2;
        }
      }
      let H = 0;
      for (let j = 0; j < n; j++) {
        P[i * n + j] = row[j];
        if (row[j] > 1e-300) H -= row[j] * Math.log(row[j]);
      }
      this.achieved[i] = Math.exp(H);
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const v = Math.max((P[i * n + j] + P[j * n + i]) / (2 * n), 1e-12);
        P[i * n + j] = P[j * n + i] = v;
      }
    this.P = P;
    const rng = mulberry32(seed);
    this.Y = Float64Array.from({ length: 2 * n }, () => 1e-4 * randn(rng));
    this.gains = new Float64Array(2 * n).fill(1);
    this.velocity = new Float64Array(2 * n);
  }

  /** Advance `iters` iterations; the first 100 use early exaggeration. Returns the KL divergence. */
  step(iters: number): number {
    const { n, P, Y } = this;
    const num = new Float64Array(n * n);
    let kl = 0;
    for (let s = 0; s < iters; s++) {
      const exag = this.iteration < 100 ? 4 : 1;
      const momentum = this.iteration < 250 ? 0.5 : 0.8;
      let Z = 0;
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const dx = Y[2 * i] - Y[2 * j];
          const dy = Y[2 * i + 1] - Y[2 * j + 1];
          const q = 1 / (1 + dx * dx + dy * dy);
          num[i * n + j] = num[j * n + i] = q;
          Z += 2 * q;
        }
      kl = 0;
      for (let i = 0; i < n; i++) {
        let gx = 0;
        let gy = 0;
        for (let j = 0; j < n; j++) {
          if (j === i) continue;
          const q = num[i * n + j];
          const p = P[i * n + j];
          const mult = 4 * (exag * p - q / Z) * q;
          gx += mult * (Y[2 * i] - Y[2 * j]);
          gy += mult * (Y[2 * i + 1] - Y[2 * j + 1]);
          if (s === iters - 1) kl += p * Math.log(p / Math.max(q / Z, 1e-300));
        }
        for (const [k, g] of [
          [2 * i, gx],
          [2 * i + 1, gy],
        ] as const) {
          this.gains[k] = Math.sign(g) !== Math.sign(this.velocity[k]) ? this.gains[k] + 0.2 : Math.max(0.01, this.gains[k] * 0.8);
          this.velocity[k] = momentum * this.velocity[k] - this.learningRate * this.gains[k] * g;
        }
      }
      for (let k = 0; k < 2 * n; k++) Y[k] += this.velocity[k];
      let mx = 0;
      let my = 0;
      for (let i = 0; i < n; i++) {
        mx += Y[2 * i] / n;
        my += Y[2 * i + 1] / n;
      }
      for (let i = 0; i < n; i++) {
        Y[2 * i] -= mx;
        Y[2 * i + 1] -= my;
      }
      this.iteration++;
    }
    return kl;
  }
}
