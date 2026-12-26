/** Solids as meshes of flat faces: the regular ones, Conway's operations on any of them, and their symmetry. */
import { cornersOf, facets, orderLoop } from './hull';
import { add, apply, cross, determinant, dot, identity, mean, mix, multiply, norm, scale, sub, unit, type Matrix, type Vec } from './vec';

/** Faces list their corners anticlockwise as seen from outside. */
export interface Mesh {
  points: number[][];
  faces: number[][];
}

/** The convex hull of points in space, as a mesh with only the true corners. */
export function meshFromPoints(points: readonly Vec[]): Mesh {
  const f = facets(points);
  const keep = [...new Set(f.flatMap((g) => g.corners))].sort((a, b) => a - b);
  const index = new Map(keep.map((v, i) => [v, i]));
  return { points: keep.map((i) => points[i].slice()), faces: f.filter((g) => g.corners.length > 2).map((g) => orderLoop(points, g.corners, g.normal).map((i) => index.get(i)!)) };
}
/** The solid cut out by half-spaces, with the wall each face lies on. Null if it is empty round `inside` or unbounded. */
export function meshFromWalls(walls: readonly { normal: Vec; offset: number }[], inside: Vec = [0, 0, 0]): (Mesh & { wall: number[] }) | null {
  if (walls.some((w) => w.offset - dot(w.normal, inside) < 1e-7)) return null;
  const corners = cornersOf(walls, inside);
  if (!corners) return null;
  const points = corners.map((c) => c.point);
  const faces: number[][] = [];
  const wall: number[] = [];
  walls.forEach((w, k) => {
    const on = corners.flatMap((c, i) => (c.walls.includes(k) ? [i] : []));
    if (on.length < 3) return;
    faces.push(orderLoop(points, on, w.normal));
    wall.push(k);
  });
  return { points, faces, wall };
}

