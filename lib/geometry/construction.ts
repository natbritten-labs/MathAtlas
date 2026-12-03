/**
 * Straightedge-and-compass constructions as a list of steps, re-evaluated
 * whenever a free point moves.
 *
 * Each step names the objects it uses by id, so a construction is a recipe
 * rather than a drawing: drag a free point and every line, circle and
 * intersection built from it follows. The tools are Euclid's:
 *  - `point`: a free point, given (it can be dragged);
 *  - `line`, `segment`, `ray`: the straightedge, through two points;
 *  - `circle`: the compass, centre and a point on the circle;
 *  - `compass`: the "carrying" compass, a circle with a radius copied from two
 *    other points (Euclid's Proposition I.2 shows this adds nothing new);
 *  - `intersect`: a point where two lines or circles cross.
 * `midpoint` and `onObject` are conveniences for the demos; `midpoint` can of
 * course be constructed (see `perpendicularBisectorSteps`).
 *
 * Intersections are picked by a stable rule (the order of `intersectLineCircle`
 * and `intersectCircles` in `core.ts`), so a point does not jump to the other
 * crossing as the figure moves; with `previous` values, `evaluate` instead
 * keeps each intersection nearest where it was.
 */
import {
  type Circle,
  type Vec,
  dist,
  intersectCircles,
  intersectLineCircle,
  intersectLinesParams,
  lerp,
  midpoint,
  isFiniteVec,
} from './core';

export type Step =
  | { id: string; kind: 'point'; at: Vec }
  | { id: string; kind: 'line' | 'segment' | 'ray'; through: [string, string] }
  | { id: string; kind: 'circle'; centre: string; through: string }
  | { id: string; kind: 'compass'; centre: string; radiusFrom: [string, string] }
  | { id: string; kind: 'intersect'; of: [string, string]; pick?: number }
  | { id: string; kind: 'midpoint'; of: [string, string] };

export type Shape =
  | { type: 'point'; p: Vec }
  | { type: 'line' | 'segment' | 'ray'; a: Vec; b: Vec }
  | { type: 'circle'; circle: Circle };

export type Evaluated = Record<string, Shape | null>;

/** Candidate crossing points of two shapes, before segment and ray limits are applied. */
function crossings(s: Shape, t: Shape): Vec[] {
  if (s.type === 'point' || t.type === 'point') return [];
  if (s.type === 'circle' && t.type === 'circle') return intersectCircles(s.circle, t.circle);
  if (s.type === 'circle' || t.type === 'circle') {
    const [line, circle] = s.type === 'circle' ? [t, s] : [s, t];
    if (line.type === 'circle' || circle.type !== 'circle') return [];
    return intersectLineCircle(line.a, line.b, circle.circle).filter((p) => onStraight(line, p));
  }
  const hit = intersectLinesParams(s.a, s.b, t.a, t.b);
  if (!hit) return [];
  return withinParam(s.type, hit.t) && withinParam(t.type, hit.u) ? [hit.point] : [];
}

const SLACK = 1e-9;

function withinParam(type: 'line' | 'segment' | 'ray', t: number): boolean {
  if (type === 'line') return true;
  if (type === 'ray') return t >= -SLACK;
  return t >= -SLACK && t <= 1 + SLACK;
}

/** Whether p (already on the infinite line) lies on the segment or ray. */
function onStraight(s: { type: 'line' | 'segment' | 'ray'; a: Vec; b: Vec }, p: Vec): boolean {
  if (s.type === 'line') return true;
  const d = { x: s.b.x - s.a.x, y: s.b.y - s.a.y };
  const dd = d.x * d.x + d.y * d.y;
  if (dd === 0) return false;
  const t = ((p.x - s.a.x) * d.x + (p.y - s.a.y) * d.y) / dd;
  return withinParam(s.type, t);
}

/**
 * Evaluate a construction. `free` overrides the positions of free points
 * (by id); `previous` (an earlier evaluation) makes each intersection the
 * crossing nearest its old position, so dragging is continuous. An object
 * whose inputs do not exist (circles that miss, parallel lines) is null, and
 * so is everything built from it.
 */
