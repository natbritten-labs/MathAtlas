/**
 * Thurston's eight geometries, the computable parts.
 *
 * 1. Triangles and circles in the three isotropic geometries (curvature +1, 0 and −1): angles from
 *    side lengths by the spherical, Euclidean and hyperbolic laws of cosines, areas by formulas that do
 *    not use the angles (l'Huilier's spherical and hyperbolic formulas, Heron's), so Gauss–Bonnet,
 *    area = |angle sum − π|, is a real check. Points are 3-vectors: unit vectors for the sphere,
 *    (x, y, 0) for the plane, and points (x, y, w) of the hyperboloid w² − x² − y² = 1 for the
 *    hyperbolic plane (the Poincaré disc is the hyperboloid seen from (0, 0, −1)).
 * 2. Torus bundles over the circle: the mapping torus of A ∈ GL(2, ℤ), its geometry (E³, Nil or Sol),
 *    its first homology ℤ ⊕ coker(A − I), eigenvalues, stretch factor and order.
 * 3. Cameras for flying inside the 3-torus, the Poincaré dodecahedral space S³/2I and the {5,3,4}
 *    honeycomb of hyperbolic space. A camera is an orthonormal frame (position, right, up, forward) in
 *    ℝ⁴ with the geometry's inner product: Euclidean for S³, Lorentzian x² + y² + z² − w² for H³ (the
 *    hyperboloid model); flat space uses (x, y, z, 1). Moving and turning are rotations, boosts or
 *    translations of the frame; `wrapIntoCell` carries the camera back into the cell around the origin
 *    (0, 0, 0, 1) by the deck transformation (3-torus, dodecahedral space) or face reflection
 *    (honeycomb) that the fragment shader also uses, so the camera and the rays agree.
 */
import { smithInvariants, formatAbelian, type AbelianGroup } from './groups';
import { binaryIcosahedral, qconj, qmul, type Quat } from './s3';

export type Model = 'spherical' | 'flat' | 'hyperbolic';
export type Vec3 = [number, number, number];

const clamp1 = (x: number) => Math.max(-1, Math.min(1, x));
const acosh = (x: number) => Math.log(x + Math.sqrt(Math.max(0, x * x - 1)));
const atanh = (x: number) => 0.5 * Math.log((1 + x) / (1 - x));

// ---------------------------------------------------------------------------------------------
// Points, distances and geodesics in the three model planes

/** The inner product of the model: Euclidean for the sphere and plane, Lorentzian (x x′ + y y′ − w w′) for the hyperboloid. */
function dot3(model: Model, a: Vec3, b: Vec3): number {
  return model === 'hyperbolic' ? a[0] * b[0] + a[1] * b[1] - a[2] * b[2] : a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The geodesic distance between two points of the model plane. */
export function distance(model: Model, p: Vec3, q: Vec3): number {
  if (model === 'flat') return Math.hypot(p[0] - q[0], p[1] - q[1]);
  if (model === 'spherical') {
    // atan2 of |p × q| and p·q is accurate for tiny and near-antipodal separations alike.
    const cx = p[1] * q[2] - p[2] * q[1];
    const cy = p[2] * q[0] - p[0] * q[2];
    const cz = p[0] * q[1] - p[1] * q[0];
    return Math.atan2(Math.hypot(cx, cy, cz), dot3(model, p, q));
  }
  return acosh(Math.max(1, -dot3(model, p, q)));
}

/** The point a fraction t of the way along the geodesic from p to q. */
export function geodesicPoint(model: Model, p: Vec3, q: Vec3, t: number): Vec3 {
  const d = distance(model, p, q);
  if (model === 'flat' || d < 1e-12) return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  const s = model === 'spherical' ? Math.sin : Math.sinh;
  const k0 = s((1 - t) * d) / s(d);
  const k1 = s(t * d) / s(d);
  return [k0 * p[0] + k1 * q[0], k0 * p[1] + k1 * q[1], k0 * p[2] + k1 * q[2]];
}

/** The point at distance r from the model's origin in the direction at angle θ. */
export function polarPoint(model: Model, r: number, theta: number): Vec3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  if (model === 'flat') return [r * c, r * s, 0];
  if (model === 'spherical') return [Math.sin(r) * c, Math.sin(r) * s, Math.cos(r)];
  return [Math.sinh(r) * c, Math.sinh(r) * s, Math.cosh(r)];
}

