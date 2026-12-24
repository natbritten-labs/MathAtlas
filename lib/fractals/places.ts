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
