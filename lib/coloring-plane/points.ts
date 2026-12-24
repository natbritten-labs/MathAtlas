import { ONE, Surd, ZERO } from './surd';

/** A point of the plane, or a rotation written as the point it sends (1, 0) to. */
export interface Point {
  x: Surd;
  y: Surd;
}

export const point = (x: Surd, y: Surd): Point => ({ x, y });
export const ORIGIN: Point = { x: ZERO, y: ZERO };
export const keyOf = (p: Point): string => `${p.x.key}|${p.y.key}`;

export const add = (p: Point, q: Point): Point => ({ x: p.x.plus(q.x), y: p.y.plus(q.y) });
export const subtract = (p: Point, q: Point): Point => ({ x: p.x.minus(q.x), y: p.y.minus(q.y) });
/** Complex multiplication: turn p by the angle of `turn`. */
export const rotate = (p: Point, turn: Point): Point => ({
  x: p.x.times(turn.x).minus(p.y.times(turn.y)),
  y: p.x.times(turn.y).plus(p.y.times(turn.x)),
});
export const rotateAbout = (p: Point, centre: Point, turn: Point): Point => add(centre, rotate(subtract(p, centre), turn));
export const lengthSquared = (p: Point): Surd => p.x.times(p.x).plus(p.y.times(p.y));
/** The test everything rests on: is the distance exactly 1? */
export const unitApart = (p: Point, q: Point): boolean => lengthSquared(subtract(p, q)).equals(ONE);

/** Sixty degrees. */
export const SIXTH: Point = point(Surd.of(1, 2), Surd.root(3, 1, 2));
/** The turn of the Moser spindle: 2 arcsin(1/√12), which brings two points √3 from the centre exactly 1 apart. */
export const SPINDLE_TURN: Point = point(Surd.of(5, 6), Surd.root(11, 1, 6));
/** Half of it, arcsin(1/√12). */
export const HALF_SPINDLE_TURN: Point = point(Surd.root(33, 1, 6), Surd.root(3, 1, 6));
/** 2 arcsin(1/4): brings two points 2 from the centre exactly 1 apart. */
export const QUARTER_TURN: Point = point(Surd.of(7, 8), Surd.root(15, 1, 8));
/** 2 arcsin(1/8): brings two points 4 from the centre exactly 1 apart. */
export const EIGHTH_TURN: Point = point(Surd.of(31, 32), Surd.root(7, 3, 32));

export function power(turn: Point, n: number): Point {
  const base = n < 0 ? point(turn.x, turn.y.negate()) : turn;
  let out: Point = point(ONE, ZERO);
  for (let i = 0; i < Math.abs(n); i++) out = rotate(out, base);
  return out;
}

/** Each point once, in order of first appearance. */
export function merge(...sets: readonly (readonly Point[])[]): Point[] {
  const seen = new Map<string, Point>();
  for (const s of sets) for (const p of s) if (!seen.has(keyOf(p))) seen.set(keyOf(p), p);
  return [...seen.values()];
}

/** Every sum of a point of one set and a point of the other. */
export const minkowskiSum = (a: readonly Point[], b: readonly Point[]): Point[] => merge(a.flatMap((p) => b.map((q) => add(p, q))));

/** The points no further from the origin than √limit. Points exactly on the rim are kept, and that is decided exactly. */
export function trim(points: readonly Point[], limit: Surd): Point[] {
  return points.filter((p) => {
    const d = lengthSquared(p);
    return d.equals(limit) || d.value < limit.value;
  });
}
