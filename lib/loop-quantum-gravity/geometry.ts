/**
 * The geometry hiding inside an intertwiner.
 *
 * Minkowski's theorem: given N vectors whose lengths are prescribed face areas
 * and whose sum vanishes, there is exactly one convex polyhedron with those
 * outward face-area vectors. The closure condition sum(A_i) = 0 is precisely
 * the Gauss constraint, so a gauge-invariant node *is* a grain of space, and the
 * intertwiner space is the quantisation of that polyhedron's shape space.
 *
 * For the four-valent case everything can be done in closed form, which is what
 * this file provides.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const add = (a: Vec3, b: Vec3): Vec3 => vec(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => vec(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale = (a: Vec3, s: number): Vec3 => vec(a.x * s, a.y * s, a.z * s);
export const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const norm = (a: Vec3): number => Math.sqrt(dot(a, a));
export const normalize = (a: Vec3): Vec3 => {
  const n = norm(a);
  return n < 1e-12 ? vec(0, 0, 0) : scale(a, 1 / n);
};
const triple = (a: Vec3, b: Vec3, c: Vec3): number => dot(a, cross(b, c));

/** How badly a set of area vectors fails to close, relative to their total size. */
export function closureDefect(areaVectors: Vec3[]): number {
  const total = areaVectors.reduce(add, vec(0, 0, 0));
  const scaleOf = areaVectors.reduce((s, a) => s + norm(a), 0);
  return scaleOf < 1e-12 ? 0 : norm(total) / scaleOf;
}

/**
 * The four closing area vectors of a quantum tetrahedron, from its four face
 * areas and the two shape coordinates of the intertwiner phase space.
 *
 * `k` is the recoupling label: the length of A1 + A2, geometrically the area of
 * the internal face that splits the tetrahedron between the (1,2) pair and the
 * (3,4) pair. `phi` is the dihedral angle conjugate to it. Legal shapes are
 * exactly those with k in the recoupling range -- the classical shape space and
 * the quantum basis labels agree on the nose.
 */
export function tetrahedronAreaVectors(
  a1: number,
  a2: number,
  a3: number,
  a4: number,
  k: number,
  phi: number
): Vec3[] | null {
  if (k < Math.max(Math.abs(a1 - a2), Math.abs(a3 - a4)) - 1e-9) return null;
  if (k > Math.min(a1 + a2, a3 + a4) + 1e-9) return null;
  if (k < 1e-9) return null;

  const z1 = (k * k + a1 * a1 - a2 * a2) / (2 * k);
  const r1sq = a1 * a1 - z1 * z1;
  const z3 = -(k * k + a3 * a3 - a4 * a4) / (2 * k);
  const r3sq = a3 * a3 - z3 * z3;
  if (r1sq < -1e-9 || r3sq < -1e-9) return null;

  const r1 = Math.sqrt(Math.max(0, r1sq));
  const r3 = Math.sqrt(Math.max(0, r3sq));

  const A1 = vec(r1, 0, z1);
  const A2 = sub(vec(0, 0, k), A1);
  const A3 = vec(r3 * Math.cos(phi), r3 * Math.sin(phi), z3);
  const A4 = sub(vec(0, 0, -k), A3);

  return [A1, A2, A3, A4];
}

/**
 * Volume of the tetrahedron with the given (closing) area vectors.
 *
 * If A1 = (1/2) e2 x e3 and cyclic, then e1 = 4 (A2 x A3) / D with
 * D = e1 . (e2 x e3) = 6V, and contracting gives D^2 = 8 A1 . (A2 x A3).
 * So the volume is sqrt(8 |triple product|) / 6, exactly.
 */
export function tetrahedronVolumeFromAreas(areaVectors: Vec3[]): number {
  const [A1, A2, A3] = areaVectors;
  return Math.sqrt(8 * Math.abs(triple(A1, A2, A3))) / 6;
}

/**
 * Recover the tetrahedron's four vertices from its area vectors, so the grain of
 * space can actually be drawn. The first vertex sits at the origin and the three
 * edge vectors follow from e1 = 4 (A2 x A3) / D and its cyclic partners.
 */
export function tetrahedronVertices(areaVectors: Vec3[]): Vec3[] | null {
  const [A1, A2, A3] = areaVectors;
  const t = triple(A1, A2, A3);
  if (Math.abs(t) < 1e-12) return null;
  const D = Math.sign(t) * Math.sqrt(8 * Math.abs(t));
  const e1 = scale(cross(A2, A3), 4 / D);
  const e2 = scale(cross(A3, A1), 4 / D);
  const e3 = scale(cross(A1, A2), 4 / D);
  const centroid = scale(add(add(e1, e2), e3), 0.25);
  return [vec(0, 0, 0), e1, e2, e3].map((v) => sub(v, centroid));
}

/**
 * Determinant of a small dense matrix by Gaussian elimination with partial
 * pivoting. Used only for the 5x5 Cayley-Menger matrix.
 */
function determinant(matrix: number[][]): number {
  const n = matrix.length;
  const m = matrix.map((row) => [...row]);
  let det = 1;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    }
    if (Math.abs(m[pivot][col]) < 1e-15) return 0;
    if (pivot !== col) {
      [m[pivot], m[col]] = [m[col], m[pivot]];
      det = -det;
    }
    det *= m[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = m[row][col] / m[col][col];
      for (let k = col; k < n; k++) m[row][k] -= factor * m[col][k];
    }
  }
  return det;
}

/**
 * Volume of a tetrahedron from its six edge lengths, by the Cayley-Menger
 * determinant: 288 V^2 is the determinant of the bordered matrix of squared
 * distances. An independent check on the area-vector reconstruction.
 */
export function cayleyMengerVolume(
  d12: number,
  d13: number,
  d14: number,
  d23: number,
  d24: number,
  d34: number
): number {
  const s = (d: number) => d * d;
  const matrix = [
    [0, 1, 1, 1, 1],
    [1, 0, s(d12), s(d13), s(d14)],
    [1, s(d12), 0, s(d23), s(d24)],
    [1, s(d13), s(d23), 0, s(d34)],
    [1, s(d14), s(d24), s(d34), 0],
  ];
  const det = determinant(matrix);
  return det <= 0 ? 0 : Math.sqrt(det / 288);
}

/** Outward face-area vectors of a tetrahedron given as four vertices. */
export function faceAreaVectors(vertices: Vec3[]): Vec3[] {
  const [v0, v1, v2, v3] = vertices;
  const faces: [Vec3, Vec3, Vec3][] = [
    [v1, v3, v2],
    [v0, v2, v3],
    [v0, v3, v1],
    [v0, v1, v2],
  ];
  return faces.map(([a, b, c]) => scale(cross(sub(b, a), sub(c, a)), 0.5));
}

/** The angle between two faces, read off their outward normals. */
export function dihedralAngle(a: Vec3, b: Vec3): number {
  const cosine = Math.min(1, Math.max(-1, -dot(normalize(a), normalize(b))));
  return Math.acos(cosine);
}
