import { hammersleyPath, pathAngle, toHallway, type Point, type SofaPath } from './sofa';

/**
 * What the hotel corridor at the top of the module needs beyond sofa.ts: the outline a path carves, as two curves over
 * a row of columns, Gerver's exact path, and where a sofa touches the walls. The frames are those of sofa.ts.
 */

const QUARTER = Math.PI / 2;

// ---- Gerver's sofa

/**
 * Gerver's four constants, which solve his four equations (see the test). They and the radii below are as given by
 * Gerver (1992) and Romik, "Differential equations and exact solutions in the moving sofa problem" (2018).
 */
export const GERVER = { A: 0.094426560843653, B: 1.399203727333547, phi: 0.039177364790084, theta: 0.681301509382725 };

/** A stretch of the outer edge: its radius of curvature is q0 + q1·a + q2·a² where the edge faces the direction a */
interface Stretch { from: number; to: number; q: [number, number, number] }

/** The right half of the outer edge, from facing right (a = 0) to facing straight back (a = π/2) */
const STRETCHES: Stretch[] = (() => {
  const { A, B, phi, theta } = GERVER;
  return [
    { from: phi, to: theta, q: [B + (phi * (1 + A)) / 2 - (phi * phi) / 4, -(1 + A) / 2 + phi / 2, -1 / 4] },
    { from: theta, to: QUARTER - theta, q: [A + QUARTER - phi, -1, 0] },
    { from: QUARTER - theta, to: QUARTER - phi, q: [(1 + A + QUARTER - phi) / 2, -1 / 2, 0] },
    { from: QUARTER - phi, to: QUARTER, q: [1 / 2, 0, 0] },
  ];
})();

/** ∫ ρ(a)·(−sin a, cos a) da over a stretch up to a, worked out by parts */
function along({ from, q: [q0, q1, q2] }: Stretch, a: number): Point {
  const at = (t: number) => {
    const value = q0 + q1 * t + q2 * t * t - 2 * q2, slope = q1 + 2 * q2 * t;
    return { x: value * Math.cos(t) - slope * Math.sin(t), y: value * Math.sin(t) + slope * Math.cos(t) };
  };
  const [p, o] = [at(a), at(from)];
  return { x: p.x - o.x, y: p.y - o.y };
}
/** From the right-hand tip to where the edge faces the direction a */
function offset(a: number): Point {
  let [x, y] = [0, 0];
  for (const s of STRETCHES) {
    if (a <= s.from) break;
    const d = along(s, Math.min(a, s.to));
    x += d.x;
    y += d.y;
  }
  return { x, y };
}
const ROUND = -offset(QUARTER).x;
/**
 * Half the straight part of the back. The bite starts as the track of the corner and goes on as the trace of an inner
 * wall, and the two have to meet: the corner at angle φ is where that wall touches at π/2 − θ. This settles it.
 */
const FLAT: number = (() => {
  const gap = (half: number) => {
    const t = QUARTER - GERVER.theta;
    return edge(t, half).x - Math.cos(t) - gerverCorner(GERVER.phi, half).x;
  };
  return gap(0) / (gap(0) - gap(1));
})();

function edge(a: number, half: number): Point {
  const o = offset(a);
  return { x: half + ROUND + o.x, y: o.y };
}
/** The inner corner at angle t, one unit inside both outer walls, which touch the outer edge */
function gerverCorner(t: number, half: number = FLAT): Point {
  const [c, s] = [Math.cos(t), Math.sin(t)];
  const p = edge(t, half), q = edge(QUARTER - t, half); // the left half is the mirror image
  const [hu, hv] = [c * p.x + s * p.y - 1, s * q.x + c * q.y - 1];
  return { x: hu * c - hv * s, y: hu * s + hv * c };
}
export function gerverPath(samples = 180): SofaPath {
  return Array.from({ length: samples + 1 }, (_, i) => gerverCorner((i * QUARTER) / samples));
}
/** Where the eighteen pieces of Gerver's outline meet, once round */
export function gerverJoints(): Point[] {
  const { phi, theta } = GERVER;
  const wall = (t: number) => { const p = edge(t, FLAT); return { x: p.x - Math.cos(t), y: p.y - Math.sin(t) }; };
  const right = [
    ...[phi, theta, QUARTER - theta, QUARTER - phi, QUARTER].map((a) => edge(a, FLAT)),
    gerverCorner(theta), wall(QUARTER - theta), wall(QUARTER - phi), wall(QUARTER),
  ];
  return [...right, ...right.map((p) => ({ x: -p.x, y: p.y }))];
}

