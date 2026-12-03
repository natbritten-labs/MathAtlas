/**
 * The classic straightedge-and-compass constructions, as step lists for
 * `construction.ts`, each with the stages in which it is drawn, words for
 * each stage, and a check that measures the finished figure.
 *
 * Every construction is a recipe: `evaluate(c.steps, freePositions, previous)`
 * rebuilds it for any position of its free points. `measure` reads lengths
 * and angles off the evaluated figure (never from the recipe), so agreement
 * with the claim is a real check. Degenerate placements (two free points on
 * top of each other, a point on the line it should be dropped to, circles
 * that miss) give null readings and a `problem` in words, never NaN.
 *
 * The second half computes the four classical centres of a triangle and the
 * facts about them that the Four Centres demo shows (the Euler line ratio,
 * the nine-point circle, where the centres lie).
 */
import {
  type Circle,
  type Vec,
  EPS,
  angleAt,
  centroid,
  circleThrough,
  circumcentre,
  cross,
  dist,
  distanceToLine,
  distanceToSegment,
  dot,
  incircle,
  insidePolygon,
  length,
  midpoint,
  orthocentre,
  projectOntoLine,
  reflectInLine,
  sub,
  toDegrees,
  vec,
} from './core';
import { type Evaluated, type Shape, type Step, evaluate } from './construction';

export type CatalogueId = 'equilateral' | 'bisector' | 'angle' | 'perpendicular' | 'copy' | 'parallel' | 'square' | 'hexagon';

/** One stage of the drawing: the objects that appear together, and what is being done in words. */
interface Stage {
  ids: string[];
  say: string;
}

/** A measured quantity: a length in units, or an angle in degrees. Null when it does not exist. */
export interface Reading {
  label: string;
  value: number | null;
  unit: 'units' | '°';
}

interface Measurement {
  readings: Reading[];
  /** Why the figure cannot be built here, in words; null when it can. */
  problem: string | null;
  /** A remark that is not a failure (say, the ray now bisects the reflex angle). */
  note: string | null;
}

export interface Construction {
  id: CatalogueId;
  title: string;
  /** Where it is in Euclid's Elements, or a description of the method. */
  source: string;
  /** What the finished figure should show. */
  claim: string;
  steps: Step[];
  /** Display names of points, by id (free points use their id unless named here). */
  names: Record<string, string>;
  /** Objects drawn from the start (the given figure). */
  given: string[];
  stages: Stage[];
  /** The ids drawn as the result, and a polygon of point ids to shade. */
  result: string[];
  fill?: string[];
  /**
   * Whether to pass the previous evaluation when re-evaluating. A construction
   * with only two free points is the same figure moved, turned and scaled, so
   * its fixed picks are already stable and continuity is not needed (it can
   * only swap branches on a fast drag past a degenerate figure).
   */
  continuity: boolean;
  /** Intersections that must be the crossing other than a given point ("where the circles meet again"). */
  avoid?: Record<string, string>;
  measure(ev: Evaluated): Measurement;
}

/** Below this distance, two points of a figure (of size about 1–10 units) count as the same. */
const TINY = 1e-6;

const pointIn = (ev: Evaluated, id: string): Vec | null => {
  const s = ev[id];
  return s && s.type === 'point' ? s.p : null;
};

const len = (p: Vec | null, q: Vec | null): number | null => (p && q ? dist(p, q) : null);

/** The angle p–vertex–q in degrees, or null if a point is missing or an arm has no length. */
const deg = (p: Vec | null, vertex: Vec | null, q: Vec | null): number | null => {
  if (!p || !vertex || !q || dist(p, vertex) < TINY || dist(q, vertex) < TINY) return null;
  return toDegrees(angleAt(p, vertex, q));
};

/** The angle between two lines (0° to 90°), from their direction vectors. */
function angleBetweenLines(u: Vec, v: Vec): number | null {
  if (length(u) < TINY || length(v) < TINY) return null;
  return toDegrees(Math.atan2(Math.abs(cross(u, v)), Math.abs(dot(u, v))));
}

const P = (id: string, x: number, y: number): Step => ({ id, kind: 'point', at: vec(x, y) });

/* ------------------------------------------------------------------ */
/* The catalogue                                                       */
/* ------------------------------------------------------------------ */

