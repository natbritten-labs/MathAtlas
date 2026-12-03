/**
 * Learning a reward from preferences: the reward-model half of RLHF on a toy
 * arena.
 *
 * A walker crosses a meadow from left to right, one column per step, moving
 * at most one row up or down. Each cell has five features — flowers, river,
 * cliff edge, rocks and an old road — and a reward is linear in them,
 * r(s) = wᵀφ(s). A trajectory’s return is R(τ) = Σₛ r(s) = wᵀΦ(τ), with Φ the
 * feature total along the path (here averaged over the columns, so it lies in
 * [0, 1]).
 *
 * Human comparisons are modelled by Bradley–Terry: P(A ≻ B) = σ(R(A) − R(B)).
 * Fitting w is logistic regression on the differences Φ(A) − Φ(B), with a
 * small Gaussian prior; the Laplace approximation gives a posterior covariance
 * that drives active querying. The planner (exact dynamic programming over the
 * columns) finds the path that is best for any reward.
 */

import { mulberry32, randn, randInt, type Rng } from './random';

export const COLS = 24;
export const ROWS = 14;
export const START_ROW = 7;
export const FEATURES = ['flowers', 'river', 'cliff edge', 'rocks', 'old road'] as const;
export const NF = FEATURES.length;
/** A small cost per row changed, so planned paths are not needlessly jagged. */
export const TURN_COST = 0.02;

/** Centre of cell (c, r) in arena units: x, y ∈ (0, 1), with y = 0 at the top. */
function cellCentre(c: number, r: number): [number, number] {
  return [(c + 0.5) / COLS, (r + 0.5) / ROWS];
}

const FLOWER_BEDS: [number, number][] = [
  [0.28, 0.3],
  [0.56, 0.18],
  [0.82, 0.38],
  [0.12, 0.55],
];
const ROCKS: [number, number][] = [
  [0.4, 0.86],
  [0.68, 0.7],
  [0.18, 0.82],
  [0.9, 0.86],
];

const riverCentre = (x: number) => 0.6 + 0.13 * Math.sin(2 * Math.PI * (1.1 * x + 0.1));
const roadCentre = (x: number) => 0.42 + 0.3 * Math.sin(Math.PI * (1.7 * x + 0.15));

const gauss = (d2: number, s: number) => Math.exp(-d2 / (2 * s * s));

/** The five features at a point of the arena (x, y in [0, 1], y down), each in [0, 1]. */
export function featuresAt(x: number, y: number): number[] {
  let flowers = 0;
  for (const [fx, fy] of FLOWER_BEDS) flowers += gauss((x - fx) ** 2 + ((y - fy) * 0.8) ** 2, 0.07);
  let rocks = 0;
  for (const [rx, ry] of ROCKS) rocks += gauss((x - rx) ** 2 + ((y - ry) * 0.8) ** 2, 0.06);
  const river = gauss((y - riverCentre(x)) ** 2, 0.05);
  const cliff = Math.exp(-y / 0.09);
  const road = gauss((y - roadCentre(x)) ** 2, 0.035);
  return [Math.min(1, flowers), river, cliff, Math.min(1, rocks), road];
}

/** φ for every cell, indexed [c][r]. */
export const CELL_FEATURES: number[][][] = Array.from({ length: COLS }, (_, c) =>
  Array.from({ length: ROWS }, (_, r) => featuresAt(...cellCentre(c, r)))
);

/** A path: the row in each column, starting at START_ROW. */
export type Path = number[];

/** Average feature vector along a path. */
export function pathFeatures(path: Path): number[] {
  const out = new Array(NF).fill(0);
  for (let c = 0; c < COLS; c++) {
    const f = CELL_FEATURES[c][path[c]];
    for (let k = 0; k < NF; k++) out[k] += f[k] / COLS;
  }
  return out;
}

export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

const sigmoid = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

/** Reward of each cell under weights w, indexed [c][r]. */
export function rewardMap(w: ArrayLike<number>): number[][] {
  return CELL_FEATURES.map((col) => col.map((f) => dot(w, f)));
}

/**
 * Plan with a reward: maximise the average cell reward minus the turning cost
 * (exact DP over columns). With `temperature` > 0, sample from the
 * corresponding soft-optimal (Boltzmann) path distribution instead.
 */
