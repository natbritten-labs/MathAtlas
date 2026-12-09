/**
 * Random closed curves in space, and what knots they make.
 *
 * A Gaussian random polygon of n edges: take n steps with independent standard normal coordinates and
 * subtract their mean, so the walk closes up. It is a standard model of a long flexible ring molecule
 * in solution (the simplest one, ignoring thickness). Each polygon is projected to a diagram, simplified
 * by Reidemeister moves, and identified:
 *  - no crossings left, or Jones polynomial 1 on at most 24 crossings: the unknot (proved; Tuzun and
 *    Sikora checked that no nontrivial knot up to 24 crossings has V(t) = 1);
 *  - Jones polynomial not 1: knotted (proved), and named by the table when its Jones and Alexander
 *    polynomials match exactly one table knot (evidence, as in ./identify);
 *  - too large to evaluate quickly, or V(t) = 1 on more than 24 crossings: undecided.
 */
import { contractionWidth, jones } from './bracket';
import { simplify } from './moves';
import { identify } from './identify';
import { type Vec3, projectCurves } from './project';
import type { KnotRecord } from './table';

/** A standard normal sample from a uniform generator (Box–Muller). */
function gauss(rand: () => number): number {
  const u = Math.max(1e-12, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** A Gaussian random polygon with n edges (n ≥ 3), centred at the origin. */
export function gaussianPolygon(n: number, rand: () => number): Vec3[] {
  const m = Math.max(3, Math.floor(n));
  const steps = Array.from({ length: m }, () => [gauss(rand), gauss(rand), gauss(rand)]);
  const mean = [0, 1, 2].map((a) => steps.reduce((s, p) => s + p[a], 0) / m);
  const pts: Vec3[] = [];
  let p: Vec3 = [0, 0, 0];
  for (const s of steps) {
    pts.push(p);
    p = [p[0] + s[0] - mean[0], p[1] + s[1] - mean[1], p[2] + s[2] - mean[2]];
  }
  const c = [0, 1, 2].map((a) => pts.reduce((s, q) => s + q[a], 0) / m);
  return pts.map((q) => [q[0] - c[0], q[1] - c[1], q[2] - c[2]] as Vec3);
}

export type KnotClass = { kind: 'unknot' } | { kind: 'knot'; name: string | null; crossings: number } | { kind: 'undecided'; crossings: number };

/** Largest contraction width evaluated (the Jones computation's cost grows like 2 to this power). */
export const MAX_WIDTH = 16;

/** Identifies the knot type of a closed curve, as described in the file header. */
export function classifyCurve(curve: readonly Vec3[], table: readonly KnotRecord[]): KnotClass {
  let d;
  try {
    d = projectCurves([curve]).diagram;
  } catch {
    return { kind: 'undecided', crossings: 0 };
  }
  const s = simplify(d).diagram;
  if (s.x.length === 0) return { kind: 'unknot' };
  if (contractionWidth(s.x) > MAX_WIDTH) return { kind: 'undecided', crossings: s.x.length };
  const J = jones(s);
  const trivial = J.c.length === 1 && J.low === 0 && J.c[0] === 1;
  if (trivial) return s.x.length <= 24 ? { kind: 'unknot' } : { kind: 'undecided', crossings: s.x.length };
  const id = identify(s, table);
  return { kind: 'knot', name: id.matches.length === 1 ? id.matches[0].knot.name : null, crossings: s.x.length };
}
