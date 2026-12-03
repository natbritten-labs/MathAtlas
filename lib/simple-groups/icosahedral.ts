/**
 * The rotation group of the dodecahedron (equivalently the icosahedron) and
 * its action on the five cubes inscribed in the dodecahedron, which is the
 * classical isomorphism with A₅ (Klein, "Lectures on the Icosahedron", 1884;
 * Coxeter, "Regular Polytopes", §3.6).
 *
 * Nothing is typed in by hand except the 20 vertices. The 60 rotations are
 * found as the orientation-preserving orthogonal maps that send one directed
 * edge to another and preserve the vertex set; the five cubes are the orbit
 * of the cube (±1, ±1, ±1) under them. The tests check that there are 60
 * rotations, that the classes have sizes 1, 15, 20, 12, 12, and that the
 * action on the cubes is faithful with image exactly the even permutations.
 */

const PHI = (1 + Math.sqrt(5)) / 2;

export type Vec3 = readonly [number, number, number];
/** Row-major 3×3 rotation matrix. */
type Mat3 = readonly number[];

/** The 20 vertices of a dodecahedron with circumradius √3. */
export const DODECA_VERTICES: Vec3[] = (() => {
  const v: Vec3[] = [];
  const a = 1 / PHI;
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x, y, z]);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      v.push([0, s * a, t * PHI]);
      v.push([s * a, t * PHI, 0]);
      v.push([s * PHI, 0, t * a]);
    }
  return v;
})();

const EDGE = 2 / PHI;
const EPS = 1e-6;

const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3) => Math.sqrt(dot(a, a));
const unit = (a: Vec3): Vec3 => {
  const n = norm(a);
  return [a[0] / n, a[1] / n, a[2] / n];
};

function applyMat(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

/** Matrix product a·b (apply b, then a). */
function mulMat(a: Mat3, b: Mat3): number[] {
  const out = new Array<number>(9).fill(0);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) out[3 * i + j] += a[3 * i + k] * b[3 * k + j];
  return out;
}

/** An orthonormal frame from a point and a neighbour, as matrix columns. */
function frame(p: Vec3, q: Vec3): number[] {
  const e1 = unit(p);
  const e2 = unit(sub3(sub3(q, p), [e1[0] * dot(sub3(q, p), e1), e1[1] * dot(sub3(q, p), e1), e1[2] * dot(sub3(q, p), e1)]));
  const e3 = cross(e1, e2);
  return [e1[0], e2[0], e3[0], e1[1], e2[1], e3[1], e1[2], e2[2], e3[2]];
}

const transpose = (m: Mat3): number[] => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

function vertexIndex(v: Vec3): number {
  return DODECA_VERTICES.findIndex((w) => Math.abs(w[0] - v[0]) + Math.abs(w[1] - v[1]) + Math.abs(w[2] - v[2]) < EPS);
}

export type RotationKind = 'identity' | 'edge' | 'vertex' | 'face72' | 'face144';

export interface Rotation {
  matrix: number[];
  /** Image of each dodecahedron vertex. */
  vertexPerm: number[];
  /** cubePerm[i] = the cube that cube i is carried onto. */
  cubePerm: number[];
  kind: RotationKind;
  /** Unit axis and angle (radians, in (0, π]) with the right-hand rule; identity has angle 0. */
  axis: Vec3;
  angle: number;
}

function classify(m: Mat3): { kind: RotationKind; axis: Vec3; angle: number } {
  const tr = m[0] + m[4] + m[8];
  const angle = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
  if (angle < 1e-6) return { kind: 'identity', axis: [0, 0, 1], angle: 0 };
  let axis: Vec3;
  if (Math.PI - angle < 1e-6) {
    // R = 2aaᵀ − I, so the columns of R + I are multiples of a.
    const cols: Vec3[] = [0, 1, 2].map((j) => [m[j] + (j === 0 ? 1 : 0), m[3 + j] + (j === 1 ? 1 : 0), m[6 + j] + (j === 2 ? 1 : 0)]);
    axis = unit(cols.reduce((best, c) => (norm(c) > norm(best) ? c : best)));
  } else {
    axis = unit([m[7] - m[5], m[2] - m[6], m[3] - m[1]]);
  }
  const deg = (angle * 180) / Math.PI;
  const kind: RotationKind =
    Math.abs(deg - 180) < 1e-4 ? 'edge' : Math.abs(deg - 120) < 1e-4 ? 'vertex' : Math.abs(deg - 72) < 1e-4 ? 'face72' : 'face144';
  return { kind, axis, angle };
}

const CUBE_KEY = (verts: number[]) => [...verts].sort((a, b) => a - b).join(',');

