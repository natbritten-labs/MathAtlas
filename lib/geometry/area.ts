/**
 * Area as something that survives cutting and moving: the pieces of five
 * cut-and-rearrange dissections as functions of the shape and an animation
 * parameter t in [0, 1]; the shoelace formula term by term, with the exact
 * winding-number picture of a self-crossing polygon; lattice-point counts for
 * Pick's theorem; Cavalieri's stacks of slices; and a circle cut into wedges
 * and laid out as a near-rectangle.
 *
 * Conventions:
 *  - Plane coordinates with y up, as in `core.ts`. Areas are signed only where
 *    the name says so (`signed…`, shoelace terms); piece areas are unsigned.
 *  - Pieces only ever move by rigid motions (a rotation about a centre plus a
 *    translation, optionally with a sideways arc), so every piece keeps its
 *    area at every t.
 *  - Functions that cannot make sense of their input (a shape outside the
 *    range a dissection works for, too few corners) return null.
 */
import { type Vec, cross, dist, distanceToSegment, dot, insidePolygon, intersectSegments, isSimplePolygon, polygonArea, rotate, sub, vec } from './core';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** Ease in and out, 0 → 1, with zero speed at both ends. */
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/* ------------------------------------------------------------------ */
/* Rigid motions and pieces                                            */
/* ------------------------------------------------------------------ */

/**
 * A rigid motion run by a parameter u in [0, 1]: rotate by angle × u about
 * `centre`, then translate by shift × u, plus lift × sin(πu) (an arc that is
 * zero at both ends, so a sliding piece can travel over its neighbours).
 */
export interface Motion {
  centre: Vec;
  angle: number;
  shift: Vec;
  lift?: Vec;
}

const ORIGIN = vec(0, 0);
const STILL: Motion = { centre: ORIGIN, angle: 0, shift: ORIGIN };
const slide = (shift: Vec, lift?: Vec): Motion => ({ centre: ORIGIN, angle: 0, shift, lift });
const turn = (centre: Vec, angle: number): Motion => ({ centre, angle, shift: ORIGIN });

function moveBy(p: Vec, m: Motion, u: number): Vec {
  const r = m.angle === 0 ? p : rotate(p, m.angle * u, m.centre);
  const arc = m.lift && u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0;
  return { x: r.x + m.shift.x * u + (m.lift ? m.lift.x * arc : 0), y: r.y + m.shift.y * u + (m.lift ? m.lift.y * arc : 0) };
}

/** The inverse of the whole motion (u = 1). */
function unmove(p: Vec, m: Motion): Vec {
  return rotate(sub(p, m.shift), -m.angle, m.centre);
}

/**
 * A piece of a dissection: its polygon at t = 0 and the motions it makes, one
 * per stage; the stages share the time evenly. `group` is the piece it came
 * from in the first stage (for colouring related pieces alike).
 */
export interface Piece {
  start: Vec[];
  motions: Motion[];
  group: number;
}

/** Where a piece is at time t ∈ [0, 1]. */
export function pieceAt(piece: Piece, t: number): Vec[] {
  const stages = piece.motions.length;
  const T = clamp01(t) * stages;
  return piece.start.map((p) => {
    let q = p;
    for (let k = 0; k < stages; k++) q = moveBy(q, piece.motions[k], clamp01(T - k));
    return q;
  });
}

/** The total (unsigned) area of polygons, by the shoelace formula on each. */
export function totalArea(polygons: readonly (readonly Vec[])[]): number {
  return polygons.reduce((s, p) => s + Math.abs(polygonArea(p)), 0);
}

/** The polygon listed anticlockwise. */
function anticlockwise(points: Vec[]): Vec[] {
  return polygonArea(points) < 0 ? [...points].reverse() : points;
}

/**
 * The part of a convex polygon inside another convex polygon (Sutherland–Hodgman).
 * Empty if they do not overlap.
 */
export function clipConvex(subject: readonly Vec[], clip: readonly Vec[]): Vec[] {
  let out = [...subject];
  const c = anticlockwise([...clip]);
  for (let i = 0; i < c.length && out.length > 0; i++) {
    const a = c[i];
    const b = c[(i + 1) % c.length];
    const inside = (p: Vec) => cross(sub(b, a), sub(p, a)) >= -1e-12;
    const input = out;
    out = [];
    for (let j = 0; j < input.length; j++) {
      const p = input[j];
      const q = input[(j + 1) % input.length];
      const pin = inside(p);
      const qin = inside(q);
      if (pin) out.push(p);
      if (pin !== qin) {
        const d = cross(sub(b, a), sub(q, p));
        if (Math.abs(d) > 1e-15) {
          const s = cross(sub(b, a), sub(a, p)) / d;
          out.push({ x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s });
        }
      }
    }
  }
  return out.length >= 3 && Math.abs(polygonArea(out)) > 1e-10 ? out : [];
}

