/**
 * Congruence and similarity: which facts pin a triangle down, how lengths,
 * areas and volumes grow under enlargement, and similar triangles used to
 * measure what cannot be reached.
 *
 * Triangles are found *geometrically*, the way Euclid would, by intersecting
 * circles, rays and lines with the functions in `core.ts` — not by the laws
 * of sines and cosines, which a later lesson builds. Every solver returns all
 * the triangles that fit the facts: none (with a reason), one, two, or (for
 * three angles) a whole family of enlargements.
 *
 * Conventions: side a = |BC| is opposite vertex A, b = |CA|, c = |AB|.
 * Angles are in radians. A solved triangle is placed in a standard position:
 * A at the origin, B on the positive x-axis, C above it (y > 0).
 */
import {
  type Vec,
  EPS,
  angles,
  apply,
  dilation,
  intersectCircles,
  intersectLineCircle,
  intersectLines,
  midpoint,
  polar,
  signedArea2,
  sides,
  vec,
} from './core';

export interface Triangle {
  A: Vec;
  B: Vec;
  C: Vec;
}

/** The six measurements of a triangle: three sides and three angles (radians). */
export interface Measures {
  a: number;
  b: number;
  c: number;
  A: number;
  B: number;
  C: number;
}

/** Which three facts are kept. RHS: a right angle at C, the hypotenuse c and the side b. */
export type FactKind = 'SSS' | 'SAS' | 'ASA' | 'AAS' | 'SSA' | 'AAA' | 'RHS';

export type Facts =
  | { kind: 'SSS'; a: number; b: number; c: number }
  /** Two sides and the angle between them. */
  | { kind: 'SAS'; b: number; A: number; c: number }
  /** Two angles and the side between them. */
  | { kind: 'ASA'; A: number; c: number; B: number }
  /** Two angles and a side that is not between them (a, opposite A). */
  | { kind: 'AAS'; A: number; B: number; a: number }
  /** An angle, a side next to it (b) and the side opposite it (a). */
  | { kind: 'SSA'; A: number; b: number; a: number }
  | { kind: 'AAA'; A: number; B: number; C: number }
  /** Right angle at C, hypotenuse c, side b. */
  | { kind: 'RHS'; c: number; b: number };

/** Why no triangle fits. */
type NoFit =
  /** A length or angle is zero, negative or not a number. */
  | 'not-positive'
  /** One side is at least as long as the other two together. */
  | 'side-too-long'
  /** The angles reach 180° (or, for AAA, do not make exactly 180°). */
  | 'angle-sum'
  /** SSA: the side opposite the angle is too short to reach the ray. */
  | 'too-short'
  /** RHS: the side is not shorter than the hypotenuse. */
  | 'leg-not-shorter';

export type Solution =
  | { kind: 'none'; reason: NoFit }
  /** One or two triangles; for SSA with two, the one with the shorter third side comes first. */
  | { kind: 'triangles'; triangles: Triangle[] }
  /** Three angles: every enlargement of `unit` (which has c = 1) fits. */
  | { kind: 'family'; unit: Triangle };

const ORIGIN: Vec = { x: 0, y: 0 };
const X_AXIS: Vec = { x: 1, y: 0 };
/** Angles are compared to this tolerance (radians). */
const ANGLE_TOL = 1e-9;

const positive = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

/** A real triangle: the three points are not in a line. */
function proper(t: Triangle): boolean {
  const { a, b, c } = sides(t.A, t.B, t.C);
  const s = Math.max(a, b, c);
  return s > EPS && Math.abs(signedArea2(t.A, t.B, t.C)) > 1e-9 * s * s;
}

const one = (t: Triangle | null, reason: NoFit): Solution =>
  t && proper(t) ? { kind: 'triangles', triangles: [t] } : { kind: 'none', reason };

