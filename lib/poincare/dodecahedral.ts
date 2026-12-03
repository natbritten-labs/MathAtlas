/**
 * Poincaré's homology sphere as a glued dodecahedron, and as 120 dodecahedra filling S³.
 *
 * 1. The dodecahedral space. Take a solid regular dodecahedron and glue each face to the opposite
 *    face. Opposite faces are parallel, but turned 36° against each other, so the gluing map is
 *    "slide the face across, then turn it about the line through the two face centres" by an odd
 *    number of tenths of a turn. `glueDodecahedron(twist)` does this for twist = ±1, ±3, 5 tenths and
 *    works out what the result is: which edges and corners end up glued together, the Euler
 *    characteristic, and the fundamental group read off the gluing (one generator per pair of faces,
 *    one relator per class of glued edges).
 *
 *    Which twist is Poincaré's? Not by assertion but by counting (checked in the tests):
 *      - a one-tenth turn (±36°) glues the 30 edges in 10 classes of 3 and the 20 corners in 5
 *        classes of 4. Three dodecahedra meet round each edge, so the dihedral angle has to be
 *        360°/3 = 120°. A flat dodecahedron's is 116.57°, too small: the dodecahedron has to be
 *        swollen into a spherical one, and the space is a quotient of S³. Its group has order 120 and
 *        trivial abelianisation: this is the Poincaré homology sphere.
 *      - a three-tenths turn (±108°) glues the edges in 6 classes of 5 (and all 20 corners into one),
 *        needs a dihedral angle of 72°, smaller than flat: a hyperbolic dodecahedron. This is the
 *        Seifert–Weber space, with infinite group and H₁ = (ℤ/5)³.
 *      - a half turn (180°) is the map x ↦ −x: 15 classes of 2 edges, 10 classes of 2 corners, and the
 *        result is real projective space ℝP³, with group ℤ/2.
 *    Turning one way or the other (+36° or −36°) gives mirror images of the same space.
 *
 * 2. The 120-cell. The 120 unit quaternions of the binary icosahedral group sit in S³ with each one's
 *    nearest neighbours 36° away. The region of S³ closer to 1 than to any other of them is a
 *    spherical dodecahedron (with 120° dihedral angles); the region around g is g times it. These
 *    120 dodecahedra tile S³ (the 120-cell), and the quotient of S³ by the group is one of them with
 *    its faces glued: the same twisted dodecahedron as in part 1.
 *
 * 3. A step-by-step Todd–Coxeter coset enumerator (`createCosetStepper`), the same algorithm as
 *    `enumerateCosets` in groups.ts (and tested to agree with it count for count), broken into steps so
 *    the demo can show the coset table filling.
 */

import { abelianise, cyclicallyReduce, enumerateCosets, parseWord, reduce, type AbelianGroup, type Presentation, type Word } from './groups';
import { binaryIcosahedral, qmul, quatOrder, sphereAngle, Q_ONE, type Quat } from './s3';

export type Vec3 = [number, number, number];

const PHI = (1 + Math.sqrt(5)) / 2;
const EPS = 1e-9;

const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: readonly number[], b: readonly number[]): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: readonly number[], s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: readonly number[], b: readonly number[]): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: readonly number[]) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: readonly number[]): Vec3 => scale(a, 1 / norm(a));

/** Rotate v by `angle` (radians, anticlockwise when the unit `axis` points at you) about the line through the origin along `axis`. */
export function rotateAbout(v: readonly number[], axis: readonly number[], angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = dot(axis, v) * (1 - c);
  const x = cross(axis, v);
  return [v[0] * c + x[0] * s + axis[0] * k, v[1] * c + x[1] * s + axis[1] * k, v[2] * c + x[2] * s + axis[2] * k];
}

// ---------------------------------------------------------------------------------------------
// The regular dodecahedron

