/**
 * Three geometries drawn with straight lines.
 *
 * A plane of constant curvature κ can be pictured so that its lines are
 * straight lines of the drawing:
 *  - κ > 0, a sphere of radius R = 1/√κ, in the **gnomonic** picture
 *    (project from the centre onto the plane touching the north pole; only
 *    the northern hemisphere shows, spread over the whole drawing);
 *  - κ = 0, the Euclidean plane, drawn as itself;
 *  - κ < 0, the hyperbolic plane of curvature κ, in the **Beltrami–Klein**
 *    picture (the inside of a disc of radius R = 1/√−κ).
 * In all three, a drawing point p stands for the vector (p, 1) measured with
 * the form ⟨u, v⟩ = κ(u₁v₁ + u₂v₂) + u₃v₃, and the Riemannian metric is
 *
 *     ds² = [(1 + κ|p|²)|dp|² − κ(p·dp)²] / (1 + κ|p|²)².
 *
 * Lengths and angles below come from that metric, not from the drawing,
 * which distorts both (except at the centre). The drawing's lines are the
 * geometry's lines, so a Saccheri quadrilateral can be drawn with straight
 * sides in all three, and its measured top angles come out obtuse, right or
 * acute with the sign of κ.
 *
 * The same geometries also have **conformal** pictures (stereographic for the
 * sphere, the Poincaré disc for the hyperbolic plane) in which lines curve
 * but angles are drawn true; `toConformal` converts.
 *
 * The section at the end is the Euclidean plane alone: what the fifth
 * postulate says about two lines cut by a transversal.
 */
import { type Vec, angleAt, cross, dist, dot, intersectLinesParams, length, side, sub } from './core';

/** Curvatures closer to zero than this are treated as the flat plane. */
const FLAT = 1e-12;

/** tan_κ(d): the drawing radius of a point at true distance d from the centre. Null if it has no image (d ≥ πR/2 on the sphere). */
export function tanK(d: number, kappa: number): number | null {
  if (!Number.isFinite(d) || !Number.isFinite(kappa)) return null;
  if (Math.abs(kappa) < FLAT) return d;
  if (kappa > 0) {
    const s = Math.sqrt(kappa);
    if (Math.abs(d * s) >= Math.PI / 2 - 1e-9) return null;
    return Math.tan(d * s) / s;
  }
  const s = Math.sqrt(-kappa);
  return Math.tanh(d * s) / s;
}

/** The inverse of `tanK`: the true distance from the centre of a point at drawing radius r. Null outside the Klein disc. */
export function arctanK(r: number, kappa: number): number | null {
  if (!Number.isFinite(r) || !Number.isFinite(kappa)) return null;
  if (Math.abs(kappa) < FLAT) return r;
  if (kappa > 0) {
    const s = Math.sqrt(kappa);
    return Math.atan(r * s) / s;
  }
  const s = Math.sqrt(-kappa);
  if (Math.abs(r * s) >= 1) return null;
  return Math.atanh(r * s) / s;
}

/** Whether a drawing point stands for a point of the geometry (inside the Klein disc when κ < 0; anywhere otherwise). */
export function inModel(p: Vec, kappa: number): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
  return kappa >= 0 || 1 + kappa * dot(p, p) > 1e-12;
}

/**
 * The true distance between two drawing points. With L = √(|p − q|² + κ(p × q)²)
 * and D = 1 + κ p·q, it is atan2(√κ L, D)/√κ on the sphere, atanh(√−κ L/D)/√−κ in
 * the hyperbolic plane and L in the flat plane, written so that it is accurate as κ → 0.
 * Null if a point is outside the model.
 */
export function modelDistance(p: Vec, q: Vec, kappa: number): number | null {
  if (!inModel(p, kappa) || !inModel(q, kappa)) return null;
  const d = sub(p, q);
  const c = cross(p, q);
  const L2 = dot(d, d) + kappa * c * c;
  const L = Math.sqrt(Math.max(0, L2));
  const Dn = 1 + kappa * dot(p, q);
  if (Math.abs(kappa) < FLAT) return L;
  if (kappa > 0) {
    const s = Math.sqrt(kappa);
    return Math.atan2(s * L, Dn) / s;
  }
  const s = Math.sqrt(-kappa);
  const t = (s * L) / Dn;
  if (!(Dn > 0) || t >= 1) return null;
  return Math.atanh(t) / s;
}