/** A on the origin, B = (c, 0), and C where the ray from A at angle A meets the ray from B at angle B. */
function byTwoAngles(A: number, c: number, B: number): Triangle | null {
  const Bv = vec(c, 0);
  const C = intersectLines(ORIGIN, polar(1, A), Bv, { x: c + Math.cos(Math.PI - B), y: Math.sin(Math.PI - B) });
  return C && C.y > 0 ? { A: { ...ORIGIN }, B: Bv, C } : null;
}

/** Every triangle with the given facts, found by intersecting circles and rays. */
export function solve(f: Facts): Solution {
  switch (f.kind) {
    case 'SSS': {
      if (!positive(f.a, f.b, f.c)) return { kind: 'none', reason: 'not-positive' };
      // C is b from A and a from B: where the two circles cross, above AB.
      const B = vec(f.c, 0);
      const hits = intersectCircles({ c: ORIGIN, r: f.b }, { c: B, r: f.a }).filter((p) => p.y > 1e-9 * f.c);
      return one(hits.length ? { A: { ...ORIGIN }, B, C: hits[0] } : null, 'side-too-long');
    }
    case 'SAS': {
      if (!positive(f.b, f.A, f.c)) return { kind: 'none', reason: 'not-positive' };
      if (f.A >= Math.PI - ANGLE_TOL) return { kind: 'none', reason: 'angle-sum' };
      return one({ A: { ...ORIGIN }, B: vec(f.c, 0), C: polar(f.b, f.A) }, 'angle-sum');
    }
    case 'ASA': {
      if (!positive(f.A, f.c, f.B)) return { kind: 'none', reason: 'not-positive' };
      if (f.A + f.B >= Math.PI - ANGLE_TOL) return { kind: 'none', reason: 'angle-sum' };
      return one(byTwoAngles(f.A, f.c, f.B), 'angle-sum');
    }
    case 'AAS': {
      if (!positive(f.A, f.B, f.a)) return { kind: 'none', reason: 'not-positive' };
      if (f.A + f.B >= Math.PI - ANGLE_TOL) return { kind: 'none', reason: 'angle-sum' };
      // Two angles fix the shape: build it on a base of 1, then enlarge from A until BC = a.
      const model = byTwoAngles(f.A, 1, f.B);
      if (!model) return { kind: 'none', reason: 'angle-sum' };
      const k = f.a / sides(model.A, model.B, model.C).a;
      const [A, B, C] = enlarge([model.A, model.B, model.C], k, ORIGIN);
      return one({ A, B, C }, 'angle-sum');
    }
    case 'SSA': {
      if (!positive(f.A, f.b, f.a)) return { kind: 'none', reason: 'not-positive' };
      if (f.A >= Math.PI - ANGLE_TOL) return { kind: 'none', reason: 'angle-sum' };
      // C is b along one arm; B is on the other arm (the positive x-axis), a from C.
      const C = polar(f.b, f.A);
      const tol = 1e-9 * Math.max(f.a, f.b);
      const hits = intersectLineCircle(ORIGIN, X_AXIS, { c: C, r: f.a })
        .filter((p) => p.x > tol)
        .sort((p, q) => p.x - q.x);
      const triangles = hits.map((B) => ({ A: { ...ORIGIN }, B: vec(B.x, 0), C })).filter(proper);
      return triangles.length ? { kind: 'triangles', triangles } : { kind: 'none', reason: 'too-short' };
    }
    case 'AAA': {
      if (!positive(f.A, f.B, f.C)) return { kind: 'none', reason: 'not-positive' };
      if (Math.abs(f.A + f.B + f.C - Math.PI) > 1e-7) return { kind: 'none', reason: 'angle-sum' };
      const unit = byTwoAngles(f.A, 1, f.B);
      return unit && proper(unit) ? { kind: 'family', unit } : { kind: 'none', reason: 'angle-sum' };
    }
    case 'RHS': {
      if (!positive(f.c, f.b)) return { kind: 'none', reason: 'not-positive' };
      if (f.b >= f.c) return { kind: 'none', reason: 'leg-not-shorter' };
      // A right angle at C puts C on the circle with diameter AB (Thales), b from A.
      const B = vec(f.c, 0);
      const hits = intersectCircles({ c: midpoint(ORIGIN, B), r: f.c / 2 }, { c: ORIGIN, r: f.b }).filter((p) => p.y > 1e-9 * f.c);
      return one(hits.length ? { A: { ...ORIGIN }, B, C: hits[0] } : null, 'leg-not-shorter');
    }
  }
}

