/**
 * Plane geometry as things to compute: points and vectors, lines and circles
 * and where they meet, angles, triangles and their centres, polygons, and the
 * transformations of the plane.
 *
 * Conventions:
 *  - The plane has x to the right and y up (the board flips y for the screen).
 *  - A line is given by two distinct points on it; a circle by centre and radius.
 *  - Angles are in radians. `angleAt` is unsigned, in [0, π]; `orientedAngle`
 *    is signed, in (−π, π], positive anticlockwise.
 *  - Functions that can fail (parallel lines, circles that miss) return null
 *    or an empty list rather than NaN.
 */

export interface Vec {
  x: number;
  y: number;
}

/** Tolerance for "the same", relative to the size of the figure (which is assumed to be of order 1–100). */
export const EPS = 1e-9;

export const vec = (x: number, y: number): Vec => ({ x, y });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y;
/** The z-component of a × b: positive when b is anticlockwise from a. */
export const cross = (a: Vec, b: Vec): number => a.x * b.y - a.y * b.x;
export const length = (a: Vec): number => Math.hypot(a.x, a.y);
export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const midpoint = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** a + t(b − a): t = 0 at a, 1 at b. */
export const lerp = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** The vector turned a quarter turn anticlockwise. */
export const perp = (a: Vec): Vec => ({ x: -a.y, y: a.x });
export const polar = (r: number, angle: number): Vec => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) });
export const isFiniteVec = (a: Vec | null | undefined): a is Vec => !!a && Number.isFinite(a.x) && Number.isFinite(a.y);

/** Unit vector in the direction of a, or null for the zero vector. */
export function unit(a: Vec): Vec | null {
  const l = length(a);
  return l > EPS ? { x: a.x / l, y: a.y / l } : null;
}

/** Rotate p by `angle` anticlockwise about `centre` (the origin by default). */
export function rotate(p: Vec, angle: number, centre: Vec = { x: 0, y: 0 }): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dx = p.x - centre.x;
  const dy = p.y - centre.y;
  return { x: centre.x + c * dx - s * dy, y: centre.y + s * dx + c * dy };
}

/* ------------------------------------------------------------------ */
/* Angles                                                              */
/* ------------------------------------------------------------------ */

export const DEG = Math.PI / 180;
export const toDegrees = (radians: number): number => radians / DEG;
export const toRadians = (degrees: number): number => degrees * DEG;

/** An angle reduced to [0, 2π). */
export function normalizeAngle(angle: number): number {
  const t = angle % (2 * Math.PI);
  return t < 0 ? t + 2 * Math.PI : t;
}

/** Direction of b seen from a, in (−π, π]. */
export const heading = (a: Vec, b: Vec): number => Math.atan2(b.y - a.y, b.x - a.x);

/** Signed angle from u to v, in (−π, π], positive anticlockwise. */
export function orientedAngle(u: Vec, v: Vec): number {
  return Math.atan2(cross(u, v), dot(u, v));
}

/** The angle a–vertex–b, unsigned, in [0, π]. Zero if either arm has no length. */
export function angleAt(a: Vec, vertex: Vec, b: Vec): number {
  const u = sub(a, vertex);
  const v = sub(b, vertex);
  if (length(u) < EPS || length(v) < EPS) return 0;
  return Math.abs(orientedAngle(u, v));
}

/* ------------------------------------------------------------------ */
/* Lines                                                               */
/* ------------------------------------------------------------------ */

export interface Line {
  a: Vec;
  b: Vec;
}

export interface Circle {
  c: Vec;
  r: number;
}

/**
 * Where line p1p2 meets line q1q2, with the parameters along each
 * (point = p1 + t(p2 − p1) = q1 + u(q2 − q1)). Null if they are parallel
 * or either is degenerate.
 */
export function intersectLinesParams(p1: Vec, p2: Vec, q1: Vec, q2: Vec): { point: Vec; t: number; u: number } | null {
  const r = sub(p2, p1);
  const s = sub(q2, q1);
  const denom = cross(r, s);
  const scaleOf = length(r) * length(s);
  if (scaleOf < EPS || Math.abs(denom) < EPS * scaleOf) return null;
  const qp = sub(q1, p1);
  const t = cross(qp, s) / denom;
  const u = cross(qp, r) / denom;
  return { point: lerp(p1, p2, t), t, u };
}