/**
 * Follow one dissection by another: cut each first-stage piece, where it ends
 * up, along the second stage's cuts. Every first-stage piece must be convex
 * when it arrives, and every second-stage region must be convex.
 */
function chain(first: Piece[], second: { shape: Vec[]; motion: Motion }[]): Piece[] {
  const out: Piece[] = [];
  for (const p of first) {
    const arrived = pieceAt(p, 1);
    for (const q of second) {
      const part = clipConvex(arrived, q.shape);
      if (part.length === 0) continue;
      // Carry the part back to where it starts.
      const start = part.map((v) => p.motions.reduceRight((acc, m) => unmove(acc, m), v));
      out.push({ start, motions: [...p.motions, q.motion], group: p.group });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Five cut-and-rearrange dissections                                  */
/* ------------------------------------------------------------------ */

export type ShapeKind = 'parallelogram' | 'triangle-copies' | 'triangle-cut' | 'trapezium' | 'triangle-square';

/**
 * The shape, by its corner positions with A at the origin and AB along the x-axis:
 *  - parallelogram: B = (w, 0), D = (s, h), C = B + D. Needs |s| ≤ w (one cut).
 *  - triangle-copies: B = (w, 0), apex C = (p, h). Any apex.
 *  - triangle-cut: B = (w, 0), apex C = (p, h) with 0 ≤ p ≤ w (apex above the base).
 *  - trapezium: B = (a, 0), D = (s, h), C = (s + b, h); top side DC parallel to AB.
 *  - triangle-square: as triangle-cut, and h/2 ≤ w ≤ 2h, so the half-height
 *    rectangle is between one and four times as long as it is high.
 */
export interface ShapeCorners {
  B: Vec;
  C: Vec;
  D: Vec;
}

export interface Rearrangement {
  pieces: Piece[];
  /** The claimed shape the pieces make at t = 0, and how many times they cover it. */
  start: Vec[];
  startCover: number;
  /** The claimed shape at t = 1 (covered once). */
  end: Vec[];
  /** The area the formula predicts for the original shape. */
  formula: number;
  /** For the square: its side. */
  side?: number;
}

const TOL = 1e-9;

/** The corners of the original shape, anticlockwise from A. */
export function shapeOutline(kind: ShapeKind, c: ShapeCorners): Vec[] {
  const A = ORIGIN;
  switch (kind) {
    case 'parallelogram':
      return [A, c.B, vec(c.B.x + c.D.x, c.D.y), c.D];
    case 'trapezium':
      return [A, c.B, c.C, c.D];
    default:
      return [A, c.B, c.C];
  }
}

export function rearrangement(kind: ShapeKind, c: ShapeCorners): Rearrangement | null {
  switch (kind) {
    case 'parallelogram':
      return parallelogramToRectangle(c.B.x, c.D.x, c.D.y);
    case 'triangle-copies':
      return twoTriangles(c.B.x, c.C.x, c.C.y);
    case 'triangle-cut':
      return triangleToRectangle(c.B.x, c.C.x, c.C.y);
    case 'trapezium':
      return twoTrapezia(c.B.x, c.D.x, c.C.x - c.D.x, c.D.y);
    case 'triangle-square':
      return triangleToSquare(c.B.x, c.C.x, c.C.y);
  }
}

/** Cut a right triangle off one end with a vertical cut and slide it to the other end. */
export function parallelogramToRectangle(w: number, s: number, h: number): Rearrangement | null {
  if (!(w > TOL && h > TOL) || Math.abs(s) > w + TOL) return null;
  const A = ORIGIN;
  const B = vec(w, 0);
  const C = vec(w + s, h);
  const D = vec(s, h);
  const lift = vec(0, 0.55 * h);
  let pieces: Piece[];
  let end: Vec[];
  if (s >= 0) {
    const foot = vec(s, 0);
    pieces = [
      { start: [foot, B, C, D], motions: [STILL], group: 0 },
      { start: [A, foot, D], motions: [slide(vec(w, 0), lift)], group: 1 },
    ];
    end = [foot, vec(w + s, 0), C, D];
  } else {
    const foot = vec(w + s, 0);
    pieces = [
      { start: [A, foot, C, D], motions: [STILL], group: 0 },
      { start: [foot, B, C], motions: [slide(vec(-w, 0), lift)], group: 1 },
    ];
    end = [vec(s, 0), foot, C, D];
  }
  return { pieces: pieces.filter((p) => Math.abs(polygonArea(p.start)) > 1e-12), start: [A, B, C, D], startCover: 1, end, formula: w * h };
}

/** A copy of the triangle, turned half a turn about the midpoint of BC, makes a parallelogram. */
export function twoTriangles(w: number, p: number, h: number): Rearrangement | null {
  if (!(w > TOL && h > TOL)) return null;
  const A = ORIGIN;
  const B = vec(w, 0);
  const C = vec(p, h);
  const M = vec((w + p) / 2, h / 2);
  const A2 = vec(w + p, h);
  return {
    pieces: [
      { start: [A, B, C], motions: [STILL], group: 0 },
      { start: [A, B, C], motions: [turn(M, Math.PI)], group: 1 },
    ],
    start: [A, B, C],
    startCover: 2,
    end: [A, B, A2, C],
    formula: (w * h) / 2,
  };
}

/**
 * Cut the top off at half height, split it along the altitude from the apex,
 * and swing each half down half a turn about the midpoint of its side: a
 * rectangle of the same base and half the height.
 */
function triangleCutPieces(w: number, p: number, h: number): Piece[] {
  const A = ORIGIN;
  const B = vec(w, 0);
  const C = vec(p, h);
  const Mac = vec(p / 2, h / 2);
  const Mbc = vec((w + p) / 2, h / 2);
  const F = vec(p, h / 2);
  return [
    { start: [A, B, Mbc, Mac], motions: [STILL], group: 0 },
    { start: [Mac, F, C], motions: [turn(Mac, Math.PI)], group: 1 },
    { start: [F, Mbc, C], motions: [turn(Mbc, -Math.PI)], group: 2 },
  ].filter((piece) => Math.abs(polygonArea(piece.start)) > 1e-12);
}

export function triangleToRectangle(w: number, p: number, h: number): Rearrangement | null {
  if (!(w > TOL && h > TOL) || p < -TOL || p > w + TOL) return null;
  return {
    pieces: triangleCutPieces(w, p, h),
    start: [ORIGIN, vec(w, 0), vec(p, h)],
    startCover: 1,
    end: [ORIGIN, vec(w, 0), vec(w, h / 2), vec(0, h / 2)],
    formula: (w * h) / 2,
  };
}

/** A copy of the trapezium, turned half a turn about the midpoint of BC, makes a parallelogram of base a + b. */
export function twoTrapezia(a: number, s: number, b: number, h: number): Rearrangement | null {
  if (!(a > TOL && b > TOL && h > TOL)) return null;
  const A = ORIGIN;
  const B = vec(a, 0);
  const C = vec(s + b, h);
  const D = vec(s, h);
  const M = vec((a + s + b) / 2, h / 2);
  return {
    pieces: [
      { start: [A, B, C, D], motions: [STILL], group: 0 },
      { start: [A, B, C, D], motions: [turn(M, Math.PI)], group: 1 },
    ],
    start: [A, B, C, D],
    startCover: 2,
    end: [A, vec(a + b, 0), vec(a + b + s, h), D],
    formula: ((a + b) * h) / 2,
  };
}

/**
 * The cuts that turn an L × H rectangle (corner at the origin, H ≤ L ≤ 4H)
 * into a square of side s = √(LH) with three pieces.
 *
 * Cut from the top-left corner D = (0, H) to E = (s, 0). Slide everything
 * above the cut up along it by λ(−s, H), λ = (s − H)/H, so its top rises to
 * s and its right side lands at L − λs = s. The part now sticking out past
 * x = 0 is a right triangle (legs λs and s − H); it lies on the original
 * rectangle left of x = λs, and a translation by (s, −H) more drops it into
 * the gap at the bottom right. λ ≤ 1 exactly when L ≤ 4H, which keeps E on
 * the slid piece's cut and makes the protruding part a triangle.
 */
export function rectangleToSquareCuts(L: number, H: number): { side: number; regions: { shape: Vec[]; motion: Motion }[] } | null {
  if (!(H > TOL) || L < H - TOL || L > 4 * H + TOL) return null;
  const s = Math.sqrt(L * H);
  const lambda = Math.max(0, (s - H) / H);
  const up = vec(-lambda * s, lambda * H);
  const xCut = lambda * s;
  const yCut = H * (1 - lambda); // where x = λs meets the cut DE
  const D = vec(0, H);
  const E = vec(s, 0);
  const regions = [
    { shape: [ORIGIN, E, D], motion: STILL },
    { shape: [vec(xCut, yCut), vec(xCut, H), D], motion: slide(vec(up.x + s, up.y - H), vec(0.25 * s, 0.25 * s)) },
    { shape: [E, vec(L, 0), vec(L, H), vec(xCut, H), vec(xCut, yCut)], motion: slide(up) },
  ].filter((r) => Math.abs(polygonArea(r.shape)) > 1e-12);
  return { side: s, regions };
}

/** Triangle → rectangle of half its height → square of the same area, in two stages. */
export function triangleToSquare(w: number, p: number, h: number): Rearrangement | null {
  if (!(w > TOL && h > TOL) || p < -TOL || p > w + TOL) return null;
  const cuts = rectangleToSquareCuts(w, h / 2);
  if (!cuts) return null;
  const s = cuts.side;
  return {
    pieces: chain(triangleCutPieces(w, p, h), cuts.regions),
    start: [ORIGIN, vec(w, 0), vec(p, h)],
    startCover: 1,
    end: [ORIGIN, vec(s, 0), vec(s, s), vec(0, s)],
    formula: (w * h) / 2,
    side: s,
  };
}

/* ------------------------------------------------------------------ */
/* The shoelace formula                                                */
/* ------------------------------------------------------------------ */

export interface ShoelaceTerm {
  from: Vec;
  to: Vec;
  /** ½ (from − O) × (to − O): the signed area of the triangle O, from, to. */
  value: number;
}

/** One signed triangle per edge, all from the reference point O. They add up to the signed area for every O. */
export function shoelaceTerms(points: readonly Vec[], O: Vec): ShoelaceTerm[] {
  return points.map((from, i) => {
    const to = points[(i + 1) % points.length];
    return { from, to, value: cross(sub(from, O), sub(to, O)) / 2 };
  });
}

export const sumTerms = (terms: readonly ShoelaceTerm[]): number => terms.reduce((s, t) => s + t.value, 0);

export type PolygonProblem = 'too-few' | 'coincident' | 'line' | 'crossing' | 'fold';

/**
 * Why the shoelace sum is not the area of a region, or null if the polygon is
 * simple and encloses some area: fewer than 3 corners, two corners in the same
 * place, all corners in a line, edges that cross or touch, or an edge that
 * doubles back along the one before it.
 */
export function polygonProblem(points: readonly Vec[]): PolygonProblem | null {
  const n = points.length;
  if (n < 3) return 'too-few';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (dist(points[i], points[j]) < 1e-9) return 'coincident';
  for (let i = 0; i < n; i++) {
    const u = sub(points[(i + 1) % n], points[i]);
    const v = sub(points[(i + 2) % n], points[(i + 1) % n]);
    if (Math.abs(cross(u, v)) < 1e-9 * Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) && dot(u, v) < 0) return 'fold';
  }
  if (Math.abs(polygonArea(points)) < 1e-9) return isSimplePolygon(points) ? 'line' : 'crossing';
  return isSimplePolygon(points) ? null : 'crossing';
}

/** A vertical strip of constant winding number: a trapezium between two edges. */
export interface WindingCell {
  x0: number;
  x1: number;
  /** Bottom edge's height at x0 and x1, top edge's height at x0 and x1. */
  lo: [number, number];
  hi: [number, number];
  winding: number;
}

/**
 * The plane cut by the polygon into regions of constant winding number, as
 * vertical-strip trapezia, exactly. `positive` adds winding × area over the
 * cells where the winding is positive, `negative` the same (as a positive
 * number) where it is negative; positive − negative is the shoelace area.
 */
export function windingCells(points: readonly Vec[]): { cells: WindingCell[]; positive: number; negative: number } {
  const n = points.length;
  const empty = { cells: [], positive: 0, negative: 0 };
  if (n < 3) return empty;
  const xs = points.map((p) => p.x);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const hit = intersectSegments(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n]);
      if (hit) xs.push(hit.x);
    }
  }
  xs.sort((a, b) => a - b);
  const cuts: number[] = [];
  for (const x of xs) if (cuts.length === 0 || x - cuts[cuts.length - 1] > 1e-9) cuts.push(x);
  const cells: WindingCell[] = [];
  let positive = 0;
  let negative = 0;
  for (let k = 0; k + 1 < cuts.length; k++) {
    const x0 = cuts[k];
    const x1 = cuts[k + 1];
    const xm = (x0 + x1) / 2;
    const crossing: { at: (x: number) => number; dir: number; ym: number }[] = [];
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const q = points[(i + 1) % n];
      if (Math.min(p.x, q.x) >= xm || Math.max(p.x, q.x) <= xm) continue;
      const at = (x: number) => p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
      crossing.push({ at, dir: q.x > p.x ? 1 : -1, ym: at(xm) });
    }
    crossing.sort((a, b) => a.ym - b.ym);
    let w = 0;
    for (let e = 0; e + 1 < crossing.length; e++) {
      w += crossing[e].dir;
      if (w === 0) continue;
      const lo: [number, number] = [crossing[e].at(x0), crossing[e].at(x1)];
      const hi: [number, number] = [crossing[e + 1].at(x0), crossing[e + 1].at(x1)];
      const area = ((hi[0] - lo[0] + hi[1] - lo[1]) / 2) * (x1 - x0);
      if (w > 0) positive += w * area;
      else negative -= w * area;
      cells.push({ x0, x1, lo, hi, winding: w });
    }
  }
  return { cells, positive, negative };
}

