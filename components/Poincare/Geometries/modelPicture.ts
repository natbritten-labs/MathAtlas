'use client';

/**
 * Pictures of the three model planes, all conformal so that angles on screen are true angles:
 *  - the sphere by stereographic projection from the south pole (the northern hemisphere fills the
 *    unit disc, the equator is the unit circle, great circles are circles or lines);
 *  - the hyperbolic plane as the Poincaré disc;
 *  - the flat plane at half scale, so that near the centre all three show lengths at the same size
 *    (both projections halve lengths at the centre).
 */
import type { Vec } from '@/lib/geometry/core';
import { distance, geodesicPoint, fromDisc, toDisc, type Model, type Vec3 } from '@/lib/poincare/geometries';
import { INK } from '../shared/canvas';

export const MODEL_COLOUR: Record<Model, string> = { spherical: INK.spherical, flat: INK.flat, hyperbolic: INK.hyperbolic };
export const MODEL_SOFT: Record<Model, string> = {
  spherical: 'rgba(251, 113, 133, 0.18)',
  flat: 'rgba(148, 163, 184, 0.18)',
  hyperbolic: 'rgba(45, 212, 191, 0.18)',
};

/** How far from the centre of the picture a dragged point may go. */
export const PICTURE_LIMIT: Record<Model, number> = { spherical: 1.06, flat: 1.06, hyperbolic: 0.94 };

export function toModel(model: Model, p: Vec): Vec3 {
  if (model === 'flat') return [2 * p.x, 2 * p.y, 0];
  if (model === 'hyperbolic') return fromDisc(p.x, p.y);
  const r2 = p.x * p.x + p.y * p.y;
  return [(2 * p.x) / (1 + r2), (2 * p.y) / (1 + r2), (1 - r2) / (1 + r2)];
}

/** The picture of a model point; null for the south pole of the sphere, which goes off to infinity. */
export function toPicture(model: Model, q: Vec3): Vec | null {
  if (model === 'flat') return { x: q[0] / 2, y: q[1] / 2 };
  if (model === 'hyperbolic') {
    const [x, y] = toDisc(q);
    return { x, y };
  }
  if (q[2] < -1 + 1e-9) return null;
  return { x: q[0] / (1 + q[2]), y: q[1] / (1 + q[2]) };
}

/** The geodesic from a to b as picture points (dropping any that run off to infinity). */
export function geodesicPicture(model: Model, a: Vec3, b: Vec3, samples = 48): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = toPicture(model, geodesicPoint(model, a, b, i / samples));
    if (p && Math.hypot(p.x, p.y) < 50) out.push(p);
  }
  return out;
}

/** A point a short way along the geodesic from a towards b, in the picture: its direction from a's picture is the true tangent direction. */
export function tangentPoint(model: Model, a: Vec3, b: Vec3): Vec | null {
  const d = distance(model, a, b);
  return d > 0 ? toPicture(model, geodesicPoint(model, a, b, Math.min(0.5, 0.002 / d))) : null;
}