const equilateral: Construction = {
  id: 'equilateral',
  continuity: false,
  title: 'Equilateral triangle',
  source: 'Elements I.1',
  claim: 'The three sides are equal, and each angle is 60°.',
  steps: [
    P('A', -2, -1.6),
    P('B', 2, -1.6),
    { id: 'AB', kind: 'segment', through: ['A', 'B'] },
    { id: 'cA', kind: 'circle', centre: 'A', through: 'B' },
    { id: 'cB', kind: 'circle', centre: 'B', through: 'A' },
    { id: 'C', kind: 'intersect', of: ['cA', 'cB'], pick: 0 },
    { id: 'AC', kind: 'segment', through: ['A', 'C'] },
    { id: 'BC', kind: 'segment', through: ['B', 'C'] },
  ],
  names: {},
  given: ['AB'],
  stages: [
    { ids: ['cA'], say: 'Circle centred at A through B.' },
    { ids: ['cB'], say: 'Circle centred at B through A.' },
    { ids: ['C'], say: 'Mark C, where the two circles cross.' },
    {
      ids: ['AC', 'BC'],
      say: 'Join C to A and to B. CA = AB, since both are radii of the first circle, and CB = AB, since both are radii of the second.',
    },
  ],
  result: ['AB', 'AC', 'BC'],
  fill: ['A', 'B', 'C'],
  measure(ev) {
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const C = pointIn(ev, 'C');
    const problem = A && B && dist(A, B) < TINY ? 'A and B are the same point, so there is no segment to build on.' : null;
    const ok = !problem;
    return {
      readings: [
        { label: 'AB', value: ok ? len(A, B) : null, unit: 'units' },
        { label: 'BC', value: ok ? len(B, C) : null, unit: 'units' },
        { label: 'CA', value: ok ? len(C, A) : null, unit: 'units' },
        { label: '∠ACB', value: ok ? deg(A, C, B) : null, unit: '°' },
      ],
      problem,
      note: null,
    };
  },
};

const bisector: Construction = {
  id: 'bisector',
  continuity: false,
  title: 'Midpoint and perpendicular bisector',
  source: 'the usual shortcut for Elements I.10',
  claim: 'M is halfway from A to B, and the line meets AB at 90°.',
  steps: [
    P('A', -2.2, -1.2),
    P('B', 2.2, 0.2),
    { id: 'AB', kind: 'segment', through: ['A', 'B'] },
    { id: 'cA', kind: 'circle', centre: 'A', through: 'B' },
    { id: 'cB', kind: 'circle', centre: 'B', through: 'A' },
    { id: 'P', kind: 'intersect', of: ['cA', 'cB'], pick: 0 },
    { id: 'Q', kind: 'intersect', of: ['cA', 'cB'], pick: 1 },
    { id: 'PQ', kind: 'line', through: ['P', 'Q'] },
    { id: 'M', kind: 'intersect', of: ['PQ', 'AB'] },
  ],
  names: {},
  given: ['AB'],
  stages: [
    { ids: ['cA'], say: 'Circle centred at A through B.' },
    { ids: ['cB'], say: 'Circle centred at B through A.' },
    { ids: ['P', 'Q'], say: 'Mark P and Q, where the two circles cross.' },
    {
      ids: ['PQ'],
      say: 'Draw the line through P and Q. Each of P and Q is as far from A as from B, and so is every point of this line.',
    },
    { ids: ['M'], say: 'Mark M, where the line crosses AB: the midpoint.' },
  ],
  result: ['PQ', 'M'],
  measure(ev) {
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const M = pointIn(ev, 'M');
    const Q = pointIn(ev, 'P');
    const problem = A && B && dist(A, B) < TINY ? 'A and B are the same point, so there is nothing to bisect.' : null;
    const ok = !problem;
    return {
      readings: [
        { label: 'AM', value: ok ? len(A, M) : null, unit: 'units' },
        { label: 'MB', value: ok ? len(M, B) : null, unit: 'units' },
        { label: '∠PMB', value: ok ? deg(Q, M, B) : null, unit: '°' },
      ],
      problem,
      note: null,
    };
  },
};

