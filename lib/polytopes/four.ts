/** Four dimensions: the six regular shapes, turning in six planes, looking at them from our space, and cutting through them. */
import { facets, faceLattice, orderLoop } from './hull';
import { apply, cross, dist, dot, identity, mean, mix, multiply, norm, reduce, scale, sub, turnPlane, unit, type Matrix, type Vec } from './vec';

export interface Shape4 {
  points: number[][];
  edges: [number, number][];
  /** Flat faces, corners in order round the edge. */
  faces: number[][];
  /** The solids it is made of, as lists of faces and of corners. */
  cells: { faces: number[]; corners: number[]; normal: number[] }[];
}
const signed = (v: number[]): number[][] => v.reduce<number[][]>((all, x) => all.flatMap((r) => (x === 0 ? [[...r, 0]] : [[...r, x], [...r, -x]])), [[]]);
function evenOrders(v: number[]): number[][] {
  const out: number[][] = [];
  const go = (rest: number[], got: number[], odd: boolean) => {
    if (!rest.length) {
      if (!odd) out.push(got.map((i) => v[i]));
      return;
    }
    rest.forEach((x, k) => go(rest.filter((_, j) => j !== k), [...got, x], odd !== (k % 2 === 1)));
  };
  go([0, 1, 2, 3], [], false);
  return out;
}

/** Corners of a flat polygon in space of any dimension, in order round their middle. */
function loop(points: readonly Vec[], corners: readonly number[]): number[] {
  if (corners.length === 3) return corners.slice();
  const c = mean(corners.map((i) => points[i]));
  const u = unit(sub(points[corners[0]], c));
  let v: number[] = [];
  for (const i of corners.slice(1)) {
    const w = sub(points[i], c);
    v = sub(w, scale(u, dot(w, u)));
    if (norm(v) > 1e-6 * norm(w)) break;
  }
  v = unit(v);
  const angle = (i: number) => Math.atan2(dot(sub(points[i], c), v), dot(sub(points[i], c), u));
  return corners.slice().sort((a, b) => angle(a) - angle(b));
}
/** The whole anatomy of a shape in four dimensions from the corners of its cells. */
export function anatomy(points: number[][], cells: readonly (readonly number[])[]): Shape4 {
  const [, edges, faces] = faceLattice(cells, 4);
  const sorted = cells.map((c) => c.slice().sort((a, b) => a - b));
  const holder = new Map<number, number[]>();
  sorted.forEach((c, k) => c.forEach((v) => holder.set(v, [...(holder.get(v) ?? []), k])));
  const cellFaces: number[][] = sorted.map(() => []);
  faces.forEach((f, i) => {
    for (const k of holder.get(f[0])!) if (f.every((v) => sorted[k].includes(v))) cellFaces[k].push(i);
  });
  return {
    points,
    edges: edges as [number, number][],
    faces: faces.map((f) => loop(points, f)),
    cells: sorted.map((corners, k) => ({ corners, faces: cellFaces[k], normal: unit(mean(corners.map((i) => points[i]))) })),
  };
}
const fromPoints = (points: number[][]): Shape4 => anatomy(points, facets(points).map((f) => f.corners));
/** Swap corners with cells: a corner at the middle of each cell. */
export function dual4(s: Shape4): Shape4 {
  const points = s.cells.map((c) => mean(c.corners.map((i) => s.points[i])));
  const size = norm(points[0]);
  return anatomy(points.map((p) => scale(p, 1 / size)), s.points.map((_, v) => s.cells.flatMap((c, k) => (c.corners.includes(v) ? [k] : []))));
}

