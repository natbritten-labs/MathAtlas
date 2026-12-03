/**
 * Loops on surfaces, and pulling them tight.
 *
 * Two settings, one idea: a closed loop is shortened step by step while it stays in its space, and it
 * either shrinks to a point or snags on something it cannot slide past.
 *
 *  1. Loops on a round sphere or a torus of revolution (`SurfaceSpec`). A loop is a list of points in
 *     the surface's parameter domain:
 *       - sphere: unit vectors (in ℝ³, or in ℝ⁴ for loops on the 3-sphere); the surface point is
 *         radius · p. The sphere is its own parameter domain, which avoids the poles of latitude and
 *         longitude.
 *       - torus: unwrapped angles (u, v), u round the central hole and v round the tube, embedded as
 *         ((R + r cos v) cos u, (R + r cos v) sin u, r sin v). Consecutive points are close, and the
 *         loop closes up after a shift of (2πp, 2πq): (p, q) are its winding numbers.
 *     A shortening step moves every point towards the midpoint of its neighbours in space, puts it
 *     back on the surface (choosing the unwrapped angles nearest the old ones, so the winding numbers
 *     never change), and resamples to even spacing. A step is only accepted if it does not lengthen
 *     the loop, so the length falls monotonically.
 *
 *  2. Rubber bands in a flat region with round holes (`Hole`): a closed polygon shortened the same way,
 *     pushed back out of any hole it presses into, with the winding number round each hole.
 *
 *  3. A sphere seen as two balls glued along their boundaries (`toBalls`, `fromBall`), and great circles
 *     for something to travel along (`greatCircle`).
 */
import type { Vec } from '@/lib/geometry/core';

export type SurfaceSpec = { kind: 'sphere'; radius: number } | { kind: 'torus'; R: number; r: number };

export interface SurfaceLoop {
  surface: SurfaceSpec;
  /** Parameter points: unit vectors for the sphere, unwrapped (u, v) for the torus. */
  points: number[][];
  /** Winding numbers (p, q) for the torus: the loop closes after a shift of (2πp, 2πq). Always (0, 0) on the sphere. */
  winding: [number, number];
}

const TAU = 2 * Math.PI;

/** An angle difference brought into (−π, π]. */
function wrapAngle(a: number): number {
  let d = a % TAU;
  if (d <= -Math.PI) d += TAU;
  if (d > Math.PI) d -= TAU;
  return d;
}

const norm = (x: number[]) => Math.hypot(...x);

function normalise(x: number[]): number[] | null {
  const n = norm(x);
  if (!Number.isFinite(n) || n < 1e-12) return null;
  return x.map((c) => c / n);
}

/** The point of the surface with parameters p, in space. */
export function embed(surface: SurfaceSpec, p: number[]): number[] {
  if (surface.kind === 'sphere') return p.map((c) => c * surface.radius);
  const { R, r } = surface;
  const [u, v] = p;
  const rho = R + r * Math.cos(v);
  return [rho * Math.cos(u), rho * Math.sin(u), r * Math.sin(v)];
}

/**
 * Parameters of the surface point nearest to x. For the torus, the angles are unwrapped to lie nearest
 * `near` (if given). Returns null when x has no well-defined nearest point (the centre of the sphere)
 * or is not finite.
 */
export function projectToSurface(surface: SurfaceSpec, x: number[], near?: number[]): number[] | null {
  if (!x.every(Number.isFinite)) return null;
  if (surface.kind === 'sphere') return normalise(x);
  const [px, py, pz] = x;
  let u = Math.atan2(py, px);
  let v = Math.atan2(pz, Math.hypot(px, py) - surface.R);
  if (near) {
    u = near[0] + wrapAngle(u - near[0]);
    v = near[1] + wrapAngle(v - near[1]);
  }
  return [u, v];
}

/** Distance along the surface between nearby parameter points a and b (b already unwrapped next to a). */
function segmentLength(surface: SurfaceSpec, a: number[], b: number[]): number {
  if (surface.kind === 'sphere') {
    // Great-circle angle between unit vectors, computed from the chord (stable for tiny angles).
    let chord = 0;
    for (let i = 0; i < a.length; i++) chord += (a[i] - b[i]) ** 2;
    return surface.radius * 2 * Math.asin(Math.min(1, Math.sqrt(chord) / 2));
  }
  // Midpoint rule for the metric ds² = (R + r cos v)² du² + r² dv².
  const du = b[0] - a[0];
  const dv = b[1] - a[1];
  const rho = surface.R + surface.r * Math.cos((a[1] + b[1]) / 2);
  return Math.hypot(rho * du, surface.r * dv);
}

