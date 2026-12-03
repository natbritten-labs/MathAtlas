/**
 * Ideal tetrahedra and the hyperbolic structure on the figure-eight knot complement, computed.
 *
 * An ideal tetrahedron in hyperbolic 3-space has its four corners on the sphere at infinity. Put three
 * of them at 0, 1 and ∞ in the upper half-space model and the fourth at a complex number z with
 * Im z > 0: z is the tetrahedron's shape. Its dihedral angles are arg z, arg 1/(1 − z) and
 * arg (1 − 1/z) (each appears on two opposite edges, and they add up to π), and its volume is the
 * Bloch–Wigner dilogarithm D(z), which equals Λ(α) + Λ(β) + Λ(γ) with Λ the Lobachevsky function.
 *
 * The figure-eight knot complement is two ideal tetrahedra, shapes z and w, glued face to face
 * (Thurston, "The Geometry and Topology of Three-Manifolds", Princeton lecture notes 1978–1980,
 * chapter 4). The gluing has two edge classes, each surrounded by six tetrahedron edges; the two edge
 * equations are equivalent (their product holds automatically), leaving one:
 *
 *     z(1 − z) · w(1 − w) = 1,      in log form   log z + log(1 − z) + log w + log(1 − w) = 0.
 *
 * Looking down the cusp, the cusp torus is tiled by triangles (the corners of the tetrahedra), and
 * going once round the meridian m or the longitude l multiplies by the derivatives of the holonomy
 *
 *     H(m) = w(1 − z),       H(l) = z²(1 − z)²,
 *
 * whose logs are taken as sums of principal logs of the shape parameters (continuous on the region
 * where both shapes have positive imaginary part, and 0 at the complete structure). The complete
 * structure has log H(m) = log H(l) = 0; it is z = w = e^{iπ/3}, two regular ideal tetrahedra, volume
 * 2·1.01494… = 2.02988… Dehn filling along the slope p/q (p meridians plus q longitudes bound a disc)
 * replaces the cusp condition by p·log H(m) + q·log H(l) = 2πi. A solution with both imaginary parts
 * positive is a hyperbolic structure on the filled manifold, of volume D(z) + D(w) (Thurston's
 * hyperbolic Dehn surgery theorem says this happens for all but finitely many slopes; for the
 * figure-eight knot the exceptions are ∞ = 1/0, 0/1, ±1, ±2, ±3 and ±4).
 *
 * Complex numbers are pairs [re, im].
 */
import { abelianise, formatAbelian, type Presentation } from './groups';

export type Complex = [number, number];

const cadd = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
export const csub = (a: Complex, b: Complex): Complex => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export function cdiv(a: Complex, b: Complex): Complex {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}
const cscale = (a: Complex, s: number): Complex => [a[0] * s, a[1] * s];
export const cabs = (a: Complex): number => Math.hypot(a[0], a[1]);
const carg = (a: Complex): number => Math.atan2(a[1], a[0]);
/** The principal logarithm (imaginary part in (−π, π]). */
const clog = (a: Complex): Complex => [Math.log(cabs(a)), carg(a)];
const ONE: Complex = [1, 0];
const oneMinus = (z: Complex): Complex => [1 - z[0], -z[1]];
const finiteC = (z: Complex) => Number.isFinite(z[0]) && Number.isFinite(z[1]);

/** e^{iπ/3}, the shape of the regular ideal tetrahedron. */
export const REGULAR: Complex = [0.5, Math.sqrt(3) / 2];

// ---------------------------------------------------------------------------------------------
// Volumes
// ---------------------------------------------------------------------------------------------

// |B_2k| / (2k (2k + 1) (2k)!) for the Clausen series below.
const CLAUSEN_COEFFS: number[] = (() => {
  // Bernoulli numbers B_2, B_4, … B_40 (absolute values).
  const B = [
    1 / 6, 1 / 30, 1 / 42, 1 / 30, 5 / 66, 691 / 2730, 7 / 6, 3617 / 510, 43867 / 798, 174611 / 330, 854513 / 138, 236364091 / 2730, 8553103 / 6,
    23749461029 / 870, 8615841276005 / 14322, 7709321041217 / 510, 2577687858367 / 6, 26315271553053477373 / 1919190, 2929993913841559 / 6,
    261082718496449122051 / 13530,
  ];
  const out: number[] = [];
  let fact = 1; // (2k)!
  for (let k = 1; k <= B.length; k++) {
    fact *= (2 * k - 1) * (2 * k);
    out.push(B[k - 1] / (2 * k * (2 * k + 1) * fact));
  }
  return out;
})();

