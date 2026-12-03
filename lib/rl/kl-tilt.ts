/**
 * The KL leash: optimising a learned (proxy) reward while staying close to a
 * reference policy.
 *
 * Responses live on a line, discretised into bins. The reference policy π_ref
 * (the pretrained model) is a distribution over them; the true reward is what
 * people actually want; the proxy is a learned reward model that matches the
 * truth where π_ref has plenty of data but has spurious bumps in the tails.
 *
 * The KL-regularised objective max_π E_π[r] − β KL(π ‖ π_ref) has the closed
 * form π*(y) ∝ π_ref(y) exp(r(y) / β). Best-of-n sampling (draw n responses from
 * π_ref, keep the one the proxy likes best) is the other common way to trade
 * reward for distance; its KL from π_ref is log n − (n − 1)/n for a continuous
 * reward with no ties.
 */

export const N_BINS = 200;
export const BIN_Y: readonly number[] = Array.from({ length: N_BINS }, (_, i) => (i + 0.5) / N_BINS);

export type RefShape = 'broad' | 'narrow' | 'two-modes';

const gauss = (y: number, m: number, s: number) => Math.exp(-((y - m) ** 2) / (2 * s * s));

function normalise(p: number[]): number[] {
  const z = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / z);
}

/** Reference policy over the bins (sums to 1). */
export function referencePolicy(shape: RefShape, ys: readonly number[] = BIN_Y): number[] {
  const raw = ys.map((y) => {
    switch (shape) {
      case 'narrow':
        return gauss(y, 0.36, 0.07);
      case 'two-modes':
        return gauss(y, 0.24, 0.06) + 0.8 * gauss(y, 0.5, 0.07);
      default:
        return gauss(y, 0.36, 0.12);
    }
  });
  return normalise(raw);
}

/** The true reward: highest for responses a little to the right of where π_ref sits. */
export function trueReward(y: number): number {
  return gauss(y, 0.6, 0.17);
}

export interface Bump {
  /** Centre on the response axis, 0 … 1. */
  c: number;
  /** Height of the reward model’s error there (positive = overrated). */
  h: number;
}

export const DEFAULT_BUMPS: Bump[] = [
  { c: 0.88, h: 1.2 },
  { c: 0.06, h: 0.45 },
];
const BUMP_WIDTH = 0.06;

/** Where the reward model starts to overrate responses, and how fast (a systematic bias). */
export const BIAS_START = 0.5;
export const BIAS_SLOPE = 1.2;

/**
 * Proxy reward: the truth plus the reward model’s errors — a systematic bias
 * that overrates responses past BIAS_START (think of a reward model that likes
 * longer answers too much) and local bumps — all shrunk by `shrink` (more
 * preference data → smaller errors). The errors sit where π_ref rarely goes,
 * because that is where the reward model saw little data.
 */
export function proxyReward(y: number, bumps: readonly Bump[], shrink = 1): number {
  let err = BIAS_SLOPE * Math.max(0, y - BIAS_START);
  for (const b of bumps) err += b.h * gauss(y, b.c, BUMP_WIDTH);
  return trueReward(y) + shrink * err;
}

export function tabulate(f: (y: number) => number, ys: readonly number[] = BIN_Y): number[] {
  return ys.map(f);
}

/** π*(y) ∝ π_ref(y) exp(r(y) / β), computed stably. β = ∞ gives π_ref. */
export function tilt(ref: readonly number[], r: readonly number[], beta: number): number[] {
  if (!Number.isFinite(beta)) return [...ref];
  let m = -Infinity;
  for (let i = 0; i < ref.length; i++) if (ref[i] > 0) m = Math.max(m, r[i] / beta);
  const p = ref.map((q, i) => (q > 0 ? q * Math.exp(r[i] / beta - m) : 0));
  return normalise(p);
}

/** KL(p ‖ q) in nats. */
export function kl(p: readonly number[], q: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) if (p[i] > 0) s += p[i] * Math.log(p[i] / q[i]);
  return Math.max(0, s);
}

export function expectation(p: readonly number[], f: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) s += p[i] * f[i];
  return s;
}

export interface FrontierPoint {
  beta: number;
  kl: number;
  proxy: number;
  gold: number;
}

/** β values from `hi` down to `lo`, evenly spaced in log β. */
export function betaGrid(n = 240, hi = 10, lo = 0.002): number[] {
  return Array.from({ length: n }, (_, i) => hi * (lo / hi) ** (i / (n - 1)));
}

/** The overoptimisation curves: KL, expected proxy and expected true reward along the β path. */
export function klFrontier(ref: readonly number[], proxy: readonly number[], gold: readonly number[], betas: readonly number[]): FrontierPoint[] {
  return betas.map((beta) => {
    const p = tilt(ref, proxy, beta);
    return { beta, kl: kl(p, ref), proxy: expectation(p, proxy), gold: expectation(p, gold) };
  });
}

/** The point of the frontier with the highest true reward. */
export function goldPeak(front: readonly FrontierPoint[]): FrontierPoint {
  return front.reduce((best, p) => (p.gold > best.gold ? p : best), front[0]);
}

/** KL of best-of-n from the reference, for a continuous reward with no ties. */
export function bestOfNKL(n: number): number {
  return Math.log(n) - (n - 1) / n;
}

/**
 * The distribution of the best of n samples from `ref`, ranked by `score`:
 * P(best = i) = F(i)ⁿ − F(i⁻)ⁿ, where F accumulates `ref` in increasing score.
 */
export function bestOfN(ref: readonly number[], score: readonly number[], n: number): number[] {
  const order = ref.map((_, i) => i).sort((a, b) => score[a] - score[b]);
  const p = new Array(ref.length).fill(0);
  let F = 0;
  for (const i of order) {
    const F2 = Math.min(1, F + ref[i]);
    p[i] = F2 ** n - F ** n;
    F = F2;
  }
  return p;
}

export interface BestOfNPoint {
  n: number;
  /** Analytic KL, log n − (n − 1)/n. */
  kl: number;
  proxy: number;
  gold: number;
}

export function bestOfNCurve(ref: readonly number[], proxy: readonly number[], gold: readonly number[], ns: readonly number[]): BestOfNPoint[] {
  return ns.map((n) => {
    const p = bestOfN(ref, proxy, n);
    return { n, kl: bestOfNKL(n), proxy: expectation(p, proxy), gold: expectation(p, gold) };
  });
}

/** n = 1, 2, 4, … up to `max`, with a few values in between. */
export function nGrid(max = 4096): number[] {
  const out: number[] = [];
  for (let k = 0; 2 ** k <= max; k += 0.25) {
    const n = Math.round(2 ** k);
    if (!out.includes(n)) out.push(n);
  }
  return out;
}