export interface Dodecahedron {
  /** The 20 corners: (±1, ±1, ±1) and the cyclic permutations of (0, ±1/φ, ±φ). Circumradius √3. */
  vertices: Vec3[];
  /** The 12 pentagonal faces as corner indices, anticlockwise seen from outside. */
  faces: number[][];
  /** Unit outward normals of the faces. */
  normals: Vec3[];
  /** Face centres (inradius × normal). */
  centres: Vec3[];
  /** opposite[f] is the face parallel to f on the other side. */
  opposite: number[];
  /** The 30 edges as corner pairs [i, j] with i < j. */
  edges: [number, number][];
  /** edgeFaces[e] = the two faces that contain edge e. */
  edgeFaces: [number, number][];
  /** Distance from the centre to each face. */
  inradius: number;
}

let cachedDodecahedron: Dodecahedron | null = null;

export function dodecahedron(): Dodecahedron {
  if (cachedDodecahedron) return cachedDodecahedron;
  const vertices: Vec3[] = [];
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) vertices.push([x, y, z]);
  for (const a of [1, -1])
    for (const b of [1, -1]) {
      vertices.push([0, a / PHI, b * PHI]);
      vertices.push([a / PHI, b * PHI, 0]);
      vertices.push([b * PHI, 0, a / PHI]);
    }
  // Face normals point at the 12 vertices of the dual icosahedron, (±1, 0, ±φ) and cyclic permutations.
  const dirs: Vec3[] = [];
  for (const a of [1, -1])
    for (const b of [1, -1]) {
      dirs.push([a, 0, b * PHI]);
      dirs.push([b * PHI, a, 0]);
      dirs.push([0, b * PHI, a]);
    }
  const normals = dirs.map(unit);
  const top = Math.max(...vertices.map((v) => dot(v, normals[0])));
  const faces = normals.map((n) => {
    const ids = vertices.map((_, i) => i).filter((i) => Math.abs(dot(vertices[i], n) - top) < 1e-9);
    const u = unit(sub(vertices[ids[0]], scale(n, top)));
    const w = cross(n, u);
    return ids.sort((i, j) => Math.atan2(dot(vertices[i], w), dot(vertices[i], u)) - Math.atan2(dot(vertices[j], w), dot(vertices[j], u)));
  });
  const opposite = normals.map((n) => normals.findIndex((m) => dot(m, n) < -1 + 1e-9));
  const edgeMap = new Map<string, number>();
  const edges: [number, number][] = [];
  const edgeFaces: [number, number][] = [];
  faces.forEach((f, fi) => {
    for (let k = 0; k < 5; k++) {
      const a = f[k];
      const b = f[(k + 1) % 5];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      const e = edgeMap.get(key);
      if (e === undefined) {
        edgeMap.set(key, edges.length);
        edges.push(a < b ? [a, b] : [b, a]);
        edgeFaces.push([fi, -1]);
      } else edgeFaces[e][1] = fi;
    }
  });
  cachedDodecahedron = {
    vertices,
    faces,
    normals,
    centres: normals.map((n) => scale(n, top)),
    opposite,
    edges,
    edgeFaces,
    inradius: top,
  };
  return cachedDodecahedron;
}

/** Find the edge index of corners a and b, or −1. */
function edgeIndex(d: Dodecahedron, a: number, b: number): number {
  const [i, j] = a < b ? [a, b] : [b, a];
  return d.edges.findIndex((e) => e[0] === i && e[1] === j);
}

/** The flat dodecahedron's dihedral angle, arccos(−1/√5) ≈ 116.565°, in degrees. */
export const FLAT_DIHEDRAL_DEGREES = (Math.acos(-1 / Math.sqrt(5)) * 180) / Math.PI;

// ---------------------------------------------------------------------------------------------
// Gluing opposite faces

/**
 * The gluing map from face f to its opposite face, at `t` of the way (t = 1 is the gluing itself; the
 * demo animates t from 0 to 1): slide the point across by twice the inradius, then turn it about the
 * axis through the two face centres by t × twist × 36°, anticlockwise seen from outside face f.
 */
export function glueMap(d: Dodecahedron, face: number, twist: number, p: readonly number[], t = 1): Vec3 {
  const n = d.normals[face];
  return rotateAbout(sub(p, scale(n, 2 * d.inradius * t)), n, (t * twist * Math.PI) / 5);
}

interface EdgeCycle {
  /** The edges of the class, in the order the cycle visits them. */
  edges: number[];
  /** The face each step leaves through. */
  faces: number[];
  /** The relator read off the cycle: one generator (or inverse) per face crossed. */
  word: Word;
}

