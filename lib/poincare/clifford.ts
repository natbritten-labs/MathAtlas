/**
 * Seeing the 3-sphere: slices, balls, flights, the Clifford torus and linking, for "The 3-Sphere".
 *
 * Everything is drawn by stereographic projection from the point −1 = (−1, 0, 0, 0), as in
 * `s3.ts`: a point (w, x, y, z) of S³ lands at (x, y, z)/(1 + w). The same formulas work one
 * dimension down (S² projected onto a plane), which the demos use for the side-by-side analogue, so
 * the functions here take points as plain arrays whose first coordinate is the "height" w.
 *
 *  - `sliceImage`: the slice of the sphere by a hyperplane n·p = h is a round sphere one dimension
 *    down; its image is a round sphere (centre n⃗/(n₀ + h), radius √(1 − h²)/|n₀ + h|), a plane when
 *    the slice passes through −1, a point, or the point at infinity. A ball of radius ρ about c is the
 *    cap n = c, h = cos ρ, so the same function draws the landmark balls.
 *  - `rotationQuat`, `flight`: moving round S³ by quaternion multiplication.
 *  - `pictureScale`: how long a unit of S³ length looks in the picture.
 *  - the tori |z₁| = cos η, |z₂| = sin η with z₁ = w + iz and z₂ = x + iy (`torusPoint`), whose
 *    images are tori of revolution about the z-axis (`torusImage`), and the shares of S³ on each side.
 *  - `linkingNumber` (Gauss's linking integral for closed polygons, summed exactly segment by segment)
 *    and `linkingInS3`, which first turns S³ so that neither curve passes near −1.
 */
import { binaryIcosahedral, qconj, qexp, qmul, sphereAngle, type Quat } from './s3';

const EPS = 1e-12;

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, c, i) => s + c * b[i], 0);

/** Stereographic projection of a unit vector (any dimension) from (−1, 0, …): rest/(1 + p₀). Null near −1. */
export function project(p: readonly number[], eps = 1e-9): number[] | null {
  if (!p.every(Number.isFinite)) return null;
  const d = 1 + p[0];
  if (d < eps) return null;
  return p.slice(1).map((c) => c / d);
}

/**
 * How many picture units one unit of length on the sphere becomes at the picture point X: the
 * projection X = v/(1 + w) shrinks lengths by 2/(1 + |X|²), so the picture stretches them by
 * (1 + |X|²)/2. It is ½ at the origin (the image of 1), 1 on the unit sphere and grows without bound
 * towards infinity.
 */
export function pictureScale(X: readonly number[]): number {
  return (1 + dot(X, X)) / 2;
}

export type SliceImage =
  /** A round sphere; `capOutside` means the cap n·p > h lands outside it (the cap holds −1, so the picture turns it inside out). */
  | { kind: 'sphere'; centre: number[]; radius: number; capOutside: boolean; sliceRadius: number }
  /** The slice passes through −1: its image is the plane n⃗·X = offset. */
  | { kind: 'plane'; normal: number[]; offset: number; sliceRadius: number }
  /** |h| = 1: the slice is one point, which lands here. */
  | { kind: 'point'; at: number[]; sliceRadius: 0 }
  /** The slice is the single point −1, which lands at infinity. */
  | { kind: 'infinity'; sliceRadius: 0 };

/**
 * The image under stereographic projection of the slice {p on the unit sphere : n·p = h}. `n` is
 * normalised first; the slice is a round sphere of radius √(1 − h²) one dimension down. Null for
 * |h| > 1 (the hyperplane misses the sphere), a zero or non-finite n, or a non-finite h.
 *
 * Derivation: put p = ((1 − r²), 2X)/(1 + r²) with r = |X| into n·p = h. Then
 * (n₀ + h) r² − 2 n⃗·X − (n₀ − h) = 0, so for n₀ + h ≠ 0 the image is |X − c|² = (1 − h²)/(n₀ + h)²
 * with c = n⃗/(n₀ + h), and for n₀ + h = 0 it is the plane n⃗·X = −n₀.
 */
