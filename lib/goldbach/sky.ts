/**
 * Goldbach's comet as an object in space: one grain for every even number from 4 to a limit.
 *
 * Counts are unordered, p ≤ q, as in the lessons. The arrangement:
 *  - along the lake, a grain stands at √n / 10;
 *  - its height above the water is ways^RISE / 45, so a grain with more ways is always higher, and
 *    one with none would lie on the water;
 *  - towards or away from the viewer its place means nothing. The whole tail is swept in a curve, as
 *    real tails are, and each grain is shifted a little from it, which gives the tail a body to fly
 *    through. The shift is nil at the head, where single grains are read off.
 */
import { orderedByConvolution, primeTable } from './partitions';

const RISE = 0.8;
export const along = (n: number): number => Math.sqrt(n) / 10;
export const above = (ways: number): number => ways ** RISE / 45;
/** The even number that stands this far along */
export const evenAt = (x: number): number => Math.max(4, 2 * Math.round((10 * Math.max(0, x)) ** 2 / 2));

/** A fair scatter of 0 to 1 that needs no stored random numbers: neighbours land far apart */
const scatter = (i: number, by: number): number => (Math.imul(i, by) >>> 0) / 2 ** 32;

/** The curve of the whole tail, towards the viewer */
export const CURVE = 0.006;
export const sweep = (x: number): number => CURVE * x * x;

/** The shift of one grain from that curve. Four strands wind about it, most grains stay close to one, and a few stray. */
export function aside(n: number): number {
  const t = 0.985 * (2 * scatter(n >> 1, 2654435769) - 1);
  const settle = Math.min(1, Math.max(0, Math.log10(n / 60) / 1.8));
  const strand = Math.floor(4 * scatter(n >> 1, 3266489917)) * 1.7;
  return along(n) * settle * (0.028 * Math.log((1 + t) / (1 - t)) + 0.05 * Math.sin(along(n) * 0.17 + strand));
}

/** Which of 3, 5 and 7 divide n, as the bits 1, 2 and 4 */
export const divisors = (n: number): number => (n % 3 ? 0 : 1) + (n % 5 ? 0 : 2) + (n % 7 ? 0 : 4);

/** The grain of an even number has this place in the arrays */
export const grainOf = (n: number): number => n / 2 - 2;
export const numberOf = (grain: number): number => 2 * grain + 4;

export interface Comet {
  limit: number;
  /** ways[i] belongs to numberOf(i) */
  ways: Uint32Array;
  /** Four numbers a grain: along, above, towards the viewer, and its divisors plus a fraction that sets how bright it is drawn */
  places: Float32Array;
  /** 1 for a prime */
  primes: Uint8Array;
}

/** Count every even number from 4 to the limit by one convolution, and put each grain in its place */
export function buildComet(limit: number): Comet {
  const primes = primeTable(limit);
  const ordered = orderedByConvolution(limit, primes);
  const count = grainOf(limit) + 1;
  const ways = new Uint32Array(count);
  const places = new Float32Array(4 * count);
  for (let i = 0; i < count; i++) {
    const n = numberOf(i);
    ways[i] = (ordered[n] + primes[n / 2]) / 2;
    places.set([along(n), above(ways[i]), sweep(along(n)) + aside(n), divisors(n) + 0.98 * scatter(n >> 1, 1597334677)], 4 * i);
  }
  return { limit, ways, places, primes };
}