export function planPath(w: ArrayLike<number>, temperature = 0, rng?: Rng): Path {
  const R = rewardMap(w);
  // V[c][r] = best return-to-go from (c, r), including the cell itself.
  const V: number[][] = Array.from({ length: COLS }, () => new Array(ROWS).fill(0));
  for (let r = 0; r < ROWS; r++) V[COLS - 1][r] = R[COLS - 1][r] / COLS;
  for (let c = COLS - 2; c >= 0; c--) {
    for (let r = 0; r < ROWS; r++) {
      const opts: number[] = [];
      for (let dy = -1; dy <= 1; dy++) {
        const r2 = r + dy;
        if (r2 < 0 || r2 >= ROWS) continue;
        opts.push(V[c + 1][r2] - (dy ? TURN_COST / COLS : 0));
      }
      V[c][r] = R[c][r] / COLS + (temperature > 0 ? softmaxValue(opts, temperature) : Math.max(...opts));
    }
  }
  const path: Path = [START_ROW];
  let r = START_ROW;
  for (let c = 1; c < COLS; c++) {
    const cands: [number, number][] = [];
    for (let dy = -1; dy <= 1; dy++) {
      const r2 = r + dy;
      if (r2 < 0 || r2 >= ROWS) continue;
      cands.push([r2, V[c][r2] - (dy ? TURN_COST / COLS : 0)]);
    }
    if (temperature > 0 && rng) {
      const m = Math.max(...cands.map((x) => x[1]));
      const ws = cands.map((x) => Math.exp((x[1] - m) / temperature));
      let u = rng() * ws.reduce((a, b) => a + b, 0);
      let pick = cands[cands.length - 1][0];
      for (let i = 0; i < cands.length; i++) {
        u -= ws[i];
        if (u < 0) {
          pick = cands[i][0];
          break;
        }
      }
      r = pick;
    } else {
      let best = cands[0];
      for (const x of cands) if (x[1] > best[1] + 1e-12) best = x;
      r = best[0];
    }
    path.push(r);
  }
  return path;
}

function softmaxValue(xs: number[], t: number): number {
  const m = Math.max(...xs);
  let s = 0;
  for (const x of xs) s += Math.exp((x - m) / t);
  return m + t * Math.log(s);
}

export interface Trajectory {
  path: Path;
  phi: number[];
}

/**
 * A pool of varied candidate trajectories to ask about: soft-optimal paths for
 * random reward weights, plus a few random walks.
 */
export function makePool(n: number, seed = 1): Trajectory[] {
  const rng = mulberry32(seed);
  const pool: Trajectory[] = [];
  for (let i = 0; i < n; i++) {
    let path: Path;
    if (i % 8 === 7) {
      path = [START_ROW];
      let r = START_ROW;
      for (let c = 1; c < COLS; c++) {
        r = Math.max(0, Math.min(ROWS - 1, r + randInt(rng, 3) - 1));
        path.push(r);
      }
    } else {
      const w = Array.from({ length: NF }, () => randn(rng) * 3);
      path = planPath(w, 0.004 + 0.01 * rng(), rng);
    }
    pool.push({ path, phi: pathFeatures(path) });
  }
  return pool;
}

export interface Comparison {
  a: number;
  b: number;
  /** 1 if A preferred, 0 if B preferred, 0.5 for “can’t tell”. */
  y: number;
}

/** Negative log-likelihood of the comparisons plus the Gaussian prior ½λ‖w‖². */
export function btLoss(w: ArrayLike<number>, pool: Trajectory[], data: Comparison[], l2: number): number {
  let loss = 0;
  for (const { a, b, y } of data) {
    const z = dot(w, pool[a].phi) - dot(w, pool[b].phi);
    // −[y log σ(z) + (1 − y) log σ(−z)], computed stably
    loss += Math.log1p(Math.exp(-Math.abs(z))) + Math.max(z, 0) - y * z;
  }
  return loss + 0.5 * l2 * dot(w, w);
}

function btGradient(w: ArrayLike<number>, pool: Trajectory[], data: Comparison[], l2: number): number[] {
  const g = Array.from(w, (v) => l2 * v);
  for (const { a, b, y } of data) {
    const pa = pool[a].phi;
    const pb = pool[b].phi;
    const z = dot(w, pa) - dot(w, pb);
    const e = sigmoid(z) - y;
    for (let k = 0; k < NF; k++) g[k] += e * (pa[k] - pb[k]);
  }
  return g;
}

/** One gradient-descent step on the Bradley–Terry loss (in place). */
export function gdStep(w: number[], pool: Trajectory[], data: Comparison[], lr: number, l2: number) {
  const g = btGradient(w, pool, data, l2);
  for (let k = 0; k < NF; k++) w[k] -= lr * g[k];
}

