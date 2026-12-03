/**
 * Real points of plane curves f(x, y) = 0, for the first lesson of the Hodge Conjecture module.
 *
 * `traceCurve` samples f on a grid over a rectangle and runs marching squares: each grid edge where f
 * changes sign gets one crossing point (by linear interpolation), each cell joins its crossings in pairs
 * (a cell with four crossings is split by the sign at its centre), and the pieces are chained into
 * polylines. A polyline that comes back to where it started is a closed oval inside the view; one that
 * ends on the edge of the view is part of a branch that runs off it, which counts as an unbounded branch
 * when the view is big enough to hold every bounded part of the curve (the families below come with such
 * views). Ovals smaller than a grid cell are missed.
 *
 * Also: the smallest |∇f| over the traced points (near zero flags a curve that is nearly singular), the
 * genus (d − 1)(d − 2)/2 of a smooth plane curve of degree d, and the five families the demo offers,
 * each with an exact test of when its curve is singular.
 */

export type PlaneCurve = (x: number, y: number) => number;

export interface CurveView {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

interface Polyline {
  points: [number, number][];
  /** true when the polyline returns to its start: a closed oval inside the view */
  closed: boolean;
}

export interface CurveTrace {
  polylines: Polyline[];
  /** closed ovals inside the view */
  ovals: number;
  /** pieces that leave the view at both ends */
  branches: number;
}

const EMPTY: CurveTrace = { polylines: [], ovals: 0, branches: 0 };

function viewIsUsable(view: CurveView): boolean {
  return (
    [view.xMin, view.xMax, view.yMin, view.yMax].every(Number.isFinite) && view.xMax > view.xMin && view.yMax > view.yMin
  );
}

/** Trace the real points of f = 0 in the view with marching squares on a resolution × resolution grid of cells. */
export function traceCurve(f: PlaneCurve, view: CurveView, resolution = 200): CurveTrace {
  const n = Math.floor(resolution);
  if (!viewIsUsable(view) || !(n >= 2)) return EMPTY;
  const N = n + 1;
  const hx = (view.xMax - view.xMin) / n;
  const hy = (view.yMax - view.yMin) / n;
  const values = new Float64Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) values[j * N + i] = f(view.xMin + i * hx, view.yMin + j * hy);
  // A zero counts as positive, so every crossing lies strictly inside a grid edge or at its far end.
  const sign = (k: number) => (values[k] >= 0 ? 1 : -1);
  const finite = (k: number) => Number.isFinite(values[k]);

  // Crossing points, keyed by grid edge: horizontal edge (i, j)–(i + 1, j) is j·n + i; vertical edge
  // (i, j)–(i, j + 1) is n·N + j·N + i.
  const points = new Map<number, [number, number]>();
  const crossing = (a: number, b: number, key: number): number | null => {
    if (!finite(a) || !finite(b) || sign(a) === sign(b)) return null;
    if (!points.has(key)) {
      const t = values[a] / (values[a] - values[b]);
      const ax = view.xMin + (a % N) * hx;
      const ay = view.yMin + Math.floor(a / N) * hy;
      const bx = view.xMin + (b % N) * hx;
      const by = view.yMin + Math.floor(b / N) * hy;
      points.set(key, [ax + t * (bx - ax), ay + t * (by - ay)]);
    }
    return key;
  };
  const neighbours = new Map<number, number[]>();
  const link = (p: number, q: number) => {
    if (!neighbours.has(p)) neighbours.set(p, []);
    if (!neighbours.has(q)) neighbours.set(q, []);
    neighbours.get(p)!.push(q);
    neighbours.get(q)!.push(p);
  };

  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const c0 = j * N + i;
      const c1 = c0 + 1;
      const c2 = c0 + N + 1;
      const c3 = c0 + N;
      const e0 = crossing(c0, c1, j * n + i);
      const e1 = crossing(c1, c2, n * N + j * N + i + 1);
      const e2 = crossing(c3, c2, (j + 1) * n + i);
      const e3 = crossing(c0, c3, n * N + j * N + i);
      const crossed = [e0, e1, e2, e3].filter((e): e is number => e !== null);
      if (crossed.length === 2) link(crossed[0], crossed[1]);
      else if (crossed.length === 4) {
        const centre = f(view.xMin + (i + 0.5) * hx, view.yMin + (j + 0.5) * hy);
        const centreSign = centre >= 0 ? 1 : -1;
        if (centreSign === sign(c0)) {
          // c0 and c2 join through the middle: cut off the corners c1 and c3.
          link(e0!, e1!);
          link(e2!, e3!);
        } else {
          link(e3!, e0!);
          link(e1!, e2!);
        }
      }
    }

  const used = new Set<number>();
  const walk = (start: number): number[] => {
    const chain = [start];
    used.add(start);
    let current = start;
    for (;;) {
      const next = (neighbours.get(current) ?? []).find((m) => !used.has(m));
      if (next === undefined) break;
      used.add(next);
      chain.push(next);
      current = next;
    }
    return chain;
  };
  const polylines: Polyline[] = [];
  // Open pieces first: they start at a crossing with one neighbour, on the edge of the view.
  for (const [key, list] of neighbours)
    if (list.length === 1 && !used.has(key)) polylines.push({ points: walk(key).map((k) => points.get(k)!), closed: false });
  for (const key of neighbours.keys())
    if (!used.has(key)) {
      const chain = walk(key);
      const ring = chain.map((k) => points.get(k)!);
      ring.push(ring[0]);
      polylines.push({ points: ring, closed: true });
    }
  return {
    polylines,
    ovals: polylines.filter((p) => p.closed).length,
    branches: polylines.filter((p) => !p.closed).length,
  };
}

