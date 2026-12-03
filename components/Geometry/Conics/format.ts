import { fixed } from '@/components/QFT/Vacuum/plot';
import type { Vec } from '@/lib/geometry/core';
import type { ConicKind } from '@/lib/geometry/conics';

/** Shared readout formatting and small helpers for the Conic Sections demos. */

/** A length in units, or a dash. */
export function units(x: number | null | undefined, decimals = 2): string {
  return x === null || x === undefined || !Number.isFinite(x) ? '—' : `${fixed(x, decimals)} units`;
}

/** A plain number, or a dash. */
export function num(x: number | null | undefined, decimals = 3): string {
  return x === null || x === undefined || !Number.isFinite(x) ? '—' : fixed(x, decimals);
}

export const KIND_NAME: Record<ConicKind, string> = {
  circle: 'Circle',
  ellipse: 'Ellipse',
  parabola: 'Parabola',
  hyperbola: 'Hyperbola',
  point: 'A single point',
  line: 'A single line',
  'two lines': 'Two crossing lines',
};

/** The sample point of a set of polylines nearest to p (every sample is exactly on the curve), or null if there are none. */
export function nearestSample(curves: readonly (readonly Vec[])[], p: Vec): Vec | null {
  let best: Vec | null = null;
  let bestD = Infinity;
  for (const curve of curves)
    for (const q of curve) {
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
  return best;
}

/** Every k-th point of a polyline, keeping both ends, so that a 3D tube stays light. */
export function thin<T>(points: readonly T[], max: number): T[] {
  if (points.length <= max) return [...points];
  const step = (points.length - 1) / (max - 1);
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)]);
  return out;
}