const angle: Construction = {
  id: 'angle',
  continuity: true,
  title: 'Bisect an angle',
  source: 'Elements I.9',
  claim: 'The ray OF splits the angle into two equal halves.',
  steps: [
    P('O', -2.8, -1.8),
    P('A', 1.8, -1.8),
    P('B', 0.4, 2.4),
    { id: 'rA', kind: 'ray', through: ['O', 'A'] },
    { id: 'rB', kind: 'ray', through: ['O', 'B'] },
    { id: 'c0', kind: 'circle', centre: 'O', through: 'A' },
    { id: 'E', kind: 'intersect', of: ['c0', 'rB'] },
    { id: 'cA', kind: 'circle', centre: 'A', through: 'E' },
    { id: 'cE', kind: 'circle', centre: 'E', through: 'A' },
    { id: 'F', kind: 'intersect', of: ['cA', 'cE'], pick: 1 },
    { id: 'OF', kind: 'ray', through: ['O', 'F'] },
  ],
  names: {},
  given: ['rA', 'rB'],
  stages: [
    { ids: ['c0', 'E'], say: 'Circle centred at O through A. It cuts the other arm at E, so OE = OA.' },
    { ids: ['cA'], say: 'Circle centred at A through E.' },
    { ids: ['cE'], say: 'Circle centred at E through A.' },
    { ids: ['F'], say: 'Mark F, where these two circles cross on the far side from O. A, E and F make Euclid’s equilateral triangle.' },
    {
      ids: ['OF'],
      say: 'Draw the ray from O through F. Triangles OAF and OEF have all three sides equal, so the angles at O are equal.',
    },
  ],
  result: ['OF'],
  measure(ev) {
    const O = pointIn(ev, 'O');
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const F = pointIn(ev, 'F');
    let problem: string | null = null;
    if (O && A && B && (dist(O, A) < TINY || dist(O, B) < TINY)) problem = 'A point is on the vertex O, so that arm has no direction.';
    else if (O && A && B && (deg(A, O, B) ?? 0) < 1e-7) problem = 'The two arms lie along one ray: the angle is 0°, and there is nothing to split.';
    const ok = !problem;
    const whole = ok ? deg(A, O, B) : null;
    const h1 = ok ? deg(A, O, F) : null;
    const h2 = ok ? deg(F, O, B) : null;
    const reflex = whole !== null && h1 !== null && h2 !== null && Math.abs(h1 + h2 - whole) > 1e-6;
    return {
      readings: [
        { label: '∠AOB', value: whole, unit: '°' },
        { label: '∠AOF', value: h1, unit: '°' },
        { label: '∠FOB', value: h2, unit: '°' },
      ],
      problem,
      note: reflex
        ? 'F has crossed to the outside of ∠AOB, so the ray now bisects the reflex angle, 360° − ∠AOB. Euclid chose F on the far side of the line AE from O.'
        : null,
    };
  },
};