/** The point after the last one, with the closing shift applied (the first point again, seen from the end). */
function closingPoint(loop: SurfaceLoop): number[] {
  const first = loop.points[0];
  if (loop.surface.kind === 'sphere') return first;
  return [first[0] + TAU * loop.winding[0], first[1] + TAU * loop.winding[1]];
}

/** Length of a closed loop, measured along the surface. 0 for a loop of fewer than two points. */
export function loopLength(loop: SurfaceLoop): number {
  const pts = loop.points;
  if (pts.length < 2) return 0;
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) total += segmentLength(loop.surface, pts[i], pts[i + 1]);
  total += segmentLength(loop.surface, pts[pts.length - 1], closingPoint(loop));
  return total;
}

/**
 * Winding numbers (p, q) of a closed loop on the torus through the given angle pairs (wrapped or not):
 * how many times it goes round the central hole (u) and round the tube (v). Each step is taken the short
 * way, so consecutive points should be less than half a turn apart. (0, 0) for the sphere.
 */
export function windingNumbers(surface: SurfaceSpec, points: number[][]): [number, number] {
  if (surface.kind === 'sphere' || points.length < 2) return [0, 0];
  let su = 0;
  let sv = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    su += wrapAngle(b[0] - a[0]);
    sv += wrapAngle(b[1] - a[1]);
  }
  // Rounding makes −0 into 0 as well.
  return [Math.round(su / TAU) + 0, Math.round(sv / TAU) + 0];
}

function lerpParams(surface: SurfaceSpec, a: number[], b: number[], t: number): number[] {
  const mixed = a.map((c, i) => c + (b[i] - c) * t);
  if (surface.kind === 'torus') return mixed;
  // Normalised linear interpolation along the sphere; at antipodes fall back to the nearer end.
  return normalise(mixed) ?? (t < 0.5 ? a.slice() : b.slice());
}

/**
 * The same loop with points spaced about `spacing` apart along the surface (between minPoints and
 * maxPoints of them). Points are placed by interpolating between neighbours in the parameter domain.
 */
export function resampleLoop(loop: SurfaceLoop, spacing: number, minPoints = 12, maxPoints = 128): SurfaceLoop {
  const pts = loop.points;
  if (pts.length < 2) return { ...loop, points: pts.map((p) => p.slice()) };
  const ring = [...pts, closingPoint(loop)];
  const cumulative = [0];
  for (let i = 0; i + 1 < ring.length; i++) cumulative.push(cumulative[i] + segmentLength(loop.surface, ring[i], ring[i + 1]));
  const total = cumulative[cumulative.length - 1];
  const count = Math.max(minPoints, Math.min(maxPoints, Math.ceil(total / Math.max(spacing, 1e-9))));
  if (!(total > 1e-15)) {
    // Every point is the same: keep a constant loop of the right size.
    return { ...loop, points: Array.from({ length: count }, () => pts[0].slice()) };
  }
  const out: number[][] = [];
  let seg = 0;
  for (let k = 0; k < count; k++) {
    const s = (k / count) * total;
    while (seg < ring.length - 2 && cumulative[seg + 1] <= s) seg++;
    const span = cumulative[seg + 1] - cumulative[seg];
    const t = span > 0 ? (s - cumulative[seg]) / span : 0;
    out.push(lerpParams(loop.surface, ring[seg], ring[seg + 1], t));
  }
  return { ...loop, points: out };
}

/**
 * A closed loop through the given parameter points (unit vectors for the sphere, angle pairs for the
 * torus, in any branch), joined the short way between consecutive points and resampled to `spacing`.
 * Returns null if fewer than one usable point is given.
 */
export function loopFromPoints(surface: SurfaceSpec, raw: number[][], spacing: number): SurfaceLoop | null {
  const usable = raw.filter((p) => p.every(Number.isFinite));
  const cleaned: number[][] = [];
  for (const p of usable) {
    if (surface.kind === 'sphere') {
      const q = normalise(p);
      if (q) cleaned.push(q);
    } else {
      const prev = cleaned[cleaned.length - 1];
      cleaned.push(prev ? [prev[0] + wrapAngle(p[0] - prev[0]), prev[1] + wrapAngle(p[1] - prev[1])] : [p[0], p[1]]);
    }
  }
  if (cleaned.length === 0) return null;
  const winding = windingNumbers(surface, cleaned);
  return resampleLoop({ surface, points: cleaned, winding }, spacing);
}