/* ------------------------------------------------------------------ */
/* Pick's theorem                                                      */
/* ------------------------------------------------------------------ */

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x;
}

/** Lattice points on the boundary of a polygon with whole-number corners: gcd(|Δx|, |Δy|) per edge. */
export function boundaryCount(points: readonly Vec[]): number {
  return points.reduce((s, p, i) => {
    const q = points[(i + 1) % points.length];
    return s + gcd(q.x - p.x, q.y - p.y);
  }, 0);
}

/** Whole-number points strictly inside the polygon, listed (for drawing) and counted. */
export function interiorLatticePoints(points: readonly Vec[]): Vec[] {
  if (points.length < 3) return [];
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const out: Vec[] = [];
  for (let x = Math.ceil(Math.min(...xs)); x <= Math.floor(Math.max(...xs)); x++) {
    for (let y = Math.ceil(Math.min(...ys)); y <= Math.floor(Math.max(...ys)); y++) {
      const p = vec(x, y);
      if (onBoundary(p, points)) continue;
      if (insidePolygon(p, points)) out.push(p);
    }
  }
  return out;
}

/** Whole-number points on the boundary, listed (for drawing). */
export function boundaryLatticePoints(points: readonly Vec[]): Vec[] {
  const out: Vec[] = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const g = gcd(q.x - p.x, q.y - p.y);
    for (let k = 0; k < g; k++) out.push(vec(Math.round(p.x + ((q.x - p.x) * k) / g), Math.round(p.y + ((q.y - p.y) * k) / g)));
  });
  return out;
}