const perpendicular: Construction = {
  id: 'perpendicular',
  continuity: true,
  title: 'Drop a perpendicular',
  source: 'Elements I.12',
  claim: 'PM meets the line at 90°, and its length is the distance from P to the line.',
  steps: [
    P('A', -4, -1),
    P('B', 4, -0.4),
    P('P', 0.8, 2.2),
    P('D', -1, -3),
    { id: 'L', kind: 'line', through: ['A', 'B'] },
    { id: 'c', kind: 'circle', centre: 'P', through: 'D' },
    { id: 'E', kind: 'intersect', of: ['L', 'c'], pick: 0 },
    { id: 'F', kind: 'intersect', of: ['L', 'c'], pick: 1 },
    { id: 'cE', kind: 'circle', centre: 'E', through: 'F' },
    { id: 'cF', kind: 'circle', centre: 'F', through: 'E' },
    { id: 'G', kind: 'intersect', of: ['cE', 'cF'], pick: 0 },
    { id: 'H', kind: 'intersect', of: ['cE', 'cF'], pick: 1 },
    { id: 'GH', kind: 'line', through: ['G', 'H'] },
    { id: 'M', kind: 'intersect', of: ['GH', 'L'] },
    { id: 'PM', kind: 'segment', through: ['P', 'M'] },
  ],
  names: {},
  given: ['L'],
  stages: [
    { ids: ['c'], say: 'Circle centred at P through D, a point on the far side of the line.' },
    { ids: ['E', 'F'], say: 'Mark E and F, where the circle cuts the line. PE = PF.' },
    { ids: ['cE'], say: 'Circle centred at E through F.' },
    { ids: ['cF'], say: 'Circle centred at F through E.' },
    { ids: ['G', 'H'], say: 'Mark G and H, where these two circles cross.' },
    {
      ids: ['GH'],
      say: 'Draw the line GH. It bisects EF at right angles, and it passes through P, because P is as far from E as from F.',
    },
    { ids: ['M', 'PM'], say: 'Mark M, where it meets the line, and join PM: the perpendicular from P.' },
  ],
  result: ['PM', 'M'],
  measure(ev) {
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const Pp = pointIn(ev, 'P');
    const D = pointIn(ev, 'D');
    const E = pointIn(ev, 'E');
    const F = pointIn(ev, 'F');
    const M = pointIn(ev, 'M');
    let problem: string | null = null;
    if (!A || !B || !Pp || !D) problem = 'A point is missing.';
    else if (dist(A, B) < TINY) problem = 'A and B are the same point, so there is no line.';
    else if (distanceToLine(Pp, A, B) < TINY)
      problem = 'P is on the line, so there is nothing to drop: PM has no length. (Euclid’s I.11 raises a perpendicular from a point on the line instead.)';
    else if (dist(Pp, D) < TINY) problem = 'D is on P, so the circle has no radius. Drag D to the far side of the line.';
    else if (!E || !F) problem = 'The circle centred at P misses the line. Drag D across to the far side of the line from P.';
    else if (dist(E, F) < TINY) problem = 'The circle only touches the line, at one point, so there is no EF to bisect. Drag D further across.';
    const ok = !problem;
    const far = A && M && dist(A, M) > TINY ? A : B;
    return {
      readings: [
        { label: '∠PMA', value: ok ? deg(Pp, M, far) : null, unit: '°' },
        { label: 'PM', value: ok ? len(Pp, M) : null, unit: 'units' },
        { label: 'distance from P to the line', value: ok && Pp && A && B ? distanceToLine(Pp, A, B) : null, unit: 'units' },
      ],
      problem,
      note: null,
    };
  },
};

const copy: Construction = {
  id: 'copy',
  continuity: true,
  title: 'Copy an angle',
  source: 'Elements I.23',
  claim: 'The angle at O′ equals the angle at O.',
  steps: [
    P('O', -3.8, -1.6),
    P('A', -1.2, -1.6),
    P('B', -2.4, 1),
    P('O2', 0.4, -1.8),
    P('A2', 3.8, -1),
    { id: 'rA', kind: 'ray', through: ['O', 'A'] },
    { id: 'rB', kind: 'ray', through: ['O', 'B'] },
    { id: 'r2', kind: 'ray', through: ['O2', 'A2'] },
    { id: 'c1', kind: 'circle', centre: 'O', through: 'A' },
    { id: 'Y', kind: 'intersect', of: ['c1', 'rB'] },
    { id: 'c2', kind: 'compass', centre: 'O2', radiusFrom: ['O', 'A'] },
    { id: 'X2', kind: 'intersect', of: ['c2', 'r2'] },
    { id: 'c3', kind: 'compass', centre: 'X2', radiusFrom: ['A', 'Y'] },
    { id: 'Y2', kind: 'intersect', of: ['c2', 'c3'], pick: 0 },
    { id: 'res', kind: 'ray', through: ['O2', 'Y2'] },
  ],
  names: { O2: 'O′', A2: 'A′', X2: 'X′', Y2: 'Y′' },
  given: ['rA', 'rB', 'r2'],
  stages: [
    { ids: ['c1', 'Y'], say: 'Circle centred at O through A. It cuts the other arm at Y.' },
    { ids: ['c2', 'X2'], say: 'Open the compass to OA and draw that circle centred at O′. It cuts the ray at X′.' },
    { ids: ['c3'], say: 'Open the compass to the chord AY and draw that circle centred at X′.' },
    { ids: ['Y2'], say: 'Mark Y′, where the two circles cross.' },
    {
      ids: ['res'],
      say: 'Draw the ray O′Y′. Triangles OAY and O′X′Y′ have their three sides equal, so their angles at O and O′ are equal.',
    },
  ],
  result: ['res'],
  measure(ev) {
    const O = pointIn(ev, 'O');
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const O2 = pointIn(ev, 'O2');
    const A2 = pointIn(ev, 'A2');
    const Y2 = pointIn(ev, 'Y2');
    let problem: string | null = null;
    if (!O || !A || !B || !O2 || !A2) problem = 'A point is missing.';
    else if (dist(O, A) < TINY || dist(O, B) < TINY) problem = 'A point is on the vertex O, so that arm has no direction.';
    else if (dist(O2, A2) < TINY) problem = 'A′ is on O′, so there is no ray to copy the angle onto.';
    const ok = !problem;
    return {
      readings: [
        { label: '∠AOB', value: ok ? deg(A, O, B) : null, unit: '°' },
        { label: '∠A′O′Y′', value: ok ? deg(A2, O2, Y2) : null, unit: '°' },
      ],
      problem,
      note: null,
    };
  },
};