function buildGroup() {
  const V = DODECA_VERTICES;
  const p0 = V[0];
  const q0 = V.find((w) => Math.abs(norm(sub3(w, p0)) - EDGE) < EPS)!;
  const F0 = transpose(frame(p0, q0));
  const mats: number[][] = [];
  for (const p of V)
    for (const q of V) {
      if (Math.abs(norm(sub3(p, q)) - EDGE) > EPS) continue;
      const m = mulMat(frame(p, q), F0);
      if (V.every((v) => vertexIndex(applyMat(m, v)) >= 0)) mats.push(m.map((x) => (Math.abs(x) < 1e-12 ? 0 : x)));
    }

  // The cube (±1, ±1, ±1) is vertices 0–7. Its orbit gives the five cubes;
  // number them by repeatedly applying one fifth-turn so the labels go round.
  const cube0 = [0, 1, 2, 3, 4, 5, 6, 7];
  const image = (m: Mat3, verts: number[]) => verts.map((i) => vertexIndex(applyMat(m, V[i])));
  const fifth = mats.find((m) => classify(m).kind === 'face72')!;
  const cubes: number[][] = [cube0];
  for (let k = 1; k < 5; k++) cubes.push(image(fifth, cubes[k - 1]));
  const cubeIndex = new Map(cubes.map((c, i) => [CUBE_KEY(c), i]));

  const rotations: Rotation[] = mats.map((matrix) => {
    const { kind, axis, angle } = classify(matrix);
    return {
      matrix,
      vertexPerm: V.map((v) => vertexIndex(applyMat(matrix, v))),
      cubePerm: cubes.map((c) => cubeIndex.get(CUBE_KEY(image(matrix, c))) ?? -1),
      kind,
      axis,
      angle,
    };
  });
  const order: RotationKind[] = ['identity', 'edge', 'vertex', 'face72', 'face144'];
  rotations.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || cmpPerm(a.cubePerm, b.cubePerm));
  return { rotations, cubes };
}

function cmpPerm(a: readonly number[], b: readonly number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

const BUILT = buildGroup();

/** All 60 rotations: identity, 15 edge half-turns, 20 vertex thirds, 12 + 12 face fifths. */
export const ROTATIONS: readonly Rotation[] = BUILT.rotations;
/** The five inscribed cubes, each as 8 indices into DODECA_VERTICES. */
export const CUBES: readonly number[][] = BUILT.cubes;

/** The 12 edges of a cube, as pairs of vertex indices into DODECA_VERTICES. */
export function cubeEdges(cube: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  const side = 2; // cubes inscribed in this dodecahedron have edge 2
  for (let i = 0; i < cube.length; i++)
    for (let j = i + 1; j < cube.length; j++)
      if (Math.abs(norm(sub3(DODECA_VERTICES[cube[i]], DODECA_VERTICES[cube[j]])) - side) < EPS) out.push([cube[i], cube[j]]);
  return out;
}

/** The 30 edges of the dodecahedron. */
export function dodecaEdges(): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 20; i++)
    for (let j = i + 1; j < 20; j++)
      if (Math.abs(norm(sub3(DODECA_VERTICES[i], DODECA_VERTICES[j])) - EDGE) < EPS) out.push([i, j]);
  return out;
}

/** Index in ROTATIONS of the rotation with this matrix. */
function rotationIndex(m: Mat3): number {
  return ROTATIONS.findIndex((r) => r.matrix.every((x, i) => Math.abs(x - m[i]) < 1e-6));
}

let table: Int8Array | null = null;

/** Index of a·b: rotate by b first, then by a. */
export function composeRotations(a: number, b: number): number {
  if (!table) {
    table = new Int8Array(60 * 60);
    for (let i = 0; i < 60; i++)
      for (let j = 0; j < 60; j++) table[60 * i + j] = rotationIndex(mulMat(ROTATIONS[i].matrix, ROTATIONS[j].matrix));
  }
  return table[60 * a + b];
}

export interface RotationClass {
  kind: RotationKind;
  label: string;
  /** Cycle type of the cube permutation. */
  cycleType: string;
  members: number[];
}

/** The five conjugacy classes of the rotation group. */
export const ROTATION_CLASSES: readonly RotationClass[] = (
  [
    ['identity', 'Identity', 'e'],
    ['edge', 'Edge half-turns (180°)', '(• •)(• •)'],
    ['vertex', 'Vertex thirds (120°)', '(• • •)'],
    ['face72', 'Face fifths (72°)', '(• • • • •)'],
    ['face144', 'Face two-fifths (144°)', '(• • • • •)'],
  ] as const
).map(([kind, label, cycleType]) => ({
  kind,
  label,
  cycleType,
  members: ROTATIONS.flatMap((r, i) => (r.kind === kind ? [i] : [])),
}));

/** Sign of a permutation: +1 even, −1 odd. */
export function sign(p: readonly number[]): 1 | -1 {
  return inversions(p).length % 2 === 0 ? 1 : -1;
}

/** Pairs i < j with p[i] > p[j]: exactly the crossings when p is drawn as straight strings. */
export function inversions(p: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) out.push([i, j]);
  return out;
}

/** a then b: (a·b)[i] = b[a[i]], matching permutation-groups.ts. */
export function thenPerm(a: readonly number[], b: readonly number[]): number[] {
  return a.map((x) => b[x]);
}

export interface ClassUnion {
  size: number;
  hasIdentity: boolean;
  dividesOrder: boolean;
  closed: boolean;
  /** If not closed: two members whose product falls outside, and that product. */
  witness: [number, number, number] | null;
}

/**
 * What a union of conjugacy classes looks like as a candidate normal
 * subgroup: its size, whether it has e, whether the size divides 60, and
 * whether it is closed under multiplication (with a product that escapes).
 */
export function analyseUnion(classIndices: readonly number[]): ClassUnion {
  const members = classIndices.flatMap((c) => ROTATION_CLASSES[c].members);
  const inSet = new Set(members);
  const size = members.length;
  let witness: [number, number, number] | null = null;
  outer: for (const a of members)
    for (const b of members) {
      const ab = composeRotations(a, b);
      if (!inSet.has(ab)) {
        witness = [a, b, ab];
        break outer;
      }
    }
  return {
    size,
    hasIdentity: inSet.has(0),
    dividesOrder: size > 0 && 60 % size === 0,
    closed: size > 0 && witness === null,
    witness,
  };
}
