import type { Point } from './formula';

/** Straight lines: slope and intercept, and where two of them meet. */
export interface Line {
  m: number;
  c: number;
}

/** The line through two points, or null when it is vertical (or the points coincide). */
export function lineThrough([x1, y1]: Point, [x2, y2]: Point): Line | null {
  if (x1 === x2) return null;
  const m = (y2 - y1) / (x2 - x1);
  // In this order the intercept of a line through the origin comes out as exactly 0.
  return { m, c: (y1 * x2 - y2 * x1) / (x2 - x1) + 0 };
}

export type Meeting = { kind: 'point'; x: number; y: number } | { kind: 'parallel' } | { kind: 'same' };

/** Where two lines meet. */
export function meet(p: Line, q: Line): Meeting {
  if (p.m === q.m) return p.c === q.c ? { kind: 'same' } : { kind: 'parallel' };
  const x = (q.c - p.c) / (p.m - q.m);
  return { kind: 'point', x, y: p.m * x + p.c };
}

/** Sum of squared vertical misses between a line and some points. */
export const squaredMisses = (line: Line, points: readonly Point[]) =>
  points.reduce((sum, [x, y]) => sum + (y - line.m * x - line.c) ** 2, 0);
