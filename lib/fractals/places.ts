/**
 * Finding exact places in the Mandelbrot set. Each comes from an equation, solved to 400 bits by
 * Newton's method, so a coordinate can be checked rather than copied.
 */
import { divFixedPoint, fixedPoint, fromFixed, mulFixed, type FixedPoint } from './fixed';

const TWO = BigInt(2);
const add = (a: FixedPoint, b: FixedPoint): FixedPoint => ({ re: a.re + b.re, im: a.im + b.im });
const sub = (a: FixedPoint, b: FixedPoint): FixedPoint => ({ re: a.re - b.re, im: a.im - b.im });
const mul = (a: FixedPoint, b: FixedPoint): FixedPoint => ({ re: mulFixed(a.re, b.re) - mulFixed(a.im, b.im), im: mulFixed(a.re, b.im) + mulFixed(a.im, b.re) });
const twice = (a: FixedPoint): FixedPoint => ({ re: TWO * a.re, im: TWO * a.im });
const ONE = fixedPoint(1, 0);
export const sizeOf = (a: FixedPoint) => Math.hypot(fromFixed(a.re), fromFixed(a.im));

/** The critical orbit after n steps, and its derivative by c. */
function critical(c: FixedPoint, n: number): { z: FixedPoint; d: FixedPoint } {
  let z = fixedPoint(0, 0);
  let d = fixedPoint(0, 0);
  for (let k = 0; k < n; k++) {
    d = add(twice(mul(z, d)), ONE);
    z = add(mul(z, z), c);
  }
  return { z, d };
}

/** The centre of a component of the given period near a guess: 0 returns to 0 after `period` steps. */
export function findCentre(guess: FixedPoint, period: number, rounds = 40): FixedPoint | null {
  let c = guess;
  for (let k = 0; k < rounds; k++) {
    const { z, d } = critical(c, period);
    const step = divFixedPoint(z, d);
    c = sub(c, step);
    if (!(sizeOf(c) < 3)) return null;
    if (sizeOf(step) < 1e-110) return c;
  }
  return null;
}

/** A Misiurewicz point near a guess: 0 lands, after `before` steps, on a cycle of length `period`. */
export function findMisiurewicz(guess: FixedPoint, before: number, period: number, rounds = 60): FixedPoint | null {
  let c = guess;
  for (let k = 0; k < rounds; k++) {
    const a = critical(c, before);
    const b = critical(c, before + period);
    const step = divFixedPoint(sub(b.z, a.z), sub(b.d, a.d));
    c = sub(c, step);
    if (!(sizeOf(c) < 3)) return null;
    if (sizeOf(step) < 1e-110) return c;
  }
  return null;
}

export interface Place {
  name: string;
  half: number;
  steps: number;
  /** An ordinary pair of numbers, for a place that needs no more. */
  at?: readonly [number, number];
  /** A Misiurewicz point: a guess at it, and after how many steps 0 falls on a cycle of which length. */
  branch?: readonly [re: number, im: number, before: number, period: number];
  /** With `branch`: the centre of the small copy of this period next to the point. Newton's method started from the point finds it. */
  copy?: number;
  note: string;
}

/** Places worth a visit. The deep ones are solved for when asked, so their coordinates are not copied from anywhere. */
export const PLACES: readonly Place[] = [
  { name: 'The whole set', at: [-0.5, 0], half: 1.75, steps: 200, note: 'A heart-shaped body, a disc beside it, and smaller discs budding all round.' },
  { name: 'Seahorse Valley', at: [-0.7436438870371587, 0.1318259043091895], half: 0.0035, steps: 500, note: 'The cleft between the body and the largest disc, lined with spirals.' },
  { name: 'Elephant Valley', at: [0.2925, 0.0149], half: 0.012, steps: 800, note: 'The cleft on the other side of the body, with its procession of trunks.' },
  { name: 'A copy on the needle', at: [-1.7549, 0], half: 0.04, steps: 500, note: 'The largest small copy of the whole set, two thirds of the way along the needle that runs out along the axis.' },
  { name: 'A spiral centre', branch: [-0.775, 0.137, 24, 2], half: 2e-9, steps: 3000, note: 'Zoom in on this point as far as you like: the spiral looks the same at every depth.' },
  { name: 'A point with three arms', branch: [-0.1011, 0.9563, 4, 1], half: 1e-7, steps: 500, note: 'Where three branches meet. Magnify by about 1.33 and the picture returns, turned.' },
  { name: 'Hidden in the spiral', branch: [-0.775, 0.137, 24, 2], copy: 600, half: 3.2e-21, steps: 12000, note: 'A copy of the whole set beside the centre of the spiral, some sextillion times smaller than the first.' },
  { name: 'Rings within rings', branch: [-0.1011, 0.9563, 4, 1], copy: 200, half: 4e-38, steps: 2000, note: 'The surroundings of a copy still far too small to see. Closer in, the number of arms doubles again and again.' },
  { name: 'The copy at the middle', branch: [-0.1011, 0.9563, 4, 1], copy: 200, half: 2.4e-50, steps: 3000, note: 'The same centre as the rings, a million million times closer.' },
];

/** The centre of a place, to 400 bits. */
export function locate(place: Place): FixedPoint {
  if (place.at) return fixedPoint(place.at[0], place.at[1]);
  const [re, im, before, period] = place.branch!;
  const branch = findMisiurewicz(fixedPoint(re, im), before, period)!;
  return place.copy ? findCentre(branch, place.copy)! : branch;
}

/** The picture at a Misiurewicz point repeats each time it is magnified by this much: the size of the derivative round the cycle 0 falls on. */
export function repeatRatio(place: Place): number {
  const [re, im, before, period] = place.branch!;
  const c = findMisiurewicz(fixedPoint(re, im), before, period)!;
  let { z } = critical(c, before);
  let ratio = 1;
  for (let k = 0; k < period; k++) {
    ratio *= 2 * sizeOf(z);
    z = add(mul(z, z), c);
  }
  return ratio;
}
