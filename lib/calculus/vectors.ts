/**
 * Vector geometry in three dimensions: dot and cross products, projections,
 * and the lines and planes they describe. Vectors are plain tuples so they
 * can be written inline and compared in tests.
 */

export type Vec3 = [number, number, number];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);

/** u × v, from the cofactor expansion of the determinant with rows i j k / u / v. */
export function cross(u: Vec3, v: Vec3): Vec3 {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/** a unit vector along a, or the zero vector if a is (numerically) zero */
export function normalize(a: Vec3): Vec3 {
  const l = norm(a);
  return l > 1e-12 ? scale(a, 1 / l) : [0, 0, 0];
}

/** The angle between u and v in radians, in [0, π]; NaN if either is zero. */
export function angleBetween(u: Vec3, v: Vec3): number {
  const lu = norm(u);
  const lv = norm(v);
  if (lu < 1e-12 || lv < 1e-12) return NaN;
  // atan2 of |u × v| and u · v is accurate near 0 and π, unlike acos
  return Math.atan2(norm(cross(u, v)), dot(u, v));
}

/** comp_u v = u·v / |u|, the signed length of v’s shadow on the line of u. */
export function scalarProjection(v: Vec3, onto: Vec3): number {
  const l = norm(onto);
  return l > 1e-12 ? dot(v, onto) / l : 0;
}

/** proj_u v = (u·v / u·u) u, the shadow of v on the line of u. */
export function projection(v: Vec3, onto: Vec3): Vec3 {
  const uu = dot(onto, onto);
  return uu > 1e-24 ? scale(onto, dot(v, onto) / uu) : [0, 0, 0];
}

/** v minus its shadow on u: the part of v perpendicular to u (one Gram–Schmidt step). */
export function rejection(v: Vec3, from: Vec3): Vec3 {
  return sub(v, projection(v, from));
}

/** The scalar triple product w · (u × v), the signed volume of the parallelepiped on u, v, w. */
export function tripleProduct(u: Vec3, v: Vec3, w: Vec3): number {
  return dot(w, cross(u, v));
}

/** Two unit vectors that, with n̂, form a right-handed orthonormal frame (e1, e2, n̂). */
export function planeBasis(n: Vec3): [Vec3, Vec3] {
  const nn = normalize(n);
  // cross with the axis least aligned with n to avoid a degenerate result
  const helper: Vec3 = Math.abs(nn[0]) < 0.6 ? [1, 0, 0] : Math.abs(nn[1]) < 0.6 ? [0, 1, 0] : [0, 0, 1];
  const e1 = normalize(cross(helper, nn));
  const e2 = cross(nn, e1);
  return [e1, e2];
}

/** The plane through P₀ with normal n as a x + b y + c z = d. */
export function planeEquation(p0: Vec3, n: Vec3): { a: number; b: number; c: number; d: number } {
  return { a: n[0], b: n[1], c: n[2], d: dot(n, p0) };
}

/** Signed distance from X to the plane through P₀ with normal n: n·(X − P₀)/|n|. */
export function signedDistanceToPlane(x: Vec3, p0: Vec3, n: Vec3): number {
  const l = norm(n);
  return l > 1e-12 ? dot(n, sub(x, p0)) / l : NaN;
}

/** The foot of the perpendicular from X to the plane: the nearest point of the plane. */
export function footOnPlane(x: Vec3, p0: Vec3, n: Vec3): Vec3 {
  const nn = dot(n, n);
  if (nn < 1e-24) return x;
  return sub(x, scale(n, dot(n, sub(x, p0)) / nn));
}

export type LinePlaneMeeting =
  | { kind: 'point'; t: number; point: Vec3 }
  | { kind: 'parallel' }
  | { kind: 'contained' };

/**
 * Where the line r(t) = Q + t d meets the plane n·(X − P₀) = 0. Substituting
 * gives n·(Q − P₀) + t n·d = 0, so t = n·(P₀ − Q)/(n·d) unless n·d = 0, when
 * the line is parallel to the plane: inside it if Q is, missing it otherwise.
 */
export function linePlaneIntersection(q: Vec3, d: Vec3, p0: Vec3, n: Vec3, eps = 1e-9): LinePlaneMeeting {
  const nd = dot(n, d);
  const scaleRef = norm(n) * norm(d);
  if (Math.abs(nd) <= eps * Math.max(1, scaleRef)) {
    const off = dot(n, sub(q, p0));
    return Math.abs(off) <= 1e-7 * Math.max(1, norm(n)) ? { kind: 'contained' } : { kind: 'parallel' };
  }
  const t = dot(n, sub(p0, q)) / nd;
  return { kind: 'point', t, point: add(q, scale(d, t)) };
}

/** Distance from X to the line Q + t d: |(X − Q) × d| / |d|. */
export function distanceToLine(x: Vec3, q: Vec3, d: Vec3): number {
  const l = norm(d);
  return l > 1e-12 ? norm(cross(sub(x, q), d)) / l : norm(sub(x, q));
}

/**
 * The parameter interval on which Q + t d stays inside the cube [−h, h]³
 * (slab clipping), or null if the line misses the cube.
 */
export function clipLineToCube(q: Vec3, d: Vec3, h: number): [number, number] | null {
  let lo = -Infinity;
  let hi = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-12) {
      if (Math.abs(q[i]) > h) return null;
      continue;
    }
    const a = (-h - q[i]) / d[i];
    const b = (h - q[i]) / d[i];
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return lo < hi ? [lo, hi] : null;
}
