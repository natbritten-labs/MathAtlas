import { waysByConvolution } from '@/lib/goldbach/partitions';
import { boostTable } from '@/lib/goldbach/series';

/** How far the comet demos count. */
export const COMET_MAX = 200_000;

/** A step for thinning out a scatter to about `most` dots that shares no factor with 2, 3, 5, 7 or 11, so every band stays in proportion. */
export function fairStride(count: number, most: number): number {
  let stride = Math.max(1, Math.ceil(count / most));
  while ([2, 3, 5, 7, 11].some((p) => stride % p === 0)) stride++;
  return stride;
}

let ways: Uint32Array | null = null;
let boost: Float64Array | null = null;

/** ways(n) up to COMET_MAX, counted once and shared by the demos of a page. */
export const cometWays = (): Uint32Array => (ways ??= waysByConvolution(COMET_MAX));
export const cometBoost = (): Float64Array => (boost ??= boostTable(COMET_MAX));