export interface DodecahedralGluing {
  twist: number;
  /** pairOf[f] = the index (0–5) of the pair of opposite faces f belongs to. */
  pairOf: number[];
  /** +1 for the first face of each pair (generator), −1 for the second (its inverse). */
  sign: number[];
  /** vertexMap[f][k] = the corner that corner faces[f][k] is glued to on the opposite face. */
  vertexMap: number[][];
  /** Class of each corner (0-based), and how many classes there are. */
  vertexClass: number[];
  vertexClasses: number;
  /** Class of each edge, and the cycles (one per class). */
  edgeClass: number[];
  cycles: EdgeCycle[];
  /** One generator per pair of faces (a–f), one relator per edge class. */
  presentation: Presentation;
  /** V − E + F − C after gluing: classes of corners, classes of edges, 6 face pairs, 1 cell. */
  counts: { V: number; E: number; F: number; C: number; euler: number };
  /** The dihedral angle the dodecahedron needs so that the dodecahedra round each edge close up: 360°/(cycle length), in degrees. */
  requiredDihedral: number;
}

export const GENERATOR_NAMES = ['a', 'b', 'c', 'd', 'e', 'f'];

/** Union–find helper. */
function classes(n: number, pairs: [number, number][]): { id: number[]; count: number } {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const [a, b] of pairs) parent[find(a)] = find(b);
  const label = new Map<number, number>();
  const id = parent.map((_, i) => {
    const r = find(i);
    if (!label.has(r)) label.set(r, label.size);
    return label.get(r)!;
  });
  return { id, count: label.size };
}

const gluingCache = new Map<number, DodecahedralGluing>();

/**
 * Glue each face of the dodecahedron to its opposite with a twist of `twist` tenths of a turn (an odd
 * integer: ±1, ±3, ±5, …). Returns null for a twist that does not carry a face onto its opposite.
 */
export function glueDodecahedron(twist: number): DodecahedralGluing | null {
  if (!Number.isInteger(twist) || Math.abs(twist) % 2 !== 1) return null;
  const cached = gluingCache.get(twist);
  if (cached) return cached;
  const d = dodecahedron();
  const pairOf: number[] = new Array(12).fill(-1);
  const sign: number[] = new Array(12).fill(0);
  let next = 0;
  for (let f = 0; f < 12; f++)
    if (pairOf[f] < 0) {
      pairOf[f] = pairOf[d.opposite[f]] = next++;
      sign[f] = 1;
      sign[d.opposite[f]] = -1;
    }
  const vertexMap: number[][] = [];
  for (let f = 0; f < 12; f++) {
    const target = d.faces[d.opposite[f]];
    const row: number[] = [];
    for (const v of d.faces[f]) {
      const img = glueMap(d, f, twist, d.vertices[v]);
      const hit = target.find((w) => Math.hypot(...sub(d.vertices[w], img)) < 1e-6);
      if (hit === undefined) return null;
      row.push(hit);
    }
    vertexMap.push(row);
  }
  const imageOf = (f: number, v: number) => vertexMap[f][d.faces[f].indexOf(v)];
  const vc = classes(
    20,
    d.faces.flatMap((face, f) => face.map((v, k) => [v, vertexMap[f][k]] as [number, number])),
  );

  // Edge cycles: leave through face F carrying edge e; it arrives as edge e′ on the opposite face, and
  // the cycle continues through the other face that contains e′.
  const edgeClass: number[] = new Array(30).fill(-1);
  const cycles: EdgeCycle[] = [];
  for (let e0 = 0; e0 < 30; e0++) {
    if (edgeClass[e0] >= 0) continue;
    const cls = cycles.length;
    const cycle: EdgeCycle = { edges: [], faces: [], word: [] };
    let e = e0;
    let f = d.edgeFaces[e0][0];
    for (let guard = 0; guard < 60; guard++) {
      cycle.edges.push(e);
      cycle.faces.push(f);
      cycle.word.push((pairOf[f] + 1) * sign[f]);
      edgeClass[e] = cls;
      const [a, b] = d.edges[e];
      const e2 = edgeIndex(d, imageOf(f, a), imageOf(f, b));
      const arrived = d.opposite[f];
      const [g1, g2] = d.edgeFaces[e2];
      const f2 = g1 === arrived ? g2 : g1;
      e = e2;
      f = f2;
      if (e === e0 && f === d.edgeFaces[e0][0]) break;
    }
    cycles.push(cycle);
  }
  const V = vc.count;
  const E = cycles.length;
  const result: DodecahedralGluing = {
    twist,
    pairOf,
    sign,
    vertexMap,
    vertexClass: vc.id,
    vertexClasses: V,
    edgeClass,
    cycles,
    presentation: { generators: GENERATOR_NAMES.slice(), relators: cycles.map((c) => c.word) },
    counts: { V, E, F: 6, C: 1, euler: V - E + 6 - 1 },
    requiredDihedral: 360 / cycles[0].edges.length,
  };
  gluingCache.set(twist, result);
  return result;
}