export function edgesOf(faces: readonly (readonly number[])[]): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const f of faces)
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      const [p, q] = a < b ? [a, b] : [b, a];
      const key = `${p},${q}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push([p, q]);
      }
    });
  return out;
}
export const counts = (m: Mesh) => ({ V: m.points.length, E: edgesOf(m.faces).length, F: m.faces.length });
/** Area times outward normal of one face, for any flat or slightly bent loop (Newell). */
export function areaVector(points: readonly Vec[], face: readonly number[]): number[] {
  let s = [0, 0, 0];
  for (let i = 1; i + 1 < face.length; i++) s = add(s, cross(sub(points[face[i]], points[face[0]]), sub(points[face[i + 1]], points[face[0]])));
  return scale(s, 0.5);
}
export const faceNormal = (points: readonly Vec[], face: readonly number[]) => unit(areaVector(points, face));
export const surfaceArea = (m: Mesh) => m.faces.reduce((s, f) => s + norm(areaVector(m.points, f)), 0);
/** Signed volume of a closed mesh: positive when faces run anticlockwise seen from outside. */
export function volume(m: Mesh): number {
  let v = 0;
  for (const f of m.faces) for (let i = 1; i + 1 < f.length; i++) v += dot(m.points[f[0]], cross(m.points[f[i]], m.points[f[i + 1]]));
  return v / 6;
}

const G = (1 + Math.sqrt(5)) / 2;
const signs = (v: number[]): number[][] => v.reduce<number[][]>((all, x) => all.flatMap((r) => (x === 0 ? [[...r, 0]] : [[...r, x], [...r, -x]])), [[]]);
const turns = ([a, b, c]: number[]) => [[a, b, c], [b, c, a], [c, a, b]];
const PLATONIC_POINTS = {
  tetrahedron: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  cube: signs([1, 1, 1]),
  octahedron: signs([0, 0, 1]).flatMap(turns),
  dodecahedron: [...signs([1, 1, 1]), ...signs([0, 1 / G, G]).flatMap(turns)],
  icosahedron: signs([0, 1, G]).flatMap(turns),
};
export type PlatonicName = keyof typeof PLATONIC_POINTS;
export const PLATONIC = Object.keys(PLATONIC_POINTS) as PlatonicName[];
/** A regular solid whose edges touch the sphere of radius one. */
export function platonic(name: PlatonicName): Mesh {
  const m = meshFromPoints(PLATONIC_POINTS[name]);
  const [a, b] = edgesOf(m.faces)[0];
  const k = 1 / norm(mix(m.points[a], m.points[b], 0.5));
  return { points: m.points.map((p) => scale(p, k)), faces: m.faces };
}
/** A prism or antiprism on a regular polygon, with all edges alike. */
export function prism(n: number, anti = false): Mesh {
  const r = 0.5 / Math.sin(Math.PI / n);
  const h = anti ? Math.sqrt(Math.max(0, 1 - (2 * r * Math.sin(Math.PI / (2 * n))) ** 2)) / 2 : 0.5;
  const ring = (z: number, twist: number) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * (i + twist)) / n), r * Math.sin((2 * Math.PI * (i + twist)) / n), z]);
  return meshFromPoints([...ring(h, 0), ...ring(-h, anti ? 0.5 : 0)]);
}
export function pyramid(n: number, height = 1): Mesh {
  return meshFromPoints([...Array.from({ length: n }, (_, i) => [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n), -height / 3]), [0, 0, (2 * height) / 3]]);
}

/** Faces round each corner, in order, anticlockwise seen from outside. */
export function aroundCorners(m: Mesh): number[][] {
  const next = new Map<string, number>();
  m.faces.forEach((f, k) => f.forEach((a, i) => next.set(`${a},${f[(i + 1) % f.length]}`, k)));
  return m.points.map((_, v) => {
    const start = m.faces.findIndex((f) => f.includes(v));
    const out: number[] = [];
    let k = start;
    do {
      out.push(k);
      const f = m.faces[k];
      const before = f[(f.indexOf(v) + f.length - 1) % f.length];
      k = next.get(`${v},${before}`) ?? start;
    } while (k !== start && out.length < 1000);
    return out;
  });
}
/** Swap corners and faces: a new corner over each face, a new face round each corner. Uses the polar solid when the middle is inside. */
export function dual(m: Mesh): Mesh {
  const points = m.faces.map((f) => {
    const n = faceNormal(m.points, f);
    const d = dot(n, mean(f.map((i) => m.points[i])));
    return d > 1e-6 ? scale(n, 1 / d) : mean(f.map((i) => m.points[i]));
  });
  return { points, faces: aroundCorners(m) };
}
/** A pyramid on every face, or only on faces with `sides` sides. */
export function kis(m: Mesh, height: number, sides?: number): Mesh {
  const points = m.points.map((p) => p.slice());
  const faces: number[][] = [];
  for (const f of m.faces) {
    if (sides && f.length !== sides) {
      faces.push(f);
      continue;
    }
    points.push(add(mean(f.map((i) => m.points[i])), scale(faceNormal(m.points, f), height)));
    f.forEach((a, i) => faces.push([a, f[(i + 1) % f.length], points.length - 1]));
  }
  return { points, faces };
}
/** Cut every corner off: each edge keeps its middle part, from t to 1 − t. At t = ½ only the middles are left. */
export function truncate(m: Mesh, t = 1 / 3): Mesh {
  const ends = new Map<string, number>();
  const points: number[][] = [];
  const half = t > 0.4999;
  for (const [a, b] of edgesOf(m.faces)) {
    points.push(mix(m.points[a], m.points[b], half ? 0.5 : t));
    ends.set(`${a},${b}`, points.length - 1);
    if (!half) points.push(mix(m.points[b], m.points[a], t));
    ends.set(`${b},${a}`, points.length - 1);
  }
  const faces = m.faces.map((f) => f.flatMap((a, i) => {
    const b = f[(i + 1) % f.length];
    return half ? [ends.get(`${a},${b}`)!] : [ends.get(`${a},${b}`)!, ends.get(`${b},${a}`)!];
  }));
  aroundCorners(m).forEach((round, v) => {
    const cut = round.map((k) => {
      const f = m.faces[k];
      return ends.get(`${v},${f[(f.indexOf(v) + 1) % f.length]}`)!;
    });
    faces.push(cut);
  });
  return { points, faces };
}
export const ambo = (m: Mesh) => truncate(m, 0.5);
/** Pull the faces apart and fill the gaps with squares and new faces at the corners. */
export const expand = (m: Mesh) => ambo(settle(ambo(m)));
/** Five-sided faces twisted round each corner of each face. */
function gyro(m: Mesh): Mesh {
  const points = m.points.map((p) => p.slice());
  const middle = m.faces.map((f) => points.push(mean(f.map((i) => m.points[i]))) - 1);
  const third = new Map<string, number>();
  for (const [a, b] of edgesOf(m.faces)) {
    third.set(`${a},${b}`, points.push(mix(m.points[a], m.points[b], 1 / 3)) - 1);
    third.set(`${b},${a}`, points.push(mix(m.points[b], m.points[a], 1 / 3)) - 1);
  }
  const faces = m.faces.flatMap((f, k) =>
    f.map((a, i) => {
      const b = f[(i + 1) % f.length];
      const z = f[(i + f.length - 1) % f.length];
      return [middle[k], third.get(`${z},${a}`)!, third.get(`${a},${z}`)!, a, third.get(`${a},${b}`)!];
    }),
  );
  return { points, faces };
}
export const snub = (m: Mesh) => dual(settle(gyro(m)));

/**
 * Move the corners until every edge touches the unit sphere, the touching points balance, and every face is flat.
 * Each combinatorial type of convex solid has exactly one such shape, up to turning (Schramm 1992, with
 * Koebe, Andreev and Thurston); this is George Hart's simple way of walking towards it.
 */
export function settle(m: Mesh, rounds = 1500): Mesh {
  let points = m.points.map((p) => p.slice());
  const middle = mean(points);
  const size = points.reduce((s, p) => s + norm(sub(p, middle)), 0) / points.length;
  points = points.map((p) => scale(sub(p, middle), 1 / size));
  const edges = edgesOf(m.faces);
  const big = m.faces.filter((f) => f.length > 3);
  for (let r = 0; r < rounds; r++) {
    let most = 0;
    const touch = [0, 0, 0];
    for (const [a, b] of edges) {
      const [p, q] = [points[a], points[b]];
      const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const t = -dot(p, d) / dot(d, d);
      const c = [p[0] + t * d[0], p[1] + t * d[1], p[2] + t * d[2]];
      const k = norm(c);
      const push = (0.45 * (1 - k)) / Math.max(k, 1e-6);
      most = Math.max(most, Math.abs(1 - k));
      for (let i = 0; i < 3; i++) {
        p[i] += push * c[i] * 0.55;
        q[i] += push * c[i] * 0.55;
        touch[i] += c[i] / edges.length;
      }
    }
    for (const p of points) for (let i = 0; i < 3; i++) p[i] -= touch[i];
    most = Math.max(most, norm(touch));
    for (const f of big) {
      const n = faceNormal(points, f);
      const d = dot(n, mean(f.map((i) => points[i])));
      for (const i of f) {
        const off = d - dot(n, points[i]);
        most = Math.max(most, Math.abs(off));
        for (let j = 0; j < 3; j++) points[i][j] += 0.5 * off * n[j];
      }
    }
    if (most < 1e-9 || !Number.isFinite(most)) break;
  }
  return { points, faces: m.faces };
}
/** How far the corners of any face stand out of its plane, at worst. */
export const bend = (m: Mesh): number => Math.max(...m.faces.map((f) => {
  const n = faceNormal(m.points, f);
  const d = dot(n, mean(f.map((i) => m.points[i])));
  return Math.max(...f.map((i) => Math.abs(dot(n, m.points[i]) - d)));
}));
export const isConvex = (m: Mesh, slack = 1e-6): boolean => m.faces.every((f) => {
  const n = faceNormal(m.points, f);
  const d = dot(n, m.points[f[0]]);
  return m.points.every((p) => dot(n, p) < d + slack);
});

/** The faces met going round each corner, as their numbers of sides in the smallest order: "3.4.5.4". */
export function cornerTypes(m: Mesh): string[] {
  return aroundCorners(m).map((round) => {
    const s = round.map((k) => m.faces[k].length);
    const all = [s, s.slice().reverse()].flatMap((l) => l.map((_, i) => [...l.slice(i), ...l.slice(0, i)]));
    all.sort((a, b) => {
      const i = a.findIndex((v, k) => v !== b[k]);
      return i < 0 ? 0 : a[i] - b[i];
    });
    return all[0].join('.');
  });
}
/**
 * All ways of laying the solid's net of corners and edges onto itself, as permutations of the corners. Those that
 * keep the sense of rotation come first. For a settled solid each is a real turn or reflection.
 */
export function symmetries(m: Mesh): { turns: number[][]; flips: number[][] } {
  const next = new Map<string, number>();
  m.faces.forEach((f) => f.forEach((a, i) => next.set(`${a},${f[(i + 1) % f.length]}`, f[(i + 2) % f.length])));
  const directed = [...next.keys()].map((k) => k.split(',').map(Number) as [number, number]);
  const back = new Map<string, number>();
  m.faces.forEach((f) => f.forEach((a, i) => back.set(`${f[(i + 1) % f.length]},${a}`, f[(i + f.length - 1) % f.length])));
  const [a0, b0] = directed[0];
  const attempt = (a: number, b: number, table: Map<string, number>): number[] | null => {
    const image = new Array<number>(m.points.length).fill(-1);
    image[a0] = a;
    image[b0] = b;
    const queue: [number, number][] = [[a0, b0]];
    const done = new Set<string>();
    while (queue.length) {
      const [p, q] = queue.pop()!;
      const key = `${p},${q}`;
      if (done.has(key)) continue;
      done.add(key);
      const r = next.get(key)!;
      const s = table.get(`${image[p]},${image[q]}`);
      if (s === undefined) return null;
      if (image[r] < 0) image[r] = s;
      else if (image[r] !== s) return null;
      queue.push([q, r], [q, p]);
    }
    return new Set(image).size === image.length ? image : null;
  };
  return {
    turns: directed.map(([a, b]) => attempt(a, b, next)).filter((p): p is number[] => !!p),
    flips: directed.map(([a, b]) => attempt(a, b, back)).filter((p): p is number[] => !!p),
  };
}
/** Which corners can be carried to which: one number for each corner, the same for corners of one kind. */
export function cornerOrbits(m: Mesh): number[] {
  const { turns: t, flips } = symmetries(m);
  return m.points.map((_, v) => Math.min(...[...t, ...flips].map((p) => p[v])));
}

/** The thirteen Archimedean solids, by the faces round a corner, with the names of their duals. */
export const ARCHIMEDEAN: Record<string, { name: string; dual: string; V: number }> = {
  '3.6.6': { name: 'truncated tetrahedron', dual: 'triakis tetrahedron', V: 12 },
  '3.4.3.4': { name: 'cuboctahedron', dual: 'rhombic dodecahedron', V: 12 },
  '3.8.8': { name: 'truncated cube', dual: 'triakis octahedron', V: 24 },
  '4.6.6': { name: 'truncated octahedron', dual: 'tetrakis hexahedron', V: 24 },
  '3.4.4.4': { name: 'rhombicuboctahedron', dual: 'deltoidal icositetrahedron', V: 24 },
  '4.6.8': { name: 'truncated cuboctahedron', dual: 'disdyakis dodecahedron', V: 48 },
  '3.3.3.3.4': { name: 'snub cube', dual: 'pentagonal icositetrahedron', V: 24 },
  '3.5.3.5': { name: 'icosidodecahedron', dual: 'rhombic triacontahedron', V: 30 },
  '3.10.10': { name: 'truncated dodecahedron', dual: 'triakis icosahedron', V: 60 },
  '5.6.6': { name: 'truncated icosahedron', dual: 'pentakis dodecahedron', V: 60 },
  '3.4.5.4': { name: 'rhombicosidodecahedron', dual: 'deltoidal hexecontahedron', V: 60 },
  '4.6.10': { name: 'truncated icosidodecahedron', dual: 'disdyakis triacontahedron', V: 120 },
  '3.3.3.3.5': { name: 'snub dodecahedron', dual: 'pentagonal hexecontahedron', V: 60 },
};
const REGULAR: Record<string, string> = { '3.3.3': 'tetrahedron', '4.4.4': 'cube', '3.3.3.3': 'octahedron', '5.5.5': 'dodecahedron', '3.3.3.3.3': 'icosahedron' };
export type Family = 'platonic' | 'archimedean' | 'catalan' | 'prism' | 'other';
/** The name of a solid, read off its corners and faces. */
export function nameOf(m: Mesh): { name: string; family: Family } | null {
  const one = (s: string[]) => (s.every((t) => t === s[0]) ? s[0] : null);
  const corner = one(cornerTypes(m));
  if (corner) {
    if (REGULAR[corner]) return { name: REGULAR[corner], family: 'platonic' };
    const a = ARCHIMEDEAN[corner];
    if (a && a.V === m.points.length) {
      if (corner === '3.4.4.4' && new Set(cornerOrbits(m)).size > 1) return { name: 'pseudorhombicuboctahedron', family: 'other' };
      return { name: a.name, family: 'archimedean' };
    }
    const n = m.points.length / 2;
    const p = corner.split('.').map(Number).sort((x, y) => x - y);
    if (Number.isInteger(n) && p.length === 3 && [3, 4, n].includes(p[0]) && p.filter((v) => v === 4).length >= 2 && p.includes(n)) return { name: `prism on ${n} sides`, family: 'prism' };
    if (Number.isInteger(n) && p.length === 4 && p[2] === 3 && (p[3] === n)) return { name: `antiprism on ${n} sides`, family: 'prism' };
  }
  const face = one(cornerTypes(dual(m)));
  const c = face && ARCHIMEDEAN[face];
  if (c && c.V === m.faces.length && !(face === '3.4.4.4' && new Set(cornerOrbits(dual(m))).size > 1)) return { name: c.dual, family: 'catalan' };
  return null;
}
/** The rhombicuboctahedron, or its near twin with one cap given an eighth of a turn. */
export function rhombicuboctahedron(turn = 0): Mesh {
  const s = 1 + Math.SQRT2;
  const all = [...signs([1, 1, s]), ...signs([1, s, 1]), ...signs([s, 1, 1])];
  return meshFromPoints(all.map(([x, y, z]) => (z > 1.5 ? [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), z] : [x, y, z])));
}

export type MirrorGroup = '3,3' | '4,3' | '5,3';
/** The three mirrors of a kaleidoscope in space whose angles are 180° divided by p, 3 and 2. */
export function mirrors(group: MirrorGroup): number[][] {
  const p = Number(group[0]);
  const a = [1, 0, 0];
  const b = [-Math.cos(Math.PI / p), Math.sin(Math.PI / p), 0];
  const y = -Math.cos(Math.PI / 3) / b[1];
  return [a, b, [0, y, Math.sqrt(1 - y * y)]];
}
export const reflection = (n: Vec): number[][] => n.map((a, i) => n.map((b, j) => (i === j ? 1 : 0) - 2 * a * b));
/** All the different matrices that products of the given ones make. */
export function generate(start: readonly Matrix[], limit = 20000): number[][][] {
  const n = start[0].length;
  const key = (m: Matrix) => m.map((r) => r.map((v) => Math.round(v * 1e4) + 0).join(',')).join(';');
  const all: number[][][] = [identity(n)];
  const seen = new Set([key(all[0])]);
  for (let i = 0; i < all.length && all.length < limit; i++)
    for (const g of start) {
      const m = multiply(g, all[i]);
      const k = key(m);
      if (!seen.has(k)) {
        seen.add(k);
        all.push(m);
      }
    }
  return all;
}
/** The three corners of the triangle between the mirrors, as directions: opposite mirror 0, 1 and 2. */
export function mirrorTriangle(m: Matrix): number[][] {
  return [0, 1, 2].map((i) => {
    const v = unit(cross(m[(i + 1) % 3], m[(i + 2) % 3]));
    return dot(v, m[i]) < 0 ? scale(v, -1) : v;
  });
}
/** The images of one point in the kaleidoscope, each once. */
export function orbit(group: readonly Matrix[], p: Vec, tolerance = 1e-6): number[][] {
  const out: number[][] = [];
  for (const g of group) {
    const q = apply(g, p);
    if (!out.some((o) => Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) + Math.abs(o[2] - q[2]) < tolerance)) out.push(q);
  }
  return out;
}

/** The angle missing at each corner of a closed mesh: a full turn less the angles that meet there. */
export function missingAngles(m: Mesh): number[] {
  const left = m.points.map(() => 2 * Math.PI);
  for (const f of m.faces)
    f.forEach((v, i) => {
      const a = sub(m.points[f[(i + 1) % f.length]], m.points[v]);
      const b = sub(m.points[f[(i + f.length - 1) % f.length]], m.points[v]);
      let angle = Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b) || 1))));
      // A corner pointing into its own face takes up more than half a turn there.
      if (dot(cross(a, b), faceNormal(m.points, f)) < 0) angle = 2 * Math.PI - angle;
      left[v] -= angle;
    });
  return left;
}

/**
 * Directions from a corner to the edges of `count` flat wedges of one angle, laid side by side and then folded
 * up by `t` (0 flat, 1 closed). Null when the wedges leave no room to fold. In space the wedges are polygons round
 * a corner. In four dimensions they are the solids round an edge, seen along the edge.
 */
export function fan(angle: number, count: number, t: number): number[][] | null {
  if (count * angle > 2 * Math.PI + 1e-9) return null;
  const step = angle + ((2 * Math.PI) / count - angle) * t;
  const out = Math.min(1, Math.sin(angle / 2) / Math.sin(step / 2));
  const up = Math.sqrt(Math.max(0, 1 - out * out));
  return Array.from({ length: count + 1 }, (_, i) => [out * Math.cos(i * step), out * Math.sin(i * step), -up]);
}

const SEEDS: Record<string, PlatonicName> = { T: 'tetrahedron', C: 'cube', O: 'octahedron', D: 'dodecahedron', I: 'icosahedron' };
const STEPS: Record<string, (m: Mesh) => Mesh> = { t: (m) => truncate(m), a: ambo, d: dual, e: expand, s: snub, k: (m) => kis(m, 0.2) };
const made = new Map<string, Mesh>();
/** A solid from its word in Conway's notation, read from the right: "tC" is a cube with its corners cut. */
export function fromWord(word: string): Mesh {
  const old = made.get(word);
  if (old) return old;
  const m = word.length === 1 ? settle(platonic(SEEDS[word])) : settle(STEPS[word[0]](fromWord(word.slice(1))));
  made.set(word, m);
  return m;
}
/** In how many ways the faces of a solid can hang together after cutting: the spanning trees of its faces (Kirchhoff). */
export function countHangings(m: Mesh): number {
  const near = m.faces.map(() => new Map<number, number>());
  const owner = new Map<string, number>();
  m.faces.forEach((f, k) => f.forEach((a, i) => owner.set(`${a},${f[(i + 1) % f.length]}`, k)));
  m.faces.forEach((f, k) => f.forEach((a, i) => {
    const to = owner.get(`${f[(i + 1) % f.length]},${a}`)!;
    near[k].set(to, (near[k].get(to) ?? 0) + 1);
  }));
  return determinant(m.faces.slice(1).map((f, i) => m.faces.slice(1).map((_, j) => (i === j ? f.length : -(near[i + 1].get(j + 1) ?? 0)))));
}
/** A square ring: a solid with a tunnel, sixteen corners and sixteen four-sided faces. */
export function ring(): Mesh {
  const square = (r: number, z: number) => [[r, r, z], [-r, r, z], [-r, -r, z], [r, -r, z]];
  const points = [...square(1, 0.36), ...square(0.45, 0.36), ...square(1, -0.36), ...square(0.45, -0.36)];
  const faces = [0, 1, 2, 3].flatMap((i) => {
    const j = (i + 1) % 4;
    return [[i, j, 4 + j, 4 + i], [8 + i, 12 + i, 12 + j, 8 + j], [8 + i, 8 + j, j, i], [4 + i, 4 + j, 12 + j, 12 + i]];
  });
  return { points, faces };
}
/**
 * Sweep a plane over a solid and count each corner, edge and face when the plane has passed all of it. Each entry
 * is one corner, lowest first, with the edges and faces that are finished there.
 */
export function sweep(m: Mesh, up: Vec): { corner: number; height: number; edges: number; faces: number }[] {
  const height = m.points.map((p) => dot(p, up));
  const top = (l: readonly number[]) => l.reduce((a, b) => (height[b] > height[a] ? b : a));
  const [e, f] = [m.points.map(() => 0), m.points.map(() => 0)];
  for (const l of edgesOf(m.faces)) e[top(l)]++;
  for (const l of m.faces) f[top(l)]++;
  return m.points.map((_, corner) => ({ corner, height: height[corner], edges: e[corner], faces: f[corner] })).sort((a, b) => a.height - b.height);
}