/**
 * The Clausen function Cl₂(θ) = −∫₀^θ log|2 sin(t/2)| dt, by its Bernoulli series
 * θ − θ log|θ| + Σ |B₂ₖ| θ^{2k+1} / (2k (2k + 1) (2k)!), after reducing θ to (−π, π]; the series
 * converges like (θ/2π)^{2k}, so 20 terms give full double precision.
 */
function clausen(theta: number): number {
  if (!Number.isFinite(theta)) return NaN;
  let t = theta % (2 * Math.PI);
  if (t > Math.PI) t -= 2 * Math.PI;
  if (t <= -Math.PI) t += 2 * Math.PI;
  if (t === 0) return 0;
  const t2 = t * t;
  let power = t * t2;
  let sum = t - t * Math.log(Math.abs(t));
  for (const c of CLAUSEN_COEFFS) {
    sum += c * power;
    power *= t2;
  }
  return sum;
}

/** The Lobachevsky function Λ(θ) = −∫₀^θ log|2 sin t| dt = Cl₂(2θ)/2: odd, period π, zero at multiples of π/2. */
export function lobachevsky(theta: number): number {
  return clausen(2 * theta) / 2;
}

/** The dihedral angles of the ideal tetrahedron of shape z: arg z, arg 1/(1 − z), arg (1 − 1/z). */
export function dihedralAngles(z: Complex): [number, number, number] {
  return [carg(z), -carg(oneMinus(z)), carg(oneMinus(cdiv(ONE, z)))];
}

/**
 * The Bloch–Wigner dilogarithm D(z) = Im Li₂(z) + arg(1 − z) log|z|, computed as the sum of
 * Lobachevsky functions of the three (signed) dihedral angles. For Im z > 0 it is the volume of the
 * ideal tetrahedron of shape z; D(z̄) = −D(z), and D vanishes on the real line. NaN for z = 0, 1 or a
 * non-finite input.
 */
export function blochWigner(z: Complex): number {
  if (!finiteC(z) || (z[0] === 0 && z[1] === 0) || (z[0] === 1 && z[1] === 0)) return NaN;
  if (z[1] === 0) return 0;
  return dihedralAngles(z).reduce((s, a) => s + lobachevsky(a), 0);
}

// ---------------------------------------------------------------------------------------------
// The figure-eight knot complement
// ---------------------------------------------------------------------------------------------

/** log z + log(1 − z) + log w + log(1 − w): zero exactly when the gluing closes up around the edges. */
export function edgeResidual(z: Complex, w: Complex): Complex {
  return cadd(cadd(clog(z), clog(oneMinus(z))), cadd(clog(w), clog(oneMinus(w))));
}

/** log H(m) = log w + log(1 − z) and log H(l) = 2(log z + log(1 − z)); both 0 at the complete structure. */
export function cuspLogs(z: Complex, w: Complex): { meridian: Complex; longitude: Complex } {
  return {
    meridian: cadd(clog(w), clog(oneMinus(z))),
    longitude: cscale(cadd(clog(z), clog(oneMinus(z))), 2),
  };
}

/** A Dehn filling slope: p meridians plus q longitudes bound a disc. `null` means the complete (unfilled) structure. */
export type Slope = { p: number; q: number } | null;

/** The two equations: the edge equation, and the cusp condition (completeness, or the filling equation). */
function equations(z: Complex, w: Complex, slope: Slope): [Complex, Complex] {
  const e = edgeResidual(z, w);
  const { meridian, longitude } = cuspLogs(z, w);
  if (!slope) return [e, meridian];
  return [e, csub(cadd(cscale(meridian, slope.p), cscale(longitude, slope.q)), [0, 2 * Math.PI])];
}

/** The size of the equations' failure, √(|E|² + |C|²). */
export function residualNorm(z: Complex, w: Complex, slope: Slope): number {
  const [a, b] = equations(z, w, slope);
  const r = Math.hypot(cabs(a), cabs(b));
  return Number.isFinite(r) ? r : Infinity;
}