export interface GroupSummary {
  /** The order found by coset enumeration, or null if it gave up. */
  order: number | null;
  /** Cosets defined before finishing or giving up. */
  defined: number;
  homology: AbelianGroup;
}

/** Order (by coset enumeration, giving up after `maxCosets`) and H₁ of a presentation. */
export function summariseGroup(p: Presentation, maxCosets: number): GroupSummary {
  const run = enumerateCosets(p, [], maxCosets);
  return { order: run.index, defined: run.defined, homology: abelianise(p) };
}

// ---------------------------------------------------------------------------------------------
// Flying through the glued dodecahedron

export interface Crossing {
  /** The face the point left through. */
  face: number;
  /** The face it came back in through. */
  entered: number;
  /** The new position. */
  point: Vec3;
}

/**
 * If p has passed out through a face of the dodecahedron (by more than nothing), carry it through the
 * gluing to just inside the opposite face. Returns null while p is inside. A point leaving near an edge
 * may need more than one crossing; call again until null.
 */
export function crossFace(d: Dodecahedron, twist: number, p: readonly number[]): Crossing | null {
  let best = -1;
  let bestOver = 0;
  d.normals.forEach((n, f) => {
    const over = dot(p, n) - d.inradius;
    if (over > bestOver) {
      bestOver = over;
      best = f;
    }
  });
  if (best < 0) return null;
  return { face: best, entered: d.opposite[best], point: glueMap(d, best, twist, p) };
}

// ---------------------------------------------------------------------------------------------
// The 120-cell

interface Cell {
  /** The element g of the binary icosahedral group at the centre of the cell. */
  centre: Quat;
  /** Angle from 1 in S³, radians. */
  angle: number;
  /** Shell number 0–8 by distance from 1. */
  shell: number;
  /** Order of g in the group. */
  order: number | null;
}

export interface OneTwentyCell {
  cells: Cell[];
  /** The 600 corners. */
  vertices: Quat[];
  /** The 1200 edges as corner pairs. */
  edges: [number, number][];
  /** The innermost shell among the cells containing each edge. */
  edgeShell: number[];
  /** cellEdges[c] = the 30 edges of cell c; cellFaces[c] = its 12 pentagons as corner indices in order. */
  cellEdges: number[][];
  cellFaces: number[][][];
  /** How many cells in each shell. */
  shellSizes: number[];
  /** The angle of each shell from 1, radians. */
  shellAngles: number[];
  /** Angle from the centre of a cell to its corners (circumradius), radians. */
  circumradius: number;
}

const qdot = (a: Quat, b: Quat) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

/** A unit vector in ℝ⁴ orthogonal to the three given vectors (the sign is not fixed). */
function orthogonal(rows: number[][]): number[] {
  // The generalised cross product: cofactors of the 3 × 4 matrix.
  const det3 = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const out = [0, 1, 2, 3].map((j) => {
    const minor = rows.map((r) => r.filter((_, k) => k !== j));
    return (j % 2 === 0 ? 1 : -1) * det3(minor);
  });
  const n = Math.hypot(...out);
  return out.map((x) => x / n);
}

let cached120: OneTwentyCell | null = null;