/** The triangles of a solution as a list (the family gives its member with c = 1). */
export function candidates(s: Solution): Triangle[] {
  return s.kind === 'triangles' ? s.triangles : s.kind === 'family' ? [s.unit] : [];
}

export function measure(t: Triangle): Measures {
  return { ...sides(t.A, t.B, t.C), ...angles(t.A, t.B, t.C) };
}

/** All six measurements agree, side for side and angle for angle (sides to a relative tolerance). */
export function congruent(s: Measures, t: Measures, tol = 1e-6): boolean {
  const size = Math.max(1, s.a, s.b, s.c);
  const sideOk = (x: number, y: number) => Math.abs(x - y) <= tol * size;
  const angleOk = (x: number, y: number) => Math.abs(x - y) <= tol;
  return sideOk(s.a, t.a) && sideOk(s.b, t.b) && sideOk(s.c, t.c) && angleOk(s.A, t.A) && angleOk(s.B, t.B) && angleOk(s.C, t.C);
}

/**
 * If the triangles are similar (equal angles, vertex for vertex, and sides in
 * one ratio), the factor by which t is an enlargement of s; otherwise null.
 */
export function similarityRatio(s: Measures, t: Measures, tol = 1e-6): number | null {
  if (!(s.a > EPS && s.b > EPS && s.c > EPS)) return null;
  if (Math.abs(s.A - t.A) > tol || Math.abs(s.B - t.B) > tol || Math.abs(s.C - t.C) > tol) return null;
  const k = t.c / s.c;
  const ok = (x: number, y: number) => Math.abs(y - k * x) <= tol * Math.max(1, k * x);
  return ok(s.a, t.a) && ok(s.b, t.b) ? k : null;
}

/** The enlargement of a figure by factor k from `centre`. */
export function enlarge(points: readonly Vec[], k: number, centre: Vec): Vec[] {
  const m = dilation(k, centre);
  return points.map((p) => apply(m, p));
}

/* ------------------------------------------------------------------ */
/* Solids and the square–cube law                                      */
/* ------------------------------------------------------------------ */

type Cell = readonly [number, number, number];

/** The unit cubes of an n × n × n cube. */
export function cubeOfCubes(n: number): Cell[] {
  const cells: Cell[] = [];
  const m = Math.max(0, Math.floor(n));
  for (let x = 0; x < m; x++) for (let y = 0; y < m; y++) for (let z = 0; z < m; z++) cells.push([x, y, z]);
  return cells;
}