const parallel: Construction = {
  id: 'parallel',
  continuity: true,
  title: 'Parallel through a point',
  source: 'Elements I.31 (here by a rhombus)',
  claim: 'The line PQ never meets AB: the angle between them is 0°, and P and Q are the same distance from AB.',
  steps: [
    P('A', -3.4, -1.4),
    P('B', 3.6, -0.6),
    P('P', -1.4, 1.6),
    { id: 'L', kind: 'line', through: ['A', 'B'] },
    { id: 'cA', kind: 'circle', centre: 'A', through: 'P' },
    { id: 'E', kind: 'intersect', of: ['L', 'cA'], pick: 1 },
    { id: 'cP', kind: 'circle', centre: 'P', through: 'A' },
    { id: 'cE', kind: 'circle', centre: 'E', through: 'A' },
    { id: 'Q', kind: 'intersect', of: ['cP', 'cE'], pick: 0 },
    { id: 'PQ', kind: 'line', through: ['P', 'Q'] },
  ],
  names: {},
  given: ['L'],
  stages: [
    { ids: ['cA', 'E'], say: 'Circle centred at A through P. It cuts the line at E, so AE = AP.' },
    { ids: ['cP'], say: 'Circle centred at P through A, of radius AP.' },
    { ids: ['cE'], say: 'Circle centred at E through A, of radius AE: the same radius.' },
    { ids: ['Q'], say: 'Mark Q, where these two circles meet again. APQE has four equal sides: it is a rhombus.' },
    { ids: ['PQ'], say: 'Draw the line PQ. Opposite sides of a rhombus are parallel.' },
  ],
  result: ['PQ'],
  avoid: { Q: 'A' },
  measure(ev) {
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const Pp = pointIn(ev, 'P');
    const Q = pointIn(ev, 'Q');
    let problem: string | null = null;
    if (!A || !B || !Pp) problem = 'A point is missing.';
    else if (dist(A, B) < TINY) problem = 'A and B are the same point, so there is no line.';
    else if (dist(A, Pp) < TINY) problem = 'P is on A, so the first circle has no radius.';
    else if (distanceToLine(Pp, A, B) < TINY) problem = 'P is on the line already: the parallel through P is the line itself.';
    else if (!Q) problem = 'The circles centred at P and at E do not meet again.';
    const ok = !problem && A && B && Pp && Q;
    return {
      readings: [
        { label: 'angle between PQ and AB', value: ok ? angleBetweenLines(sub(Q, Pp), sub(B, A)) : null, unit: '°' },
        { label: 'P to AB', value: ok ? distanceToLine(Pp, A, B) : null, unit: 'units' },
        { label: 'Q to AB', value: ok ? distanceToLine(Q, A, B) : null, unit: 'units' },
      ],
      problem,
      note: null,
    };
  },
};