/** One Newton step in ℂ² for the equations; null when the Jacobian is singular or a shape hits 0 or 1. */
export function newtonStep(z: Complex, w: Complex, slope: Slope): { z: Complex; w: Complex } | null {
  if (cabs(z) < 1e-12 || cabs(w) < 1e-12 || cabs(oneMinus(z)) < 1e-12 || cabs(oneMinus(w)) < 1e-12) return null;
  const [f1, f2] = equations(z, w, slope);
  const dz = csub(cdiv(ONE, z), cdiv(ONE, oneMinus(z))); // d/dz [log z + log(1 − z)]
  const dw = csub(cdiv(ONE, w), cdiv(ONE, oneMinus(w)));
  const mz = cscale(cdiv(ONE, oneMinus(z)), -1); // d/dz log(1 − z)
  const mw = cdiv(ONE, w); // d/dw log w
  // Row 1: [dz, dw]. Row 2: [p·mz + 2q·dz, p·mw] (complete: [mz, mw]).
  const p = slope ? slope.p : 1;
  const q = slope ? slope.q : 0;
  const a = dz;
  const b = dw;
  const c = cadd(cscale(mz, p), cscale(dz, 2 * q));
  const d = cscale(mw, p);
  const det = csub(cmul(a, d), cmul(b, c));
  if (!finiteC(det) || cabs(det) < 1e-14) return null;
  // Solve [a b; c d] [δz; δw] = [f1; f2].
  const deltaZ = cdiv(csub(cmul(d, f1), cmul(b, f2)), det);
  const deltaW = cdiv(csub(cmul(a, f2), cmul(c, f1)), det);
  const nz = csub(z, deltaZ);
  const nw = csub(w, deltaW);
  if (!finiteC(nz) || !finiteC(nw)) return null;
  return { z: nz, w: nw };
}

type SolveStatus = 'geometric' | 'non-geometric' | 'degenerate' | 'failed';

export interface Solution {
  status: SolveStatus;
  z: Complex;
  w: Complex;
  /** Newton steps taken. */
  steps: number;
  residual: number;
  /** D(z) + D(w) when the solution is geometric, otherwise null. */
  volume: number | null;
}

/** Shapes this close to the real line count as degenerate (flattened tetrahedra). */
const FLAT = 1e-6;

function classify(z: Complex, w: Complex, residual: number, steps: number, converged: boolean): Solution {
  if (!converged) return { status: 'failed', z, w, steps, residual, volume: null };
  const flat = Math.abs(z[1]) < FLAT || Math.abs(w[1]) < FLAT;
  if (flat) return { status: 'degenerate', z, w, steps, residual, volume: null };
  if (z[1] > 0 && w[1] > 0) return { status: 'geometric', z, w, steps, residual, volume: blochWigner(z) + blochWigner(w) };
  return { status: 'non-geometric', z, w, steps, residual, volume: null };
}

/** The tolerance on the residual for the slope: the filling equation multiplies rounding errors by p and q. */
const tolerance = (slope: Slope) => 1e-12 * (1 + (slope ? Math.abs(slope.p) + 2 * Math.abs(slope.q) : 0));

/** Classify shapes (z, w) as they stand: a solution (geometric, non-geometric or degenerate) or not yet ('failed'). */
export function assess(z: Complex, w: Complex, slope: Slope): Solution {
  const r = residualNorm(z, w, slope);
  return classify(z, w, r, 0, r <= tolerance(slope));
}

/**
 * Solve the gluing equations by Newton's method from (z0, w0), stopping when the residual is below
 * `tol` or after `maxSteps` steps, and classify the result: geometric (both shapes in the upper half
 * plane: a hyperbolic structure), non-geometric (a solution with a negatively oriented tetrahedron),
 * degenerate (a flat tetrahedron) or failed (no convergence).
 */
export function solve(slope: Slope, start: [Complex, Complex] = [REGULAR, REGULAR], maxSteps = 60): Solution {
  const tol = tolerance(slope);
  let [z, w] = start;
  let r = residualNorm(z, w, slope);
  let steps = 0;
  while (r > tol && steps < maxSteps) {
    const next = newtonStep(z, w, slope);
    if (!next) break;
    z = next.z;
    w = next.w;
    steps++;
    r = residualNorm(z, w, slope);
  }
  return classify(z, w, r, steps, r <= tol);
}

// Starting points for `solveFilling` after the complete structure: a spread over the upper half plane.
const STARTS: [Complex, Complex][] = [
  [[0.2, 0.1], [0.8, 2.4]],
  [[0.8, 2.4], [0.2, 0.1]],
  [[-0.3, 0.6], [1.3, 0.7]],
  [[1.3, 0.7], [-0.3, 0.6]],
  [[0.5, 0.3], [0.5, 0.3]],
  [[0.5, 2], [0.5, 2]],
  [[0.1, 1], [0.9, 1]],
];

/**
 * Solve the Dehn filling equations for the slope p/q. Newton starts from the complete structure,
 * which converges to the hyperbolic structure for every non-exceptional slope tried in the tests;
 * if that does not give a geometric solution, a handful of other starting points are tried, and the
 * first geometric solution is returned, or else the result from the complete structure. A geometric
 * solution is a hyperbolic structure, which is unique (Mostow–Prasad rigidity), so it does not
 * matter which start finds it; for the ten exceptional slopes none exists, so none is found.
 */
