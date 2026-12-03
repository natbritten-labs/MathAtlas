/**
 * Closed ribbons in space: writhe, twist and linking number, and the
 * Călugăreanu–White–Fuller relation Lk = Tw + Wr that ties them together.
 *
 * Curves are closed polygons given as flat arrays [x0, y0, z0, x1, …]; the
 * last vertex joins back to the first.
 */

const FOUR_PI = 4 * Math.PI;

function asinClamped(x: number) {
  return Math.asin(Math.max(-1, Math.min(1, x)));
}

/**
 * Signed solid angle Ω subtended between segments p1→p2 and p3→p4, from the
 * exact formula of Klenin & Langowski (Biopolymers 54, 2000). Summing Ω/4π
 * over pairs of segments evaluates the Gauss double integral for polygons.
 */
function solidAngle(
  p: ArrayLike<number>,
  i1: number,
  i2: number,
  q: ArrayLike<number>,
  i3: number,
  i4: number,
): number {
  const r13x = q[3 * i3] - p[3 * i1];
  const r13y = q[3 * i3 + 1] - p[3 * i1 + 1];
  const r13z = q[3 * i3 + 2] - p[3 * i1 + 2];
  const r14x = q[3 * i4] - p[3 * i1];
  const r14y = q[3 * i4 + 1] - p[3 * i1 + 1];
  const r14z = q[3 * i4 + 2] - p[3 * i1 + 2];
  const r23x = q[3 * i3] - p[3 * i2];
  const r23y = q[3 * i3 + 1] - p[3 * i2 + 1];
  const r23z = q[3 * i3 + 2] - p[3 * i2 + 2];
  const r24x = q[3 * i4] - p[3 * i2];
  const r24y = q[3 * i4 + 1] - p[3 * i2 + 1];
  const r24z = q[3 * i4 + 2] - p[3 * i2 + 2];

  // n1 = r13 × r14, n2 = r14 × r24, n3 = r24 × r23, n4 = r23 × r13 (normalised)
  let n1x = r13y * r14z - r13z * r14y;
  let n1y = r13z * r14x - r13x * r14z;
  let n1z = r13x * r14y - r13y * r14x;
  let n2x = r14y * r24z - r14z * r24y;
  let n2y = r14z * r24x - r14x * r24z;
  let n2z = r14x * r24y - r14y * r24x;
  let n3x = r24y * r23z - r24z * r23y;
  let n3y = r24z * r23x - r24x * r23z;
  let n3z = r24x * r23y - r24y * r23x;
  let n4x = r23y * r13z - r23z * r13y;
  let n4y = r23z * r13x - r23x * r13z;
  let n4z = r23x * r13y - r23y * r13x;
  const l1 = Math.hypot(n1x, n1y, n1z);
  const l2 = Math.hypot(n2x, n2y, n2z);
  const l3 = Math.hypot(n3x, n3y, n3z);
  const l4 = Math.hypot(n4x, n4y, n4z);
  if (l1 < 1e-12 || l2 < 1e-12 || l3 < 1e-12 || l4 < 1e-12) return 0;
  n1x /= l1; n1y /= l1; n1z /= l1;
  n2x /= l2; n2y /= l2; n2z /= l2;
  n3x /= l3; n3y /= l3; n3z /= l3;
  n4x /= l4; n4y /= l4; n4z /= l4;
  const omega =
    asinClamped(n1x * n2x + n1y * n2y + n1z * n2z) +
    asinClamped(n2x * n3x + n2y * n3y + n2z * n3z) +
    asinClamped(n3x * n4x + n3y * n4y + n3z * n4z) +
    asinClamped(n4x * n1x + n4y * n1y + n4z * n1z);

  // Sign: (r34 × r12) · r13
  const r12x = p[3 * i2] - p[3 * i1];
  const r12y = p[3 * i2 + 1] - p[3 * i1 + 1];
  const r12z = p[3 * i2 + 2] - p[3 * i1 + 2];
  const r34x = q[3 * i4] - q[3 * i3];
  const r34y = q[3 * i4 + 1] - q[3 * i3 + 1];
  const r34z = q[3 * i4 + 2] - q[3 * i3 + 2];
  const cx = r34y * r12z - r34z * r12y;
  const cy = r34z * r12x - r34x * r12z;
  const cz = r34x * r12y - r34y * r12x;
  const s = cx * r13x + cy * r13y + cz * r13z;
  return s > 0 ? omega : s < 0 ? -omega : 0;
}