/** A point of the Poincaré disc (|z| < 1) as a point of the hyperboloid. */
export function fromDisc(x: number, y: number): Vec3 {
  const r2 = x * x + y * y;
  const d = 1 - r2;
  return [(2 * x) / d, (2 * y) / d, (1 + r2) / d];
}

/** A point of the hyperboloid as a point of the Poincaré disc. */
export function toDisc(p: Vec3): [number, number] {
  return [p[0] / (1 + p[2]), p[1] / (1 + p[2])];
}

// ---------------------------------------------------------------------------------------------
// Triangles

export interface TriangleMeasure {
  /** Side lengths a, b, c (a opposite the first vertex). */
  sides: [number, number, number];
  /** The angles at the three vertices, radians. */
  angles: [number, number, number];
  angleSum: number;
  /** The area, from a formula that does not use the angles. */
  area: number;
  /** angleSum − π: positive on the sphere, zero in the plane, negative in the hyperbolic plane. */
  excess: number;
}

/**
 * Measure the geodesic triangle with side lengths a, b, c in the geometry of curvature +1, 0 or −1;
 * null if no such (non-degenerate) triangle exists: a side of length 0, a side as long as the other two
 * together, or on the unit sphere a side of π or more, or a perimeter of 2π or more.
 */
export function triangleFromSides(model: Model, a: number, b: number, c: number): TriangleMeasure | null {
  const sides: [number, number, number] = [a, b, c];
  if (!sides.every((x) => Number.isFinite(x) && x > 1e-9)) return null;
  const tol = 1e-12 * (a + b + c);
  if (a >= b + c - tol || b >= a + c - tol || c >= a + b - tol) return null;
  if (model === 'spherical' && (a >= Math.PI || b >= Math.PI || c >= Math.PI || a + b + c >= 2 * Math.PI - 1e-12)) return null;

  const angle = (x: number, y: number, z: number) => {
    // The angle opposite side x.
    if (model === 'flat') return Math.acos(clamp1((y * y + z * z - x * x) / (2 * y * z)));
    if (model === 'spherical') return Math.acos(clamp1((Math.cos(x) - Math.cos(y) * Math.cos(z)) / (Math.sin(y) * Math.sin(z))));
    return Math.acos(clamp1((Math.cosh(y) * Math.cosh(z) - Math.cosh(x)) / (Math.sinh(y) * Math.sinh(z))));
  };
  const angles: [number, number, number] = [angle(a, b, c), angle(b, c, a), angle(c, a, b)];
  const angleSum = angles[0] + angles[1] + angles[2];

  const s = (a + b + c) / 2;
  let area: number;
  if (model === 'flat') {
    area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
  } else {
    // l'Huilier: tan(E/4)² = Π tan(·/2) on the sphere, Π tanh(·/2) in the hyperbolic plane (E the excess or defect).
    const f = model === 'spherical' ? Math.tan : Math.tanh;
    const prod = f(s / 2) * f((s - a) / 2) * f((s - b) / 2) * f((s - c) / 2);
    area = 4 * Math.atan(Math.sqrt(Math.max(0, prod)));
  }
  if (![...angles, area].every(Number.isFinite)) return null;
  return { sides, angles, angleSum, area, excess: angleSum - Math.PI };
}

/** Measure the triangle with these three vertices (model points); null if it is degenerate. */
export function triangleFromVertices(model: Model, p: Vec3, q: Vec3, r: Vec3): TriangleMeasure | null {
  return triangleFromSides(model, distance(model, q, r), distance(model, p, r), distance(model, p, q));
}

