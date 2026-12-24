import { waysByConvolution } from '@/lib/goldbach/partitions';
import { boostTable } from '@/lib/goldbach/series';

/** How far the comet demos count. */
export const COMET_MAX = 200_000;

let ways: Uint32Array | null = null;
let boost: Float64Array | null = null;

/** ways(n) up to COMET_MAX, counted once and shared by the demos of a page. */
export const cometWays = (): Uint32Array => (ways ??= waysByConvolution(COMET_MAX));
export const cometBoost = (): Float64Array => (boost ??= boostTable(COMET_MAX));
