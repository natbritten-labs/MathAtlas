/**
 * Finding small copies of the Mandelbrot set to dive towards, for the room that opens the module.
 * Every copy has a centre c for which 0 comes back to 0 after `period` steps of z → z² + c.
 */
import { fixedPoint, fromFixed, mulFixed, parseFixed, toFixed, type FixedPoint } from './fixed';

export interface Copy {
  centre: FixedPoint;
  period: number;
  /** How large the copy is next to the whole set, and how it is turned: one complex number */
  size: readonly [re: number, im: number];
}

const TWO = BigInt(2);

/** The points 0, c, c² + c, … as ordinary numbers, each worked out from exact ones. */
function* orbit(c: FixedPoint): Generator<[number, number]> {
  let { re, im } = fixedPoint(0, 0);
  for (;;) {
    yield [fromFixed(re), fromFixed(im)];
    const next = mulFixed(re, re) - mulFixed(im, im) + c.re;
    im = mulFixed(TWO * re, im) + c.im;
    re = next;
  }
}

/** The smallest period of a copy whose centre lies within about `radius` of c; 0 if there is none up to `most`. */
export function periodNear(c: FixedPoint, radius: number, most: number): number {
  let [dx, dy] = [0, 0];
  let n = 0;
  for (const [x, y] of orbit(c)) {
    const r2 = x * x + y * y;
    if (n > 0 && r2 < (dx * dx + dy * dy) * radius * radius) return n;
    if (r2 > 16 || n >= most) return 0;
    [dx, dy] = [2 * (x * dx - y * dy) + 1, 2 * (x * dy + y * dx)];
    n++;
  }
  return 0;
}

/** The c near a guess for which 0 comes back to 0 after `period` steps, by Newton's method. Null if it wanders off. */
function centreNear(guess: FixedPoint, period: number, radius: number): FixedPoint | null {
  let c = guess;
  for (let round = 0; round < 30; round++) {
    let [dx, dy] = [0, 0];
    let n = 0;
    let step: [number, number] = [0, 0];
    for (const [x, y] of orbit(c)) {
      if (n === period) {
        // The slope only has to be roughly right, because every round starts from an exact orbit
        const d2 = dx * dx + dy * dy;
        step = [(x * dx + y * dy) / d2, (y * dx - x * dy) / d2];
        break;
      }
      if (x * x + y * y > 1e4) return null;
      [dx, dy] = [2 * (x * dx - y * dy) + 1, 2 * (x * dy + y * dx)];
      n++;
    }
    const size = Math.hypot(...step);
    if (!Number.isFinite(size)) return null;
    c = shift(c, -step[0], -step[1]);
    if (Math.hypot(fromFixed(c.re - guess.re), fromFixed(c.im - guess.im)) > radius) return null;
    if (size < 1e-60) return c;
  }
  return null;
}

/** How a copy compares with the whole set, from the first terms of its renormalisation. */
export function sizeOfCopy(centre: FixedPoint, period: number): [number, number] {
  let [lx, ly, bx, by] = [1, 0, 1, 0];
  let n = 0;
  for (const [x, y] of orbit(centre)) {
    if (n === period) break;
    if (n > 0) {
      [lx, ly] = [2 * (x * lx - y * ly), 2 * (x * ly + y * lx)];
      const l2 = lx * lx + ly * ly;
      bx += lx / l2;
      by -= ly / l2;
    }
    n++;
  }
  const [sx, sy] = [lx * lx - ly * ly, 2 * lx * ly];
  const [px, py] = [bx * sx - by * sy, bx * sy + by * sx];
  const p2 = Math.hypot(px, py);
  return [px / p2 / p2, -py / p2 / p2];
}

/** The copy of lowest period near c, or null if the search fails. */
export function copyNear(c: FixedPoint, radius: number, most = 6000): Copy | null {
  const period = periodNear(c, radius, most);
  const centre = period ? centreNear(c, period, radius * 4) : null;
  return centre && { centre, period, size: sizeOfCopy(centre, period) };
}

export const shift = (c: FixedPoint, re: number, im: number): FixedPoint => ({ re: c.re + toFixed(re), im: c.im + toFixed(im) });

/** Three long ways down, each to a copy of the whole set too small for any ordinary number to point at. */
export const DIVES = [
  { re: '-0.7432364482727357754395972229152138592535', im: '0.1320515352076820439880300305905092372449', period: 544,
    found: 'The whole set again. If the first were as wide as the visible universe, this one would fit in your hand.' },
  { re: '-0.5617964987495409789666686182311532330905', im: '0.6429366254103637685381414386675277452977', period: 519,
    found: 'Here it is once more. If the first were as wide as the visible universe, this one would be a grain of sand.' },
  { re: '-0.7471359392896558324754183895857858171697', im: '0.1090788847729749199816909747668925274932', period: 668,
    found: 'And again. If the first were as wide as the visible universe, this one would be the size of a blood cell.' },
] as const;

/** The copy at the bottom of a dive, exactly: the decimals above are only a first guess at its centre. */
export function bottomOf({ re, im, period }: { re: string; im: string; period: number }): Copy {
  const centre = centreNear({ re: parseFixed(re)!, im: parseFixed(im)! }, period, 1e-30)!;
  return { centre, period, size: sizeOfCopy(centre, period) };
}
