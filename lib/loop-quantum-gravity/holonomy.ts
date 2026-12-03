/**
 * Holonomies: what the gravitational field does to a vector carried around a loop.
 *
 * The Ashtekar-Barbero connection cannot be quantised as a field at a point --
 * that is what produces the infinities. Smear it along a curve instead, as the
 * path-ordered exponential h_e = P exp(int_e A), and the resulting variables are
 * finite, gauge-covariant, and generate a well-defined algebra. Everything the
 * theory knows about geometry it knows through these.
 *
 * SU(2) elements are represented as unit quaternions [w, x, y, z], the double
 * cover of the rotation group, which is exactly the point: spin-1/2 sees the
 * sign that a rotation by 2*pi leaves behind.
 */

import { Vec3, vec, cross, dot, sub, add, scale, normalize, norm } from './geometry';

export type Quaternion = [number, number, number, number];

export const IDENTITY: Quaternion = [1, 0, 0, 0];

/** The SU(2) element rotating by `angle` about `axis`. */
export function su2FromAxisAngle(axis: Vec3, angle: number): Quaternion {
  const u = normalize(axis);
  const half = angle / 2;
  const s = Math.sin(half);
  return [Math.cos(half), u.x * s, u.y * s, u.z * s];
}

/** Group multiplication: composing two holonomies means walking one path then the next. */
export function multiply(a: Quaternion, b: Quaternion): Quaternion {
  const [aw, ax, ay, az] = a;
  const [bw, bx, by, bz] = b;
  return [
    aw * bw - ax * bx - ay * by - az * bz,
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
  ];
}

/** The holonomy of the reversed path. */
export function inverse(q: Quaternion): Quaternion {
  const [w, x, y, z] = q;
  return [w, -x, -y, -z];
}

/** Rotation angle of an SU(2) element, in [0, 2*pi]. */
export function rotationAngle(q: Quaternion): number {
  return 2 * Math.acos(Math.min(1, Math.max(-1, q[0])));
}

/** Apply the corresponding rotation to a vector. */
export function rotate(q: Quaternion, v: Vec3): Vec3 {
  const [w, x, y, z] = q;
  const u = vec(x, y, z);
  const t = scale(cross(u, v), 2);
  return add(add(v, scale(t, w)), cross(u, t));
}

/** Compose a whole path of holonomies, first edge first. */
export function pathOrderedProduct(edges: Quaternion[]): Quaternion {
  return edges.reduce((acc, e) => multiply(e, acc), IDENTITY);
}

/**
 * The SU(2) character in the spin-j representation, chi_j(theta) =
 * sin((2j+1)theta/2) / sin(theta/2). This is the Wilson loop: the only
 * gauge-invariant thing a single loop can tell you, since conjugating the
 * holonomy by a gauge transformation leaves the trace alone.
 */
export function spinCharacter(j: number, angle: number): number {
  const half = angle / 2;
  const denominator = Math.sin(half);
  if (Math.abs(denominator) < 1e-9) return 2 * j + 1;
  return Math.sin((2 * j + 1) * half) / denominator;
}

/** The Wilson loop of a holonomy in the spin-j representation. */
export function wilsonLoop(q: Quaternion, j: number): number {
  return spinCharacter(j, rotationAngle(q));
}

/**
 * Parallel transport of a tangent vector along the great-circle arc from `from`
 * to `to` on the unit sphere, by the Levi-Civita connection. Both endpoints must
 * be unit vectors.
 */
export function transportOnSphere(v: Vec3, from: Vec3, to: Vec3): Vec3 {
  const axis = cross(from, to);
  const sine = norm(axis);
  if (sine < 1e-12) return v;
  const angle = Math.atan2(sine, dot(from, to));
  return rotate(su2FromAxisAngle(axis, angle), v);
}

/**
 * Signed area enclosed by a spherical polygon, by Girard's theorem: the excess
 * of the interior angle sum over that of a Euclidean polygon. On the unit sphere
 * this number *is* the holonomy angle -- carry a vector around the loop and it
 * comes back rotated by exactly the enclosed area.
 */
export function sphericalPolygonArea(vertices: Vec3[]): number {
  const n = vertices.length;
  if (n < 3) return 0;
  let angleSum = 0;
  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const here = vertices[i];
    const next = vertices[(i + 1) % n];
    // Tangent directions at `here` pointing along each incident great circle.
    const a = normalize(sub(prev, scale(here, dot(prev, here))));
    const b = normalize(sub(next, scale(here, dot(next, here))));
    // Interior angle: sweep from the outgoing arc to the incoming one,
    // counterclockwise about the outward normal at this vertex.
    const cosine = Math.min(1, Math.max(-1, dot(a, b)));
    let interior = Math.acos(cosine);
    if (dot(cross(b, a), here) < 0) interior = 2 * Math.PI - interior;
    angleSum += interior;
  }
  return angleSum - (n - 2) * Math.PI;
}

/**
 * The holonomy accumulated by transporting a tangent vector around a closed
 * spherical polygon: a rotation about the starting point by the enclosed area.
 * Shrink the loop and the rotation shrinks with it -- curvature is the density
 * of holonomy, which is why loops can replace the curvature tensor.
 */
export function loopHolonomyOnSphere(vertices: Vec3[]): Quaternion {
  const area = sphericalPolygonArea(vertices);
  return su2FromAxisAngle(vertices[0], -area);
}