/**
 * Sphere only: shift every point the same small amount along the coordinate axis the loop uses least,
 * then put it back on the sphere, keeping the result only if it is shorter. A great circle (balanced, so
 * the flow alone cannot move it) becomes a slightly smaller circle, which the flow then shrinks.
 */
function nudge(loop: SurfaceLoop, delta: number): SurfaceLoop | null {
  const dim = loop.points[0].length;
  const weight = new Array(dim).fill(0);
  for (const p of loop.points) for (let i = 0; i < dim; i++) weight[i] += p[i] * p[i];
  let axis = 0;
  for (let i = 1; i < dim; i++) if (weight[i] < weight[axis]) axis = i;
  const before = loopLength(loop);
  for (const sign of [1, -1]) {
    const moved = loop.points.map((p) => normalise(p.map((c, i) => c + (i === axis ? sign * delta : 0))));
    if (moved.some((p) => p === null)) continue;
    const candidate: SurfaceLoop = { ...loop, points: moved as number[][] };
    if (loopLength(candidate) < before) return candidate;
  }
  return null;
}

export interface ShortenOptions {
  /** Target spacing between points along the surface. */
  spacing: number;
  /** Fraction of the way each point moves towards its neighbours’ midpoint, in (0, 1]. */
  alpha?: number;
}

export interface ShortenResult {
  loop: SurfaceLoop;
  length: number;
  /** True if no step size shortened the loop (it has settled, up to rounding). */
  stalled: boolean;
}

/**
 * One step of the discrete curve-shortening flow on the surface. The length never increases. On the
 * sphere, a loop the flow cannot move (a great circle is perfectly balanced) is nudged off balance, as
 * any real loop would be; the torus is never nudged, so a snagged loop stays put.
 */
export function shortenStep(loop: SurfaceLoop, { spacing, alpha = 1 }: ShortenOptions): ShortenResult {
  const before = loopLength(loop);
  const n = loop.points.length;
  if (n < 3 || !(before > 0)) return { loop, length: before, stalled: true };
  const xyz = loop.points.map((p) => embed(loop.surface, p));
  let a = Math.min(1, Math.max(1e-3, alpha));
  for (let attempt = 0; attempt < 8; attempt++, a /= 2) {
    const moved: number[][] = [];
    for (let i = 0; i < n; i++) {
      const prev = xyz[(i + n - 1) % n];
      const next = xyz[(i + 1) % n];
      const x = xyz[i].map((c, k) => c + a * ((prev[k] + next[k]) / 2 - c));
      const surface = loop.surface;
      const scaled = surface.kind === 'sphere' ? x.map((c) => c / surface.radius) : x;
      moved.push(projectToSurface(loop.surface, scaled, loop.points[i]) ?? loop.points[i]);
    }
    const candidate = resampleLoop({ ...loop, points: moved }, spacing);
    const after = loopLength(candidate);
    if (after < before * (1 - 1e-13)) {
      if (loop.surface.kind === 'sphere' && after > before * (1 - 1e-6)) {
        const pushed = nudge(candidate, 0.02);
        if (pushed) return { loop: pushed, length: loopLength(pushed), stalled: false };
      }
      return { loop: candidate, length: after, stalled: false };
    }
  }
  if (loop.surface.kind === 'sphere') {
    const pushed = nudge(loop, 0.02);
    if (pushed) return { loop: pushed, length: loopLength(pushed), stalled: false };
  }
  return { loop, length: before, stalled: true };
}

export type FlowStatus = 'moving' | 'shrunk' | 'snagged';

/**
 * Read the state of a shortening run from its length history (one entry per step): shrunk once the
 * length is below `epsilon`; snagged once it has changed by less than a fraction `tolerance` over the
 * last `window` steps while still longer than `epsilon`.
 */
export function flowStatus(lengths: readonly number[], epsilon: number, window = 200, tolerance = 1e-5): FlowStatus {
  if (lengths.length === 0) return 'moving';
  const now = lengths[lengths.length - 1];
  if (!(now >= epsilon)) return 'shrunk';
  if (lengths.length <= window) return 'moving';
  const then = lengths[lengths.length - 1 - window];
  return Math.abs(then - now) <= tolerance * now ? 'snagged' : 'moving';
}