/** Writhe of a closed polygon: the Gauss double integral of the curve with itself. */
export function writhe(points: ArrayLike<number>, count = points.length / 3): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    const i2 = (i + 1) % count;
    for (let j = i + 2; j < count; j++) {
      if (i === 0 && j === count - 1) continue; // adjacent through the wrap
      total += solidAngle(points, i, i2, points, j, (j + 1) % count);
    }
  }
  return (2 * total) / FOUR_PI;
}

/** Linking number of two disjoint closed polygons (Gauss linking integral). */
export function linkingNumber(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  countA = a.length / 3,
  countB = b.length / 3,
): number {
  let total = 0;
  for (let i = 0; i < countA; i++) {
    const i2 = (i + 1) % countA;
    for (let j = 0; j < countB; j++) {
      total += solidAngle(a, i, i2, b, j, (j + 1) % countB);
    }
  }
  return total / FOUR_PI;
}

// ---------------------------------------------------------------------------
// Frames and twist
// ---------------------------------------------------------------------------

/** Unit tangents at the vertices of a closed polygon (central differences). */
function vertexTangents(points: ArrayLike<number>, count = points.length / 3): Float64Array {
  const T = new Float64Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i - 1 + count) % count;
    const b = (i + 1) % count;
    const x = points[3 * b] - points[3 * a];
    const y = points[3 * b + 1] - points[3 * a + 1];
    const z = points[3 * b + 2] - points[3 * a + 2];
    const l = Math.hypot(x, y, z) || 1;
    T[3 * i] = x / l;
    T[3 * i + 1] = y / l;
    T[3 * i + 2] = z / l;
  }
  return T;
}

/** Rotates v (in place) by the smallest rotation taking unit vector a to unit vector b. */
function transport(v: number[], a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2];
  const bx = b[bi], by = b[bi + 1], bz = b[bi + 2];
  const kx = ay * bz - az * by;
  const ky = az * bx - ax * bz;
  const kz = ax * by - ay * bx;
  const c = ax * bx + ay * by + az * bz;
  // Rodrigues with axis k/|k|, angle θ: sinθ = |k|, cosθ = c.
  if (c < -0.999999) return; // antiparallel tangents: no well-defined transport
  const f = 1 / (1 + c);
  const [vx, vy, vz] = v;
  const kv = kx * vx + ky * vy + kz * vz;
  const cxv = ky * vz - kz * vy;
  const cyv = kz * vx - kx * vz;
  const czv = kx * vy - ky * vx;
  v[0] = vx * c + cxv + kx * kv * f;
  v[1] = vy * c + cyv + ky * kv * f;
  v[2] = vz * c + czv + kz * kv * f;
}

function normalizePerp(v: number[], t: ArrayLike<number>, ti: number) {
  const d = v[0] * t[ti] + v[1] * t[ti + 1] + v[2] * t[ti + 2];
  v[0] -= d * t[ti];
  v[1] -= d * t[ti + 1];
  v[2] -= d * t[ti + 2];
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  v[0] /= l;
  v[1] /= l;
  v[2] /= l;
}

/** Signed angle from u to w about the unit axis t. */
function angleAbout(u: ArrayLike<number>, w: ArrayLike<number>, t: ArrayLike<number>, ti = 0): number {
  const cx = u[1] * w[2] - u[2] * w[1];
  const cy = u[2] * w[0] - u[0] * w[2];
  const cz = u[0] * w[1] - u[1] * w[0];
  const sin = cx * t[ti] + cy * t[ti + 1] + cz * t[ti + 2];
  const cos = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  return Math.atan2(sin, cos);
}

/**
 * Twist of a closed ribbon: the total rotation of the ribbon vector U about
 * the tangent, measured against parallel transport, divided by 2π.
 * `normals` holds one unit vector per vertex, perpendicular to the tangent.
 */
export function twist(points: ArrayLike<number>, normals: ArrayLike<number>, count = points.length / 3): number {
  const T = vertexTangents(points, count);
  let total = 0;
  const u = [0, 0, 0];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    u[0] = normals[3 * i];
    u[1] = normals[3 * i + 1];
    u[2] = normals[3 * i + 2];
    transport(u, T, 3 * i, T, 3 * j);
    total += angleAbout(u, [normals[3 * j], normals[3 * j + 1], normals[3 * j + 2]], T, 3 * j);
  }
  return total / (2 * Math.PI);
}

