import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Circle, type Vec, dist, heading, normalizeAngle, toDegrees } from '@/lib/geometry/core';
import { projectOntoCircle } from '@/lib/geometry/circles';
import type { Board, View } from '../shared/board';
import { INK } from '../shared/canvas';

/** Shared pieces for the Circles demos. */

/** The circle of the first demo, and a view with a margin round it for labels. */
export const CIRCLE: Circle = { c: { x: 0, y: 0 }, r: 2 };
export const VIEW: View = { xMin: -2.9, xMax: 2.9, yMin: -2.75, yMax: 2.75 };

/** An angle in degrees to two decimals, or a dash when there is none. */
export function deg(radians: number | null | undefined, decimals = 2): string {
  return radians === null || radians === undefined || !Number.isFinite(radians) ? '—' : `${fixed(toDegrees(radians), decimals)}°`;
}

/** The same, without the degree sign, for labels on the figure. */
export const degShort = (radians: number) => `${fixed(toDegrees(radians), 1)}°`;

/** Keep a dragged point on the circle (a point dropped on the centre stays where it was). */
export function stayOnCircle(circle: Circle) {
  return (p: Vec, old: Vec): Vec => (dist(p, circle.c) < 1e-9 ? old : projectOntoCircle(p, circle));
}

/** Points closer than this count as one: an angle there has no meaning. */
export const TOUCH = 1e-6;

/**
 * The arc of `circle` from A to B that does not contain P, as start and end
 * angles for `Board.arc` (anticlockwise from a0 to a1).
 */
export function arcAwayFrom(circle: Circle, A: Vec, B: Vec, P: Vec): [number, number] {
  const ta = heading(circle.c, A);
  const tb = heading(circle.c, B);
  const tp = heading(circle.c, P);
  const containsP = normalizeAngle(tp - ta) < normalizeAngle(tb - ta);
  return containsP ? [tb, tb + normalizeAngle(ta - tb)] : [ta, ta + normalizeAngle(tb - ta)];
}

/** The circle itself and its centre. */
export function drawCircle(b: Board, circle: Circle, name = 'O') {
  b.circle(circle.c, circle.r, { colour: INK.construct, width: 1.75 });
  b.point(circle.c, INK.text, 3);
  b.text(circle.c, name, { colour: INK.muted, dx: 6, dy: 14 });
}

/** A translucent version of a #rrggbb colour. */
export function soft(hex: string, alpha = 0.16): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