export function sliceImage(n: readonly number[], h: number, eps = 1e-9): SliceImage | null {
  if (!Number.isFinite(h) || !n.every(Number.isFinite) || n.length < 2) return null;
  const len = Math.hypot(...n);
  if (!(len > EPS)) return null;
  const u = n.map((c) => c / len);
  if (Math.abs(h) > 1 + eps) return null;
  const hc = Math.max(-1, Math.min(1, h));
  const d = u[0] + hc;
  const rest = u.slice(1);
  if (1 - Math.abs(hc) < eps) {
    // The slice is the single point p = h·n.
    const p = u.map((c) => c * Math.sign(hc));
    const at = project(p, eps);
    return at ? { kind: 'point', at, sliceRadius: 0 } : { kind: 'infinity', sliceRadius: 0 };
  }
  const sliceRadius = Math.sqrt(1 - hc * hc);
  if (Math.abs(d) < eps) return { kind: 'plane', normal: rest, offset: -u[0], sliceRadius };
  return { kind: 'sphere', centre: rest.map((c) => c / d), radius: sliceRadius / Math.abs(d), capOutside: d < 0, sliceRadius };
}

/** An orthonormal basis of the hyperplane perpendicular to the unit vector n (Gram–Schmidt on the coordinate axes). */
function perpendicularBasis(n: readonly number[]): number[][] {
  const basis: number[][] = [];
  for (let k = 0; k < n.length && basis.length < n.length - 1; k++) {
    const v = n.map((_, i) => (i === k ? 1 : 0));
    for (const b of [n, ...basis]) {
      const a = dot(v, b);
      for (let i = 0; i < v.length; i++) v[i] -= a * b[i];
    }
    const l = Math.hypot(...v);
    if (l > 1e-6) basis.push(v.map((c) => c / l));
  }
  return basis;
}

/**
 * Points of the slice {n·p = h} of the unit sphere in ℝ³ (a circle) or ℝ⁴ (a 2-sphere), sampled with
 * `count` steps per angle. Empty for |h| > 1 or a zero n.
 */
export function slicePoints(n: readonly number[], h: number, count = 24): number[][] {
  const len = Math.hypot(...n);
  if (!(len > EPS) || !(Math.abs(h) <= 1) || n.length < 3 || n.length > 4) return [];
  const u = n.map((c) => c / len);
  const r = Math.sqrt(1 - h * h);
  const [e1, e2, e3] = perpendicularBasis(u);
  const out: number[][] = [];
  if (n.length === 3) {
    for (let i = 0; i < count; i++) {
      const t = (2 * Math.PI * i) / count;
      out.push(u.map((c, k) => h * c + r * (Math.cos(t) * e1[k] + Math.sin(t) * e2[k])));
    }
    return out;
  }
  for (let i = 0; i <= count; i++) {
    const a = (Math.PI * i) / count;
    for (let j = 0; j < 2 * count; j++) {
      const b = (Math.PI * j) / count;
      out.push(u.map((c, k) => h * c + r * (Math.cos(a) * e1[k] + Math.sin(a) * (Math.cos(b) * e2[k] + Math.sin(b) * e3[k]))));
    }
  }
  return out;
}

/**
 * The rotation of S³ given by three turns: left multiplication by exp(a·i) exp(b·j) exp(c·k). Each
 * angle is how far (in S³) the point 1 travels along that direction, so a = π sends 1 to −1.
 */
export function rotationQuat(a: number, b: number, c: number): Quat {
  return qmul(qmul(qexp(a, [1, 0, 0]), qexp(b, [0, 1, 0])), qexp(c, [0, 0, 1]));
}

