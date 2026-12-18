/**
 * Random walks: gambler's ruin, Pólya's return problem in one, two and three dimensions, and the
 * arcsine law for the time a walk spends ahead.
 */

import { logGamma } from '@/lib/statistics/distributions';
import type { Rng } from './random';

// ---------------------------------------------------------------------------
// Gambler's ruin
// ---------------------------------------------------------------------------

/** P(reach N before 0) starting from k, winning each bet of 1 with probability p. */
export function ruinWinProbability(k: number, N: number, p: number): number {
  if (k <= 0) return 0;
  if (k >= N) return 1;
  if (Math.abs(p - 0.5) < 1e-12) return k / N;
  const r = (1 - p) / p;
  // Written to stay finite when r is large or small.
  if (r > 1) return (Math.pow(r, k - N) - Math.pow(r, -N)) / (1 - Math.pow(r, -N));
  return (1 - Math.pow(r, k)) / (1 - Math.pow(r, N));
}

/** Expected number of bets until the walk hits 0 or N. */
export function ruinExpectedDuration(k: number, N: number, p: number): number {
  if (k <= 0 || k >= N) return 0;
  if (Math.abs(p - 0.5) < 1e-12) return k * (N - k);
  const q = 1 - p;
  return k / (q - p) - (N / (q - p)) * ruinWinProbability(k, N, p);
}

/** One gambler: the fortune after each bet until 0 or N (capped at maxSteps). */
export function ruinPath(rng: Rng, k: number, N: number, p: number, maxSteps = 100_000): number[] {
  const path = [k];
  let x = k;
  while (x > 0 && x < N && path.length <= maxSteps) {
    x += rng() < p ? 1 : -1;
    path.push(x);
  }
  return path;
}

// ---------------------------------------------------------------------------
// Return to the origin
// ---------------------------------------------------------------------------

function logChooseCentral(n: number): number {
  return logGamma(2 * n + 1) - 2 * logGamma(n + 1);
}

/**
 * u[n] = P(the simple walk on Zᵈ is at the origin after 2n steps), for n = 0..maxN.
 * In two dimensions the walk is two independent one-dimensional walks after a 45° rotation, so
 * u is the one-dimensional value squared. In three it is a sum over the split of steps.
 */
export function originProbabilities(d: 1 | 2 | 3, maxN: number): number[] {
  const u: number[] = [1];
  for (let n = 1; n <= maxN; n++) {
    const one = Math.exp(logChooseCentral(n) - 2 * n * Math.log(2));
    if (d === 1) u.push(one);
    else if (d === 2) u.push(one * one);
    else {
      let s = 0;
      const lf = logGamma(n + 1);
      for (let i = 0; i <= n; i++)
        for (let j = 0; i + j <= n; j++) {
          const k = n - i - j;
          s += Math.exp(2 * (lf - logGamma(i + 1) - logGamma(j + 1) - logGamma(k + 1)) - n * Math.log(9));
        }
      u.push(one * s);
    }
  }
  return u;
}

/**
 * P(the walk has returned to the origin by step 2n), for n = 0..maxN, from the renewal equation
 * u[n] = Σ f[k] u[n − k] that links being at the origin to returning there for the first time.
 */
export function returnByStep(d: 1 | 2 | 3, maxN: number): number[] {
  const u = originProbabilities(d, maxN);
  const f: number[] = [0];
  const cumulative: number[] = [0];
  for (let n = 1; n <= maxN; n++) {
    let s = u[n];
    for (let k = 1; k < n; k++) s -= f[k] * u[n - k];
    f.push(s);
    cumulative.push(cumulative[n - 1] + s);
  }
  return cumulative;
}

/** Pólya's constant for d = 3: the walk ever returns with probability 1 − 1/u(3) ≈ 0.3405. */
export const POLYA_3D = 0.3405373296;

/** Simulate walkers on Zᵈ for 2·maxN steps: the share that have returned by each even step. */
export function simulateReturns(rng: Rng, d: 1 | 2 | 3, walkers: number, maxN: number): number[] {
  const firstReturn = new Array<number>(maxN + 1).fill(0);
  const pos = new Array<number>(d);
  for (let w = 0; w < walkers; w++) {
    pos.fill(0);
    for (let step = 1; step <= 2 * maxN; step++) {
      const axis = Math.floor(rng() * d);
      pos[axis] += rng() < 0.5 ? 1 : -1;
      if (step % 2 === 0 && pos.every((c) => c === 0)) {
        firstReturn[step / 2]++;
        break;
      }
    }
  }
  const out: number[] = [0];
  for (let n = 1; n <= maxN; n++) out.push(out[n - 1] + firstReturn[n] / walkers);
  return out;
}

// ---------------------------------------------------------------------------
// The arcsine law
// ---------------------------------------------------------------------------

/** A ±1 walk of the given length, starting at 0 (the positions, length steps + 1). */
export function walkPath(rng: Rng, steps: number, p = 0.5): number[] {
  const path = [0];
  for (let i = 0; i < steps; i++) path.push(path[i] + (rng() < p ? 1 : -1));
  return path;
}

/** Steps whose edge lies above the axis (S before or after the step positive). Always even for even lengths. */
export function stepsAhead(path: readonly number[]): number {
  let k = 0;
  for (let i = 1; i < path.length; i++) if (path[i - 1] > 0 || path[i] > 0) k++;
  return k;
}

/** Chung–Feller: P(exactly 2k of 2n steps above the axis) = u(k) u(n − k), for k = 0..n. */
export function aheadDistribution(n: number): number[] {
  const u = originProbabilities(1, n);
  return Array.from({ length: n + 1 }, (_, k) => u[k] * u[n - k]);
}

/** The arcsine density 1/(π√(x(1 − x))) on (0, 1). */
export function arcsineDensity(x: number): number {
  return x > 0 && x < 1 ? 1 / (Math.PI * Math.sqrt(x * (1 - x))) : 0;
}

/** The arcsine distribution function (2/π) arcsin √x. */
export function arcsineCdf(x: number): number {
  return x <= 0 ? 0 : x >= 1 ? 1 : (2 / Math.PI) * Math.asin(Math.sqrt(x));
}