// ---- carving

/** A shape between two curves, lo and hi, over columns at x. The columns crowd together where the curves are steep. */
export interface Cut {
  x: Float64Array;
  lo: Float64Array;
  hi: Float64Array;
  /** The line its front lies on */
  base: number;
  /** Where the bite in the front begins and ends */
  bite: [number, number];
  area: number;
}

const SIDE = 56;
const MIDDLE = 88;
/** Steps in the sum for the area, in each of the three parts */
const SUMS = 240;
/** How many columns every cut has */
export const COLUMNS = 2 * SIDE + MIDDLE + 1;

/** Columns over [a, b], with the bite [p, q] between them */
function columns(a: number, p: number, q: number, b: number): Float64Array {
  const x = new Float64Array(COLUMNS);
  const spread = (from: number, to: number, count: number, at: number) => {
    for (let i = 0; i <= count; i++) x[at + i] = from + ((to - from) * (1 - Math.cos((Math.PI * i) / count))) / 2;
  };
  spread(a, p, SIDE, 0);
  spread(p, q, MIDDLE, SIDE);
  spread(q, b, SIDE, SIDE + MIDDLE);
  return x;
}

/** Move the columns of the bite so that they follow one another at equal steps along its edge, however steep it is */
function even(x: Float64Array, edge: (x: number) => number) {
  const first = x[SIDE], wide = x[SIDE + MIDDLE] - first;
  if (wide < 1e-6) return;
  const fine = 2 * MIDDLE;
  const at = Array.from({ length: fine + 1 }, (_, i) => first + (wide * (1 - Math.cos((Math.PI * i) / fine))) / 2);
  const far = [0];
  let y = edge(at[0]);
  for (let i = 1; i <= fine; i++) {
    const next = edge(at[i]);
    far.push(far[i - 1] + Math.hypot(at[i] - at[i - 1], next - y));
    y = next;
  }
  for (let k = 1, i = 1; k < MIDDLE; k++) {
    const goal = (far[fine] * k) / MIDDLE;
    while (far[i] < goal) i++;
    x[SIDE + k] = at[i - 1] + ((goal - far[i - 1]) / (far[i] - far[i - 1])) * (at[i] - at[i - 1]);
  }
}

export interface CarveOptions {
  /** Only turn the corridor through this share of the quarter turn */
  share?: number;
  /** Start from a bolt of cloth that ends here on the left, instead of an endless one */
  left?: number;
}

/**
 * What is left when a path's corridor positions have all cut. In sofa.ts the same shape is found row by row, to add up
 * its area. Here it is found column by column, which gives an outline to draw. If the walls cut it in two, the larger
 * piece stays. Null when nothing does.
 */
