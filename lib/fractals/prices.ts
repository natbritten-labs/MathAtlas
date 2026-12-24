/** Price charts taken apart: which of their features need more than coin tosses? */
import { gaussian, makeRandom } from '@/lib/quantum-mechanics/random';

export const logReturns = (prices: readonly number[]) => prices.slice(1).map((p, k) => Math.log(p / prices[k]));

/** A random order of the same numbers. */
export function shuffled(values: readonly number[], seed: number): number[] {
  const rand = makeRandom(seed);
  const out = [...values];
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}

export function meanAndSpread(values: readonly number[]): { mean: number; spread: number } {
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return { mean, spread: Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length) };
}

/** Normal numbers with the same average and spread. */
export function normalLike(values: readonly number[], seed: number): number[] {
  const { mean, spread } = meanAndSpread(values);
  const rand = makeRandom(seed);
  return values.map(() => mean + spread * gaussian(rand));
}

/** Running total, starting from 0. */
export function runningSum(values: readonly number[]): number[] {
  const out = [0];
  for (const v of values) out.push(out[out.length - 1] + v);
  return out;
}

/** How strongly the size of one day's move goes with the size of the move `lag` days later: 1 perfectly, 0 not at all. */
export function sizeMemory(returns: readonly number[], lag: number): number {
  const size = returns.map(Math.abs);
  const { mean, spread } = meanAndSpread(size);
  let s = 0;
  for (let k = 0; k + lag < size.length; k++) s += (size[k] - mean) * (size[k + lag] - mean);
  return s / size.length / spread ** 2;
}

/** The largest move, in units of the spread. */
export function largestMove(returns: readonly number[]): number {
  const { mean, spread } = meanAndSpread(returns);
  return Math.max(...returns.map((r) => Math.abs(r - mean))) / spread;
}
