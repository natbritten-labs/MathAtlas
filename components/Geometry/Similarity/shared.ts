'use client';

import { useEffect } from 'react';
import { type Vec, dist, sub, unit } from '@/lib/geometry/core';
import type { Board, View } from '../shared/board';

/** Small pieces shared by the three "Congruence and Similarity" demos. */

/**
 * Keep the board's handles where a model says they are. A drag moves one
 * handle; when the model moves the others too (a whole triangle turning, a
 * point riding along a ray that has turned), this puts them in place.
 */
export function useSyncedPoints<K extends string>(
  points: Record<K, Vec>,
  setPoints: (next: Record<K, Vec>) => void,
  target: Record<K, Vec>,
): void {
  useEffect(() => {
    const keys = Object.keys(target) as K[];
    if (keys.some((k) => !points[k] || dist(points[k], target[k]) > 1e-9)) setPoints(target);
  });
}

/** A view shrunk by `fraction` of its size on each side: where handles may go. */
export function inset(view: View, fraction = 0.06): View {
  const dx = (view.xMax - view.xMin) * fraction;
  const dy = (view.yMax - view.yMin) * fraction;
  return { xMin: view.xMin + dx, xMax: view.xMax - dx, yMin: view.yMin + dy, yMax: view.yMax - dy };
}

/** How far the points stray outside a rectangle (0 if all are inside). */
export function overflow(points: readonly Vec[], r: View): number {
  let worst = 0;
  for (const p of points) {
    worst = Math.max(worst, r.xMin - p.x, p.x - r.xMax, r.yMin - p.y, p.y - r.yMax);
  }
  return worst;
}

/** The smallest view containing `base` and every point, with a margin round the points. */
export function viewAround(base: View, points: readonly Vec[], margin: number): View {
  const v = { ...base };
  for (const p of points) {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    v.xMin = Math.min(v.xMin, p.x - margin);
    v.xMax = Math.max(v.xMax, p.x + margin);
    v.yMin = Math.min(v.yMin, p.y - margin);
    v.yMax = Math.max(v.yMax, p.y + margin);
  }
  return v;
}

/** A point clamped into a rectangle. */
export function clampTo(p: Vec, r: View): Vec {
  return { x: Math.max(r.xMin, Math.min(r.xMax, p.x)), y: Math.max(r.yMin, Math.min(r.yMax, p.y)) };
}

/** Text beside the middle of segment PQ, on the side away from `inside`. */
export function sideLabel(b: Board, P: Vec, Q: Vec, inside: Vec, text: string, colour: string): void {
  const mid = { x: (P.x + Q.x) / 2, y: (P.y + Q.y) / 2 };
  const out = unit(sub(mid, inside)) ?? { x: 0, y: 1 };
  const align: CanvasTextAlign = out.x > 0.35 ? 'left' : out.x < -0.35 ? 'right' : 'center';
  b.text(mid, text, { colour, align, dx: out.x * 10, dy: -out.y * 14 + 4 });
}

/** A number to `digits` decimal places with a typographic minus, or "—" if it is not finite. */
export function fmt(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}