/**
 * The number of sign changes of f round the edge of the view, sampled at `samples` points per side: an
 * independent count of the places where the curve leaves the view (twice the number of branches).
 */
export function boundarySignChanges(f: PlaneCurve, view: CurveView, samples = 400): number {
  if (!viewIsUsable(view)) return 0;
  const ring: number[] = [];
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    for (let k = 0; k < samples; k++) {
      const t = k / samples;
      ring.push(f(x0 + t * (x1 - x0), y0 + t * (y1 - y0)));
    }
  };
  side(view.xMin, view.yMin, view.xMax, view.yMin);
  side(view.xMax, view.yMin, view.xMax, view.yMax);
  side(view.xMax, view.yMax, view.xMin, view.yMax);
  side(view.xMin, view.yMax, view.xMin, view.yMin);
  let changes = 0;
  for (let k = 0; k < ring.length; k++) {
    const a = ring[k];
    const b = ring[(k + 1) % ring.length];
    if (Number.isFinite(a) && Number.isFinite(b) && (a >= 0) !== (b >= 0)) changes++;
  }
  return changes;
}

/** The gradient of f at (x, y) by central differences with step h. */
export function gradient(f: PlaneCurve, x: number, y: number, h = 1e-5): [number, number] {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}

/**
 * The smallest |∇f| over the traced points of the curve, or null if there are none. A smooth curve has
 * ∇f ≠ 0 at every point, so a value near zero says the curve is singular or close to it.
 */
export function minGradientOnCurve(f: PlaneCurve, trace: CurveTrace, h = 1e-5): number | null {
  let best = Infinity;
  for (const line of trace.polylines)
    for (const [x, y] of line.points) {
      const [gx, gy] = gradient(f, x, y, h);
      const g = Math.hypot(gx, gy);
      if (Number.isFinite(g)) best = Math.min(best, g);
    }
  return Number.isFinite(best) ? best : null;
}

/** The genus (d − 1)(d − 2)/2 of a smooth plane curve of degree d ≥ 1 (Plücker), or null for other d. */
export function smoothPlaneCurveGenus(d: number): number | null {
  if (!Number.isInteger(d) || d < 1) return null;
  return ((d - 1) * (d - 2)) / 2 + 0;
}

// ——— The five families ———————————————————————————————————————————————————————————————————————————————

/** Degree 1: the line x cos θ + y sin θ = c. Always smooth. */
export function lineCurve(theta: number, c: number): PlaneCurve {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  return (x, y) => x * ct + y * st - c;
}