/** Where the infinite lines through p1p2 and q1q2 meet, or null if parallel. */
export function intersectLines(p1: Vec, p2: Vec, q1: Vec, q2: Vec): Vec | null {
  return intersectLinesParams(p1, p2, q1, q2)?.point ?? null;
}

/** Where segments p1p2 and q1q2 cross (endpoints included), or null. */
export function intersectSegments(p1: Vec, p2: Vec, q1: Vec, q2: Vec): Vec | null {
  const hit = intersectLinesParams(p1, p2, q1, q2);
  if (!hit) return null;
  const tol = 1e-12;
  return hit.t >= -tol && hit.t <= 1 + tol && hit.u >= -tol && hit.u <= 1 + tol ? hit.point : null;
}

/** Foot of the perpendicular from p to the line through a and b. */
export function projectOntoLine(p: Vec, a: Vec, b: Vec): Vec {
  const d = sub(b, a);
  const dd = dot(d, d);
  if (dd < EPS * EPS) return { ...a };
  return lerp(a, b, dot(sub(p, a), d) / dd);
}

/** Mirror image of p in the line through a and b. */
export function reflectInLine(p: Vec, a: Vec, b: Vec): Vec {
  const f = projectOntoLine(p, a, b);
  return { x: 2 * f.x - p.x, y: 2 * f.y - p.y };
}

/** Distance from p to the infinite line through a and b. */
export function distanceToLine(p: Vec, a: Vec, b: Vec): number {
  return dist(p, projectOntoLine(p, a, b));
}

/** Distance from p to the segment ab. */
export function distanceToSegment(p: Vec, a: Vec, b: Vec): number {
  const d = sub(b, a);
  const dd = dot(d, d);
  if (dd < EPS * EPS) return dist(p, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dd));
  return dist(p, lerp(a, b, t));
}

/** Which side of the directed line a→b the point p is on: +1 left, −1 right, 0 on it. */
export function side(p: Vec, a: Vec, b: Vec): -1 | 0 | 1 {
  const c = cross(sub(b, a), sub(p, a));
  const tol = EPS * Math.max(1, dist(a, b) * dist(a, p));
  return c > tol ? 1 : c < -tol ? -1 : 0;
}

/* ------------------------------------------------------------------ */
/* Circles                                                             */
/* ------------------------------------------------------------------ */

/**
 * Where the line through a and b meets a circle: 0, 1 (tangent) or 2 points,
 * in order along the direction a → b.
 */
export function intersectLineCircle(a: Vec, b: Vec, circle: Circle): Vec[] {
  const d = sub(b, a);
  const dd = dot(d, d);
  if (dd < EPS * EPS || !(circle.r >= 0)) return [];
  const f = sub(a, circle.c);
  // |a + t d − c|² = r²  →  dd t² + 2 (f·d) t + (f·f − r²) = 0
  const half = dot(f, d) / dd;
  const disc = half * half - (dot(f, f) - circle.r * circle.r) / dd;
  const tol = 1e-12 * Math.max(1, circle.r * circle.r / dd);
  if (disc < -tol) return [];
  if (disc <= tol) return [lerp(a, b, -half)];
  const root = Math.sqrt(disc);
  return [lerp(a, b, -half - root), lerp(a, b, -half + root)];
}

/**
 * Where two circles meet: 0, 1 (touching) or 2 points. With two, the first
 * is on the left of the line from the first centre to the second (as seen
 * looking from c1 towards c2), so the order is stable as the figure moves.
 * Concentric circles give no points, even if equal.
 */
