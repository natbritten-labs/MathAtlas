/**
 * The Wigner 6j symbol and the Regge action.
 *
 * A spin foam assigns an amplitude to each vertex of a 2-complex. In three
 * dimensions the model is exactly solvable and the vertex amplitude is the
 * Wigner 6j symbol of the six spins on the edges of a tetrahedron -- the
 * Ponzano-Regge model, written down in 1968, years before anybody called this
 * subject spin foams.
 *
 * The reason it matters here is the asymptotics. For large spins the 6j symbol
 * oscillates like the cosine of the Regge action, the discrete version of the
 * Einstein-Hilbert action on a triangulation. A purely combinatorial object
 * built from representation theory reproduces classical general relativity in
 * its large-scale limit, with no continuum put in by hand.
 */

import { dihedralAngle, faceAreaVectors, Vec3, vec, cross, sub, norm } from './geometry';

const LOG_FACTORIAL_CACHE: number[] = [0, 0];

/** log(n!) for non-negative integers, memoised. */
function logFactorial(n: number): number {
  if (n < 0 || !Number.isFinite(n)) return NaN;
  const k = Math.round(n);
  if (Math.abs(n - k) > 1e-9) return NaN;
  for (let i = LOG_FACTORIAL_CACHE.length; i <= k; i++) {
    LOG_FACTORIAL_CACHE[i] = LOG_FACTORIAL_CACHE[i - 1] + Math.log(i);
  }
  return LOG_FACTORIAL_CACHE[k];
}

/** Do (a, b, c) satisfy the triangle inequalities with integer sum? */
function admissible(a: number, b: number, c: number): boolean {
  const sum = a + b + c;
  if (Math.abs(sum - Math.round(sum)) > 1e-9) return false;
  return c >= Math.abs(a - b) - 1e-9 && c <= a + b + 1e-9;
}

/** log of the Racah triangle coefficient Delta(a,b,c). */
function logTriangle(a: number, b: number, c: number): number {
  return (
    0.5 *
    (logFactorial(a + b - c) +
      logFactorial(a - b + c) +
      logFactorial(-a + b + c) -
      logFactorial(a + b + c + 1))
  );
}

/**
 * The Wigner 6j symbol
 *
 *     { j1 j2 j3 }
 *     { j4 j5 j6 }
 *
 * by the Racah single-sum formula. Returns zero unless all four triads
 * (j1 j2 j3), (j1 j5 j6), (j4 j2 j6) and (j4 j5 j3) are admissible -- the four
 * triangles of the tetrahedron whose edges carry the six spins.
 */
export function wigner6j(
  j1: number,
  j2: number,
  j3: number,
  j4: number,
  j5: number,
  j6: number
): number {
  const triads: [number, number, number][] = [
    [j1, j2, j3],
    [j1, j5, j6],
    [j4, j2, j6],
    [j4, j5, j3],
  ];
  if (!triads.every(([a, b, c]) => admissible(a, b, c))) return 0;

  const logPrefactor = triads.reduce((sum, [a, b, c]) => sum + logTriangle(a, b, c), 0);

  const tMin = Math.max(...triads.map(([a, b, c]) => a + b + c));
  const tMax = Math.min(
    j1 + j2 + j4 + j5,
    j2 + j3 + j5 + j6,
    j3 + j1 + j6 + j4
  );

  let total = 0;
  for (let t = Math.round(tMin); t <= Math.round(tMax); t++) {
    const logTerm =
      logFactorial(t + 1) -
      triads.reduce((sum, [a, b, c]) => sum + logFactorial(t - a - b - c), 0) -
      logFactorial(j1 + j2 + j4 + j5 - t) -
      logFactorial(j2 + j3 + j5 + j6 - t) -
      logFactorial(j3 + j1 + j6 + j4 - t);
    if (!Number.isFinite(logTerm)) continue;
    total += (t % 2 === 0 ? 1 : -1) * Math.exp(logPrefactor + logTerm);
  }
  return total;
}

/**
 * A tetrahedron built so that its six edge lengths are j_e + 1/2, the
 * combination that appears in the Ponzano-Regge asymptotics. Returns null when
 * the six spins do not close into a Euclidean tetrahedron, which is exactly when
 * the 6j symbol stops oscillating and starts decaying.
 */