/** Side, angle, side: the triangle with sides b and c meeting at angle A. */
export function triangleFromSAS(model: Model, b: number, A: number, c: number): TriangleMeasure | null {
  if (!(b > 0 && c > 0 && A > 0 && A < Math.PI)) return null;
  let a: number;
  if (model === 'flat') a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A));
  else if (model === 'spherical') a = Math.acos(clamp1(Math.cos(b) * Math.cos(c) + Math.sin(b) * Math.sin(c) * Math.cos(A)));
  else a = acosh(Math.cosh(b) * Math.cosh(c) - Math.sinh(b) * Math.sinh(c) * Math.cos(A));
  return triangleFromSides(model, a, b, c);
}

/** Rotate the model plane about its origin by angle θ. */
function spin(p: Vec3, theta: number): Vec3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]];
}

/** The isometry of the model plane that carries the point g to the origin (along the geodesic between them), applied to p. */
function bringToOrigin(model: Model, g: Vec3, p: Vec3): Vec3 {
  const rho = Math.hypot(g[0], g[1]);
  if (model === 'flat') return [p[0] - g[0], p[1] - g[1], 0];
  if (rho < 1e-15) return p;
  const ux = g[0] / rho;
  const uy = g[1] / rho;
  const along = p[0] * ux + p[1] * uy;
  const across = -p[0] * uy + p[1] * ux;
  // (cos d, sin d) or (cosh d, sinh d) of the distance from g to the origin.
  const ch = g[2];
  const sh = rho;
  const newAlong = ch * along - sh * p[2];
  const newW = model === 'spherical' ? sh * along + ch * p[2] : -sh * along + ch * p[2];
  return [newAlong * ux - across * uy, newAlong * uy + across * ux, newW];
}

/**
 * Place a triangle with sides a, b, c in the model plane, roughly centred on the origin with the third
 * vertex at the top; null if no such triangle exists.
 */
export function placeTriangle(model: Model, a: number, b: number, c: number): [Vec3, Vec3, Vec3] | null {
  const m = triangleFromSides(model, a, b, c);
  if (!m) return null;
  let pts: Vec3[] = [polarPoint(model, 0, 0), polarPoint(model, c, 0), polarPoint(model, b, m.angles[0])];
  // A centre: the average of the three, pushed back onto the model.
  const sum: Vec3 = [0, 1, 2].map((i) => pts.reduce((acc, p) => acc + p[i], 0) / 3) as Vec3;
  let centre: Vec3;
  if (model === 'flat') centre = [sum[0], sum[1], 0];
  else {
    const n = Math.sqrt(Math.abs(dot3(model, sum, sum)));
    centre = [sum[0] / n, sum[1] / n, sum[2] / n];
  }
  pts = pts.map((p) => bringToOrigin(model, centre, p));
  const turn = Math.PI / 2 - Math.atan2(pts[2][1], pts[2][0]);
  pts = pts.map((p) => spin(p, turn));
  return [pts[0], pts[1], pts[2]];
}

// ---------------------------------------------------------------------------------------------
// Circles

/** The circumference of a circle of radius r: 2π sin r, 2πr, 2π sinh r. */
export function circumference(model: Model, r: number): number {
  if (model === 'flat') return 2 * Math.PI * r;
  return 2 * Math.PI * (model === 'spherical' ? Math.sin(r) : Math.sinh(r));
}

/** The area inside a circle of radius r: 2π(1 − cos r), πr², 2π(cosh r − 1). */
export function discArea(model: Model, r: number): number {
  if (model === 'flat') return Math.PI * r * r;
  return 2 * Math.PI * (model === 'spherical' ? 1 - Math.cos(r) : Math.cosh(r) - 1);
}

// ---------------------------------------------------------------------------------------------
// Torus bundles over the circle

/** A 2 × 2 matrix, rows first: [[a, b], [c, d]]. */
export type Mat2 = [[number, number], [number, number]];