/**
 * A length no loop with winding numbers (p, q) on the torus can go below: the length of the straight
 * (p, q) line on the flat torus with sides 2π(R − r) and 2πr, since (R + r cos v)² ≥ (R − r)². It is
 * exactly the shortest length when p or q is 0: the inner equator taken |p| times, or a tube circle
 * taken |q| times.
 */
export function torusLowerBound(R: number, r: number, p: number, q: number): number {
  return TAU * Math.hypot(p * (R - r), q * r);
}

// ---------------------------------------------------------------------------------------------------
// Rubber bands in a flat region with holes
// ---------------------------------------------------------------------------------------------------

export interface Hole {
  x: number;
  y: number;
  r: number;
}

/** Where a band lives: a rectangle, or a disc of radius `R` about the origin; holes are cut out of it. */
export type Outer = { kind: 'rect'; xMin: number; xMax: number; yMin: number; yMax: number } | { kind: 'disc'; R: number };

/** Length of a closed polygon. */
export function bandLength(points: readonly Vec[]): number {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return points.length < 2 ? 0 : total;
}

/**
 * How many times the closed polygon winds anticlockwise round the point c. Returns null if the polygon
 * passes through c (the winding number is then undefined).
 */
export function windingAround(points: readonly Vec[], c: Vec): number | null {
  if (points.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const ax = a.x - c.x;
    const ay = a.y - c.y;
    const bx = b.x - c.x;
    const by = b.y - c.y;
    if (Math.hypot(ax, ay) < 1e-12 || Math.hypot(bx, by) < 1e-12) return null;
    total += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
  }
  return Math.round(total / TAU) + 0;
}

function keepInside(p: Vec, outer: Outer): Vec {
  if (outer.kind === 'rect') {
    return { x: Math.min(outer.xMax, Math.max(outer.xMin, p.x)), y: Math.min(outer.yMax, Math.max(outer.yMin, p.y)) };
  }
  const d = Math.hypot(p.x, p.y);
  return d > outer.R ? { x: (p.x / d) * outer.R, y: (p.y / d) * outer.R } : p;
}

/** Push a point that has strayed into a hole straight back out to its rim. */
function pushOut(p: Vec, holes: readonly Hole[]): Vec {
  let q = p;
  for (const h of holes) {
    const dx = q.x - h.x;
    const dy = q.y - h.y;
    const d = Math.hypot(dx, dy);
    if (d >= h.r) continue;
    const rim = h.r * (1 + 1e-9);
    q = d > 1e-12 ? { x: h.x + (dx / d) * rim, y: h.y + (dy / d) * rim } : { x: h.x + rim, y: h.y };
  }
  return q;
}

function resampleBand(points: readonly Vec[], spacing: number, minPoints = 6): Vec[] {
  const n = points.length;
  if (n < 2) return points.map((p) => ({ ...p }));
  const cumulative = [0];
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    cumulative.push(cumulative[i] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cumulative[n];
  if (!(total > 1e-12)) return Array.from({ length: minPoints }, () => ({ ...points[0] }));
  const count = Math.max(minPoints, Math.min(2000, Math.ceil(total / Math.max(spacing, 1e-9))));
  const out: Vec[] = [];
  let seg = 0;
  for (let k = 0; k < count; k++) {
    const s = (k / count) * total;
    while (seg < n - 1 && cumulative[seg + 1] <= s) seg++;
    const span = cumulative[seg + 1] - cumulative[seg];
    const t = span > 0 ? (s - cumulative[seg]) / span : 0;
    const a = points[seg];
    const b = points[(seg + 1) % n];
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

/**
 * The band the reader drew, ready to shrink: the closed polygon through the handles, filled in at
 * `spacing`, kept inside `outer`, and pushed off any hole it crosses. Where a side of the polygon runs
 * across a hole, all of that side's points go round the same way (the side away from the hole's centre),
 * so the band passes the hole on one side instead of being cut by it.
 */
export function prepareBand(handles: readonly Vec[], holes: readonly Hole[], outer: Outer, spacing: number): Vec[] {
  const n = handles.length;
  if (n === 0) return [];
  const out: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = keepInside(handles[i], outer);
    const b = keepInside(handles[(i + 1) % n], outer);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(len / Math.max(spacing, 1e-9)));
    // For each hole this side crosses, the direction to push its points: from the hole's centre
    // towards the nearest point of the side's line (or square to the side if the line hits the centre).
    const ux = len > 1e-12 ? (b.x - a.x) / len : 1;
    const uy = len > 1e-12 ? (b.y - a.y) / len : 0;
    const push = holes.map((h) => {
      const t = (h.x - a.x) * ux + (h.y - a.y) * uy;
      const fx = a.x + ux * t - h.x;
      const fy = a.y + uy * t - h.y;
      const d = Math.hypot(fx, fy);
      return d > 1e-9 ? { x: fx / d, y: fy / d } : { x: -uy, y: ux };
    });
    for (let k = 0; k < steps; k++) {
      let p: Vec = { x: a.x + (b.x - a.x) * (k / steps), y: a.y + (b.y - a.y) * (k / steps) };
      holes.forEach((h, j) => {
        const dx = p.x - h.x;
        const dy = p.y - h.y;
        if (Math.hypot(dx, dy) >= h.r) return;
        // Slide along the push direction w until |p + s w − c| = r (taking the forward root).
        const w = push[j];
        const along = dx * w.x + dy * w.y;
        const s = -along + Math.sqrt(Math.max(0, along * along - (dx * dx + dy * dy - h.r * h.r)));
        p = { x: p.x + w.x * s * (1 + 1e-9), y: p.y + w.y * s * (1 + 1e-9) };
      });
      out.push(p);
    }
  }
  return out;
}

/**
 * One step of curve shortening for a band: each point moves a fraction `alpha` of the way to its
 * neighbours' midpoint, is pushed back out of any hole and kept inside `outer`, and the band is
 * resampled to `spacing`.
 */
export function bandStep(points: readonly Vec[], holes: readonly Hole[], outer: Outer, spacing: number, alpha = 0.9): Vec[] {
  const n = points.length;
  if (n < 3) return points.map((p) => ({ ...p }));
  const moved: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const prev = points[(i + n - 1) % n];
    const next = points[(i + 1) % n];
    const p = points[i];
    const target = { x: p.x + alpha * ((prev.x + next.x) / 2 - p.x), y: p.y + alpha * ((prev.y + next.y) / 2 - p.y) };
    moved.push(keepInside(pushOut(target, holes), outer));
  }
  return resampleBand(moved, spacing).map((p) => pushOut(p, holes));
}