/** The metric's inner product of two directions u and v at drawing point p (up to a positive factor that cancels in angles). */
function metric(p: Vec, u: Vec, v: Vec, kappa: number): number {
  return (1 + kappa * dot(p, p)) * dot(u, v) - kappa * dot(p, u) * dot(p, v);
}

/**
 * The true angle a–vertex–b, in radians in [0, π], between the lines from the
 * vertex to a and to b (lines are straight in the drawing, so their directions
 * are just a − vertex and b − vertex). Null if an arm has no length or a point
 * is outside the model.
 */
export function modelAngle(a: Vec, vertex: Vec, b: Vec, kappa: number): number | null {
  if (![a, vertex, b].every((p) => inModel(p, kappa))) return null;
  const u = sub(a, vertex);
  const v = sub(b, vertex);
  if (length(u) < 1e-12 || length(v) < 1e-12) return null;
  const uu = metric(vertex, u, u, kappa);
  const vv = metric(vertex, v, v, kappa);
  const uv = metric(vertex, u, v, kappa);
  if (!(uu > 0) || !(vv > 0)) return null;
  const c = Math.max(-1, Math.min(1, uv / Math.sqrt(uu * vv)));
  return Math.acos(c);
}

/**
 * The conformal picture of a drawing point: s = 2p / (1 + √(1 + κ|p|²)). For
 * κ > 0 this is stereographic projection (from the south pole onto the
 * equatorial plane, scaled by 2), for κ < 0 the Poincaré disc of radius 2R,
 * and for κ = 0 nothing moves. Angles in this picture are true; lines become
 * arcs of circles. Null outside the model.
 */
export function toConformal(p: Vec, kappa: number): Vec | null {
  if (!inModel(p, kappa)) return null;
  const k = 2 / (1 + Math.sqrt(1 + kappa * dot(p, p)));
  return { x: p.x * k, y: p.y * k };
}

/**
 * The inverse of `toConformal`: p = s / (1 − κ|s|²/4). Null where the conformal
 * picture has no point (on or beyond the circle of radius 2/√κ for the sphere's
 * hemisphere, or 2/√−κ for the Poincaré disc).
 */
export function fromConformal(s: Vec, kappa: number): Vec | null {
  if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) return null;
  const g = 1 - (kappa * dot(s, s)) / 4;
  if (kappa > 0 ? !(g > 1e-9) : !(g > 0)) return null;
  if (kappa < 0 && !(1 + (kappa * dot(s, s)) / 4 > 1e-12)) return null;
  const p = { x: s.x / g, y: s.y / g };
  return inModel(p, kappa) ? p : null;
}

/* ------------------------------------------------------------------ */
/* Saccheri's quadrilateral and a triangle                             */
/* ------------------------------------------------------------------ */

export interface Saccheri {
  /** Corners in the straight-line drawing: A, B along the base (A on the left); D above A, C above B. */
  A: Vec;
  B: Vec;
  C: Vec;
  D: Vec;
  /** True angles at the four corners, radians: base angles A and B, top angles C and D. */
  angleA: number;
  angleB: number;
  angleC: number;
  angleD: number;
  /** True lengths of the base AB, the legs AD and BC, and the top DC. */
  base: number;
  legA: number;
  legB: number;
  top: number;
  /** The triangle ABD cut off by the diagonal: its true angles at A, B, D and their sum, radians. */
  triangle: { A: number; B: number; D: number; sum: number };
}

/**
 * The drawing point at the top of a leg: on the line square to the base at
 * x (a vertical line in the drawing, by symmetry), at true distance h above
 * the base. Its height is tan_κ(h) · √(1 + κx²).
 */
function legTop(x: number, h: number, kappa: number): Vec | null {
  const t = tanK(h, kappa);
  const g = 1 + kappa * x * x;
  if (t === null || !(g > 0)) return null;
  return { x, y: t * Math.sqrt(g) };
}

/**
 * Saccheri's quadrilateral in the geometry of curvature κ: a base of true length
 * `base`, centred on the origin along the x axis, two legs of true length `leg`
 * square to it, and the top joining their ends. Everything is measured, not
 * assumed: the base angles come out right angles and the top angles come out
 * obtuse (κ > 0), right (κ = 0) or acute (κ < 0). Null if the figure does not
 * fit in the picture (on the sphere, half the base and the leg must each be
 * less than a quarter of a great circle).
 */