export interface RibbonFrame {
  /** Unit ribbon vector at each vertex, perpendicular to the tangent. */
  normals: Float64Array;
  /** Unit tangents at each vertex. */
  tangents: Float64Array;
  /** Twist of the ribbon, measured from the frame. */
  tw: number;
  /** Writhe of the centreline. */
  wr: number;
}

/**
 * The ribbon along a closed centreline with linking number `lk`, twisting at
 * a uniform rate (the equilibrium of an elastic rod with isotropic cross-
 * section). The frame is a parallel-transport frame rotated by an angle that
 * grows linearly along the curve; the total rotation is fixed by requiring
 * the ribbon to close up with the right linking number.
 *
 * `extraAngle(i)` adds a local rotation (used to animate enzymes), and
 * `phase` rotates the whole ribbon.
 */
export function ribbonFrame(
  points: ArrayLike<number>,
  lk: number,
  options: {
    wr?: number;
    phase?: number;
    count?: number;
    extraAngle?: (i: number) => number;
    /** Use exactly this much twist instead of closing up (a nicked circle). */
    fixedTwist?: number;
  } = {},
): RibbonFrame {
  const count = options.count ?? points.length / 3;
  const T = vertexTangents(points, count);
  // Bishop (parallel-transport) frame.
  const N = new Float64Array(count * 3);
  const v = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  normalizePerp(v, T, 0);
  N.set(v, 0);
  for (let i = 1; i < count; i++) {
    transport(v, T, 3 * (i - 1), T, 3 * i);
    normalizePerp(v, T, 3 * i);
    N.set(v, 3 * i);
  }
  // Holonomy: carry the last normal back to the start and compare.
  transport(v, T, 3 * (count - 1), T, 0);
  normalizePerp(v, T, 0);
  const holonomy = angleAbout([N[0], N[1], N[2]], v, T, 0);

  const wr = options.wr ?? writhe(points, count);
  // Closing up requires a total rotation Φ = 2πm − holonomy, giving Tw = m − holonomy/2π.
  const m = Math.round(lk - wr + holonomy / (2 * Math.PI));
  const phi = options.fixedTwist !== undefined ? 2 * Math.PI * options.fixedTwist : 2 * Math.PI * m - holonomy;
  const phase = options.phase ?? 0;

  const normals = new Float64Array(count * 3);
  for (let i = 0; i < count; i++) {
    const ang = phase + (phi * i) / count + (options.extraAngle ? options.extraAngle(i) : 0);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const tx = T[3 * i], ty = T[3 * i + 1], tz = T[3 * i + 2];
    const nx = N[3 * i], ny = N[3 * i + 1], nz = N[3 * i + 2];
    // B = T × N
    const bx = ty * nz - tz * ny;
    const by = tz * nx - tx * nz;
    const bz = tx * ny - ty * nx;
    normals[3 * i] = c * nx + s * bx;
    normals[3 * i + 1] = c * ny + s * by;
    normals[3 * i + 2] = c * nz + s * bz;
  }
  return { normals, tangents: T, tw: twist(points, normals, count), wr };
}

/**
 * Resamples a closed polygon with a uniform Catmull–Rom spline, `factor`
 * points per original segment.
 */
export function resampleClosed(points: ArrayLike<number>, count: number, factor: number): Float64Array {
  const out = new Float64Array(count * factor * 3);
  for (let i = 0; i < count; i++) {
    const i0 = (i - 1 + count) % count;
    const i2 = (i + 1) % count;
    const i3 = (i + 2) % count;
    for (let k = 0; k < factor; k++) {
      const t = k / factor;
      const t2 = t * t;
      const t3 = t2 * t;
      const w0 = -0.5 * t3 + t2 - 0.5 * t;
      const w1 = 1.5 * t3 - 2.5 * t2 + 1;
      const w2 = -1.5 * t3 + 2 * t2 + 0.5 * t;
      const w3 = 0.5 * t3 - 0.5 * t2;
      for (let c = 0; c < 3; c++) {
        out[3 * (i * factor + k) + c] =
          w0 * points[3 * i0 + c] + w1 * points[3 * i + c] + w2 * points[3 * i2 + c] + w3 * points[3 * i3 + c];
      }
    }
  }
  return out;
}