export const BT_DEFAULTS = { l2: 0.05, iters: 400 };

/** Largest eigenvalue of a small symmetric matrix (power iteration). */
function largestEigenvalue(M: number[][]): number {
  let v = M.map(() => 1);
  let lambda = 0;
  for (let it = 0; it < 50; it++) {
    const u = M.map((row) => dot(row, v));
    const norm = Math.sqrt(dot(u, u));
    if (!norm) return 0;
    lambda = norm / Math.sqrt(dot(v, v));
    v = u.map((x) => x / norm);
  }
  return lambda;
}

/**
 * A safe gradient-descent step size for the current data: the loss’s
 * curvature never exceeds that of its quadratic bound ¼ Σ ddᵀ + λI.
 */
export function stepSize(pool: Trajectory[], data: Comparison[], l2: number): number {
  const M = Array.from({ length: NF }, (_, i) => Array.from({ length: NF }, (_, j) => (i === j ? l2 : 0)));
  for (const { a, b } of data) {
    const d = pool[a].phi.map((v, k) => v - pool[b].phi[k]);
    for (let i = 0; i < NF; i++) for (let j = 0; j < NF; j++) M[i][j] += 0.25 * d[i] * d[j];
  }
  return 1 / largestEigenvalue(M);
}

/** Fit w by gradient descent from a starting point. */
export function fitBT(
  pool: Trajectory[],
  data: Comparison[],
  opts: Partial<typeof BT_DEFAULTS> & { w0?: number[] } = {}
): number[] {
  const { l2, iters } = { ...BT_DEFAULTS, ...opts };
  const w = opts.w0 ? [...opts.w0] : new Array(NF).fill(0);
  const lr = stepSize(pool, data, l2);
  for (let i = 0; i < iters; i++) gdStep(w, pool, data, lr, l2);
  return w;
}

/** Hessian of the loss at w (the Laplace posterior precision). */
export function btHessian(w: ArrayLike<number>, pool: Trajectory[], data: Comparison[], l2: number): number[][] {
  const H = Array.from({ length: NF }, (_, i) => Array.from({ length: NF }, (_, j) => (i === j ? l2 : 0)));
  for (const { a, b } of data) {
    const d = pool[a].phi.map((v, k) => v - pool[b].phi[k]);
    const p = sigmoid(dot(w, d));
    const s = p * (1 - p);
    for (let i = 0; i < NF; i++) for (let j = 0; j < NF; j++) H[i][j] += s * d[i] * d[j];
  }
  return H;
}

/** Inverse of a small symmetric positive-definite matrix (Gauss–Jordan). */
export function invert(M: number[][]): number[][] {
  const n = M.length;
  const A = M.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    [A[col], A[piv]] = [A[piv], A[col]];
    const d = A[col][col];
    for (let j = 0; j < 2 * n; j++) A[col][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = A[r][col];
      if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[col][j];
    }
  }
  return A.map((row) => row.slice(n));
}

/** Posterior mean probability and the variance of the margin R(A) − R(B) for a pair. */
export function pairBelief(w: ArrayLike<number>, cov: number[][], pa: number[], pb: number[]): { p: number; v: number } {
  const d = pa.map((x, k) => x - pb[k]);
  const mu = dot(w, d);
  let v = 0;
  for (let i = 0; i < NF; i++) for (let j = 0; j < NF; j++) v += d[i] * cov[i][j] * d[j];
  // probit approximation to the posterior predictive
  const p = sigmoid(mu / Math.sqrt(1 + (Math.PI * v) / 8));
  return { p, v };
}

/**
 * Pick the next pair to ask about. Active: among `candidates` random pairs, the
 * one with the most expected information — the model is unsure of the answer
 * (p near ½) and that uncertainty comes from not knowing w (large margin
 * variance). Random: a uniformly random pair.
 */
export function choosePair(
  pool: Trajectory[],
  w: ArrayLike<number>,
  cov: number[][],
  active: boolean,
  rng: Rng,
  candidates = 150
): [number, number] {
  const rand = (): [number, number] => {
    const a = randInt(rng, pool.length);
    let b = randInt(rng, pool.length - 1);
    if (b >= a) b++;
    return [a, b];
  };
  if (!active) return rand();
  let best = rand();
  let bestScore = -Infinity;
  for (let i = 0; i < candidates; i++) {
    const pair = rand();
    const { p, v } = pairBelief(w, cov, pool[pair[0]].phi, pool[pair[1]].phi);
    const score = p * (1 - p) * Math.log1p(v);
    if (score > bestScore) {
      bestScore = score;
      best = pair;
    }
  }
  return best;
}