export function carve(path: SofaPath, { share = 1, left = -Infinity }: CarveOptions = {}): Cut | null {
  const N = path.length - 1;
  const last = Math.min(N, Math.max(0, Math.round(share * N)));
  const base = last === N ? Math.max(path[0].y, path[N].y) : path[0].y;
  const count = last + 1;
  const [cos, sin, cot, tan, hu, hv] = Array.from({ length: 6 }, () => new Float64Array(count));
  let [a, b, p, q] = [left, Infinity, Infinity, -Infinity];
  for (let i = 0; i < count; i++) {
    const t = pathAngle(i, path), { x, y } = path[i];
    const c = (cos[i] = i === N ? 0 : Math.cos(t)), s = (sin[i] = Math.sin(t));
    hu[i] = 1 + c * x + s * y;
    hv[i] = 1 - s * x + c * y;
    tan[i] = s / c;
    cot[i] = c / s;
    if (c > 1e-9) b = Math.min(b, (hu[i] - base * s) / c);
    if (s > 1e-9) a = Math.max(a, (base * c - hv[i]) / s);
    // The inner walls reach the front line on either side of the corner
    if (y > base + 1e-9 && c > 1e-9 && s > 1e-9) {
      q = Math.max(q, x + (y - base) * tan[i]);
      p = Math.min(p, x - (y - base) * cot[i]);
    }
  }
  if (!Number.isFinite(a)) a = Math.min(-3, b - 6);
  if (!(a < b)) return null;

  const hi = (x: number) => {
    let y = Infinity;
    for (let i = 0; i < count; i++) {
      if (sin[i] > 1e-9) y = Math.min(y, (hu[i] - x * cos[i]) / sin[i]);
      if (cos[i] > 1e-9) y = Math.min(y, (hv[i] + x * sin[i]) / cos[i]);
    }
    return y;
  };
  const lo = (x: number) => {
    let y = base;
    for (let i = 0; i < count; i++) {
      const dx = x - path[i].x;
      if (i > 0 && i < N) y = Math.max(y, path[i].y + (dx > 0 ? -dx * cot[i] : dx * tan[i]));
      // Between two positions the corner goes straight
      if (i + 1 < count) {
        const next = path[i + 1], d = next.x - path[i].x;
        if (d !== 0 && dx / d >= 0 && dx / d <= 1) y = Math.max(y, path[i].y + (dx / d) * (next.y - path[i].y));
      }
    }
    return y;
  };
  const fill = (from: number, to: number) => {
    const clamp = (v: number) => Math.min(to, Math.max(from, v));
    const bite: [number, number] = p < q ? [clamp(p), clamp(q)] : [clamp(0), clamp(0)];
    const x = columns(from, bite[0], bite[1], to);
    even(x, lo);
    return { x, lo: x.map(lo), hi: x.map(hi), bite };
  };
  let shape = fill(a, b);
  // The longest way from end to end without a gap, by area
  let best = [0, -1, 0], start = -1, sum = 0;
  for (let i = 0; i <= COLUMNS; i++) {
    const open = i < COLUMNS && shape.hi[i] > shape.lo[i] + (i && i < COLUMNS - 1 ? 1e-7 : -1e-7);
    if (open && start < 0) { start = i; sum = 0; }
    else if (open) sum += (shape.x[i] - shape.x[i - 1]) * (shape.hi[i] - shape.lo[i]);
    else if (start >= 0) { if (sum > best[2]) best = [start, i - 1, sum]; start = -1; }
  }
  if (best[2] < 1e-4) return null;
  if (best[0] > 0 || best[1] < COLUMNS - 1) shape = fill(shape.x[best[0]], shape.x[best[1]]);
  // The area is added up between the columns, where steep ends do no harm
  const [from, to] = [shape.x[0], shape.x[COLUMNS - 1]];
  let area = 0;
  for (const [l, r] of [[from, shape.bite[0]], shape.bite, [shape.bite[1], to]]) {
    for (let k = 0; k < SUMS && r > l; k++) {
      const w = (Math.PI * (k + 0.5)) / SUMS, x = (l + r - (r - l) * Math.cos(w)) / 2;
      area += Math.max(0, hi(x) - lo(x)) * (((r - l) / 2) * Math.sin(w) * (Math.PI / SUMS));
    }
  }
  // A straight line between two columns may not cut a corner off the building
  const { x, lo: front } = shape;
  for (let i = 1; i < COLUMNS; i++) {
    const over = lo((x[i] + x[i - 1]) / 2) - (front[i] + front[i - 1]) / 2;
    if (over > 2e-4) { front[i] += over; front[i - 1] += over; }
  }
  for (let i = 0; i < COLUMNS; i++) if (shape.hi[i] < front[i]) shape.hi[i] = front[i] = (shape.hi[i] + front[i]) / 2;
  return { ...shape, base, area };
}

/** A square of side 1, which goes round without turning */
export function squareCut(): Cut {
  const x = columns(-0.5, 0, 0, 0.5);
  return { x, lo: new Float64Array(COLUMNS), hi: new Float64Array(COLUMNS).fill(1), base: 0, bite: [0, 0], area: 1 };
}

// ---- going round

/** How the corridor lies in the sofa's frame: where its inner corner is, and how far it has turned */
export interface Pose { corner: Point; angle: number }

/** The path between its samples */
function onPath(path: SofaPath, share: number): Point {
  const at = Math.min(1, Math.max(0, share)) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(at));
  const [p, q, f] = [path[i], path[i + 1], at - i];
  return { x: p.x + f * (q.x - p.x), y: p.y + f * (q.y - p.y) };
}
/**
 * The whole journey. From 0 to 1 the sofa turns, before 0 it slides along the first arm, and after 1 along the second,
 * by `far` units for each unit of `way`. Without a path it is the square, which slides into the corner and out again.
 */