export function intersectCircles(c1: Circle, c2: Circle): Vec[] {
  const d = dist(c1.c, c2.c);
  if (d < EPS || !(c1.r >= 0) || !(c2.r >= 0)) return [];
  const tol = 1e-12 * Math.max(1, c1.r + c2.r);
  if (d > c1.r + c2.r + tol || d < Math.abs(c1.r - c2.r) - tol) return [];
  const along = (d * d + c1.r * c1.r - c2.r * c2.r) / (2 * d);
  const h2 = c1.r * c1.r - along * along;
  const u = scale(sub(c2.c, c1.c), 1 / d);
  const base = add(c1.c, scale(u, along));
  if (h2 <= tol * Math.max(1, c1.r)) return [base];
  const h = Math.sqrt(h2);
  const n = perp(u);
  return [add(base, scale(n, h)), sub(base, scale(n, h))];
}

/** The circle through three points, or null if they are (nearly) collinear. */
export function circleThrough(a: Vec, b: Vec, c: Vec): Circle | null {
  const centre = circumcentre(a, b, c);
  return centre ? { c: centre, r: dist(centre, a) } : null;
}

/**
 * The points where the tangents from an outside point p touch a circle (two,
 * left one first as seen from p looking at the centre); one if p is on the
 * circle; none if inside.
 */
export function tangentPoints(p: Vec, circle: Circle): Vec[] {
  const d = dist(p, circle.c);
  if (d < circle.r - 1e-12) return [];
  if (Math.abs(d - circle.r) <= 1e-12 * Math.max(1, circle.r)) return [{ ...p }];
  // The tangent points lie on the circle with diameter p–centre (Thales).
  return intersectCircles({ c: midpoint(p, circle.c), r: d / 2 }, circle).reverse();
}

/** Power of a point: |pc|² − r². Negative inside, zero on the circle, positive outside. */
export function power(p: Vec, circle: Circle): number {
  const d = dist(p, circle.c);
  return d * d - circle.r * circle.r;
}

/* ------------------------------------------------------------------ */
/* Triangles                                                           */
/* ------------------------------------------------------------------ */

/** Twice the signed area of triangle abc: positive when a, b, c run anticlockwise. */
export function signedArea2(a: Vec, b: Vec, c: Vec): number {
  return cross(sub(b, a), sub(c, a));
}

/** True if the three points are collinear to within a relative tolerance. */
export function collinear(a: Vec, b: Vec, c: Vec, tol = 1e-9): boolean {
  const s = Math.max(dist(a, b), dist(b, c), dist(c, a));
  return Math.abs(signedArea2(a, b, c)) <= tol * Math.max(s * s, EPS);
}

/** Side lengths opposite each vertex: a = |BC|, b = |CA|, c = |AB|. */
export function sides(A: Vec, B: Vec, C: Vec): { a: number; b: number; c: number } {
  return { a: dist(B, C), b: dist(C, A), c: dist(A, B) };
}

/** The angles at A, B and C (radians, unsigned, summing to π for a non-degenerate triangle). */
export function angles(A: Vec, B: Vec, C: Vec): { A: number; B: number; C: number } {
  return { A: angleAt(B, A, C), B: angleAt(A, B, C), C: angleAt(A, C, B) };
}

/** Area by Heron's formula, from the three side lengths (0 if they cannot make a triangle). */
export function heron(a: number, b: number, c: number): number {
  // Kahan's arrangement, stable for needle-shaped triangles: sort a ≥ b ≥ c.
  const [x, y, z] = [a, b, c].sort((p, q) => q - p);
  const v = (x + (y + z)) * (z - (x - y)) * (z + (x - y)) * (x + (y - z));
  return v > 0 ? Math.sqrt(v) / 4 : 0;
}