/**
 * A flight along a great circle of S³: start · exp(t·u), which leaves `start` heading in the
 * direction start·u at unit speed and returns after t = 2π. `axis` need not be normalised; a zero
 * axis falls back to i.
 */
export function flight(start: Quat, axis: readonly [number, number, number], t: number): Quat {
  const ok = Math.hypot(...axis) > EPS ? axis : ([1, 0, 0] as const);
  return qmul(start, qexp(t, ok));
}

// ---------------------------------------------------------------------------------------------------
// Two solid tori
// ---------------------------------------------------------------------------------------------------

/**
 * The point of the torus |z₁| = cos η, |z₂| = sin η with angles u (of z₁ = w + iz) and v (of
 * z₂ = x + iy): (cos η cos u, sin η cos v, sin η sin v, cos η sin u). η = π/4 is the Clifford torus;
 * η = 0 is the great circle in the wz-plane (the z-axis and ∞ in the picture), η = π/2 the great
 * circle in the xy-plane (the unit circle in the picture).
 */
export function torusPoint(eta: number, u: number, v: number): Quat {
  const c = Math.cos(eta);
  const s = Math.sin(eta);
  return [c * Math.cos(u), s * Math.cos(v), s * Math.sin(v), c * Math.sin(u)];
}

/**
 * The picture of the torus |z₁| = cos η: a torus of revolution about the z-axis with major radius
 * R = 1/sin η and tube radius r = cot η (so R² − r² = 1 always, and the hole has radius
 * R − r = tan(η/2)). Null for η ≤ 0 or η > π/2 (or so close to 0 that R is unbounded); at η = π/2
 * the tube radius is 0 and the torus is the unit circle.
 */
export function torusImage(eta: number): { R: number; r: number; hole: number } | null {
  if (!Number.isFinite(eta) || eta > Math.PI / 2 + 1e-12) return null;
  const s = Math.sin(eta);
  if (!(s > 1e-9)) return null;
  const c = Math.max(0, Math.cos(eta));
  return { R: 1 / s, r: c / s, hole: (1 - c) / s };
}

/**
 * How S³ is shared between the two solid tori bounded by |z₁| = cos η. The volume element in these
 * coordinates is cos η sin η dη du dv, so {|z₂| ≤ sin η} (the outside solid torus in the picture, round
 * the z-axis and ∞) holds sin²η of the whole and {|z₁| ≤ cos η} (the inside one, round the unit circle)
 * holds cos²η. The torus itself has area 4π² cos η sin η = 2π² sin 2η, largest for the Clifford torus.
 */
export function torusShares(eta: number): { inside: number; outside: number; area: number } | null {
  if (!Number.isFinite(eta) || eta < -1e-12 || eta > Math.PI / 2 + 1e-12) return null;
  const s = Math.sin(eta);
  const c = Math.cos(eta);
  return { inside: c * c, outside: s * s, area: 2 * Math.PI * Math.PI * Math.abs(Math.sin(2 * eta)) };
}

/**
 * A closed curve on the torus |z₁| = cos η that turns p times in u and q times in v, sampled at
 * `count` points (t from 0 to 2π, not repeating the start). Linking it with the core circles counts
 * those turns: it links the xy core p times and the wz core q times.
 */
export function torusCurve(eta: number, p: number, q: number, count = 240): Quat[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    return torusPoint(eta, p * t, q * t);
  });
}

/** A great circle of S³ through the orthonormal pair a, b (a cos t + b sin t), sampled at `count` points. */
export function greatCirclePoints(a: Quat, b: Quat, count = 240): Quat[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (2 * Math.PI * i) / count;
    const c = Math.cos(t);
    const s = Math.sin(t);
    return [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s, a[3] * c + b[3] * s] as Quat;
  });
}

// ---------------------------------------------------------------------------------------------------
// Linking
// ---------------------------------------------------------------------------------------------------