const square: Construction = {
  id: 'square',
  continuity: false,
  title: 'Square on a segment',
  source: 'Elements I.46',
  claim: 'Four equal sides and four right angles.',
  steps: [
    P('A', -1.4, -2),
    P('B', 1.4, -2),
    { id: 'AB', kind: 'segment', through: ['A', 'B'] },
    { id: 'L', kind: 'line', through: ['A', 'B'] },
    { id: 'c', kind: 'circle', centre: 'A', through: 'B' },
    { id: 'B1', kind: 'intersect', of: ['L', 'c'], pick: 0 },
    { id: 'cB', kind: 'circle', centre: 'B', through: 'B1' },
    { id: 'cB1', kind: 'circle', centre: 'B1', through: 'B' },
    { id: 'G', kind: 'intersect', of: ['cB', 'cB1'], pick: 0 },
    { id: 'H', kind: 'intersect', of: ['cB', 'cB1'], pick: 1 },
    { id: 'GH', kind: 'line', through: ['G', 'H'] },
    { id: 'D', kind: 'intersect', of: ['GH', 'c'], pick: 1 },
    { id: 'cD', kind: 'circle', centre: 'D', through: 'A' },
    { id: 'cB2', kind: 'circle', centre: 'B', through: 'A' },
    { id: 'C', kind: 'intersect', of: ['cD', 'cB2'], pick: 0 },
    { id: 'BC', kind: 'segment', through: ['B', 'C'] },
    { id: 'CD', kind: 'segment', through: ['C', 'D'] },
    { id: 'DA', kind: 'segment', through: ['D', 'A'] },
  ],
  names: { B1: 'B_1' },
  given: ['AB'],
  stages: [
    { ids: ['L'], say: 'Extend AB to a whole line with the straightedge.' },
    { ids: ['c', 'B1'], say: 'Circle centred at A through B. It cuts the line again at B₁, so AB₁ = AB.' },
    { ids: ['cB', 'cB1'], say: 'Circles centred at B and at B₁, each through the other.' },
    { ids: ['G', 'H', 'GH'], say: 'Join the points where they cross. This line bisects BB₁ at right angles, so it is perpendicular to AB at A.' },
    { ids: ['D'], say: 'Mark D, where it meets the first circle: AD = AB.' },
    { ids: ['cD', 'cB2'], say: 'Circles of radius AB centred at D and at B.' },
    { ids: ['C'], say: 'Mark C, where they meet (other than at A).' },
    {
      ids: ['BC', 'CD', 'DA'],
      say: 'Join B, C and D. Four equal sides make a rhombus, and a rhombus with one right angle has four: a square.',
    },
  ],
  result: ['AB', 'BC', 'CD', 'DA'],
  fill: ['A', 'B', 'C', 'D'],
  avoid: { C: 'A' },
  measure(ev) {
    const A = pointIn(ev, 'A');
    const B = pointIn(ev, 'B');
    const C = pointIn(ev, 'C');
    const D = pointIn(ev, 'D');
    const problem = A && B && dist(A, B) < TINY ? 'A and B are the same point, so there is no side to build on.' : null;
    const ok = !problem;
    return {
      readings: [
        { label: 'AB', value: ok ? len(A, B) : null, unit: 'units' },
        { label: 'BC', value: ok ? len(B, C) : null, unit: 'units' },
        { label: 'CD', value: ok ? len(C, D) : null, unit: 'units' },
        { label: 'DA', value: ok ? len(D, A) : null, unit: 'units' },
        { label: '∠A', value: ok ? deg(D, A, B) : null, unit: '°' },
        { label: '∠B', value: ok ? deg(A, B, C) : null, unit: '°' },
        { label: '∠C', value: ok ? deg(B, C, D) : null, unit: '°' },
        { label: '∠D', value: ok ? deg(C, D, A) : null, unit: '°' },
      ],
      problem,
      note: null,
    };
  },
};

const HEX = ['A', 'B', 'C', 'D', 'E', 'F'];