export function tetrahedronFromEdgeLengths(
  l12: number,
  l13: number,
  l14: number,
  l23: number,
  l24: number,
  l34: number
): Vec3[] | null {
  const p1 = vec(0, 0, 0);
  const p2 = vec(l12, 0, 0);

  const x3 = (l12 * l12 + l13 * l13 - l23 * l23) / (2 * l12);
  const y3sq = l13 * l13 - x3 * x3;
  if (y3sq <= 0) return null;
  const y3 = Math.sqrt(y3sq);
  const p3 = vec(x3, y3, 0);

  const x4 = (l12 * l12 + l14 * l14 - l24 * l24) / (2 * l12);
  const y4 = (l13 * l13 + l14 * l14 - l34 * l34 - 2 * x3 * x4) / (2 * y3);
  const z4sq = l14 * l14 - x4 * x4 - y4 * y4;
  if (z4sq <= 0) return null;
  const p4 = vec(x4, y4, Math.sqrt(z4sq));

  return [p1, p2, p3, p4];
}

/** The six edges of a tetrahedron, as index pairs into the vertex list. */
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

/** Which two faces meet along each edge, as indices into faceAreaVectors' output. */
const EDGE_FACES: [number, number][] = [
  [2, 3],
  [1, 3],
  [1, 2],
  [0, 3],
  [0, 2],
  [0, 1],
];

export interface ReggeData {
  /** Edge lengths, in the order l12, l13, l14, l23, l24, l34. */
  lengths: number[];
  /** Interior dihedral angle at each edge -- the angle you would measure. */
  interiorAngles: number[];
  /**
   * Angle between the two outward face normals at each edge, which is pi minus
   * the interior angle. This is the angle that enters the Regge action.
   */
  normalAngles: number[];
  volume: number;
  /** The Regge action, sum over edges of length times the normal angle. */
  action: number;
}

/**
 * The Regge action of a single tetrahedron: the sum over edges of edge length
 * times the dihedral angle there. Regge's 1961 discretisation of the
 * Einstein-Hilbert action, and the phase that the 6j symbol oscillates with.
 */
export function reggeAction(vertices: Vec3[]): ReggeData {
  const faces = faceAreaVectors(vertices);
  const lengths = EDGES.map(([a, b]) => norm(sub(vertices[b], vertices[a])));
  const interiorAngles = EDGE_FACES.map(([f, g]) => dihedralAngle(faces[f], faces[g]));
  const normalAngles = interiorAngles.map((a) => Math.PI - a);
  const e1 = sub(vertices[1], vertices[0]);
  const e2 = sub(vertices[2], vertices[0]);
  const e3 = sub(vertices[3], vertices[0]);
  const normal = cross(e2, e3);
  const volume = Math.abs(e1.x * normal.x + e1.y * normal.y + e1.z * normal.z) / 6;
  const action = lengths.reduce((sum, l, i) => sum + l * normalAngles[i], 0);
  return { lengths, interiorAngles, normalAngles, volume, action };
}

export interface AsymptoticComparison {
  exact: number;
  asymptotic: number;
  action: number;
  volume: number;
  /** True when the six spins close into a Euclidean tetrahedron. */
  geometric: boolean;
}

/**
 * Compare the exact 6j symbol against the Ponzano-Regge asymptotic formula
 *
 *     {6j} ~ cos(S_Regge + pi/4) / sqrt(12 pi V),
 *
 * with edge lengths j + 1/2 and V the volume of the corresponding tetrahedron.
 * The agreement is the concrete statement that the classical Einstein-Hilbert
 * action emerges from a sum over labelled combinatorics.
 */
export function ponzanoRegge(
  j1: number,
  j2: number,
  j3: number,
  j4: number,
  j5: number,
  j6: number
): AsymptoticComparison {
  const exact = wigner6j(j1, j2, j3, j4, j5, j6);
  // Edge lengths j + 1/2, arranged so that opposite edges of the tetrahedron
  // carry the columns of the symbol.
  // The columns of the symbol are opposite edges of the tetrahedron:
  // j1 = l12, j2 = l13, j6 = l14, j3 = l23, j5 = l24, j4 = l34.
  const vertices = tetrahedronFromEdgeLengths(
    j1 + 0.5,
    j2 + 0.5,
    j6 + 0.5,
    j3 + 0.5,
    j5 + 0.5,
    j4 + 0.5
  );
  if (!vertices) {
    return { exact, asymptotic: 0, action: 0, volume: 0, geometric: false };
  }
  const regge = reggeAction(vertices);
  const asymptotic =
    Math.cos(regge.action + Math.PI / 4) / Math.sqrt(12 * Math.PI * regge.volume);
  return {
    exact,
    asymptotic,
    action: regge.action,
    volume: regge.volume,
    geometric: true,
  };
}