export type BundleGeometry = 'E3' | 'Nil' | 'Sol';

export type BundleAnalysis =
  | {
      valid: true;
      det: number;
      trace: number;
      orientable: boolean;
      /** periodic: some power is the identity; parabolic: |trace| = 2 but not ±I; Anosov: real eigenvalues off the unit circle. */
      kind: 'periodic' | 'parabolic' | 'anosov';
      geometry: BundleGeometry;
      /** The order of A when finite. */
      order: number | null;
      /** The two eigenvalues. */
      eigenvalues: [{ re: number; im: number }, { re: number; im: number }];
      /** The larger |eigenvalue| when it exceeds 1 (how much the map stretches lengths each time round). */
      stretch: number | null;
      /** H₁ of the mapping torus, ℤ ⊕ coker(A − I). */
      h1: AbelianGroup;
      h1Text: string;
    }
  | { valid: false; reason: string };

const isI = (A: Mat2, s: number) => A[0][0] === s && A[1][1] === s && A[0][1] === 0 && A[1][0] === 0;

function mul2(A: Mat2, B: Mat2): Mat2 {
  return [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ];
}

/** The smallest n ≤ max with Aⁿ = I, or null. */
export function matrixOrder(A: Mat2, max = 12): number | null {
  let P: Mat2 = A;
  for (let n = 1; n <= max; n++) {
    if (isI(P, 1)) return n;
    P = mul2(P, A);
    if (!P.flat().every((x) => Number.isSafeInteger(x))) return null;
  }
  return null;
}

/**
 * The mapping torus of A: the torus × [0, 1] with (v, 1) glued to (Av, 0). A must have integer entries
 * and determinant ±1 to be a homeomorphism of the torus ℝ²/ℤ².
 */
export function analyseBundle(A: Mat2, maxEntry = 1000): BundleAnalysis {
  const entries = A.flat();
  if (!entries.every((x) => Number.isInteger(x))) return { valid: false, reason: 'Every entry must be a whole number, so that A maps the grid of whole-number points to itself.' };
  if (!entries.every((x) => Math.abs(x) <= maxEntry)) return { valid: false, reason: `Keep the entries between −${maxEntry} and ${maxEntry}.` };
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const trace = A[0][0] + A[1][1];
  if (det === 0)
    return { valid: false, reason: 'det A = 0: A squashes the plane onto a line, so it crushes the torus onto a circle (or a point) instead of mapping it onto itself.' };
  if (Math.abs(det) !== 1)
    return {
      valid: false,
      reason: `det A = ${fmtInt(det)}: A has no inverse with whole-number entries, so it wraps the torus ${Math.abs(det)} times round itself instead of matching it up point for point.`,
    };

  const orientable = det === 1;
  const disc = trace * trace - 4 * det;
  const eigenvalues: [{ re: number; im: number }, { re: number; im: number }] =
    disc >= 0
      ? [
          { re: (trace + Math.sqrt(disc)) / 2, im: 0 },
          { re: (trace - Math.sqrt(disc)) / 2, im: 0 },
        ]
      : [
          { re: trace / 2, im: Math.sqrt(-disc) / 2 },
          { re: trace / 2, im: -Math.sqrt(-disc) / 2 },
        ];

  let kind: 'periodic' | 'parabolic' | 'anosov';
  if (orientable) {
    if (Math.abs(trace) < 2 || isI(A, 1) || isI(A, -1)) kind = 'periodic';
    else if (Math.abs(trace) === 2) kind = 'parabolic';
    else kind = 'anosov';
  } else kind = trace === 0 ? 'periodic' : 'anosov';
  const geometry: BundleGeometry = kind === 'periodic' ? 'E3' : kind === 'parabolic' ? 'Nil' : 'Sol';
  const order = kind === 'periodic' ? matrixOrder(A) : null;
  const top = Math.max(Math.hypot(eigenvalues[0].re, eigenvalues[0].im), Math.hypot(eigenvalues[1].re, eigenvalues[1].im));
  const stretch = kind === 'anosov' ? top : null;

  const inv = smithInvariants([
    [A[0][0] - 1, A[0][1]],
    [A[1][0], A[1][1] - 1],
  ]);
  const h1: AbelianGroup = { rank: 1 + (2 - inv.length), torsion: inv.filter((d) => d > 1) };
  return { valid: true, det, trace, orientable, kind, geometry, order, eigenvalues, stretch, h1, h1Text: formatAbelian(h1) };
}