const hexagon: Construction = {
  id: 'hexagon',
  continuity: false,
  title: 'Regular hexagon in a circle',
  source: 'Elements IV.15',
  claim: 'All six sides equal the radius.',
  steps: [
    P('O', 0, -0.2),
    P('A', 2.4, -0.2),
    { id: 'c', kind: 'circle', centre: 'O', through: 'A' },
    { id: 'd', kind: 'line', through: ['A', 'O'] },
    { id: 'D', kind: 'intersect', of: ['d', 'c'], pick: 1 },
    { id: 'cA', kind: 'circle', centre: 'A', through: 'O' },
    { id: 'B', kind: 'intersect', of: ['c', 'cA'], pick: 0 },
    { id: 'F', kind: 'intersect', of: ['c', 'cA'], pick: 1 },
    { id: 'cD', kind: 'circle', centre: 'D', through: 'O' },
    { id: 'C', kind: 'intersect', of: ['c', 'cD'], pick: 1 },
    { id: 'E', kind: 'intersect', of: ['c', 'cD'], pick: 0 },
    ...HEX.map((p, i): Step => ({ id: `s${i}`, kind: 'segment', through: [p, HEX[(i + 1) % 6]] })),
  ],
  names: {},
  given: ['c'],
  stages: [
    { ids: ['d', 'D'], say: 'Draw the diameter through A and the centre O. It meets the circle again at D.' },
    { ids: ['cA', 'B', 'F'], say: 'Circle centred at A through O. It cuts the circle at B and F.' },
    { ids: ['cD', 'C', 'E'], say: 'Circle centred at D through O. It cuts the circle at C and E.' },
    {
      ids: HEX.map((_, i) => `s${i}`),
      say: 'Join the six points in turn. Triangles OAB, OBC, … are all equilateral, so every side equals the radius.',
    },
  ],
  result: HEX.map((_, i) => `s${i}`),
  fill: HEX,
  measure(ev) {
    const O = pointIn(ev, 'O');
    const A = pointIn(ev, 'A');
    const pts = HEX.map((id) => pointIn(ev, id));
    const problem = O && A && dist(O, A) < TINY ? 'A is on the centre O, so the circle has no radius.' : null;
    const ok = !problem;
    return {
      readings: [
        { label: 'radius OA', value: ok ? len(O, A) : null, unit: 'units' },
        ...HEX.map((p, i): Reading => ({ label: `${p}${HEX[(i + 1) % 6]}`, value: ok ? len(pts[i], pts[(i + 1) % 6]) : null, unit: 'units' })),
      ],
      problem,
      note: null,
    };
  },
};

export const CATALOGUE: readonly Construction[] = [equilateral, bisector, angle, perpendicular, copy, parallel, square, hexagon];

/** The positions of a construction's free points as it starts. */
export function startPositions(c: Construction): Record<string, Vec> {
  const out: Record<string, Vec> = {};
  for (const s of c.steps) if (s.kind === 'point') out[s.id] = { ...s.at };
  return out;
}

/**
 * Evaluate a construction for the given free points, as the demo does:
 * with the previous evaluation when the construction asks for continuity,
 * and making sure each `avoid` intersection is the other crossing (two
 * circles that both pass through A meet "again" at the mirror image of A in
 * the line of their centres).
 */
export function build(c: Construction, free: Record<string, Vec>, previous?: Evaluated): Evaluated {
  const ev = evaluate(c.steps, free, c.continuity ? previous : undefined);
  const steer: Evaluated = {};
  for (const [id, avoidId] of Object.entries(c.avoid ?? {})) {
    const p = pointIn(ev, id);
    const a = pointIn(ev, avoidId);
    const step = c.steps.find((s) => s.id === id);
    if (!p || !a || !step || step.kind !== 'intersect' || dist(p, a) > 1e-9 * Math.max(1, length(a))) continue;
    const [s, t] = step.of.map((x) => ev[x]);
    if (s?.type !== 'circle' || t?.type !== 'circle') continue;
    const other = reflectInLine(a, s.circle.c, t.circle.c);
    if (dist(other, a) > TINY) steer[id] = { type: 'point', p: other };
  }
  if (Object.keys(steer).length === 0) return ev;
  return evaluate(c.steps, free, { ...ev, ...steer });
}

/**
 * Why an object of an evaluated construction is missing, in words, or null
 * if it exists. For an intersection whose inputs exist, this says what kind
 * of crossing failed; otherwise it blames the first missing input.
 */
