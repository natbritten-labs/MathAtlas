import { dimming, flat, rulerChi2, sigmasForTwo, supernovaChi2, type Evidence, type Universe } from '@/lib/relativity/cosmology';
import { UNION3_INVERSE_COVARIANCE, UNION3_MU, UNION3_Z } from '@/lib/relativity/data/union3';
import { gaussians } from './nbody';
import { rulerMisfitOf } from './ruler';

/** Weighing universes against data: likelihoods, a random walk through them, and made-up surveys. */
export type { Evidence };
const N = UNION3_Z.length;
const INVERSE = (() => {
  const m = Array.from({ length: N }, () => new Float64Array(N));
  let k = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) m[i][j] = m[j][i] = UNION3_INVERSE_COVARIANCE[k++];
  return m;
})();
/** χ² of supernova distances `mu` (Union3's redshifts and errors), with their common brightness fitted out. */
export function supernovaMisfit(u: Universe, mu: ArrayLike<number>): number {
  const model = dimming(u, UNION3_Z);
  let A = 0;
  let B = 0;
  let D = 0;
  for (let i = 0; i < N; i++) {
    const row = INVERSE[i];
    let s = 0;
    let w = 0;
    for (let j = 0; j < N; j++) {
      s += row[j] * (mu[j] - model[j]);
      w += row[j];
    }
    A += (mu[i] - model[i]) * s;
    B += s;
    D += w;
  }
  return A - (B * B) / D;
}
/** Total misfit, with the distances of supernovae or rulers replaced by the given ones. */
export function misfit(u: Universe, e: Evidence, mu?: ArrayLike<number>, rulers?: readonly number[]): number {
  let s = 0;
  if (e.supernovae) s += mu ? supernovaMisfit(u, mu) : supernovaChi2(u).chi2;
  if (e.rulers) s += rulers ? rulerMisfitOf(rulers, u, e.cmb) : rulerChi2(u, e.cmb).chi2;
  return Number.isFinite(s) ? s : 1e9;
}