export type RegularId = '5' | '8' | '16' | '24' | '120' | '600';
export const REGULAR4: Record<RegularId, { name: string; other: string; symbol: string; cell: string; counts: [number, number, number, number]; perEdge: number; dual: RegularId }> = {
  '5': { name: '5-cell', other: 'simplex', symbol: '{3, 3, 3}', cell: 'tetrahedra', counts: [5, 10, 10, 5], perEdge: 3, dual: '5' },
  '8': { name: '8-cell', other: 'tesseract', symbol: '{4, 3, 3}', cell: 'cubes', counts: [16, 32, 24, 8], perEdge: 3, dual: '16' },
  '16': { name: '16-cell', other: 'cross-polytope', symbol: '{3, 3, 4}', cell: 'tetrahedra', counts: [8, 24, 32, 16], perEdge: 4, dual: '8' },
  '24': { name: '24-cell', other: 'octaplex', symbol: '{3, 4, 3}', cell: 'octahedra', counts: [24, 96, 96, 24], perEdge: 3, dual: '24' },
  '120': { name: '120-cell', other: 'dodecaplex', symbol: '{5, 3, 3}', cell: 'dodecahedra', counts: [600, 1200, 720, 120], perEdge: 3, dual: '600' },
  '600': { name: '600-cell', other: 'tetraplex', symbol: '{3, 3, 5}', cell: 'tetrahedra', counts: [120, 720, 1200, 600], perEdge: 5, dual: '120' },
};
export const REGULAR4_IDS = Object.keys(REGULAR4).sort((a, b) => Number(a) - Number(b)) as RegularId[];
const kept = new Map<RegularId, Shape4>();
/** A regular shape with its corners at distance one from the middle. Worked out once and kept. */
export function regular4(id: RegularId): Shape4 {
  const old = kept.get(id);
  if (old) return old;
  let s: Shape4;
  if (id === '5') {
    const r = 1 / Math.sqrt(5);
    s = fromPoints([[1, 1, 1, -r], [1, -1, -1, -r], [-1, 1, -1, -r], [-1, -1, 1, -r], [0, 0, 0, 4 * r]].map((p) => unit(p)));
  } else if (id === '8') s = fromPoints(signed([0.5, 0.5, 0.5, 0.5]));
  else if (id === '16') s = fromPoints(identity(4).flatMap((p) => [p, scale(p, -1)]));
  else if (id === '24') s = fromPoints([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].flatMap(([i, j]) => signed([0, 1, 2, 3].map((k) => (k === i || k === j ? Math.SQRT1_2 : 0)))));
  else if (id === '600') {
    const g = (1 + Math.sqrt(5)) / 2;
    s = fromPoints([...signed([0.5, 0.5, 0.5, 0.5]), ...identity(4).flatMap((p) => [p, scale(p, -1)]), ...evenOrders([g / 2, 0.5, 1 / (2 * g), 0]).flatMap((p) => signed(p))]);
  } else s = dual4(regular4('600'));
  kept.set(id, s);
  return s;
}

/** The six planes that can be turned in four dimensions. The first three are the turns of ordinary space. */
export const PLANES = [
  { name: 'xy', axes: [0, 1], outer: false },
  { name: 'xz', axes: [0, 2], outer: false },
  { name: 'yz', axes: [1, 2], outer: false },
  { name: 'xw', axes: [0, 3], outer: true },
  { name: 'yw', axes: [1, 3], outer: true },
  { name: 'zw', axes: [2, 3], outer: true },
] as const;
export const turn4 = (m: Matrix, plane: number, angle: number): number[][] => multiply(turnPlane(4, PLANES[plane].axes[0], PLANES[plane].axes[1], angle), m);

export type Look = 'perspective' | 'stereographic' | 'flat';
/** From four dimensions to three. `far` is the distance of the eye along w; stereographic light comes from the point w = 1. */
export function toSpace(p: Vec, look: Look, far = 2.2): number[] {
  const k = look === 'flat' ? 1 : look === 'perspective' ? (far * 0.72) / (far - p[3]) : 1 / Math.max(0.02, 1 - p[3] / Math.max(1e-9, norm(p)));
  return [p[0] * k, p[1] * k, p[2] * k];
}
/** An arc of the great circle between two points of the sphere, as points of space: straight edges bulge under stereographic light. */
export function arc(a: Vec, b: Vec, steps: number): number[][] {
  return Array.from({ length: steps + 1 }, (_, i) => toSpace(unit(mix(a, b, i / steps)), 'stereographic'));
}

export interface Slice {
  /** One convex solid for each cell that is cut, faces in order; `cell` tells which. */
  polygons: { cell: number; points: number[][] }[];
  corners: number;
}
/**
 * The part of a shape in the space w = level: each cell that crosses is cut in a flat polygon, and together
 * the polygons close up into a solid. Points come back without their w.
 */
