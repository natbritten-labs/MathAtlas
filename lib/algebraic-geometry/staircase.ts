/**
 * The blow-up of a round floor at its middle, built as a staircase. Every straight line through the middle is lifted
 * to a height given by its direction, and a curve drawn on the floor is carried up with it.
 *
 * A place on the stairs is a pair (r, a): the line with angle a to the x axis, −90° to 90°, and how far along it, with a sign.
 * Lengths are measured in floors: the floor has radius 1.
 */
import { transform } from './blowup';
import { compile, poly, terms, type Poly } from './poly';
import { qnum } from './rational';

/** Steps in half a turn. Step 0 and step STEPS lie over the same line of the floor, the upright one. */
export const STEPS = 48;
/** How high half a turn climbs */
export const TALL = 1.12;
const QUARTER = Math.PI / 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** The height of the line whose direction is the share u of the half-turn, when the floor is lifted by `lift` of the full amount. The steepest lines set off first. */
export const rise = (u: number, lift: number) => TALL * u * ease(1.5 * lift - 0.5 * (1 - u));
/** The angle of a step's middle line to the x axis */
export const stepAngle = (k: number) => (k / STEPS) * Math.PI - QUARTER;
/** The angle of the line through the middle and (x, y), from −90° up to 90° */
export const directionOf = (x: number, y: number) => (x === 0 ? QUARTER : Math.atan(y / x));
/** The step over a place of the floor */
export const stepOver = (x: number, y: number) => Math.round(((directionOf(x, y) + QUARTER) / Math.PI) * STEPS);

export type CurveId = 'loop' | 'cusp' | 'touch' | 'three';
export interface Curve {
  poly: Poly;
  /** One floor radius in units of the curve */
  reach: number;
  /** The smallest x on the curve */
  least: number;
  /** Runs along the curve. The slope y/x is a polynomial too, so it still has a value at the bad point. */
  at(t: number): { x: number; slope: number };
  /** Where the run enters the round floor, and where it leaves */
  from: number;
  to: number;
  /** When the run is at the bad point */
  through: number[];
}

/** The first t beyond `start` where the curve leaves the floor */
function edge(at: Curve['at'], reach: number, start: number, way: number): number {
  const out = (t: number) => { const { x, slope } = at(t); return Math.hypot(x, x * slope) > reach; };
  let b = start;
  while (!out(b)) b += way * 0.05;
  let a = b - way * 0.05;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (out(m)) b = m; else a = m; }
  return a;
}
const curve = (source: string, reach: number, least: number, through: number[], at: Curve['at']): Curve => ({
  poly: poly(source, 'xy'), reach, least, through, at,
  from: edge(at, reach, Math.min(...through), -1), to: edge(at, reach, Math.max(...through), 1),
});
const LOOP = curve('y^2 - x^2 - x^3', 1.5, -1, [-1, 1], (t) => ({ x: t * t - 1, slope: t }));
/** Each curve as it is on the floor at first, and then on the new floor after one lift, when one lift is not enough */
export const CURVES: Record<CurveId, Curve[]> = {
  loop: [LOOP],
  cusp: [curve('y^2 - x^3', 1.2, 0, [0], (t) => ({ x: t * t, slope: t }))],
  // With y = x·s this is s² = x² + x³: the loop again
  touch: [curve('y^2 - x^4 - x^5', 1.24, -1, [-1, 1], (t) => ({ x: t * t - 1, slope: t * (t * t - 1) })), LOOP],
  three: [curve('y^3 - x^2*y - x^4/2', 1.5, -Infinity, [-1, 0, 1], (t) => ({ x: 2 * (t ** 3 - t), slope: t }))],
};

/** A place on the lifted curve: its line's angle, and how far along that line, in floors */
export function onStairs(c: Curve, t: number): { r: number; a: number } {
  const { x, slope } = c.at(t);
  return { r: (x * Math.hypot(1, slope)) / c.reach, a: Math.atan(slope) };
}

/** The lifted curve as a sum of c · cosⁱa · sinʲa · rᵈ, with r in units of the curve: its equation at (r cos a, r sin a), with the new line r = 0 taken out as often as it occurs */
export function stripTerms({ poly: p }: Curve): { i: number; j: number; d: number; c: number }[] {
  // In the chart y = x·s the factor x is taken out m times, so a term xᵏ sʲ of it came from x^(k + m − j) yʲ
  const all = terms(p).map((t) => t.e[0] + t.e[1]);
  const m = Math.min(...all);
  return terms(transform(p, 'x')).map(({ e: [k, j], c }) => ({ i: k + m - j, j, d: k, c: qnum(c) }));
}

/** About how far a place on the stairs is from the lifted curve, in floors: the value of the equation over how fast it changes there. `pitch` is how much the stairs climb in one radian. */
export function farFrom(c: Curve, r: number, a: number, pitch: number): number {
  const [C, S, R] = [Math.cos(a), Math.sin(a), r * c.reach];
  let [g, gr, ga] = [0, 0, 0];
  for (const { i, j, d, c: k } of stripTerms(c)) {
    const [ci, sj, rd] = [C ** i, S ** j, R ** d];
    g += k * ci * sj * rd;
    if (d) gr += k * ci * sj * d * R ** (d - 1);
    ga += k * rd * ((j ? j * S ** (j - 1) * C * ci : 0) - (i ? i * C ** (i - 1) * S * sj : 0));
  }
  const turn = Math.hypot(r, pitch, 1e-6);
  // Halfway between two branches the equation does not change at all. The last term stands in for its bending there, and makes the distance right where two branches cross at a right angle.
  return Math.max(Math.abs(g) / Math.max(1e-9, Math.hypot(gr * c.reach, ga / turn, (Math.SQRT2 * g) / turn)), c.least / c.reach - r * C);
}

/** The value of the curve's own equation at a place of the floor, which is 0 on the curve */
export const valueAt = (c: Curve, x: number, y: number) => compile(c.poly)(x * c.reach, y * c.reach);