// ---------------------------------------------------------------------------------------------------
// Two balls make a sphere
// ---------------------------------------------------------------------------------------------------

/**
 * Which of the two balls (discs, one dimension down) a point of the unit sphere lies in, and where.
 * The sphere is in ℝⁿ⁺¹ with the first coordinate w as "height": ball A is the half with w ≥ 0, ball B
 * the half with w < 0. A point at angle α from A's pole (1, 0, …) sits at distance α/(π/2) from A's
 * centre, in the direction of its other coordinates (the same for B, measured from (−1, 0, …)). So each
 * ball is filled out to radius 1, and the two boundary spheres (w = 0) are glued point to point by the
 * identity: crossing the boundary of A at position x, you come out of the boundary of B at the same x.
 * Returns null for a point that is not finite or is the zero vector.
 */
export function toBalls(p: readonly number[]): { ball: 'A' | 'B'; position: number[] } | null {
  const unit = normalise([...p]);
  if (!unit) return null;
  const [w, ...rest] = unit;
  const ball = w >= 0 ? 'A' : 'B';
  const angle = Math.acos(Math.min(1, Math.abs(w)));
  const n = norm(rest);
  const rho = angle / (Math.PI / 2);
  return { ball, position: n > 1e-15 ? rest.map((c) => (c / n) * rho) : rest.map(() => 0) };
}

/**
 * The point of the unit sphere at `position` in ball A or B (the inverse of `toBalls`). Positions with
 * |position| > 1 carry on past the boundary into the other ball, up to the far pole at |position| = 2.
 */
export function fromBall(ball: 'A' | 'B', position: readonly number[]): number[] {
  const rho = Math.min(2, norm([...position]));
  const angle = (rho * Math.PI) / 2;
  const w = (ball === 'A' ? 1 : -1) * Math.cos(angle);
  const s = rho > 1e-15 ? Math.sin(angle) / norm([...position]) : 0;
  return [w, ...position.map((c) => c * s)];
}

/**
 * The great circle through the unit vector p heading towards the direction d (any vector not parallel
 * to p): returns the point at angle θ along it. Returns null if d has no part perpendicular to p.
 */
export function greatCircle(p: readonly number[], d: readonly number[], theta: number): number[] | null {
  const along = d.reduce((s, c, i) => s + c * p[i], 0);
  const t = normalise(d.map((c, i) => c - along * p[i]));
  if (!t) return null;
  return p.map((c, i) => Math.cos(theta) * c + Math.sin(theta) * t[i]);
}