/** Degree 2: x²/a² + s·y² = 1: an ellipse for s > 0, a hyperbola for s < 0, two parallel lines for s = 0. */
export function conicCurve(a: number, s: number): PlaneCurve {
  return (x, y) => (x * x) / (a * a) + s * y * y - 1;
}

/** Degree 3: the Weierstrass cubic y² = x³ + ax + b, written as f = y² − x³ − ax − b. */
export function cubicCurve(a: number, b: number): PlaneCurve {
  return (x, y) => y * y - x * x * x - a * x - b;
}

/** 4a³ + 27b²: zero exactly when y² = x³ + ax + b is singular; negative when it has two real pieces. */
export function cubicDiscriminant(a: number, b: number): number {
  return 4 * a * a * a + 27 * b * b;
}

/**
 * Degree 4: two ellipses x²/4 + y² = 1 and x² + y²/4 = 1, which cross at four points, multiplied
 * together and moved by t: f = (x²/4 + y² − 1)(x² + y²/4 − 1) + t.
 */
export function quarticCurve(t: number): PlaneCurve {
  return (x, y) => ((x * x) / 4 + y * y - 1) * (x * x + (y * y) / 4 - 1) + t;
}

/**
 * The values of t where the quartic is singular. The product F = (x²/4 + y² − 1)(x² + y²/4 − 1) has
 * (4 − 1)² = 9 critical points, all real: a maximum F = 1 at the origin, four saddles F = 0 where the
 * ellipses cross, and four minima F = −9/16 at (±√(5/2), 0) and (0, ±√(5/2)). The curve F + t = 0 is
 * singular exactly when −t is one of these values; at infinity it meets the line at infinity in four
 * distinct points whatever t is, so nothing happens there.
 */
export const QUARTIC_SINGULAR_T = [-1, 0, 9 / 16];

/** The unit normals of the five lines x cos θₖ + y sin θₖ = 1, θₖ = π/2 + 2πk/5: the sides of a regular pentagon. */
const PENTAGON = Array.from({ length: 5 }, (_, k) => {
  const theta = Math.PI / 2 + (2 * Math.PI * k) / 5;
  return [Math.cos(theta), Math.sin(theta)] as const;
});

/** The product of the five pentagon lines, g = Π (x cos θₖ + y sin θₖ − 1). */
function pentagonProduct(x: number, y: number): number {
  let g = 1;
  for (const [c, s] of PENTAGON) g *= x * c + y * s - 1;
  return g;
}

/** Degree 5: the five lines through the sides of a regular pentagon, multiplied together and moved by t. */
export function quinticCurve(t: number): PlaneCurve {
  return (x, y) => pentagonProduct(x, y) + t;
}

/** The distance from the centre to the critical point of g inside the star point on the positive y-axis. */
function starCriticalRadius(): number {
  const [c, s] = PENTAGON[0];
  const along = (r: number) => Math.abs(pentagonProduct(r * c, r * s));
  // The star point runs from the side (distance 1) to its tip (distance 1/cos 72°); |g| has one maximum there.
  let lo = 1;
  let hi = 1 / Math.cos((2 * Math.PI) / 5);
  const phi = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 200; k++) {
    const m1 = hi - phi * (hi - lo);
    const m2 = lo + phi * (hi - lo);
    if (along(m1) < along(m2)) lo = m1;
    else hi = m2;
  }
  return (lo + hi) / 2;
}

/**
 * The critical point of the pentagon product g inside one point of the star (the triangle cut off by two
 * non-adjacent sides beyond a third). By the reflection symmetry it lies on the axis of the triangle, so
 * a one-variable search for the largest |g| along that axis finds it.
 */
export function starCriticalPoint(): [number, number] {
  const [c, s] = PENTAGON[0];
  const r = starCriticalRadius();
  return [r * c, r * s];
}

/** The value of g at that critical point (the same in all five star points, by symmetry). */
export function starCriticalValue(): number {
  const [x, y] = starCriticalPoint();
  return pentagonProduct(x, y);
}

/**
 * The values of t where the quintic is singular. A product of d real lines in general position has
 * (d − 1)² critical points, all real: one where each pair of lines crosses (value 0, here 10 of them) and
 * one in each bounded region (here the pentagon, with g = −1 at the centre, and the five star points,
 * all with the same value by symmetry, which the search finds to be 1, at distance 2 from the centre).
 * So the curve g + t = 0 is singular exactly at t = −1, 0 and 1. The five lines meet infinity in five distinct points, so it is smooth there.
 */
