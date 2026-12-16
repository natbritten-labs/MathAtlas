/**
 * Rigid-motion animation for symmetries of a figure centred at the origin.
 *
 * A symmetry is an isometry, so a transition between two states of a figure
 * should move it rigidly: rotations sweep each vertex along an arc, and
 * reflections flip the figure over its mirror line (a half-turn in 3D seen
 * from above). Linearly interpolating each vertex instead makes the figure
 * shrink in transit, and collapse to a point for a half-turn.
 */

import type { Point } from './geometry';

export type RigidMotion =
  | { kind: 'rotation'; angle: number }
  | { kind: 'reflection'; axisAngle: number };

const EPS = 1e-9;

/** +1 or -1: the sign of the turn taken by a rotation of angle `angle`. */
type Turn = 1 | -1;

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

/**
 * The isometry fixing the origin that carries `from[i]` to `to[i]`.
 *
 * Both point sets must be images of the same figure under isometries about the
 * origin, with `from[0]` off the origin and `from[0]`, `from[1]` not collinear
 * with it (true for any regular polygon with three or more sides).
 *
 * A rotation's angle is only defined up to a full turn. With `turn` given, the
 * angle is taken in that direction (so a three-quarter turn is shown as 270°
 * rather than -90°); without it, the shorter way round is used.
 */
export function motionBetween(from: Point[], to: Point[], turn?: Turn): RigidMotion {
  const a0 = Math.atan2(from[0].y, from[0].x);
  const b0 = Math.atan2(to[0].y, to[0].x);
  const reflects = cross(from[0], from[1]) * cross(to[0], to[1]) < 0;

  if (reflects) {
    // A reflection across the line at angle φ sends angle α to 2φ - α.
    return { kind: 'reflection', axisAngle: (a0 + b0) / 2 };
  }

  let angle = Math.atan2(Math.sin(b0 - a0), Math.cos(b0 - a0)); // (-π, π]
  if (Math.abs(angle) < EPS) angle = 0;
  else if (turn === 1 && angle < 0) angle += 2 * Math.PI;
  else if (turn === -1 && angle > 0) angle -= 2 * Math.PI;
  return { kind: 'rotation', angle };
}

/** Apply `motion`, a fraction `s` of the way through, to a point. */
function applyPartial(p: Point, motion: RigidMotion, s: number): Point {
  if (motion.kind === 'rotation') {
    const c = Math.cos(motion.angle * s);
    const sn = Math.sin(motion.angle * s);
    return { x: p.x * c - p.y * sn, y: p.x * sn + p.y * c };
  }
  // Flip over the mirror line: keep the component along the axis and scale the
  // perpendicular component by cos(πs), which runs from 1 to -1.
  const ux = Math.cos(motion.axisAngle);
  const uy = Math.sin(motion.axisAngle);
  const along = p.x * ux + p.y * uy;
  const across = (-p.x * uy + p.y * ux) * Math.cos(Math.PI * s);
  return { x: along * ux - across * uy, y: along * uy + across * ux };
}

function cubicEaseOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

interface SymmetryInterpolationOptions {
  /** Direction to turn for rotations; shortest way round when omitted. */
  turn?: Turn;
  /** Easing applied to `t`; cubic ease-out by default. */
  ease?: (t: number) => number;
}

/**
 * Positions of the vertices a fraction `t` (0 to 1) of the way through the
 * symmetry that carries `from` to `to`. Returns copies of `from` at t ≤ 0 and
 * of `to` at t ≥ 1, so the end state is exact.
 */
export function interpolateSymmetry(
  from: Point[],
  to: Point[],
  t: number,
  { turn, ease = cubicEaseOut }: SymmetryInterpolationOptions = {},
): Point[] {
  if (t <= 0) return from.map(p => ({ ...p }));
  if (t >= 1) return to.map(p => ({ ...p }));
  const motion = motionBetween(from, to, turn);
  const s = ease(t);
  return from.map(p => applyPartial(p, motion, s));
}

/**
 * The direction r turns a labelled regular polygon when r acts on the labels:
 * each vertex moves to where the previous label sits, so vertex 1 moves to
 * vertex 0's place. Once the polygon has been reflected, this direction is
 * reversed on screen.
 */
export function dihedralTurn(points: Point[]): Turn {
  return cross(points[1], points[0]) >= 0 ? 1 : -1;
}
