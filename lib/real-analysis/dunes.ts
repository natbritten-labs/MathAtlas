/**
 * Two dune crests that can be magnified as far as you like. A crest is a sum of waves. A lens on it lists those waves
 * as they look from one point of the crest: how high and how quick on the screen, and where in their swing. The point is an
 * exact fraction, so the places in the swing are exact too, and every other number in the list has an ordinary size.
 */
import { BITS, type Spot } from './microscope';
import { toNumber } from './rational';

export type Shape = 'cosine' | 'tent';
export interface Rough { a: number; b: number; shape: Shape; /** How many waves are added up, or Infinity */ waves: number }
/** A wave: height, half-turns for each unit along, and the half-turn it starts at */
export type Wave = readonly [size: number, speed: number, start: number];

/** All waves stand upright in the same proportion, in both dunes */
export const STEEPNESS = 0.35;
export const ROUGH: Rough = { a: 0.5, b: 3, shape: 'cosine', waves: Infinity };
/** The smooth crest is a sum of two waves */
export const SMOOTH: readonly Wave[] = [[0.8, 1, 0], [0.24, 2, -0.5]];
/** All waves return after this, as a multiple of 2^−BITS */
const PERIOD = BigInt(2) << BigInt(BITS);
const ONE = BigInt(1);

/** How heights are magnified when lengths are magnified `along` times: so that the crest in view keeps about the same height */
export const powerOf = ({ a, b }: Rough) => Math.min(1, -Math.log(a) / Math.log(b));

/** One number that swings like cos(πx), smoothly or in straight zigzags */
const wave = (shape: Shape, x: number) => (shape === 'cosine' ? Math.cos(Math.PI * x) : 1 - 2 * Math.abs(x - 2 * Math.round(x / 2)));
/** wave(p + d) − wave(p), without loss however small d is. p lies between −1 and 1. */
function change(shape: Shape, p: number, d: number): number {
  if (shape === 'cosine') return -2 * Math.sin(Math.PI * (p + d / 2)) * Math.sin((Math.PI * d) / 2);
  const s = p < 0 ? -1 : 1;
  const v = p + d;
  if (Math.abs(v) <= 1) return v * s >= 0 ? -2 * s * d : -2 * (Math.abs(v) - Math.abs(p));
  return wave('tent', v) - wave('tent', p);
}
const steep = (shape: Shape, p: number) => (shape === 'cosine' ? -Math.PI * Math.sin(Math.PI * p) : p < 0 ? 2 : -2);

interface LensWave { size: number; speed: number; phase: number; /** Which wave of the sum it is */ index: number }
export interface Lens {
  shape: Shape;
  waves: LensWave[];
  /** The waves far longer than the picture are straight lines in it. Together: the change for each unit along, for each
   *  unit along if every other one is turned about, and their height. The last two shape the sand beside the crest. */
  tilt: [number, number, number];
}
export interface View {
  centre: Spot;
  /** Magnification of lengths and of heights */
  along: number;
  up: number;
  /** Pixels that a height of 1 fills */
  pixels: number;
}

/** A wave less than a quarter of a pixel high is left out, and one of more than 0.6 is whole */
function kept(pixels: number): number {
  const t = Math.min(1, Math.max(0, (pixels - 0.25) / 0.35));
  return t * t * (3 - 2 * t);
}
/** Waves slower than this are straight across the whole picture */
const SLOW = 3 ** -9;

const reduce = (n: bigint) => {
  const r = ((n % PERIOD) + PERIOD) % PERIOD;
  const p = toNumber({ n: r, d: PERIOD }) * 2;
  return p > 1 ? p - 2 : p;
};

export function smoothLens({ centre, along, up }: View): Lens {
  const lens: Lens = { shape: 'cosine', waves: [], tilt: [0, 0, 0] };
  SMOOTH.forEach(([size, speed, start], index) => {
    const turn = reduce(centre * BigInt(speed)) + start;
    add(lens, { size: size * STEEPNESS * up, speed: speed / along, phase: turn > 1 ? turn - 2 : turn <= -1 ? turn + 2 : turn, index });
  });
  return lens;
}

/** `part(k)` lets wave k be added little by little */
export function roughLens({ a, b, shape, waves }: Rough, { centre, along, up, pixels }: View, part: (k: number) => number = () => 1): Lens {
  const lens: Lens = { shape, waves: [], tilt: [0, 0, 0] };
  const B = BigInt(b);
  let at = centre;
  for (let k = 0; k < Math.min(waves, 400); k++) {
    // Logarithms, because a^k alone can be too small for a double
    const size = STEEPNESS * Math.exp(k * Math.log(a) + Math.log(up));
    const speed = Math.exp(k * Math.log(b) - Math.log(along));
    const share = kept(size * pixels) * part(k);
    if (size * pixels < 0.25) break;
    if (share > 0) add(lens, { size: size * share, speed, phase: reduce(at), index: k });
    at = (at * B) % PERIOD;
  }
  return lens;
}
function add(lens: Lens, w: LensWave) {
  if (w.speed > SLOW) { lens.waves.push(w); return; }
  const slope = w.size * w.speed * steep(lens.shape, w.phase);
  lens.tilt[0] += slope;
  lens.tilt[1] += w.index === 0 ? 0 : w.index % 2 ? -slope : slope;
  lens.tilt[2] += w.size * w.speed * wave(lens.shape, w.phase);
}

/** The height of the crest at u, measured from its height at the centre, both as they are on the screen */
export const crestAt = ({ shape, waves, tilt }: Lens, u: number) => waves.reduce((sum, { size, speed, phase }) => sum + size * change(shape, phase, speed * u), tilt[0] * u);

/** The height of a dune at a place, in ordinary numbers and for the whole dune */
export function roughHeight({ a, b, shape, waves }: Rough, x: number, part: (k: number) => number = () => 1): number {
  let [sum, size, turn] = [0, STEEPNESS, x];
  for (let k = 0; k < Math.min(waves, 60) && size > 1e-12; k++, size *= a, turn = (turn * b) % 2) sum += size * part(k) * wave(shape, turn);
  return sum;
}
export const smoothHeight = (x: number) => STEEPNESS * SMOOTH.reduce((sum, [size, speed, start]) => sum + size * Math.cos(Math.PI * (speed * x + start)), 0);
export const smoothSlope = (x: number) => -STEEPNESS * Math.PI * SMOOTH.reduce((sum, [size, speed, start]) => sum + size * speed * Math.sin(Math.PI * (speed * x + start)), 0);

/** A place whose digits in base 3, after the point, are given: wave k is at the same point of its swing for the same digits after the k-th */
export function placeOf(digits: string): Spot {
  const n = [...digits].reduce((sum, d) => sum * BigInt(3) + BigInt(+d), BigInt(0));
  let d = ONE;
  for (let i = 0; i < digits.length; i++) d *= BigInt(3);
  return ((n * BigInt(2)) << BigInt(BITS)) / d - (ONE << BigInt(BITS));
}