export function quinticSingularT(): number[] {
  return [-starCriticalValue(), 0, 1];
}

export type CurveFamilyId = 'line' | 'conic' | 'cubic' | 'quartic' | 'quintic';

interface CurveParameter {
  key: string;
  min: number;
  max: number;
  step: number;
  initial: number;
}

export interface CurveFamily {
  id: CurveFamilyId;
  degree: number;
  parameters: CurveParameter[];
  /** the default view, which holds every bounded part of the real curve for most parameter values … */
  view: CurveView;
  /** … and, where some values need more room (a very long ellipse), a view that holds it for these values */
  viewFor?(p: Record<string, number>): CurveView;
  curve(p: Record<string, number>): PlaneCurve;
  /** exact: true when the complex projective curve is singular */
  singular(p: Record<string, number>): boolean;
}

/** Parameters closer than this to a singular value count as on it (sliders land on exact grid values). */
const ON = 1e-9;

/** The view to trace and draw a family in for these parameters. */
export function familyView(family: CurveFamily, p: Record<string, number>): CurveView {
  return family.viewFor?.(p) ?? family.view;
}

export const CURVE_FAMILIES: Record<CurveFamilyId, CurveFamily> = {
  line: {
    id: 'line',
    degree: 1,
    parameters: [
      { key: 'theta', min: 0, max: Math.PI, step: Math.PI / 72, initial: Math.PI / 3 },
      { key: 'c', min: -2, max: 2, step: 0.05, initial: 0.5 },
    ],
    view: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    curve: (p) => lineCurve(p.theta, p.c),
    singular: () => false,
  },
  conic: {
    id: 'conic',
    degree: 2,
    parameters: [
      { key: 'a', min: 0.5, max: 2.5, step: 0.05, initial: 1.6 },
      { key: 's', min: -2, max: 2, step: 0.05, initial: 1 },
    ],
    view: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    // A small positive s makes a long ellipse (half-height 1/√s): widen the view so it stays a closed oval.
    viewFor: (p) => {
      const half = Math.max(3, 1.15 * Math.max(p.a, p.s > 0 ? 1 / Math.sqrt(p.s) : 0));
      return { xMin: -half, xMax: half, yMin: -half, yMax: half };
    },
    curve: (p) => conicCurve(p.a, p.s),
    // s = 0: x² = a², two parallel lines, which meet at a point at infinity: a singular (reducible) conic.
    singular: (p) => Math.abs(p.s) < ON,
  },
  cubic: {
    id: 'cubic',
    degree: 3,
    parameters: [
      { key: 'a', min: -3, max: 3, step: 0.05, initial: -1 },
      { key: 'b', min: -3, max: 3, step: 0.05, initial: 0 },
    ],
    view: { xMin: -3.5, xMax: 3.5, yMin: -4, yMax: 4 },
    curve: (p) => cubicCurve(p.a, p.b),
    singular: (p) => Math.abs(cubicDiscriminant(p.a, p.b)) < 1e-6,
  },
  quartic: {
    id: 'quartic',
    degree: 4,
    parameters: [{ key: 't', min: -1.5, max: 1, step: 1 / 160, initial: 0.25 }],
    view: { xMin: -3, xMax: 3, yMin: -3, yMax: 3 },
    curve: (p) => quarticCurve(p.t),
    singular: (p) => QUARTIC_SINGULAR_T.some((s) => Math.abs(p.t - s) < ON),
  },
  quintic: {
    id: 'quintic',
    degree: 5,
    parameters: [{ key: 't', min: -1.5, max: 1.5, step: 0.01, initial: -0.4 }],
    view: { xMin: -4.2, xMax: 4.2, yMin: -4.2, yMax: 4.2 },
    curve: (p) => quinticCurve(p.t),
    // The star value turns out to be exactly 1 (at the point (0, 2)), so the slider can land on all three.
    singular: (p) => quinticSingularT().some((s) => Math.abs(p.t - s) < ON),
  },
};