function onBoundary(p: Vec, points: readonly Vec[]): boolean {
  return points.some((a, i) => distanceToSegment(p, a, points[(i + 1) % points.length]) < 1e-9);
}

/** Pick's formula: the area of a simple lattice polygon from I interior and B boundary points. */
export const pickArea = (interior: number, boundary: number): number => interior + boundary / 2 - 1;

/* ------------------------------------------------------------------ */
/* Cavalieri: stacks of slices                                         */
/* ------------------------------------------------------------------ */

/** A horizontal slice: a thin rectangle. */
export interface Slice {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Cut the heights [yMin, yMax] into n equal slices; slice k is a rectangle of
 * the shape's width at its middle height, centred on centre(y).
 */
export function sliceStack(width: (y: number) => number, centre: (y: number) => number, yMin: number, yMax: number, n: number): Slice[] {
  const count = Math.max(1, Math.round(n));
  const dy = (yMax - yMin) / count;
  return Array.from({ length: count }, (_, k) => {
    const y0 = yMin + k * dy;
    const ym = y0 + dy / 2;
    const half = Math.max(0, width(ym)) / 2;
    const c = centre(ym);
    return { x0: c - half, x1: c + half, y0, y1: y0 + dy };
  });
}

export const sliceCorners = (s: Slice): Vec[] => [vec(s.x0, s.y0), vec(s.x1, s.y0), vec(s.x1, s.y1), vec(s.x0, s.y1)];

/** The stack's area, measured slice by slice with the shoelace formula. */
export const stackArea = (slices: readonly Slice[]): number => totalArea(slices.map(sliceCorners));

/** Width of a triangle of base `base` (at y = 0) and height `height`, at height y. */
export const triangleWidth = (base: number, height: number) => (y: number) => (y < 0 || y > height ? 0 : base * (1 - y / height));

/** Width of a disc of radius r centred at height 0, at height y. */
export const discWidth = (r: number) => (y: number) => 2 * Math.sqrt(Math.max(0, r * r - y * y));

/**
 * How far the slice at height y slides sideways: a shear (straight in y, zero at
 * yMin, `amount` at yMax) or an S-bend (a full sine period over the height, so
 * zero at the bottom, the middle and the top).
 */
export function sliceOffset(mode: 'shear' | 'bend', amount: number, yMin: number, yMax: number) {
  const span = yMax - yMin || 1;
  return mode === 'shear' ? (y: number) => (amount * (y - yMin)) / span : (y: number) => amount * Math.sin((2 * Math.PI * (y - yMin)) / span);
}

/* ------------------------------------------------------------------ */
/* A circle cut into wedges                                            */
/* ------------------------------------------------------------------ */

/** A wedge's position: its point (the circle's centre) and the direction from the point to the middle of its arc. */
export interface WedgePose {
  apex: Vec;
  angle: number;
}

/** The wedge as a polygon, its arc drawn with `arcSteps` straight pieces. */
export function wedgePolygon(pose: WedgePose, r: number, n: number, arcSteps = 8): Vec[] {
  const half = Math.PI / n;
  const out = [pose.apex];
  for (let i = 0; i <= arcSteps; i++) {
    const a = pose.angle - half + (2 * half * i) / arcSteps;
    out.push(vec(pose.apex.x + r * Math.cos(a), pose.apex.y + r * Math.sin(a)));
  }
  return out;
}

/** The exact area of one wedge, ½r² × (2π/n); n of them make πr². */
export const wedgeArea = (r: number, n: number) => (r * r * Math.PI) / n;

/**
 * The bounding box of the finished arrangement of n wedges (n even), half point
 * down and half point up, interleaved: (n + 1) r sin(π/n) wide and
 * r(2 − cos(π/n)) high. As n grows these tend to πr and r.
 */
export function wedgeBox(r: number, n: number): { width: number; height: number } {
  return { width: (n + 1) * r * Math.sin(Math.PI / n), height: r * (2 - Math.cos(Math.PI / n)) };
}

/**
 * Wedge k of n (n even; wedge k spans angles kα to (k + 1)α, α = 2π/n, of a
 * circle centred at the origin) at time t ∈ [0, 1]. The two half circles
 * separate, then each unrolls: its arc straightens like a bending ruler (each
 * wedge riding on an arc of the same length whose curvature falls to zero),
 * leaving two combs, which then slide together. Every wedge only moves rigidly.
 */
export function wedgePose(k: number, n: number, r: number, t: number): WedgePose {
  const half = n / 2;
  const top = k < half;
  const sinH = Math.sin(Math.PI / n);
  const cosH = Math.cos(Math.PI / n);
  const gap = 0.6 * r;
  const sep = t < 0.75 ? gap * smooth(t / 0.18) : gap * (1 - smooth((t - 0.75) / 0.25));
  const tau = smooth((t - 0.18) / 0.55);
  const alpha = (2 * Math.PI) / n;
  // Spacing of neighbouring arc midpoints along the bent arc: the arc length rα on the circle, the chord 2r sin(α/2) in the comb.
  const spacing = r * alpha + (2 * r * sinH - r * alpha) * tau;
  const kappa = (1 - tau) / r;
  const j = top ? half - 1 - k : k - half;
  const sigma = (j - (half - 1) / 2) * spacing;
  const phi = sigma * kappa;
  // Point on the bent arc at arc length sigma from its middle T (bending down for the top comb, up for the bottom).
  const along = kappa > 1e-12 ? Math.sin(phi) / kappa : sigma;
  const drop = kappa > 1e-12 ? (1 - Math.cos(phi)) / kappa : 0;
  if (top) {
    const T = vec((-r * sinH * tau) / 2, r - (tau * r * cosH) / 2 + sep);
    const mid = vec(T.x + along, T.y - drop);
    return { apex: vec(mid.x - r * Math.sin(phi), mid.y - r * Math.cos(phi)), angle: Math.PI / 2 - phi };
  }
  const T = vec((r * sinH * tau) / 2, -r + (tau * r * cosH) / 2 - sep);
  const mid = vec(T.x + along, T.y + drop);
  return { apex: vec(mid.x - r * Math.sin(phi), mid.y + r * Math.cos(phi)), angle: -Math.PI / 2 + phi };
}