export function oneTwentyCell(): OneTwentyCell {
  if (cached120) return cached120;
  const group = binaryIcosahedral();
  // Shells by angle from 1.
  const angles = group.map((g) => sphereAngle(Q_ONE, g));
  const levels: number[] = [];
  for (const a of [...angles].sort((x, y) => x - y)) if (!levels.length || a - levels[levels.length - 1] > 1e-6) levels.push(a);
  const cells: Cell[] = group.map((g, i) => ({
    centre: g,
    angle: angles[i],
    shell: levels.findIndex((l) => Math.abs(l - angles[i]) < 1e-6),
    order: quatOrder(g),
  }));

  // The cell around 1: its faces face the 12 nearest neighbours, its corners are equidistant from 1
  // and three mutually adjacent neighbours.
  const nbrs = group.filter((_, i) => cells[i].shell === 1);
  const close = (a: Quat, b: Quat) => Math.abs(sphereAngle(a, b) - Math.PI / 5) < 1e-6;
  const corners: { q: Quat; around: number[] }[] = [];
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++) {
        if (!close(nbrs[i], nbrs[j]) || !close(nbrs[j], nbrs[k]) || !close(nbrs[i], nbrs[k])) continue;
        const rows = [nbrs[i], nbrs[j], nbrs[k]].map((n) => n.map((x, c) => x - Q_ONE[c]));
        let v = orthogonal(rows);
        if (v[0] < 0) v = v.map((x) => -x);
        corners.push({ q: v as unknown as Quat, around: [i, j, k] });
      }
  // Faces of the cell around 1: for neighbour i, the 5 corners around it, in cyclic order.
  const baseFaces: number[][] = nbrs.map((_, i) => {
    const ids = corners.map((_, c) => c).filter((c) => corners[c].around.includes(i));
    const ordered = [ids[0]];
    while (ordered.length < ids.length) {
      const last = ordered[ordered.length - 1];
      const nextId = ids.find((c) => !ordered.includes(c) && corners[c].around.filter((x) => corners[last].around.includes(x)).length === 2);
      if (nextId === undefined) break;
      ordered.push(nextId);
    }
    return ordered;
  });
  const baseEdges: [number, number][] = [];
  for (let a = 0; a < corners.length; a++)
    for (let b = a + 1; b < corners.length; b++)
      if (corners[a].around.filter((x) => corners[b].around.includes(x)).length === 2) baseEdges.push([a, b]);

  // Every other cell is g times the cell around 1.
  const vertices: Quat[] = [];
  const vertexKey = new Map<string, number>();
  const keyOf = (q: Quat) => q.map((x) => Math.round(x * 1e6) + 0).join(',');
  const vertexId = (q: Quat) => {
    const k = keyOf(q);
    let id = vertexKey.get(k);
    if (id === undefined) {
      id = vertices.length;
      vertexKey.set(k, id);
      vertices.push(q);
    }
    return id;
  };
  const edges: [number, number][] = [];
  const edgeShell: number[] = [];
  const edgeKey = new Map<string, number>();
  const cellEdges: number[][] = [];
  const cellFaces: number[][][] = [];
  cells.forEach((cell) => {
    const ids = corners.map((c) => vertexId(qmul(cell.centre, c.q)));
    cellFaces.push(baseFaces.map((f) => f.map((c) => ids[c])));
    cellEdges.push(
      baseEdges.map(([a, b]) => {
        const [i, j] = ids[a] < ids[b] ? [ids[a], ids[b]] : [ids[b], ids[a]];
        const k = `${i}-${j}`;
        let e = edgeKey.get(k);
        if (e === undefined) {
          e = edges.length;
          edgeKey.set(k, e);
          edges.push([i, j]);
          edgeShell.push(cell.shell);
        } else edgeShell[e] = Math.min(edgeShell[e], cell.shell);
        return e;
      }),
    );
  });
  const shellSizes = levels.map((_, s) => cells.filter((c) => c.shell === s).length);
  cached120 = {
    cells,
    vertices,
    edges,
    edgeShell,
    cellEdges,
    cellFaces,
    shellSizes,
    shellAngles: levels,
    circumradius: sphereAngle(Q_ONE, corners[0].q),
  };
  return cached120;
}

