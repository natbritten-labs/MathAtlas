/**
 * Random knots for experiments: closed polygons through random points in a ball, projected to a
 * diagram, simplified greedily and identified from the table. Polygons confined to a ball are
 * knotted more and more often as the number of vertices grows.
 */
import { type Diagram, componentCount } from './diagram';
import { seeded } from './examples';
import { greedyPath } from './hard';
import { identify } from './identify';
import { type Vec3, projectCurves } from './project';
import type { Drawing } from './layout';
import type { KnotRecord } from './table';

/** A closed polygon through n random points in the unit ball (deterministic for a given seed). */
export function randomPolygon(n: number, seed: number): Vec3[] {
  const r = seeded(seed * 7919 + n);
  const pts: Vec3[] = [];
  while (pts.length < n) {
    const p: Vec3 = [2 * r() - 1, 2 * r() - 1, 2 * r() - 1];
    if (Math.hypot(p[0], p[1], p[2]) <= 1) pts.push(p);
  }
  return pts;
}

export type TrialOutcome = 'minimal' | 'stuck' | 'unknown';

export interface Trial {
  seed: number;
  start: Diagram;
  /** The polygon's shadow, as projected. */
  drawing: Drawing;
  end: Diagram;
  /** Number of moves the simplifier made. */
  moves: number;
  /** The table knot identified from the end diagram, if exactly one matched (mirror images allowed). */
  knot: KnotRecord | null;
  unknot: boolean;
  outcome: TrialOutcome;
}

/** Largest simplified diagram that is identified (the Jones polynomial is computed for it). */
const MAX_IDENTIFY = 30;

/**
 * Projects a random polygon, simplifies it greedily, and identifies the result: 'minimal' when the
 * end diagram has the crossing number of the knot found, 'stuck' when it has more, and 'unknown'
 * when the knot is not identified (it is composite, or bigger than the table).
 */
export function simplifierTrial(n: number, seed: number, table: readonly KnotRecord[]): Trial {
  const { diagram: start, drawing } = projectCurves([randomPolygon(n, seed)]);
  const path = greedyPath(start);
  const end = path[path.length - 1].diagram;
  const base = { seed, start, drawing, end, moves: path.length - 1 };
  if (end.x.length === 0) return { ...base, knot: null, unknot: true, outcome: 'minimal' };
  if (end.x.length > MAX_IDENTIFY || componentCount(end) !== 1) return { ...base, knot: null, unknot: false, outcome: 'unknown' };
  const id = identify(end, table);
  if (id.unknotCandidate && id.alexander.length === 1) return { ...base, knot: null, unknot: true, outcome: 'stuck' };
  if (id.matches.length !== 1) return { ...base, knot: null, unknot: false, outcome: 'unknown' };
  const knot = id.matches[0].knot;
  return { ...base, knot, unknot: false, outcome: knot.crossings < end.x.length ? 'stuck' : 'minimal' };
}