export function solveFilling(p: number, q: number): Solution {
  const slope = { p, q };
  const first = solve(slope);
  if (first.status === 'geometric') return first;
  let steps = first.steps;
  for (const start of STARTS) {
    const s = solve(slope, start);
    steps += s.steps;
    if (s.status === 'geometric') return { ...s, steps };
  }
  return { ...first, steps };
}

/** Volume of the figure-eight knot complement, 2·3Λ(π/3) = 6Λ(π/3) (= D(e^{iπ/3}) twice). */
export const FIGURE_EIGHT_VOLUME = 6 * lobachevsky(Math.PI / 3);

/** The Euclidean length of the slope p·m + q·l on the cusp torus of the complete structure, with the meridian of length 1. */
export function slopeLength(p: number, q: number): number {
  // At the complete structure the cusp torus is a rectangle: l = 2√3·i·m (the figure-eight's cusp shape).
  return Math.hypot(p, 2 * Math.sqrt(3) * q);
}

/** Area of the cusp torus of the complete structure in the same units (meridian 1, longitude 2√3). */
const CUSP_AREA = 2 * Math.sqrt(3);

/**
 * Neumann and Zagier's estimate of the volume of the p/q filling (Topology 24, 1985):
 * vol(M) − π²/Q with Q = (slope length)² / (cusp area), accurate to O(1/Q²) as the slope grows.
 * Null for the zero slope.
 */
export function neumannZagier(p: number, q: number): number | null {
  const L = slopeLength(p, q);
  if (!(L > 0)) return null;
  return FIGURE_EIGHT_VOLUME - (Math.PI * Math.PI * CUSP_AREA) / (L * L);
}

// ---------------------------------------------------------------------------------------------
// The gluing itself
// ---------------------------------------------------------------------------------------------

/**
 * The face pairings of the figure-eight knot complement, found by searching all orientation-
 * consistent gluings of two tetrahedra for one with two edge classes of six edges each, one ideal
 * vertex (a torus cusp) and first homology ℤ (the other such gluing, with homology ℤ ⊕ ℤ/5, is the
 * figure-eight sister manifold), and choosing labels to fit the edge equation above.
 *
 * Tetrahedron 0 has shape z and tetrahedron 1 has shape w; in each, edges 01 and 23 carry the shape
 * parameter z, edges 02 and 13 carry z′ = 1/(1 − z), edges 03 and 12 carry z″ = 1 − 1/z. Face i of a
 * tetrahedron is the face opposite corner i. Face i of tetrahedron 0 is glued to face FACE_MAPS[i][i]
 * of tetrahedron 1, corner a going to corner FACE_MAPS[i][a]. Each map is an odd permutation, which is
 * what makes the glued space orientable.
 */
export const FACE_MAPS: readonly (readonly number[])[] = [
  [0, 3, 2, 1],
  [3, 2, 0, 1],
  [2, 3, 1, 0],
  [2, 1, 0, 3],
];

/** An edge of one of the two tetrahedra: tetrahedron 0 or 1, corners a < b. */
interface TetEdge {
  tet: 0 | 1;
  a: number;
  b: number;
}

/** Which shape parameter an edge carries: 0 for z, 1 for z′, 2 for z″. */
export function edgeParameter(a: number, b: number): 0 | 1 | 2 {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  if ((lo === 0 && hi === 1) || (lo === 2 && hi === 3)) return 0;
  if ((lo === 0 && hi === 2) || (lo === 1 && hi === 3)) return 1;
  return 2;
}

export interface GluingAnalysis {
  /** The edge classes: each lists the tetrahedron edges glued together, in order round the edge. */
  edgeClasses: TetEdge[][];
  /** For each edge class, the faces crossed going round it: tetrahedron-0 face numbers, + going 0 → 1, − coming back. */
  faceCycles: { face: number; sign: 1 | -1 }[][];
  /** Number of ideal vertices after gluing. */
  vertexClasses: number;
  /** V − E + F − T of the glued complex. */
  euler: number;
  /** π₁: generators b, c, d for the face pairings 1, 2, 3 (face pairing 0 is the spanning tree), one relator per edge. */
  presentation: Presentation;
  /** H₁ of the complement, from the presentation. */
  homology: string;
}