/** How many faces of a set of unit cubes are on the outside (not shared with a neighbour): the surface area. */
export function exposedFaces(cells: readonly Cell[]): number {
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const filled = new Set(cells.map(([x, y, z]) => key(x, y, z)));
  const steps: Cell[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let count = 0;
  for (const [x, y, z] of cells) for (const [dx, dy, dz] of steps) if (!filled.has(key(x + dx, y + dy, z + dz))) count++;
  return count;
}

/**
 * An animal enlarged by k in every length. Its weight goes with its volume
 * (k³); the strength of a leg goes with the area of its cross-section (k²),
 * so the margin of safety, strength ÷ weight, falls as 1/k. `safety` is that
 * margin at k = 1. With `thicken`, the legs are made k^(3/2) times as wide
 * as plain enlargement gives (relative to the body, √k times thicker), which
 * makes their cross-section grow as k³ and keeps the margin.
 */
export function squareCube(k: number, safety: number, thicken = false) {
  const legWidth = thicken ? Math.pow(k, 1.5) : k;
  const weight = k * k * k;
  const strength = legWidth * legWidth;
  const margin = (safety * strength) / weight;
  return {
    weight,
    strength,
    /** Strength ÷ weight, in multiples of the body's own weight. */
    margin,
    /** Leg width relative to the body's other lengths (1 for plain enlargement). */
    legThickness: legWidth / k,
    breaks: margin < 1,
  };
}

/* ------------------------------------------------------------------ */
/* Similar triangles at work                                           */
/* ------------------------------------------------------------------ */

/** The Great Pyramid of Giza as built (metres): original height about 146.6, base about 230.3. */
export const GREAT_PYRAMID = { height: 146.6, base: 230.3 };

/**
 * Thales' measurement, in the vertical plane through the pyramid's centre
 * with the Sun straight ahead: ground y = 0, the pyramid centred on x = 0,
 * sunlight coming down at `elevation` (radians) towards +x. Shadows are found
 * by intersecting the sunbeam through the top of each object with the ground.
 * The height is then read off as stick ÷ stick's shadow × pyramid's shadow,
 * the pyramid's shadow measured from the centre of the base (half the base
 * plus the part beyond it). Null when the Sun is too low or too high to cast
 * a measurable shadow.
 */
export function thalesMeasurement(elevation: number, pyramid = GREAT_PYRAMID, stick = 1) {
  if (!(elevation > 1e-6 && elevation < Math.PI / 2 - 1e-6)) return null;
  const beam = { x: Math.cos(elevation), y: -Math.sin(elevation) };
  const shadowTip = (base: Vec, h: number) => {
    const top = { x: base.x, y: base.y + h };
    return intersectLines(top, { x: top.x + beam.x, y: top.y + beam.y }, ORIGIN, X_AXIS);
  };
  const apexTip = shadowTip(ORIGIN, pyramid.height);
  const stickAt = vec(pyramid.base / 2 + 40, 0);
  const stickTip = shadowTip(stickAt, stick);
  if (!apexTip || !stickTip) return null;
  const stickShadow = stickTip.x - stickAt.x;
  if (!(stickShadow > 1e-9)) return null;
  const fromCentre = apexTip.x;
  return {
    stickShadow,
    apexShadowTip: apexTip,
    /** From the centre of the base to the tip of the shadow. */
    fromCentre,
    /** The part of the shadow beyond the edge of the base (negative: the tip falls on the pyramid itself). */
    beyond: fromCentre - pyramid.base / 2,
    height: (stick / stickShadow) * fromCentre,
  };
}

/**
 * The intercept theorem's three ratios for rays from O cut by line AB and
 * line A′B′ (A, A′ on one ray, B, B′ on the other): OA′/OA, OB′/OB and
 * A′B′/AB. They are equal exactly when AB ∥ A′B′. Null if a length is zero.
 */
export function interceptRatios(O: Vec, A: Vec, B: Vec, A2: Vec, B2: Vec) {
  const len = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y);
  const oa = len(O, A);
  const ob = len(O, B);
  const ab = len(A, B);
  if (oa < EPS || ob < EPS || ab < EPS) return null;
  return { first: len(O, A2) / oa, second: len(O, B2) / ob, across: len(A2, B2) / ab };
}

/**
 * A pinhole camera: light from the top and the foot of an object passes
 * through the hole and lands on a screen, the vertical line x = screenX.
 * Returns where the two rays land (the image is upside down), or null if
 * a ray runs parallel to the screen.
 */
export function pinholeImage(foot: Vec, top: Vec, hole: Vec, screenX: number) {
  const screenA = vec(screenX, 0);
  const screenB = vec(screenX, 1);
  const imageTop = intersectLines(top, hole, screenA, screenB);
  const imageFoot = intersectLines(foot, hole, screenA, screenB);
  return imageTop && imageFoot ? { top: imageTop, foot: imageFoot } : null;
}