/** A simulated human with a hidden reward, answering with Bradley–Terry noise. */
export function simulatedAnswer(wTrue: ArrayLike<number>, pa: number[], pb: number[], rng: Rng): number {
  const p = sigmoid(dot(wTrue, pa) - dot(wTrue, pb));
  return rng() < p ? 1 : 0;
}

/** Fraction of pairs on which two rewards agree about which trajectory is better (a tie counts ½). */
export function agreement(w: ArrayLike<number>, wTrue: ArrayLike<number>, pool: Trajectory[], pairs: [number, number][]): number {
  let agree = 0;
  let n = 0;
  for (const [a, b] of pairs) {
    const t = dot(wTrue, pool[a].phi) - dot(wTrue, pool[b].phi);
    if (Math.abs(t) < 1e-9) continue;
    const m = dot(w, pool[a].phi) - dot(w, pool[b].phi);
    n++;
    if (m * t > 0) agree++;
    else if (m === 0) agree += 0.5;
  }
  return n ? agree / n : 0;
}

/** Fixed random pairs for measuring agreement. */
export function heldOutPairs(poolSize: number, n: number, seed = 99): [number, number][] {
  const rng = mulberry32(seed);
  const out: [number, number][] = [];
  while (out.length < n) {
    const a = randInt(rng, poolSize);
    const b = randInt(rng, poolSize);
    if (a !== b) out.push([a, b]);
  }
  return out;
}

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const na = Math.sqrt(dot(a, a));
  const nb = Math.sqrt(dot(b, b));
  return na && nb ? dot(a, b) / (na * nb) : 0;
}

/**
 * Leave-one-out accuracy of the model on the reader’s own decisive comparisons:
 * refit without each one and check whether the model predicts it.
 */
export function leaveOneOutAccuracy(pool: Trajectory[], data: Comparison[], w0: number[]): number {
  const decisive = data.map((d, i) => [d, i] as const).filter(([d]) => d.y !== 0.5);
  if (decisive.length < 3) return NaN;
  let right = 0;
  for (const [d, i] of decisive) {
    const rest = data.filter((_, j) => j !== i);
    const w = fitBT(pool, rest, { w0, iters: 120 });
    const z = dot(w, pool[d.a].phi) - dot(w, pool[d.b].phi);
    if ((z > 0 ? 1 : 0) === d.y) right++;
  }
  return right / decisive.length;
}

export interface TasteId {
  id: 'flowers' | 'safety' | 'swimmer' | 'road';
  label: string;
  description: string;
  w: number[];
}

/** Hidden rewards for the simulated human: weights on flowers, river, cliff edge, rocks, road. */
export const TASTES: TasteId[] = [
  { id: 'flowers', label: 'Loves flowers', description: 'walk through the flower beds, keep off the cliff edge', w: [14, 0, -6, 0, 0] },
  { id: 'safety', label: 'Safety first', description: 'stay away from the river and the cliff edge', w: [0, -12, -12, -2, 0] },
  { id: 'swimmer', label: 'Swimmer', description: 'follow the river, avoid the rocks', w: [0, 12, 0, -8, 0] },
  { id: 'road', label: 'Road walker', description: 'stick to the old road, avoid the river', w: [0, -6, 0, 0, 14] },
];

/**
 * Average agreement curve over several simulated runs, for comparing active and
 * random querying. Returns agreement after 0 … `n` comparisons.
 */
export function agreementCurve(
  pool: Trajectory[],
  wTrue: number[],
  pairs: [number, number][],
  n: number,
  active: boolean,
  seed: number
): number[] {
  const rng = mulberry32(seed);
  const data: Comparison[] = [];
  let w = new Array(NF).fill(0);
  const curve = [agreement(w, wTrue, pool, pairs)];
  for (let i = 0; i < n; i++) {
    const cov = invert(btHessian(w, pool, data, BT_DEFAULTS.l2));
    const [a, b] = choosePair(pool, w, cov, active, rng);
    data.push({ a, b, y: simulatedAnswer(wTrue, pool[a].phi, pool[b].phi, rng) });
    w = fitBT(pool, data, { w0: w, iters: 150 });
    curve.push(agreement(w, wTrue, pool, pairs));
  }
  return curve;
}