/** Points along the great-circle arc from a to b in S³ (n + 1 points, both ends included). */
export function arcPoints(a: Quat, b: Quat, n: number): Quat[] {
  const omega = Math.acos(Math.max(-1, Math.min(1, qdot(a, b))));
  const s = Math.sin(omega);
  const steps = Math.max(1, Math.floor(n));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    if (s < EPS) return a;
    const u = Math.sin((1 - t) * omega) / s;
    const v = Math.sin(t * omega) / s;
    return [u * a[0] + v * b[0], u * a[1] + v * b[1], u * a[2] + v * b[2], u * a[3] + v * b[3]] as Quat;
  });
}

// ---------------------------------------------------------------------------------------------
// Parsing a presentation typed by the reader

/**
 * Parse relators such as "a^3 = b^5 = (ab)^2, abAB" over the given generator names. Relators are
 * separated by commas or semicolons; "u = v = w" means u v⁻¹ and v w⁻¹. An empty text gives no relators.
 */
export function parseRelators(text: string, names: readonly string[]): { relators: Word[] } | { error: string } {
  const relators: Word[] = [];
  const chunks = text.split(/[,;]/).map((s) => s.trim());
  for (const chunk of chunks) {
    if (!chunk) continue;
    const sides = chunk.split('=').map((s) => s.trim());
    const words: Word[] = [];
    for (const side of sides) {
      if (!side) return { error: `an empty side in “${chunk}”` };
      const r = side === '1' ? { word: [] as Word } : parseWord(side, names);
      if ('error' in r) return { error: `${r.error} in “${side}”` };
      words.push(r.word);
    }
    if (words.length === 1) relators.push(reduce(words[0]));
    for (let i = 0; i + 1 < words.length; i++) {
      const inv = words[i + 1]
        .slice()
        .reverse()
        .map((x) => -x);
      relators.push(reduce([...words[i], ...inv]));
    }
  }
  return { relators: relators.filter((r) => cyclicallyReduce(r).length > 0) };
}

// ---------------------------------------------------------------------------------------------
// Todd–Coxeter, one step at a time

export interface CosetStep {
  /** What the step did. */
  kind: 'scan' | 'fill' | 'skip' | 'done' | 'gave-up';
  /** The coset the step worked on. */
  coset: number;
  /** The relator scanned (for kind 'scan'). */
  relator: number;
  /** Table cells written during the step, as [coset, column]. */
  changed: [number, number][];
  /** Cosets found equal to earlier ones during the step. */
  merged: number;
}

export interface CosetStepper {
  step: () => CosetStep;
  /** Run to the end (or until giving up) and report the last step. */
  finish: () => CosetStep;
  readonly finished: boolean;
  readonly gaveUp: boolean;
  /** Cosets defined so far, cosets still alive, and filled entries among the live rows. */
  stats: () => { defined: number; live: number; filled: number; columns: number };
  /** The live cosets in order, each with its row (entries are live coset numbers, −1 for empty). */
  rows: (limit: number) => { coset: number; row: number[] }[];
  /** The final index once finished without giving up; null otherwise. */
  index: () => number | null;
}

/**
 * The same HLT coset enumeration as `enumerateCosets` (scan each relator from each live coset in
 * turn, defining new cosets where a scan gets stuck, merging cosets found to be equal, then fill any
 * gaps left in the row), with each relator scan or row fill as one step.
 */