export function evaluate(steps: readonly Step[], free: Record<string, Vec> = {}, previous?: Evaluated): Evaluated {
  const out: Evaluated = {};
  const pointOf = (id: string): Vec | null => {
    const s = out[id];
    return s && s.type === 'point' ? s.p : null;
  };
  for (const step of steps) {
    switch (step.kind) {
      case 'point': {
        const p = free[step.id] ?? step.at;
        out[step.id] = isFiniteVec(p) ? { type: 'point', p: { ...p } } : null;
        break;
      }
      case 'line':
      case 'segment':
      case 'ray': {
        const a = pointOf(step.through[0]);
        const b = pointOf(step.through[1]);
        out[step.id] = a && b && dist(a, b) > 1e-12 ? { type: step.kind, a, b } : null;
        break;
      }
      case 'circle': {
        const c = pointOf(step.centre);
        const p = pointOf(step.through);
        out[step.id] = c && p ? { type: 'circle', circle: { c, r: dist(c, p) } } : null;
        break;
      }
      case 'compass': {
        const c = pointOf(step.centre);
        const p = pointOf(step.radiusFrom[0]);
        const q = pointOf(step.radiusFrom[1]);
        out[step.id] = c && p && q ? { type: 'circle', circle: { c, r: dist(p, q) } } : null;
        break;
      }
      case 'midpoint': {
        const a = pointOf(step.of[0]);
        const b = pointOf(step.of[1]);
        out[step.id] = a && b ? { type: 'point', p: midpoint(a, b) } : null;
        break;
      }
      case 'intersect': {
        const s = out[step.of[0]];
        const t = out[step.of[1]];
        if (!s || !t) {
          out[step.id] = null;
          break;
        }
        const options = crossings(s, t);
        if (options.length === 0) {
          out[step.id] = null;
          break;
        }
        const old = previous?.[step.id];
        let chosen: Vec | undefined;
        if (old && old.type === 'point' && options.length > 1) {
          chosen = options.reduce((best, p) => (dist(p, old.p) < dist(best, old.p) ? p : best));
        } else {
          chosen = options[Math.min(step.pick ?? 0, options.length - 1)];
        }
        out[step.id] = { type: 'point', p: chosen };
        break;
      }
    }
  }
  return out;
}

/** The ids of the free points of a construction, in order. */
export function freePoints(steps: readonly Step[]): string[] {
  return steps.filter((s) => s.kind === 'point').map((s) => s.id);
}

/**
 * How many uses of the tools a construction takes: one per line, segment,
 * ray or circle drawn (points cost nothing). This is the "economy" of a
 * construction in the sense of Lemoine's Géométrographie (1902), simplified.
 */
export function toolCount(steps: readonly Step[]): number {
  return steps.filter((s) => s.kind !== 'point' && s.kind !== 'intersect' && s.kind !== 'midpoint').length;
}

/**
 * Steps that construct the perpendicular bisector of AB with two circles and
 * a line, Euclid's way: circles centred at A through B and at B through A
 * cross at two points, and the line through them bisects AB at right angles.
 * The midpoint, where it crosses segment AB, is `${prefix}.M`.
 * Ids are prefixed so the steps can be appended to another construction.
 */
export function perpendicularBisectorSteps(A: string, B: string, prefix = 'pb'): Step[] {
  return [
    { id: `${prefix}.cA`, kind: 'circle', centre: A, through: B },
    { id: `${prefix}.cB`, kind: 'circle', centre: B, through: A },
    { id: `${prefix}.P`, kind: 'intersect', of: [`${prefix}.cA`, `${prefix}.cB`], pick: 0 },
    { id: `${prefix}.Q`, kind: 'intersect', of: [`${prefix}.cA`, `${prefix}.cB`], pick: 1 },
    { id: `${prefix}.line`, kind: 'line', through: [`${prefix}.P`, `${prefix}.Q`] },
    { id: `${prefix}.AB`, kind: 'segment', through: [A, B] },
    { id: `${prefix}.M`, kind: 'intersect', of: [`${prefix}.line`, `${prefix}.AB`] },
  ];
}

/** Euclid I.1: an equilateral triangle on segment AB. The apex is `${prefix}.C`. */
export function equilateralSteps(A: string, B: string, prefix = 'eq'): Step[] {
  return [
    { id: `${prefix}.cA`, kind: 'circle', centre: A, through: B },
    { id: `${prefix}.cB`, kind: 'circle', centre: B, through: A },
    { id: `${prefix}.C`, kind: 'intersect', of: [`${prefix}.cA`, `${prefix}.cB`], pick: 0 },
    { id: `${prefix}.AC`, kind: 'segment', through: [A, `${prefix}.C`] },
    { id: `${prefix}.BC`, kind: 'segment', through: [B, `${prefix}.C`] },
  ];
}

/** A point a fraction t of the way along a shape (segment a→b, or round a circle from angle 0), for animating a drawing. */
export function pointAlong(shape: Shape, t: number): Vec | null {
  if (shape.type === 'point') return shape.p;
  if (shape.type === 'circle') {
    const angle = 2 * Math.PI * t;
    return { x: shape.circle.c.x + shape.circle.r * Math.cos(angle), y: shape.circle.c.y + shape.circle.r * Math.sin(angle) };
  }
  return lerp(shape.a, shape.b, t);
}