/** Glue the two tetrahedra by FACE_MAPS and read off the edge classes, the cusp, π₁ and H₁. */
export function analyseGluing(maps: readonly (readonly number[])[] = FACE_MAPS): GluingAnalysis {
  // Corners: tetrahedron 0 corners 0–3, tetrahedron 1 corners 4–7.
  const parent = [0, 1, 2, 3, 4, 5, 6, 7];
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < 4; i++) for (let a = 0; a < 4; a++) if (a !== i) parent[find(a)] = find(4 + maps[i][a]);
  const vertexClasses = new Set(parent.map((_, k) => find(k))).size;

  const inverse = (perm: readonly number[]) => {
    const r = [0, 0, 0, 0];
    perm.forEach((v, k) => (r[v] = k));
    return r;
  };
  const t0FaceGluedTo = (t1Face: number) => maps.findIndex((m, i) => m[i] === t1Face);
  const thirdCorner = (x: number, y: number, z: number) => [0, 1, 2, 3].find((k) => k !== x && k !== y && k !== z)!;
  const key = (e: TetEdge) => `${e.tet}:${Math.min(e.a, e.b)}${Math.max(e.a, e.b)}`;

  const seen = new Set<string>();
  const edgeClasses: TetEdge[][] = [];
  const faceCycles: { face: number; sign: 1 | -1 }[][] = [];
  for (let a = 0; a < 4; a++) {
    for (let b = a + 1; b < 4; b++) {
      if (seen.has(key({ tet: 0, a, b }))) continue;
      // Walk round the edge: leave tetrahedron 0 through one face containing it, cross tetrahedron 1,
      // come back through another face, and so on until the walk returns to where it started.
      const cls: TetEdge[] = [];
      const cycle: { face: number; sign: 1 | -1 }[] = [];
      let A = a;
      let B = b;
      let exit = [0, 1, 2, 3].find((k) => k !== a && k !== b)!;
      const startExit = exit;
      for (let guard = 0; guard < 24; guard++) {
        cls.push({ tet: 0, a: Math.min(A, B), b: Math.max(A, B) });
        seen.add(key({ tet: 0, a: A, b: B }));
        cycle.push({ face: exit, sign: 1 });
        const m = maps[exit];
        const a1 = m[A];
        const b1 = m[B];
        cls.push({ tet: 1, a: Math.min(a1, b1), b: Math.max(a1, b1) });
        seen.add(key({ tet: 1, a: a1, b: b1 }));
        const leave1 = thirdCorner(a1, b1, m[exit]);
        const back = t0FaceGluedTo(leave1);
        cycle.push({ face: back, sign: -1 });
        const inv = inverse(maps[back]);
        A = inv[a1];
        B = inv[b1];
        exit = thirdCorner(A, B, back);
        if (Math.min(A, B) === a && Math.max(A, B) === b && exit === startExit) break;
      }
      edgeClasses.push(cls);
      faceCycles.push(cycle);
    }
  }
  const relators = faceCycles.map((cycle) => cycle.filter((c) => c.face !== 0).map((c) => c.face * c.sign));
  const presentation: Presentation = { generators: ['b', 'c', 'd'], relators };
  const V = vertexClasses;
  const euler = V - edgeClasses.length + 4 - 2;
  return { edgeClasses, faceCycles, vertexClasses, euler, presentation, homology: formatAbelian(abelianise(presentation)) };
}

/**
 * The dihedral angles met going round each edge class, for shapes z and w: the angle-sum half of the
 * edge equations (each class must total 360° for the tetrahedra to fit round the edge).
 */
export function edgeAngles(z: Complex, w: Complex, analysis: GluingAnalysis = analyseGluing()): { tet: 0 | 1; param: 0 | 1 | 2; angle: number }[][] {
  const angles = [dihedralAngles(z), dihedralAngles(w)];
  return analysis.edgeClasses.map((cls) =>
    cls.map((e) => {
      const param = edgeParameter(e.a, e.b);
      return { tet: e.tet, param, angle: angles[e.tet][param] };
    }),
  );
}

/**
 * H₁ of the p/q Dehn filling of a knot complement in S³: the meridian generates H₁ of the complement
 * (ℤ) and the filling kills p times it (the longitude is null-homologous), so H₁ = ℤ/|p|; ℤ for p = 0,
 * and 0 (a homology sphere) for p = ±1.
 */
export function fillingHomology(p: number, q: number): string | null {
  if (!Number.isInteger(p) || !Number.isInteger(q) || (p === 0 && q === 0)) return null;
  return formatAbelian(abelianise({ generators: ['m'], relators: p === 0 ? [] : [Array(Math.abs(p)).fill(1)] }));
}