export function saccheri(base: number, leg: number, kappa: number): Saccheri | null {
  if (!(base > 0) || !(leg > 0)) return null;
  const half = tanK(base / 2, kappa);
  if (half === null) return null;
  const A = { x: -half, y: 0 };
  const B = { x: half, y: 0 };
  const D = legTop(-half, leg, kappa);
  const C = legTop(half, leg, kappa);
  if (!D || !C) return null;
  const angleA = modelAngle(B, A, D, kappa);
  const angleB = modelAngle(C, B, A, kappa);
  const angleC = modelAngle(D, C, B, kappa);
  const angleD = modelAngle(A, D, C, kappa);
  const lenBase = modelDistance(A, B, kappa);
  const legA = modelDistance(A, D, kappa);
  const legB = modelDistance(B, C, kappa);
  const top = modelDistance(D, C, kappa);
  const tA = angleA;
  const tB = modelAngle(A, B, D, kappa);
  const tD = modelAngle(A, D, B, kappa);
  const all = [angleA, angleB, angleC, angleD, lenBase, legA, legB, top, tB, tD];
  if (all.some((x) => x === null || !Number.isFinite(x))) return null;
  return {
    A,
    B,
    C,
    D,
    angleA: angleA!,
    angleB: angleB!,
    angleC: angleC!,
    angleD: angleD!,
    base: lenBase!,
    legA: legA!,
    legB: legB!,
    top: top!,
    triangle: { A: tA!, B: tB!, D: tD!, sum: tA! + tB! + tD! },
  };
}

/**
 * Base and leg lengths of the Saccheri quadrilateral whose top-left corner D is
 * drawn at p (p.x < 0, p.y > 0): the inverse of `saccheri`, used when the
 * reader drags that corner. Null if p is not a possible corner.
 */
export function saccheriFromCorner(p: Vec, kappa: number): { base: number; leg: number } | null {
  if (!(p.x < 0) || !(p.y > 0) || !inModel(p, kappa)) return null;
  const halfBase = arctanK(-p.x, kappa);
  const g = 1 + kappa * p.x * p.x;
  if (halfBase === null || !(g > 0)) return null;
  const leg = arctanK(p.y / Math.sqrt(g), kappa);
  if (leg === null) return null;
  return { base: 2 * halfBase, leg };
}

/* ------------------------------------------------------------------ */
/* The flat plane: what the fifth postulate says                       */
/* ------------------------------------------------------------------ */

export interface TwoLines {
  /** Interior angles on the chosen side of the transversal, at P and at Q, radians. */
  angleP: number;
  angleQ: number;
  /** Their sum, radians. */
  sum: number;
  /** Where the lines cross, or null if they are parallel. */
  crossing: Vec | null;
  /** Which side of the transversal the crossing lies on: 'this' (the chosen side), 'other', or null if parallel. */
  meets: 'this' | 'other' | null;
  /** Distance from P to the crossing, or null if parallel. */
  distance: number | null;
}

/**
 * Two lines, one through P (and the point dP) and one through Q (and dQ), cut
 * by the transversal PQ. The interior angles are measured on the side of PQ
 * where `towards` lies. Euclid's fifth postulate: if those two angles add to
 * less than two right angles, the lines meet on that side. Lines through P and Q
 * whose sum is within `tolerance` (radians) of π are reported as parallel.
 * Null if P = Q, a direction point coincides with its line's point, or
 * `towards` lies on the transversal.
 */
export function twoLines(P: Vec, dP: Vec, Q: Vec, dQ: Vec, towards: Vec, tolerance = 1e-9): TwoLines | null {
  if (dist(P, Q) < 1e-12 || dist(P, dP) < 1e-12 || dist(Q, dQ) < 1e-12) return null;
  const s = side(towards, Q, P);
  if (s === 0) return null;
  // The ray of each line on the chosen side (a line along the transversal has none: angle 0 or π).
  const ray = (O: Vec, d: Vec): Vec => {
    const sd = side(d, Q, P);
    return sd === s || sd === 0 ? d : { x: 2 * O.x - d.x, y: 2 * O.y - d.y };
  };
  const rP = ray(P, dP);
  const rQ = ray(Q, dQ);
  const angleP = angleAt(Q, P, rP);
  const angleQ = angleAt(P, Q, rQ);
  const sum = angleP + angleQ;
  if (Math.abs(sum - Math.PI) <= tolerance) return { angleP, angleQ, sum, crossing: null, meets: null, distance: null };
  const hit = intersectLinesParams(P, dP, Q, dQ);
  if (!hit) return { angleP, angleQ, sum, crossing: null, meets: null, distance: null };
  const crossing = hit.point;
  const cs = side(crossing, Q, P);
  return { angleP, angleQ, sum, crossing, meets: cs === s ? 'this' : 'other', distance: dist(P, crossing) };
}