/** Which numbers the walk may change. */
export type Model = 'curved' | 'evolving';
export type Point = [number, number, number];
const LIMITS: Record<Model, readonly [readonly [number, number], readonly [number, number], readonly [number, number]]> = {
  // Matter, dark energy, and an idle third.
  curved: [[0, 1.2], [-0.5, 1.8], [0, 1]],
  // w0, wa, matter.
  evolving: [[-2.5, 1], [-6, 3], [0.05, 0.65]],
};
export function universeOf(model: Model, p: readonly number[]): Universe {
  if (model === 'evolving') return flat(p[2], p[0], p[1]);
  return { matter: p[0], radiation: 9.2e-5, dark: p[1], w0: -1, wa: 0, h0: 67.4 };
}
/** False for universes with no hot beginning, or in which dark energy was once in charge. */
function allowed(model: Model, p: readonly number[]): boolean {
  if (LIMITS[model].some(([a, b], i) => p[i] < a || p[i] > b)) return false;
  if (model === 'evolving') return p[0] + p[1] < 0;
  const [m, l] = p;
  // No bang: the expansion would have to pass a size at which it stands still.
  for (let a = 0.02; a < 1; a += 0.04) if (m + (1 - m - l) * a + l * a ** 3 <= 0) return false;
  return true;
}
export interface Walk {
  model: Model;
  evidence: Evidence;
  at: Point;
  chi2: number;
  best: { at: Point; chi2: number };
  /** Flat list of visited points, three numbers each. */
  trail: number[];
  tried: number;
  taken: number;
  /** Lower-triangular matrix that shapes the steps, learned from the trail. */
  shape: number[];
  normal: () => number;
  uniform: () => number;
}
export function startWalk(model: Model, evidence: Evidence, seed: number, at?: Point): Walk {
  const p: Point = at ?? (model === 'curved' ? [0.6, 0.3, 0.5] : [-0.6, -0.6, 0.35]);
  const chi2 = misfit(universeOf(model, p), evidence);
  const g = gaussians(seed);
  return {
    model, evidence, at: p, chi2, best: { at: p, chi2 }, trail: [], tried: 0, taken: 0,
    shape: model === 'curved' ? [0.06, 0, 0, 0, 0.09, 0, 0, 0, 0.1] : [0.08, 0, 0, 0, 0.3, 0, 0, 0, 0.012],
    normal: g,
    // The integral of the bell curve turns a normal number into an even one.
    uniform: () => 0.5 * (1 + erf(g() / Math.SQRT2)),
  };
}
function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
}
/** Metropolis's rule: always go downhill, go uphill by Δχ² with probability e^{−Δχ²/2}. */
export function stepWalk(w: Walk, steps: number) {
  for (let i = 0; i < steps; i++) {
    const g = [w.normal(), w.normal(), w.normal()];
    const p = [0, 1, 2].map((r) => w.at[r] + g.reduce((s, v, c) => s + w.shape[3 * r + c] * v, 0)) as Point;
    if (w.model === 'curved') p[2] = 0.5;
    w.tried++;
    if (allowed(w.model, p)) {
      const c = misfit(universeOf(w.model, p), w.evidence);
      if (c < w.chi2 || w.uniform() < Math.exp((w.chi2 - c) / 2)) {
        w.at = p;
        w.chi2 = c;
        w.taken++;
        if (c < w.best.chi2) w.best = { at: p, chi2: c };
      }
    }
    w.trail.push(...w.at);
    const n = w.trail.length / 3;
    // Learn the shape of the valley, a few times and early only, so that the walk stays fair afterwards.
    if (n === 200 || n === 600 || n === 1500) reshape(w, Math.floor(n / 2));
  }
}
/** Points from before the walk had settled are left out of every summary. */
export const BURN = 1500;
function reshape(w: Walk, from: number) {
  const { cov } = moments(w.trail, from);
  const d = w.model === 'curved' ? 2 : 3;
  const c = cov.map((v, i) => (i % 4 === 0 ? v + 1e-7 : v));
  const L = new Array<number>(9).fill(0);
  for (let i = 0; i < d; i++)
    for (let j = 0; j <= i; j++) {
      let s = c[3 * i + j];
      for (let k = 0; k < j; k++) s -= L[3 * i + k] * L[3 * j + k];
      L[3 * i + j] = i === j ? Math.sqrt(Math.max(1e-9, s)) : s / L[3 * j + j];
    }
  w.shape = L.map((v) => (v * 2.1) / Math.sqrt(d));
}
export function moments(trail: readonly number[], from: number): { mean: Point; cov: number[] } {
  const n = trail.length / 3 - from;
  const mean: Point = [0, 0, 0];
  for (let i = from; i < trail.length / 3; i++) for (let k = 0; k < 3; k++) mean[k] += trail[3 * i + k] / n;
  const cov = new Array<number>(9).fill(0);
  for (let i = from; i < trail.length / 3; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) cov[3 * a + b] += ((trail[3 * i + a] - mean[a]) * (trail[3 * i + b] - mean[b])) / n;
  return { mean, cov };
}

