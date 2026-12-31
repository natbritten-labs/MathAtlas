/**
 * One photograph sent dot by dot as flashes, each flash one bit, through a channel that turns every flash
 * into the other kind with chance p (the binary symmetric channel).
 *
 * Every flash keeps its own piece of luck, a number from 0 to 1, and comes out wrong when that is below p.
 * So turning the noise up only ever adds wrong flashes, and the picture can be read again at any p.
 */
import { encodePixel } from './hadamard';
import { MARS } from './mars';
import { makeRng } from './random';

/** `plain`: the six bits of the grey level. `repeat`: those six, five times over. `code`: one of the 64 patterns. */
export type Way = 'plain' | 'repeat' | 'code';
export const FLASHES: Record<Way, number> = { plain: 6, repeat: 30, code: 32 };
/** Room kept for the luck of each dot's flashes, whichever way they are sent */
const MOST = 32;

const PATTERNS = Uint8Array.from(Array.from({ length: 64 }, (_, v) => encodePixel(v)).flat());

/** Flash j, 0 or 1, of a dot with this grey level */
export const flash = (grey: number, way: Way, j: number): number => (way === 'code' ? PATTERNS[grey * MOST + j] : (grey >> (j % 6)) & 1);

/** In how many places the flashes that arrived differ from what this grey level would have sent */
export function apart(received: ArrayLike<number>, grey: number, way: Way): number {
  let n = 0;
  for (let j = 0; j < FLASHES[way]; j++) n += received[j] ^ flash(grey, way, j);
  return n;
}

const sums = new Int32Array(MOST);

/** The grey level read from the flashes that arrived: as they stand, by majority, or by the nearest pattern */
export function read(received: ArrayLike<number>, way: Way): number {
  if (way !== 'code') {
    let grey = 0;
    for (let i = 0; i < 6; i++) {
      let ones = 0;
      for (let j = i; j < FLASHES[way]; j += 6) ones += received[j];
      if (ones * 12 > FLASHES[way]) grey |= 1 << i;
    }
    return grey;
  }
  // The fast Hadamard transform compares with all 64 patterns at once
  for (let j = 0; j < MOST; j++) sums[j] = 1 - 2 * received[j];
  for (let half = 1; half < MOST; half *= 2) {
    for (let i = 0; i < MOST; i++) {
      if (i & half) continue;
      const [x, y] = [sums[i], sums[i + half]];
      sums[i] = x + y;
      sums[i + half] = x - y;
    }
  }
  let best = 0;
  for (let i = 1; i < MOST; i++) if (Math.abs(sums[i]) > Math.abs(sums[best])) best = i;
  return best + (sums[best] < 0 ? 32 : 0);
}

export interface Reception {
  /** The luck of flash j of a dot, in the sending now on its way */
  luck(dot: number, j: number): number;
  /** The luck of flash j of a dot, as it last arrived */
  had(dot: number, j: number): number;
  /** Send a dot again, with fresh luck */
  send(dot: number): void;
  /** What was sent has arrived, and from now on counts for this dot */
  arrive(dot: number): void;
  /** The flashes of a dot as they last arrived */
  received(dot: number, way: Way, p: number): Uint8Array;
  /** The grey level those flashes are read as */
  grey(dot: number, way: Way, p: number): number;
}

/** A sending of the photograph of Mars that can be read at any noise level, and renewed dot by dot */
export function receivePhotograph(seed: number): Reception {
  const rng = makeRng(seed);
  const coming = Float32Array.from({ length: MARS.length * MOST }, rng);
  const here = coming.slice();
  const bits = new Uint8Array(MOST);
  const received = (dot: number, way: Way, p: number) => {
    for (let j = 0; j < FLASHES[way]; j++) bits[j] = flash(MARS[dot], way, j) ^ (here[dot * MOST + j] < p ? 1 : 0);
    return bits;
  };
  return {
    luck: (dot, j) => coming[dot * MOST + j],
    had: (dot, j) => here[dot * MOST + j],
    send(dot) { for (let j = 0; j < MOST; j++) coming[dot * MOST + j] = rng(); },
    arrive(dot) { for (let j = dot * MOST; j < (dot + 1) * MOST; j++) here[j] = coming[j]; },
    received: (dot, way, p) => received(dot, way, p).slice(0, FLASHES[way]),
    grey: (dot, way, p) => read(received(dot, way, p), way),
  };
}
