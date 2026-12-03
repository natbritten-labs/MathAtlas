'use client';

import { type Vec, add, scale, sub } from '@/lib/geometry/core';
import { INK, SERIES } from '../shared/canvas';

/** Small pieces shared by the Trigonometric Identities demos. */

/**
 * One colour per trigonometric function. Sine, cosine and tangent keep the
 * module's colours (rose, sky, amber); the reciprocals take colours from
 * SERIES that nothing else on these figures uses.
 */
export const FN = {
  sin: INK.sine,
  cos: INK.cosine,
  tan: INK.tangent,
  cot: SERIES[6], // lime
  sec: SERIES[7], // fuchsia
  csc: SERIES[1], // emerald
} as const;

/** A colour with transparency, from a #rrggbb hex. */
export function soft(hex: string, alpha = 0.22): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * Shorten segment a→b so that b stays inside the square |x|, |y| ≤ R, for
 * points that run off towards infinity (the tangent near 90°).
 */
export function clipFar(a: Vec, b: Vec, R = 40): Vec {
  const m = Math.max(Math.abs(b.x), Math.abs(b.y));
  if (m <= R) return b;
  const d = sub(b, a);
  let t = 1;
  for (const [p, q] of [
    [a.x, d.x],
    [a.y, d.y],
  ]) {
    if (q > 0) t = Math.min(t, (R - p) / q);
    if (q < 0) t = Math.min(t, (-R - p) / q);
  }
  return add(a, scale(d, Math.max(0, t)));
}

/** Centre of a polygon's vertices (fine for squares and triangles). */
export function centreOf(points: readonly Vec[]): Vec {
  const n = Math.max(1, points.length);
  return { x: points.reduce((s, p) => s + p.x, 0) / n, y: points.reduce((s, p) => s + p.y, 0) / n };
}