const LOWER = (() => {
  // Cholesky factor of the covariance, found by inverting that of the inverse: C⁻¹ = L Lᵀ, so noise = L⁻ᵀ g.
  const L = Array.from({ length: N }, () => new Float64Array(N));
  for (let i = 0; i < N; i++)
    for (let j = 0; j <= i; j++) {
      let s = INVERSE[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
  return L;
})();
/** Supernova distances such as Union3 would have measured in universe `u`. */
export function pretendSupernovae(u: Universe, normal: () => number): number[] {
  const g = Array.from({ length: N }, normal);
  const x = new Array<number>(N).fill(0);
  for (let i = N - 1; i >= 0; i--) {
    let s = g[i];
    for (let j = i + 1; j < N; j++) s -= LOWER[j][i] * x[j];
    x[i] = s / LOWER[i][i];
  }
  return dimming(u, UNION3_Z).map((m, i) => m + x[i]);
}
/** Real distances with the nearest supernovae (below redshift `below`) shifted by some magnitudes. */
export const shifted = (magnitudes: number, below: number) => UNION3_MU.map((m, i) => (UNION3_Z[i] < below ? m + magnitudes : m));

/** Best evolving dark energy against the best constant one, by Newton steps on the misfit. */
export function preference(e: Evidence, mu?: ArrayLike<number>, rulers?: readonly number[]): { at: Point; drop: number; sigmas: number; constant: number } {
  const f = (p: readonly number[]) => misfit(universeOf('evolving', p), e, mu, rulers);
  const flatBest = descend((p) => f([-1, 0, p[0]]), [0.31], [0.01]);
  const free = descend(f, [-0.85, -0.5, 0.31], [0.05, 0.2, 0.01]);
  const other = descend(f, [-1, 0, flatBest.x[0]], [0.05, 0.2, 0.01]);
  const best = free.f < other.f ? free : other;
  const drop = Math.max(0, flatBest.f - best.f);
  return { at: best.x as Point, drop, sigmas: sigmasForTwo(drop), constant: flatBest.x[0] };
}
/**
 * Minimise by Newton steps with numerical second derivatives. A step that goes uphill is tried again
 * shorter and turned towards the steepest slope (Levenberg and Marquardt), which follows the long,
 * bent valleys of these misfits to their bottom.
 */
function descend(f: (p: readonly number[]) => number, from: readonly number[], h: readonly number[]): { x: number[]; f: number } {
  let x = [...from];
  let fx = f(x);
  const n = x.length;
  const shift = (i: number, a: number, j = -1, b = 0) => x.map((v, k) => v + (k === i ? a * h[i] : 0) + (k === j ? b * h[j] : 0));
  let damp = 1e-3;
  for (let it = 0; it < 30; it++) {
    const up = x.map((_, i) => f(shift(i, 1)));
    const down = x.map((_, i) => f(shift(i, -1)));
    const grad = up.map((u, i) => (u - down[i]) / 2);
    const H = x.map((_, i) => x.map((__, j) => (i === j ? Math.max(1e-3, up[i] + down[i] - 2 * fx) : 0)));
    // Second-order both ways, so that the skew of the valley does not tilt it.
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) H[i][j] = H[j][i] = (f(shift(i, 1, j, 1)) + f(shift(i, -1, j, -1)) - up[i] - up[j] - down[i] - down[j]) / 2 + fx;
    let gain = 0;
    for (let q = 0; q < 14 && !gain; q++) {
      const d = solve(H.map((r, i) => r.map((v, j) => (i === j ? v * (1 + damp) : v))), grad.map((g) => -g));
      const y = x.map((v, i) => v + d[i] * h[i]);
      const fy = f(y);
      if (fy < fx) {
        gain = fx - fy;
        x = y;
        fx = fy;
        damp = Math.max(1e-6, damp / 8);
      } else damp *= 6;
    }
    if (gain < 1e-5) break;
  }
  return { x, f: fx };
}
function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const m = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    if (Math.abs(m[c][c]) < 1e-12) m[c][c] = 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let q = c; q <= n; q++) m[r][q] -= f * m[c][q];
    }
  }
  return m.map((r, i) => r[n] / r[i]);
}

/** Where most of a walk was: for each cell 2 inside the smallest region with 68% of the points, 1 inside that with 95%. */
export function regions(trail: readonly number[], from: number, across: readonly [index: number, a: number, b: number], up: readonly [index: number, a: number, b: number], nx: number, ny: number): Uint8Array {
  const hits = new Float32Array(nx * ny);
  for (let i = 3 * from; i < trail.length; i += 3) {
    const x = Math.floor(((trail[i + across[0]] - across[1]) / (across[2] - across[1])) * nx);
    const y = Math.floor(((trail[i + up[0]] - up[1]) / (up[2] - up[1])) * ny);
    if (x >= 0 && x < nx && y >= 0 && y < ny) hits[x + nx * y]++;
  }
  // A walk of a few thousand steps leaves single cells bare, so each is shared with its neighbours.
  const soft = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++)
      for (let q = -2; q <= 2; q++)
        for (let p = -2; p <= 2; p++) {
          const [X, Y] = [x + p, y + q];
          if (X >= 0 && X < nx && Y >= 0 && Y < ny) soft[x + nx * y] += hits[X + nx * Y] * Math.exp(-(p * p + q * q) / 2.4);
        }
  const order = Array.from(soft.keys()).sort((a, b) => soft[b] - soft[a]);
  const all = soft.reduce((s, v) => s + v, 0);
  const out = new Uint8Array(nx * ny);
  let sum = 0;
  for (const i of order) {
    if (soft[i] <= 0 || sum > 0.954 * all) break;
    out[i] = sum < 0.683 * all ? 2 : 1;
    sum += soft[i];
  }
  return out;
}