const fmtInt = (n: number) => (n < 0 ? `−${-n}` : String(n));

/** The map v ↦ Av on an n × n grid of points of the torus (whole-number coordinates mod n). */
export function torusGridMap(A: Mat2, i: number, j: number, n: number): [number, number] {
  const m = (x: number) => ((x % n) + n) % n;
  return [m(A[0][0] * i + A[0][1] * j), m(A[1][0] * i + A[1][1] * j)];
}

// ---------------------------------------------------------------------------------------------
// Flying inside three 3-manifolds

/** A point or tangent vector in ℝ⁴, as (x, y, z, w); the cell centre is (0, 0, 0, 1). */
export type Vec4 = [number, number, number, number];

/** A camera: position p and the orthonormal right, up and forward directions at p. */
export interface Frame {
  p: Vec4;
  r: Vec4;
  u: Vec4;
  f: Vec4;
}

/** The inner product: Euclidean on ℝ⁴ for S³ (and flat space, on tangent vectors), Lorentzian for H³. */
export function dot4(model: Model, a: Vec4, b: Vec4): number {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (model === 'hyperbolic') return s - a[3] * b[3];
  if (model === 'spherical') return s + a[3] * b[3];
  return s;
}

const comb = (a: number, x: Vec4, b: number, y: Vec4): Vec4 => [a * x[0] + b * y[0], a * x[1] + b * y[1], a * x[2] + b * y[2], a * x[3] + b * y[3]];

/** The camera at the centre of the cell, looking along +z with +y up. */
export function startFrame(): Frame {
  return { p: [0, 0, 0, 1], r: [1, 0, 0, 0], u: [0, 1, 0, 0], f: [0, 0, 1, 0] };
}

/**
 * Move the camera a distance d along its forward geodesic: a translation (flat), a rotation in the plane
 * of p and f (S³), or a Lorentz boost in that plane (H³).
 */
export function moveForward(model: Model, F: Frame, d: number): Frame {
  if (model === 'flat') return { ...F, p: comb(1, F.p, d, F.f) };
  if (model === 'spherical') {
    const c = Math.cos(d);
    const s = Math.sin(d);
    return { ...F, p: comb(c, F.p, s, F.f), f: comb(-s, F.p, c, F.f) };
  }
  const c = Math.cosh(d);
  const s = Math.sinh(d);
  return { ...F, p: comb(c, F.p, s, F.f), f: comb(s, F.p, c, F.f) };
}

/** Turn the camera: yaw to the right about its up direction, then pitch up about its right direction. */
export function turn(F: Frame, yaw: number, pitch: number): Frame {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const f1 = comb(cy, F.f, sy, F.r);
  const r1 = comb(cy, F.r, -sy, F.f);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return { p: F.p, r: r1, u: comb(cp, F.u, -sp, f1), f: comb(cp, f1, sp, F.u) };
}