type V3 = readonly number[];
const sub3 = (a: V3, b: V3) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a: V3, b: V3) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a: number[]) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-300 ? [a[0] / l, a[1] / l, a[2] / l] : null;
};
const asinClamp = (x: number) => Math.asin(Math.max(-1, Math.min(1, x)));

/**
 * The solid angle (signed) that segment p1p2 and segment p3p4 contribute to Gauss's linking
 * integral: the exact formula of Klenin and Langowski (Biopolymers 54, 2000), which sums four
 * arcsines of the normals to the faces of the tetrahedron p1p2p3p4.
 */
function segmentPairOmega(p1: V3, p2: V3, p3: V3, p4: V3): number {
  const r13 = sub3(p3, p1);
  const r14 = sub3(p4, p1);
  const r23 = sub3(p3, p2);
  const r24 = sub3(p4, p2);
  const n1 = unit3(cross3(r13, r14));
  const n2 = unit3(cross3(r14, r24));
  const n3 = unit3(cross3(r24, r23));
  const n4 = unit3(cross3(r23, r13));
  if (!n1 || !n2 || !n3 || !n4) return 0;
  const omega = asinClamp(dot(n1, n2)) + asinClamp(dot(n2, n3)) + asinClamp(dot(n3, n4)) + asinClamp(dot(n4, n1));
  const s = dot(cross3(sub3(p4, p3), sub3(p2, p1)), r13);
  return s > 0 ? omega : s < 0 ? -omega : 0;
}

/**
 * Gauss's linking integral of two closed polygons in ℝ³ (each closes from its last point back to its
 * first), computed exactly for polygons by summing solid angles over pairs of segments. For disjoint
 * curves the result is an integer up to rounding. Null for a polygon with fewer than 3 points or a
 * non-finite coordinate.
 */
export function linkingNumber(a: readonly V3[], b: readonly V3[]): number | null {
  if (a.length < 3 || b.length < 3) return null;
  if (![...a, ...b].every((p) => p.length >= 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]))) return null;
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    const p1 = a[i];
    const p2 = a[(i + 1) % a.length];
    for (let j = 0; j < b.length; j++) total += segmentPairOmega(p1, p2, b[j], b[(j + 1) % b.length]);
  }
  return total / (4 * Math.PI);
}

/**
 * The linking number of two closed curves in S³ (sampled as unit quaternions). S³ is first turned
 * (left multiplication, which keeps orientation) so that the point of the 600-cell farthest from both
 * curves goes to −1; then both are projected and `linkingNumber` is applied. Returns the rounded
 * value and the raw integral, or null when the curves come within `touch` of each other (the linking
 * number is undefined for curves that meet) or a curve is too short.
 */
export function linkingInS3(a: readonly Quat[], b: readonly Quat[], touch = 1e-3): { value: number; raw: number } | null {
  if (a.length < 3 || b.length < 3) return null;
  let closest = Infinity;
  for (const p of a) for (const q of b) closest = Math.min(closest, sphereAngle(p, q));
  if (!(closest > touch)) return null;
  let best: Quat | null = null;
  let bestGap = -1;
  for (const c of binaryIcosahedral()) {
    let gap = Infinity;
    for (const p of a) gap = Math.min(gap, sphereAngle(c, p));
    for (const p of b) gap = Math.min(gap, sphereAngle(c, p));
    if (gap > bestGap) {
      bestGap = gap;
      best = c;
    }
  }
  if (!best) return null;
  const g = qmul([-1, 0, 0, 0], qconj(best)); // g·best = −1
  const proj = (curve: readonly Quat[]) => curve.map((p) => project(qmul(g, p)));
  const A = proj(a);
  const B = proj(b);
  if (A.some((p) => !p) || B.some((p) => !p)) return null;
  const raw = linkingNumber(A as number[][], B as number[][]);
  if (raw === null || !Number.isFinite(raw)) return null;
  const value = Math.round(raw);
  return { value: value === 0 ? 0 : value, raw };
}