export function createCosetStepper(p: Presentation, maxCosets: number): CosetStepper {
  const ng = p.generators.length;
  const cols = 2 * ng;
  const col = (x: number) => (x > 0 ? 2 * (x - 1) : 2 * (-x - 1) + 1);
  const invCol = (c: number) => c ^ 1;
  const relators = p.relators.map(cyclicallyReduce).filter((r) => r.length > 0);
  const table: Int32Array[] = [new Int32Array(cols).fill(-1)];
  const parent: number[] = [0];
  let defined = 1;
  let live = 1;
  let gaveUp = false;
  let finished = ng === 0;
  let c = 0;
  let r = 0;
  let changed: [number, number][] = [];
  let merged = 0;

  const set = (row: number, k: number, v: number) => {
    table[row][k] = v;
    if (v >= 0) changed.push([row, k]);
  };
  const find = (x: number): number => {
    let root = x;
    while (parent[root] !== root) root = parent[root];
    while (parent[x] !== root) {
      const n = parent[x];
      parent[x] = root;
      x = n;
    }
    return root;
  };
  const define = (from: number, k: number): number => {
    if (table.length >= maxCosets) {
      gaveUp = true;
      return -1;
    }
    const d = table.length;
    table.push(new Int32Array(cols).fill(-1));
    parent.push(d);
    defined++;
    live++;
    set(from, k, d);
    set(d, invCol(k), from);
    return d;
  };
  const coincidence = (a0: number, b0: number) => {
    const queue: [number, number][] = [[a0, b0]];
    while (queue.length) {
      let [a, b] = queue.pop()!;
      a = find(a);
      b = find(b);
      if (a === b) continue;
      if (b < a) [a, b] = [b, a];
      parent[b] = a;
      live--;
      merged++;
      for (let k = 0; k < cols; k++) {
        const tb = table[b][k];
        if (tb < 0) continue;
        table[b][k] = -1;
        if (table[tb][invCol(k)] === b) table[tb][invCol(k)] = -1;
        const ta = table[a][k];
        if (ta < 0) {
          set(a, k, tb);
          if (table[tb][invCol(k)] < 0) set(tb, invCol(k), a);
        } else queue.push([ta, tb]);
      }
    }
  };
  const scanAndFill = (start0: number, w: readonly number[]) => {
    for (;;) {
      if (gaveUp) return;
      const start = find(start0);
      let f = start;
      let i = 0;
      let b = start;
      let j = w.length - 1;
      while (i <= j) {
        const nf = table[f][col(w[i])];
        if (nf < 0) break;
        f = find(nf);
        i++;
      }
      if (i > j) {
        if (f !== b) coincidence(f, b);
        return;
      }
      while (j >= i) {
        const nb = table[b][invCol(col(w[j]))];
        if (nb < 0) break;
        b = find(nb);
        j--;
      }
      if (j < i) {
        coincidence(f, b);
        return;
      }
      if (i === j) {
        set(f, col(w[i]), b);
        set(b, invCol(col(w[i])), f);
        return;
      }
      if (define(f, col(w[i])) < 0) return;
    }
  };

  const report = (kind: CosetStep['kind'], coset: number, relator: number): CosetStep => {
    const out = { kind, coset, relator, changed, merged };
    changed = [];
    merged = 0;
    return out;
  };

  const step = (): CosetStep => {
    if (gaveUp) return report('gave-up', c, -1);
    if (finished) return report('done', c, -1);
    // Skip dead cosets.
    while (c < table.length && find(c) !== c) {
      c++;
      r = 0;
    }
    if (c >= table.length) {
      finished = true;
      return report('done', c, -1);
    }
    const here = c;
    if (r < relators.length) {
      const rel = r;
      scanAndFill(c, relators[r]);
      r++;
      if (find(c) !== c) {
        c++;
        r = 0;
      }
      if (gaveUp) return report('gave-up', here, rel);
      return report('scan', here, rel);
    }
    for (let k = 0; k < cols && !gaveUp; k++) if (table[c][k] < 0) define(c, k);
    c++;
    r = 0;
    if (gaveUp) return report('gave-up', here, -1);
    if (c >= table.length) finished = true;
    return report('fill', here, -1);
  };

  return {
    step,
    finish: () => {
      let last = step();
      while (!finished && !gaveUp) last = step();
      return last;
    },
    get finished() {
      return finished;
    },
    get gaveUp() {
      return gaveUp;
    },
    stats: () => {
      let filled = 0;
      for (let x = 0; x < table.length; x++) if (find(x) === x) for (let k = 0; k < cols; k++) if (table[x][k] >= 0) filled++;
      return { defined, live, filled, columns: cols };
    },
    rows: (limit: number) => {
      const out: { coset: number; row: number[] }[] = [];
      for (let x = 0; x < table.length && out.length < limit; x++)
        if (find(x) === x) out.push({ coset: x, row: Array.from(table[x], (v) => (v < 0 ? -1 : find(v))) });
      return out;
    },
    index: () => (finished && !gaveUp ? (ng === 0 ? 1 : live) : null),
  };
}