export function whyMissing(steps: readonly Step[], ev: Evaluated, id: string, names: Record<string, string> = {}): string | null {
  if (ev[id]) return null;
  const step = steps.find((s) => s.id === id);
  if (!step) return null;
  const name = (x: string) => names[x] ?? x;
  const inputs: string[] =
    step.kind === 'point'
      ? []
      : step.kind === 'circle'
        ? [step.centre, step.through]
        : step.kind === 'compass'
          ? [step.centre, ...step.radiusFrom]
          : step.kind === 'intersect' || step.kind === 'midpoint'
            ? step.of
            : step.through;
  const absent = inputs.find((x) => !ev[x]);
  if (absent) return whyMissing(steps, ev, absent, names) ?? `${name(absent)} does not exist.`;
  if (step.kind === 'intersect') {
    const [s, t] = step.of.map((x) => ev[x] as Shape);
    const circles = (s.type === 'circle' ? 1 : 0) + (t.type === 'circle' ? 1 : 0);
    if (circles === 2) return `The two circles do not meet, so there is no point ${name(id)}.`;
    if (circles === 1) return `The line misses the circle, so there is no point ${name(id)}.`;
    if (s.type === 'line' && t.type === 'line') return `The two lines are parallel and never meet, so there is no point ${name(id)}.`;
    return `The lines do not cross within the part drawn, so there is no point ${name(id)}.`;
  }
  if (step.kind === 'line' || step.kind === 'segment' || step.kind === 'ray')
    return `${name(step.through[0])} and ${name(step.through[1])} are the same point, so no line can be drawn through them.`;
  return null;
}

/* ------------------------------------------------------------------ */
/* The four centres of a triangle                                      */
/* ------------------------------------------------------------------ */

export type Location = 'inside' | 'on' | 'outside';

/**
 * Where p lies relative to triangle ABC. "On" means within `tol` of a side,
 * relative to the longest side, so a figure drawn to pixel accuracy counts.
 */
export function locate(p: Vec, A: Vec, B: Vec, C: Vec, tol = 2e-3): Location {
  const size = Math.max(dist(A, B), dist(B, C), dist(C, A), EPS);
  const edge = Math.min(distanceToSegment(p, A, B), distanceToSegment(p, B, C), distanceToSegment(p, C, A));
  if (edge <= tol * size) return 'on';
  return insidePolygon(p, [A, B, C]) ? 'inside' : 'outside';
}

export interface CentresReport {
  O: Vec;
  G: Vec;
  H: Vec;
  I: Vec;
  /** Circumradius and inradius. */
  R: number;
  r: number;
  /** The circle through the three midpoints of the sides (found independently of O and H). */
  nine: Circle;
  /** Side midpoints, feet of the altitudes, midpoints from H to the vertices. */
  ninePoints: Vec[];
  /** The largest distance of the nine points from that circle, divided by R. */
  nineSpread: number;
  /** Nine-point radius ÷ circumradius (½). */
  nineOverR: number;
  /** HG ÷ GO (2); null when O, G and H coincide (equilateral), so the Euler line is undefined. */
  hgOverGo: number | null;
  /** Distance from the incentre to the Euler line, divided by R; null when the line is undefined. */
  incentreOffEuler: number | null;
  where: { O: Location; H: Location };
}

/**
 * The circumcentre O, centroid G, orthocentre H and incentre I of ABC, and
 * the facts linking them, each computed from its own definition. Null for
 * three points in a line.
 */
export function centresReport(A: Vec, B: Vec, C: Vec): CentresReport | null {
  const O = circumcentre(A, B, C);
  const H = orthocentre(A, B, C);
  const inc = incircle(A, B, C);
  if (!O || !H || !inc) return null;
  const G = centroid(A, B, C);
  const R = dist(O, A);
  const mids = [midpoint(B, C), midpoint(C, A), midpoint(A, B)];
  const nine = circleThrough(mids[0], mids[1], mids[2]);
  if (!nine) return null;
  const feet = [projectOntoLine(A, B, C), projectOntoLine(B, C, A), projectOntoLine(C, A, B)];
  const halves = [midpoint(H, A), midpoint(H, B), midpoint(H, C)];
  const ninePoints = [...mids, ...feet, ...halves];
  const nineSpread = Math.max(...ninePoints.map((p) => Math.abs(dist(p, nine.c) - nine.r))) / R;
  const go = dist(G, O);
  const degenerate = go < 1e-9 * R;
  return {
    O,
    G,
    H,
    I: inc.c,
    R,
    r: inc.r,
    nine,
    ninePoints,
    nineSpread,
    nineOverR: nine.r / R,
    hgOverGo: degenerate ? null : dist(H, G) / go,
    incentreOffEuler: degenerate ? null : distanceToLine(inc.c, O, H) / R,
    where: { O: locate(O, A, B, C), H: locate(H, A, B, C) },
  };
}