/** Gram–Schmidt in the geometry's inner product, to wash out rounding drift after many moves. */
export function renormalise(model: Model, F: Frame): Frame {
  let p = F.p;
  if (model === 'flat') p = [p[0], p[1], p[2], 1];
  else {
    const n = Math.sqrt(Math.abs(dot4(model, p, p)));
    p = comb(1 / n, p, 0, p);
  }
  // ⟨p, p⟩ is +1 on S³ and −1 on H³; the tangent projection is v − (⟨v, p⟩ / ⟨p, p⟩) p.
  const pp = model === 'hyperbolic' ? -1 : 1;
  const tangent = (v: Vec4): Vec4 => (model === 'flat' ? [v[0], v[1], v[2], 0] : comb(1, v, -dot4(model, v, p) / pp, p));
  const unit = (v: Vec4): Vec4 => comb(1 / Math.sqrt(Math.max(1e-300, dot4(model, v, v))), v, 0, v);
  const f = unit(tangent(F.f));
  let u = tangent(F.u);
  u = unit(comb(1, u, -dot4(model, u, f), f));
  let r = tangent(F.r);
  r = comb(1, r, -dot4(model, r, f), f);
  r = unit(comb(1, r, -dot4(model, r, u), u));
  return { p, r, u, f };
}

/** The largest deviation of the frame from orthonormality (and of p from the model), for tests. */
export function frameError(model: Model, F: Frame): number {
  const vs = [F.r, F.u, F.f];
  let err = model === 'flat' ? Math.abs(F.p[3] - 1) : Math.abs(dot4(model, F.p, F.p) - (model === 'hyperbolic' ? -1 : 1));
  for (let i = 0; i < 3; i++) {
    if (model !== 'flat') err = Math.max(err, Math.abs(dot4(model, vs[i], F.p)));
    for (let j = 0; j < 3; j++) err = Math.max(err, Math.abs(dot4(model, vs[i], vs[j]) - (i === j ? 1 : 0)));
  }
  return err;
}

/** The geodesic distance between two points of the 3-dimensional space (flat: ignoring the 3-torus wrapping). */
export function distance4(model: Model, a: Vec4, b: Vec4): number {
  if (model === 'flat') return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (model === 'spherical') return Math.acos(clamp1(dot4(model, a, b)));
  return acosh(Math.max(1, -dot4(model, a, b)));
}

const toQ = (v: Vec4): Quat => [v[3], v[0], v[1], v[2]];
const fromQ = (q: Quat): Vec4 => [q[1], q[2], q[3], q[0]];

/** The 12 elements of the binary icosahedral group nearest 1 (real part cos 36°): the face pairings of the dodecahedral space. */
export function dodecahedralNeighbours(): Vec4[] {
  const c = Math.cos(Math.PI / 5);
  return binaryIcosahedral()
    .filter((q) => Math.abs(q[0] - c) < 1e-9)
    .map(fromQ);
}

/** Unit vectors to the 12 face centres of a regular dodecahedron (the vertices of an icosahedron). */
function icosahedronDirections(): [number, number, number][] {
  const phi = (1 + Math.sqrt(5)) / 2;
  const n = Math.hypot(1, phi);
  const out: [number, number, number][] = [];
  for (const s of [1, -1])
    for (const t of [1, -1]) {
      out.push([0, s / n, (t * phi) / n]);
      out.push([s / n, (t * phi) / n, 0]);
      out.push([(t * phi) / n, 0, s / n]);
    }
  return out;
}

/**
 * The distance from the centre of a right-angled regular dodecahedron in H³ to each face: adjacent face
 * normals (cosh a · u, sinh a) are Lorentz-orthogonal when cosh²a (u·u′) = sinh²a, and u·u′ = 1/√5.
 */
export const HYPERBOLIC_INRADIUS = atanh(Math.pow(5, -0.25));

/** The distance from the centre of a cell of the 120-cell to each face: half the 36° between neighbouring centres. */
const SPHERICAL_INRADIUS = Math.PI / 10;

/** Half the side of the cube room of the flat 3-torus. */
const FLAT_INRADIUS = 1;

export const INRADIUS: Record<Model, number> = { flat: FLAT_INRADIUS, spherical: SPHERICAL_INRADIUS, hyperbolic: HYPERBOLIC_INRADIUS };