export function centroid(A: Vec, B: Vec, C: Vec): Vec {
  return { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
}

/** Centre of the circle through the three vertices, where the perpendicular bisectors meet. */
export function circumcentre(A: Vec, B: Vec, C: Vec): Vec | null {
  if (collinear(A, B, C)) return null;
  const d = 2 * signedArea2(A, B, C);
  const a2 = dot(A, A);
  const b2 = dot(B, B);
  const c2 = dot(C, C);
  const x = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
  const y = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
  return { x, y };
}

/** Where the three altitudes meet: H = A + B + C − 2O, with O the circumcentre. */
export function orthocentre(A: Vec, B: Vec, C: Vec): Vec | null {
  const O = circumcentre(A, B, C);
  if (!O) return null;
  return { x: A.x + B.x + C.x - 2 * O.x, y: A.y + B.y + C.y - 2 * O.y };
}

/** Centre of the inscribed circle, where the angle bisectors meet, and its radius. */
export function incircle(A: Vec, B: Vec, C: Vec): Circle | null {
  if (collinear(A, B, C)) return null;
  const { a, b, c } = sides(A, B, C);
  const p = a + b + c;
  const centre = { x: (a * A.x + b * B.x + c * C.x) / p, y: (a * A.y + b * B.y + c * C.y) / p };
  return { c: centre, r: Math.abs(signedArea2(A, B, C)) / p };
}

/** The nine-point circle: centre halfway from the orthocentre to the circumcentre, radius half the circumradius. */
export function ninePointCircle(A: Vec, B: Vec, C: Vec): Circle | null {
  const O = circumcentre(A, B, C);
  const H = orthocentre(A, B, C);
  if (!O || !H) return null;
  return { c: midpoint(O, H), r: dist(O, A) / 2 };
}

/** Foot of the altitude from `from` onto the line through p and q. */
export const altitudeFoot = (from: Vec, p: Vec, q: Vec): Vec => projectOntoLine(from, p, q);

/* ------------------------------------------------------------------ */
/* Polygons                                                            */
/* ------------------------------------------------------------------ */

/** Signed area by the shoelace formula: positive for anticlockwise vertices. */
export function polygonArea(points: readonly Vec[]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    s += p.x * q.y - q.x * p.y;
  }
  return s / 2;
}

export function perimeter(points: readonly Vec[], closed = true): number {
  let s = 0;
  const n = closed ? points.length : points.length - 1;
  for (let i = 0; i < n; i++) s += dist(points[i], points[(i + 1) % points.length]);
  return s;
}