export function poseAt(path: SofaPath | null, way: number, far = 4): Pose {
  if (!path) {
    const s = (way - 0.5) * far;
    return { corner: { x: -0.5 - Math.min(0, s), y: Math.max(0, s) }, angle: 0 };
  }
  const corner = onPath(path, way), angle = Math.min(1, Math.max(0, way)) * QUARTER;
  if (way < 0) corner.x -= way * far;
  if (way > 1) corner.x -= (way - 1) * far;
  return { corner, angle };
}
/** A point of the corridor in the sofa's frame, the other way round from `toHallway` */
export function toSofa(h: Point, { corner, angle }: Pose): Point {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return { x: corner.x + c * h.x - s * h.y, y: corner.y + s * h.x + c * h.y };
}

/** Where the sofa is against a wall or the inner corner, in the corridor's coordinates */
export function touches(cut: Cut, { corner, angle }: Pose, slack = 2e-3): Point[] {
  const found: Point[] = [];
  const edgePoints: Point[] = [];
  let free = Infinity; // between the corner and the front
  for (let i = 0; i < COLUMNS; i++) {
    for (const y of [cut.lo[i], cut.hi[i]]) edgePoints.push(toHallway({ x: cut.x[i], y }, corner, angle));
    if (!i) continue;
    const [ax, ay] = [cut.x[i - 1] - corner.x, cut.lo[i - 1] - corner.y], [dx, dy] = [cut.x[i] - cut.x[i - 1], cut.lo[i] - cut.lo[i - 1]];
    const f = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    free = Math.min(free, Math.hypot(ax + f * dx, ay + f * dy));
  }
  const nearest = (gap: (p: Point) => number, onWall: (p: Point) => Point) => {
    const least = Math.min(...edgePoints.map(gap));
    if (least > slack) return;
    const at = edgePoints.filter((p) => gap(p) < least + 2e-4);
    const mean = (k: 'x' | 'y') => at.reduce((s, p) => s + p[k], 0) / at.length;
    found.push(onWall({ x: mean('x'), y: mean('y') }));
  };
  nearest((p) => 1 - p.x, (p) => ({ x: 1, y: p.y }));
  nearest((p) => 1 - p.y, (p) => ({ x: p.x, y: 1 }));
  nearest((p) => (p.y < -0.04 ? p.x : Infinity), (p) => ({ x: 0, y: p.y }));
  nearest((p) => (p.x < -0.04 ? p.y : Infinity), (p) => ({ x: p.x, y: 0 }));
  if (free < slack) found.push({ x: 0, y: 0 });
  return found;
}

// ---- a path of your own

/** The handles are the corner at these shares of the turn */
export const HANDLES = [0, 0.25, 0.5, 0.75, 1];

/** How much each place on the path follows one handle: a natural cubic spline, 1 there and 0 at the others */
function follow(handle: number, share: number): number {
  const k = HANDLES.length - 1;
  const y = HANDLES.map((_, i) => (i === handle ? 1 : 0));
  // Second derivatives, by elimination along the three diagonals
  const bend = new Array<number>(k + 1).fill(0), diagonal = new Array<number>(k + 1).fill(4), side = new Array<number>(k + 1).fill(0);
  for (let i = 1; i < k; i++) {
    side[i] = 6 * (y[i + 1] - 2 * y[i] + y[i - 1]);
    if (i > 1) { diagonal[i] -= 1 / diagonal[i - 1]; side[i] -= side[i - 1] / diagonal[i - 1]; }
  }
  for (let i = k - 1; i > 0; i--) bend[i] = (side[i] - bend[i + 1]) / diagonal[i];
  const at = Math.min(1, Math.max(0, share)) * k, i = Math.min(k - 1, Math.floor(at)), f = at - i, e = 1 - f;
  return e * y[i] + f * y[i + 1] + ((e ** 3 - e) * bend[i] + (f ** 3 - f) * bend[i + 1]) / 6;
}
/** Move one handle and bend the path smoothly with it. The other handles stay where they are. */
export function bendPath(path: SofaPath, handle: number, dx: number, dy: number): SofaPath {
  return path.map((p, i) => {
    const w = follow(handle, i / (path.length - 1));
    return { x: p.x + w * dx, y: p.y + w * dy };
  });
}
/** The half-disc stays put and turns about the inner corner */
export const halfDiscPath = (samples = 180): SofaPath => hammersleyPath(0, samples);