/**
 * The inward unit normals of the cell's faces (a point p is inside when ⟨p, n⟩ ≥ 0 for every n, and
 * ⟨p, n⟩ is the sine, or hyperbolic sine, of its distance from that face). Flat: the six unit
 * directions ±x, ±y, ±z of the cube's faces x = ±1, y = ±1, z = ±1.
 */
export function cellFaces(model: Model): Vec4[] {
  if (model === 'flat') {
    const out: Vec4[] = [];
    for (let i = 0; i < 3; i++)
      for (const s of [1, -1]) {
        const v: Vec4 = [0, 0, 0, 0];
        v[i] = s;
        out.push(v);
      }
    return out;
  }
  if (model === 'spherical') {
    // The bisector of 1 and g: n = (1 − g)/|1 − g|.
    return dodecahedralNeighbours().map((g) => {
      const v: Vec4 = [-g[0], -g[1], -g[2], 1 - g[3]];
      const n = Math.hypot(...v);
      return v.map((x) => x / n) as Vec4;
    });
  }
  const a = HYPERBOLIC_INRADIUS;
  return icosahedronDirections().map((u) => [-Math.cosh(a) * u[0], -Math.cosh(a) * u[1], -Math.cosh(a) * u[2], -Math.sinh(a)] as Vec4);
}

/** How far inside the cell p is: the smallest ⟨p, n⟩ over the faces (negative when it has left). */
export function insideness(model: Model, p: Vec4): number {
  if (model === 'flat') return FLAT_INRADIUS - Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]));
  return Math.min(...cellFaces(model).map((n) => dot4(model, p, n)));
}

/**
 * Carry the camera back into the cell around the origin: in the 3-torus by a translation through a
 * whole number of room widths, in the dodecahedral space by left multiplication by the inverse of the
 * nearest element g of the binary icosahedral group, in the honeycomb by reflection in the face it
 * has crossed. Returns the moved frame and how many walls it was carried through.
 */
export function wrapIntoCell(model: Model, F: Frame): { frame: Frame; crossed: number } {
  let frame = F;
  let crossed = 0;
  if (model === 'flat') {
    const p = frame.p.slice() as Vec4;
    for (let i = 0; i < 3; i++) {
      const k = Math.round(p[i] / (2 * FLAT_INRADIUS));
      if (k !== 0) {
        p[i] -= 2 * FLAT_INRADIUS * k;
        crossed += Math.abs(k);
      }
    }
    return { frame: { ...frame, p }, crossed };
  }
  const faces = cellFaces(model);
  const neighbours = model === 'spherical' ? dodecahedralNeighbours() : [];
  for (let guard = 0; guard < 32; guard++) {
    let worst = -1e-12;
    let k = -1;
    faces.forEach((n, i) => {
      const s = dot4(model, frame.p, n);
      if (s < worst) {
        worst = s;
        k = i;
      }
    });
    if (k < 0) break;
    crossed++;
    if (model === 'spherical') {
      const g = qconj(toQ(neighbours[k]));
      const move = (v: Vec4) => fromQ(qmul(g, toQ(v)));
      frame = { p: move(frame.p), r: move(frame.r), u: move(frame.u), f: move(frame.f) };
    } else {
      const n = faces[k];
      const reflect = (v: Vec4) => comb(1, v, -2 * dot4(model, v, n), n);
      frame = { p: reflect(frame.p), r: reflect(frame.r), u: reflect(frame.u), f: reflect(frame.f) };
    }
    frame = renormalise(model, frame);
  }
  return { frame, crossed };
}

/**
 * The triangle joining the centre of the camera's cell to the centres of two neighbouring cells across
 * adjacent faces: sides twice the inradius, meeting at the angle between the two face directions
 * (90° in the cube, arccos(1/√5) ≈ 63.43° in the dodecahedra).
 */
export function cellTriangle(model: Model): TriangleMeasure | null {
  const side = 2 * INRADIUS[model];
  const angle = model === 'flat' ? Math.PI / 2 : Math.acos(1 / Math.sqrt(5));
  return triangleFromSAS(model, side, angle, side);
}