/** Centre of mass of the polygon's area (falls back to the vertex average for zero area). */
export function polygonCentroid(points: readonly Vec[]): Vec {
  const a = polygonArea(points);
  if (Math.abs(a) < EPS) {
    const n = Math.max(1, points.length);
    return { x: points.reduce((s, p) => s + p.x, 0) / n, y: points.reduce((s, p) => s + p.y, 0) / n };
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    const w = p.x * q.y - q.x * p.y;
    cx += (p.x + q.x) * w;
    cy += (p.y + q.y) * w;
  }
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

/** True if no two non-adjacent edges of the closed polygon cross. */
export function isSimplePolygon(points: readonly Vec[]): boolean {
  const n = points.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (intersectSegments(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return false;
    }
  }
  return true;
}

/** True if the polygon is convex (all turns the same way; collinear vertices allowed). */
export function isConvex(points: readonly Vec[]): boolean {
  const n = points.length;
  if (n < 3) return false;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const c = cross(sub(points[(i + 1) % n], points[i]), sub(points[(i + 2) % n], points[(i + 1) % n]));
    if (Math.abs(c) < EPS) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return sign !== 0 && isSimplePolygon(points);
}

/** Point-in-polygon by the even–odd rule (points on an edge may go either way). */
export function insidePolygon(p: Vec, points: readonly Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Vertices of a regular n-gon with the given centre and circumradius, the first at angle `start`. */
export function regularPolygon(n: number, centre: Vec, radius: number, start = Math.PI / 2): Vec[] {
  return Array.from({ length: n }, (_, k) => add(centre, polar(radius, start + (2 * Math.PI * k) / n)));
}

/* ------------------------------------------------------------------ */
/* Transformations                                                     */
/* ------------------------------------------------------------------ */

/**
 * An affine map of the plane, p ↦ (a·x + c·y + e, b·x + d·y + f), the same
 * layout as a canvas transform.
 */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export const IDENTITY: Affine = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

export function apply(m: Affine, p: Vec): Vec {
  return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}

/** The map "first `first`, then `second`". */
export function compose(second: Affine, first: Affine): Affine {
  return {
    a: second.a * first.a + second.c * first.b,
    b: second.b * first.a + second.d * first.b,
    c: second.a * first.c + second.c * first.d,
    d: second.b * first.c + second.d * first.d,
    e: second.a * first.e + second.c * first.f + second.e,
    f: second.b * first.e + second.d * first.f + second.f,
  };
}

/** Determinant of the linear part: the factor by which areas are multiplied (negative if orientation flips). */
export const determinant = (m: Affine): number => m.a * m.d - m.b * m.c;

export function invert(m: Affine): Affine | null {
  const det = determinant(m);
  if (Math.abs(det) < EPS) return null;
  const a = m.d / det;
  const b = -m.b / det;
  const c = -m.c / det;
  const d = m.a / det;
  return { a, b, c, d, e: -(a * m.e + c * m.f), f: -(b * m.e + d * m.f) };
}

export const translation = (v: Vec): Affine => ({ a: 1, b: 0, c: 0, d: 1, e: v.x, f: v.y });

/** Rotation by `angle` anticlockwise about `centre`. */
export function rotation(angle: number, centre: Vec = { x: 0, y: 0 }): Affine {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { a: cos, b: sin, c: -sin, d: cos, e: centre.x - cos * centre.x + sin * centre.y, f: centre.y - sin * centre.x - cos * centre.y };
}

/** Reflection in the line through p and q (the identity if p = q). */
export function reflection(p: Vec, q: Vec): Affine {
  const u = unit(sub(q, p));
  if (!u) return { ...IDENTITY };
  // Linear part: 2uuᵀ − I.
  const a = 2 * u.x * u.x - 1;
  const b = 2 * u.x * u.y;
  const d = 2 * u.y * u.y - 1;
  return { a, b, c: b, d, e: p.x - (a * p.x + b * p.y), f: p.y - (b * p.x + d * p.y) };
}

/** Enlargement by factor k about `centre` (k < 0 also turns the figure half round). */
export function dilation(k: number, centre: Vec = { x: 0, y: 0 }): Affine {
  return { a: k, b: 0, c: 0, d: k, e: centre.x * (1 - k), f: centre.y * (1 - k) };
}

export type Isometry =
  | { kind: 'identity' }
  | { kind: 'translation'; by: Vec }
  | { kind: 'rotation'; centre: Vec; angle: number }
  | { kind: 'reflection'; through: Vec; direction: Vec }
  | { kind: 'glide'; through: Vec; direction: Vec; by: Vec };

/** True if m preserves distances (its linear part is orthogonal), to a tolerance. */
function isIsometry(m: Affine, tol = 1e-9): boolean {
  return (
    Math.abs(m.a * m.a + m.b * m.b - 1) < tol && Math.abs(m.c * m.c + m.d * m.d - 1) < tol && Math.abs(m.a * m.c + m.b * m.d) < tol
  );
}

/**
 * Name an isometry of the plane: every one is the identity, a translation, a
 * rotation, a reflection or a glide reflection (Chasles's classification).
 * Returns null if m is not an isometry.
 */
export function classifyIsometry(m: Affine, tol = 1e-9): Isometry | null {
  if (!isIsometry(m, Math.sqrt(tol))) return null;
  const det = determinant(m);
  const t = { x: m.e, y: m.f };
  if (det > 0) {
    const angle = Math.atan2(m.b, m.a);
    if (Math.abs(angle) < tol) return length(t) < tol ? { kind: 'identity' } : { kind: 'translation', by: t };
    // Fixed point: (I − R) c = t.
    const inv = invert({ a: 1 - m.a, b: -m.b, c: -m.c, d: 1 - m.d, e: 0, f: 0 });
    const centre = inv ? apply(inv, t) : { x: 0, y: 0 };
    return { kind: 'rotation', centre, angle };
  }
  // Orientation-reversing: the mirror direction is the eigenvector of the linear part with eigenvalue 1.
  const theta = Math.atan2(m.b, m.a) / 2;
  const direction = { x: Math.cos(theta), y: Math.sin(theta) };
  const along = dot(t, direction);
  const by = scale(direction, along);
  // The mirror line passes through half the perpendicular part of the translation.
  const through = scale(sub(t, by), 0.5);
  return Math.abs(along) < tol ? { kind: 'reflection', through, direction } : { kind: 'glide', through, direction, by };
}