export function slice4(shape: Shape4, turned: readonly Vec[], level: number): Slice {
  // A level that hits corners exactly would give broken polygons; a hair to the side it does not.
  const h = turned.some((p) => Math.abs(p[3] - level) < 1e-7) ? level + 2.3e-7 : level;
  const cut = new Map<number, number[]>();
  shape.edges.forEach(([a, b], k) => {
    const [p, q] = [turned[a], turned[b]];
    if (p[3] < h === q[3] < h) return;
    cut.set(k, mix(p, q, (h - p[3]) / (q[3] - p[3])).slice(0, 3));
  });
  const place = new Map(shape.edges.map(([a, b], k) => [`${Math.min(a, b)},${Math.max(a, b)}`, k]));
  const chord = new Map<number, [number, number]>();
  shape.faces.forEach((f, i) => {
    const hit: number[] = [];
    f.forEach((a, j) => {
      const b = f[(j + 1) % f.length];
      const e = place.get(`${Math.min(a, b)},${Math.max(a, b)}`)!;
      if (cut.has(e)) hit.push(e);
    });
    if (hit.length === 2) chord.set(i, [hit[0], hit[1]]);
  });
  const polygons: Slice['polygons'] = [];
  shape.cells.forEach((c, cell) => {
    const near = new Map<number, number[]>();
    for (const f of c.faces) {
      const s = chord.get(f);
      if (!s) continue;
      near.set(s[0], [...(near.get(s[0]) ?? []), s[1]]);
      near.set(s[1], [...(near.get(s[1]) ?? []), s[0]]);
    }
    if (near.size < 3) return;
    const start = near.keys().next().value!;
    const path = [start];
    let before = -1;
    let at = start;
    while (path.length <= near.size) {
      const next = near.get(at)!.find((e) => e !== before);
      if (next === undefined || next === start) break;
      path.push(next);
      [before, at] = [at, next];
    }
    polygons.push({ cell, points: path.map((e) => cut.get(e)!) });
  });
  return { polygons, corners: cut.size };
}
/** Volume of a closed slice, by cones from its middle. */
export function sliceVolume(s: Slice): number {
  const all = s.polygons.flatMap((p) => p.points);
  if (!all.length) return 0;
  const c = mean(all);
  return s.polygons.reduce((v, { points: p }) => {
    let t = 0;
    for (let i = 1; i + 1 < p.length; i++) t += dot(sub(p[0], c), cross(sub(p[i], c), sub(p[i + 1], c)));
    return v + Math.abs(t) / 6;
  }, 0);
}

/** How many steps from a first cell each cell is, stepping through shared faces. */
export function cellSteps(s: Shape4, from = 0): number[] {
  const step = new Array<number>(s.cells.length).fill(-1);
  const sides = new Map<number, number[]>();
  s.cells.forEach((c, k) => c.faces.forEach((f) => sides.set(f, [...(sides.get(f) ?? []), k])));
  step[from] = 0;
  const queue = [from];
  for (const k of queue) for (const f of s.cells[k].faces) for (const j of sides.get(f)!) if (step[j] < 0) {
    step[j] = step[k] + 1;
    queue.push(j);
  }
  return step;
}
/** Cells sorted by how far their middles are from the first cell's middle, in shells of equal distance. */
export function cellShells(s: Shape4, from = 0): number[][] {
  const height = s.cells.map((c) => Math.round(dot(c.normal, s.cells[from].normal) * 1e5) / 1e5);
  return [...new Set(height)].sort((a, b) => b - a).map((h) => height.flatMap((x, i) => (x === h ? [i] : [])));
}

/** The turn that brings one direction to another and leaves alone everything at right angles to both. */
export function carry(from: Vec, to: Vec): number[][] {
  const a = unit(from);
  const b = unit(to);
  const c = dot(a, b);
  const n = a.length;
  if (c < -1 + 1e-9) {
    const other = reduce([a], 1e-9).kernel[0];
    const u = unit(sub(other, scale(a, dot(other, a))));
    return identity(n).map((row, i) => row.map((v, j) => v - 2 * a[i] * a[j] - 2 * u[i] * u[j]));
  }
  return identity(n).map((row, i) => row.map((v, j) => v + 2 * b[i] * a[j] - ((a[i] + b[i]) * (a[j] + b[j])) / (1 + c)));
}

/**
 * The tesseract's eight cubes, unfolded into our space and folding back up. `t` runs from 0 (flat: a cross of
 * eight cubes) to 1 (closed). Each cube turns about the square it shares with the cube before it.
 */
export function foldTesseract(t: number): { cube: number; points: number[][] }[] {
  const angle = (Math.PI / 2) * t;
  const base = signed([0.5, 0.5, 0.5]).map((p) => [...p, 0]);
  const cubes = [{ cube: 0, points: base }];
  // Turn a copy of a cube about its face on the side `axis`,`side`, from lying flat beyond it to standing up in w.
  const hinge = (axis: number, side: number, angleNow: number) => (p: number[]) => {
    const out = p.slice();
    const along = side * p[axis] - 0.5;
    out[axis] = side * (0.5 + along * Math.cos(angleNow) - p[3] * Math.sin(angleNow));
    out[3] = along * Math.sin(angleNow) + p[3] * Math.cos(angleNow);
    return out;
  };
  let n = 1;
  for (const axis of [0, 1, 2]) for (const side of [1, -1]) {
    const beyond = base.map((p) => p.map((v, i) => (i === axis ? v + side : v)));
    cubes.push({ cube: n++, points: beyond.map(hinge(axis, side, angle)) });
    if (axis === 2 && side === -1) {
      // The eighth cube hangs below the lowest: it turns with it, and once more about their common square.
      const last = base.map((p) => p.map((v, i) => (i === 2 ? v - 2 : v)));
      const second = last.map((p) => {
        const out = p.slice();
        const along = -p[2] - 1.5;
        out[2] = -(1.5 + along * Math.cos(angle));
        out[3] = along * Math.sin(angle);
        return out;
      });
      cubes.push({ cube: n++, points: second.map(hinge(2, -1, angle)) });
    }
  }
  return cubes;
}
/** Faces of a cube whose corners are listed as `signed` lists them. */
export const CUBE_FACES: number[][] = (() => {
  const base = signed([0.5, 0.5, 0.5]);
  return [0, 1, 2].flatMap((axis) => [1, -1].map((s) => {
    const n = [0, 1, 2].map((i) => (i === axis ? s : 0));
    return orderLoop(base, base.flatMap((p, i) => (p[axis] * s > 0 ? [i] : [])), n);
  }));
})();

/** The cube of any dimension, pulled out one direction at a time: `lengths` are its sides. */
export function box(lengths: readonly number[]): { points: number[][]; edges: { ends: [number, number]; axis: number }[]; squares: number[][] } {
  const n = lengths.length;
  const points = Array.from({ length: 2 ** n }, (_, i) => lengths.map((l, k) => ((i >> k) & 1 ? l / 2 : -l / 2)));
  const edges = points.flatMap((_, i) => lengths.flatMap((_l, k) => ((i >> k) & 1 ? [] : [{ ends: [i, i | (1 << k)] as [number, number], axis: k }])));
  const squares: number[][] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let i = 0; i < 2 ** n; i++) if (!((i >> a) & 1) && !((i >> b) & 1)) squares.push([i, i | (1 << a), i | (1 << a) | (1 << b), i | (1 << b)]);
  return { points, edges, squares };
}
/** How many faces of dimension k an n-dimensional cube has. */
export const cubeFaces = (n: number, k: number): number => {
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return Math.round(c) * 2 ** (n - k);
};

/** The angle between two neighbouring faces of a regular solid with p-sided faces, q at a corner. */
export const dihedral = (p: number, q: number): number => 2 * Math.asin(Math.cos(Math.PI / q) / Math.sin(Math.PI / p));
/** Every way to put r copies of a regular solid round an edge with room to spare, and the shape in four dimensions it gives. */
export function roomRoundAnEdge(p: number, q: number, r: number): { angle: number; left: number; id: RegularId | null } {
  const angle = dihedral(p, q);
  const left = 2 * Math.PI - r * angle;
  const id = REGULAR4_IDS.find((k) => REGULAR4[k].symbol === `{${p}, ${q}, ${r}}`) ?? null;
  return { angle, left, id: left > 1e-9 ? id : null };
}
export const turnAll = (m: Matrix, pts: readonly Vec[]): number[][] => pts.map((p) => apply(m, p));
export const sameLength = (s: Shape4): boolean => {
  const l = s.edges.map(([a, b]) => dist(s.points[a], s.points[b]));
  return Math.max(...l) - Math.min(...l) < 1e-9;
};
