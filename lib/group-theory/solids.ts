/**
 * Solids and their turning groups. A turn is a 3 × 3 rotation matrix acting on column vectors, in
 * row-major order. Doing A and then B is the matrix product B·A (see the convention in perm.ts).
 */
import { identity } from './perm';
import { fromPerms, type FiniteGroup } from './finite';

export type Vec = readonly [number, number, number];
export type Mat3 = readonly number[];

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const length = (a: Vec) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec): Vec => {
  const l = length(a);
  return l > 1e-12 ? scale(a, 1 / l) : [0, 0, 1];
};
export const mean = (vs: readonly Vec[]): Vec => scale(vs.reduce<Vec>((a, b) => add(a, b), [0, 0, 0]), 1 / Math.max(1, vs.length));

export const UPRIGHT: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const apply = (m: Mat3, v: Vec): Vec => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/** Do a, and b after it. (Not called "then": a module that exports a function of that name cannot be awaited.) */
export function combine(a: Mat3, b: Mat3): Mat3 {
  const out = new Array<number>(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out[3 * r + c] = b[3 * r] * a[c] + b[3 * r + 1] * a[3 + c] + b[3 * r + 2] * a[6 + c];
  return out;
}
export const undo = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** A turn about an axis, anticlockwise when seen from the axis's tip. */
export function turn(axis: Vec, angle: number): Mat3 {
  const [x, y, z] = unit(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}

/** The axis and angle of a rotation, the angle between 0 and π. */
export function axisAngle(m: Mat3): { axis: Vec; angle: number } {
  const c = Math.max(-1, Math.min(1, (m[0] + m[4] + m[8] - 1) / 2));
  const angle = Math.acos(c);
  const v: Vec = [m[7] - m[5], m[2] - m[6], m[3] - m[1]];
  if (length(v) > 1e-5) return { axis: unit(v), angle };
  if (angle < 1) return { axis: [0, 0, 1], angle: 0 };
  // A half-turn: m + 1 is twice the projection onto the axis, so its longest column lies along it.
  const cols: Vec[] = [[m[0] + 1, m[3], m[6]], [m[1], m[4] + 1, m[7]], [m[2], m[5], m[8] + 1]];
  return { axis: unit(cols.reduce((a, b) => (length(b) > length(a) ? b : a))), angle: Math.PI };
}

/** The angle of the turn that takes one position to the other. */
export const angleBetween = (a: Mat3, b: Mat3) => {
  const t = a.reduce((s, v, i) => s + v * b[i], 0);
  // Close to zero the arccosine is inaccurate; the sine form is not.
  const gap = Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / 8);
  return t > 1 ? 2 * Math.asin(Math.min(1, gap)) : Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2)));
};

/** Part of the way, along the shortest turn, from one position to another. */
export function between(a: Mat3, b: Mat3, t: number): Mat3 {
  const { axis, angle } = axisAngle(combine(undo(a), b));
  return combine(a, turn(axis, angle * t));
}

/** Take out the rounding error that builds up over many small turns. */
export function tidy(m: Mat3): Mat3 {
  const x = unit([m[0], m[1], m[2]]);
  const y0: Vec = [m[3], m[4], m[5]];
  const y = unit(sub(y0, scale(x, dot(x, y0))));
  return [...x, ...y, ...cross(x, y)];
}

export interface Solid {
  name: string;
  corners: readonly Vec[];
  /** Corners of each face in order round it, anticlockwise from outside. */
  faces: readonly (readonly number[])[];
  edges: readonly (readonly [number, number])[];
}

/** The faces of the smallest convex solid around the given points. Points inside it are left out. */
export function hull(points: readonly Vec[], tolerance = 1e-6): { faces: number[][]; edges: [number, number][] } {
  const n = points.length;
  const faces: number[][] = [];
  const seen = new Set<string>();
  const middle = mean(points);
  const size = Math.max(1e-9, ...points.map((p) => length(sub(p, middle))));
  const eps = tolerance * size;
  // Gift wrapping: find one face, then the face across each of its sides.
  const wrap = (a: number, b: number): number[] | null => {
    // Turn a plane about the line ab until everything lies on one side.
    let best = -1;
    const ab = sub(points[b], points[a]);
    for (let c = 0; c < n; c++) {
      if (length(cross(ab, sub(points[c], points[a]))) < eps * size) continue;
      if (best < 0) {
        best = c;
        continue;
      }
      const normal = unit(cross(ab, sub(points[best], points[a])));
      if (dot(normal, sub(points[c], points[a])) > eps) best = c;
    }
    if (best < 0) return null;
    const normal = unit(cross(ab, sub(points[best], points[a])));
    const flat: number[] = [];
    for (let c = 0; c < n; c++) {
      const h = dot(normal, sub(points[c], points[a]));
      if (h > 2 * eps) return null;
      if (h > -2 * eps) flat.push(c);
    }
    // Order the corners round the face, keeping only those that stick out.
    const centre = mean(flat.map((i) => points[i]));
    const u = unit(sub(points[a], centre));
    const v = cross(normal, u);
    const angle = (i: number) => Math.atan2(dot(sub(points[i], centre), v), dot(sub(points[i], centre), u));
    const round = flat.sort((i, j) => angle(i) - angle(j));
    return round.filter((p, i) => {
      const before = points[round[(i + round.length - 1) % round.length]];
      const after = points[round[(i + 1) % round.length]];
      return dot(cross(sub(points[p], before), sub(after, points[p])), normal) > eps * eps;
    });
  };
  if (n < 4) return { faces: [], edges: [] };
  // A first edge: the lowest point, and the wrap of a plane about a horizontal line through it.
  const low = points.reduce((k, p, i) => {
    const q = points[k];
    const d = p[2] - q[2] || p[1] - q[1] || p[0] - q[0];
    return Math.abs(p[2] - q[2]) > eps ? (p[2] < q[2] ? i : k) : Math.abs(p[1] - q[1]) > eps ? (p[1] < q[1] ? i : k) : d < 0 ? i : k;
  }, 0);
  let start: number[] | null = null;
  for (let b = 0; b < n && !start; b++) if (b !== low && length(sub(points[b], points[low])) > eps) start = wrap(low, b);
  if (!start || start.length < 3) return { faces: [], edges: [] };
  const key = (f: readonly number[]) => [...f].sort((a, b) => a - b).join();
  const queue = [start];
  seen.add(key(start));
  for (const f of queue) {
    faces.push(f);
    if (faces.length > 4 * n) return { faces: [], edges: [] };
    for (let i = 0; i < f.length; i++) {
      const next = wrap(f[(i + 1) % f.length], f[i]);
      if (!next || next.length < 3 || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  const edges = new Map<string, [number, number]>();
  for (const f of faces) f.forEach((a, i) => {
    const b = f[(i + 1) % f.length];
    edges.set(a < b ? `${a},${b}` : `${b},${a}`, a < b ? [a, b] : [b, a]);
  });
  return { faces, edges: [...edges.values()] };
}

const PHI = (1 + Math.sqrt(5)) / 2;
const signs = (v: Vec): Vec[] => {
  const out = new Map<string, Vec>();
  for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) {
    const w: Vec = [a * v[0] + 0, b * v[1] + 0, c * v[2] + 0];
    out.set(w.join(), w);
  }
  return [...out.values()];
};
const round3 = (v: Vec): Vec[] => [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]];

function build(name: string, raw: readonly Vec[]): Solid {
  const size = Math.max(...raw.map(length));
  const corners = raw.map((v) => scale(v, 1 / size));
  return { name, corners, ...hull(corners) };
}

export const SOLID_NAMES = ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron', 'brick', 'prism', 'pyramid'] as const;
export type SolidName = (typeof SOLID_NAMES)[number];
const make: Record<SolidName, () => Solid> = {
  tetrahedron: () => build('tetrahedron', [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]),
  cube: () => build('cube', signs([1, 1, 1])),
  octahedron: () => build('octahedron', round3([1, 0, 0]).flatMap(signs)),
  dodecahedron: () => build('dodecahedron', [...signs([1, 1, 1]), ...round3([0, 1 / PHI, PHI]).flatMap(signs)]),
  icosahedron: () => build('icosahedron', round3([0, 1, PHI]).flatMap(signs)),
  brick: () => build('brick', signs([1.5, 1, 0.62])),
  prism: () => build('prism', [0, 1, 2].flatMap((k) => [1, -1].map((z): Vec => [Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3), 0.75 * z]))),
  pyramid: () => {
    const base = [0, 1, 2, 3].map((k): Vec => [Math.cos((Math.PI * k) / 2), Math.sin((Math.PI * k) / 2), -0.45]);
    return build('pyramid', [...base, [0, 0, 1.05]]);
  },
};
const solids = new Map<SolidName, Solid>();
export function solid(name: SolidName): Solid {
  let s = solids.get(name);
  if (!s) solids.set(name, (s = make[name]()));
  return s;
}

/** Where a turn sends each of the points, or null if it does not land them on themselves. */
export function permOf(m: Mat3, points: readonly Vec[], tolerance = 1e-4): number[] | null {
  const out: number[] = [];
  for (const p of points) {
    const q = apply(m, p);
    const i = points.findIndex((r) => length(sub(q, r)) < tolerance);
    if (i < 0) return null;
    out.push(i);
  }
  return new Set(out).size === points.length ? out : null;
}

export interface TurnGroup {
  /** Every turn that lands the solid on itself, the identity first. */
  turns: readonly Mat3[];
  /** The same turns as a multiplication table; perms act on the solid's corners. */
  group: FiniteGroup;
}

/**
 * Every turn that lands the solid on itself, found by trying: send one corner and a neighbour of it
 * to every other corner and neighbour, and keep the turns that carry all the corners along.
 */
export function turnsOf(s: Solid): TurnGroup {
  const [a, b] = s.edges[0];
  const frame = (p: Vec, q: Vec): Mat3 | null => {
    const z = cross(p, q);
    if (length(z) < 1e-6) return null;
    const x = unit(p);
    const w = unit(z);
    const y = cross(w, x);
    return [x[0], y[0], w[0], x[1], y[1], w[1], x[2], y[2], w[2]];
  };
  const home = frame(s.corners[a], s.corners[b])!;
  const found = new Map<string, { m: Mat3; p: number[] }>();
  for (const [u, v] of s.edges.flatMap(([i, j]) => [[i, j], [j, i]])) {
    if (Math.abs(length(s.corners[u]) - length(s.corners[a])) > 1e-6 || Math.abs(length(s.corners[v]) - length(s.corners[b])) > 1e-6) continue;
    if (Math.abs(dot(s.corners[u], s.corners[v]) - dot(s.corners[a], s.corners[b])) > 1e-6) continue;
    const to = frame(s.corners[u], s.corners[v]);
    if (!to) continue;
    const m = combine(undo(home), to);
    const p = permOf(m, s.corners);
    if (p) found.set(p.join(), { m, p });
  }
  const all = [...found.values()];
  // List them with the identity first, in the order that products of a few generators reach them.
  const gens: number[][] = [];
  let G = fromPerms([identity(s.corners.length)])!;
  const byAngle = [...all].sort((x, y) => axisAngle(x.m).angle - axisAngle(y.m).angle);
  for (const { p } of byAngle) {
    if (G.perms!.some((q) => q.join() === p.join())) continue;
    gens.push(p);
    G = fromPerms(gens)!;
  }
  return { turns: G.perms!.map((p) => found.get(p.join())!.m), group: G };
}
const turnCache = new Map<SolidName, TurnGroup>();
export function turnGroup(name: SolidName): TurnGroup {
  let g = turnCache.get(name);
  if (!g) turnCache.set(name, (g = turnsOf(solid(name))));
  return g;
}

/** The turn of the list nearest to a position, and how far off it is. */
export function nearestTurn(turns: readonly Mat3[], m: Mat3): { index: number; angle: number } {
  let index = 0;
  let angle = Infinity;
  turns.forEach((t, i) => {
    const d = angleBetween(t, m);
    if (d < angle) [index, angle] = [i, d];
  });
  return { index, angle };
}

/** Say what a turn's axis goes through: a corner, the middle of an edge, or the middle of a face. */
export function describeTurn(s: Solid, m: Mat3): { angle: number; through: 'corner' | 'edge' | 'face' | null; axis: Vec } {
  const { axis, angle } = axisAngle(m);
  if (angle < 1e-6) return { angle: 0, through: null, axis };
  const along = (p: Vec) => length(p) > 1e-6 && Math.abs(Math.abs(dot(unit(p), axis)) - 1) < 1e-6;
  const through = s.faces.some((f) => along(mean(f.map((i) => s.corners[i])))) ? 'face' : s.corners.some(along) ? 'corner' : s.edges.some(([a, b]) => along(mean([s.corners[a], s.corners[b]]))) ? 'edge' : null;
  return { angle: Math.round((angle * 180) / Math.PI), through, axis };
}

/** The permutation of things such as faces, edges or diagonals that a turn makes, given the middle of each. */
export const actionOn = (turns: readonly Mat3[], middles: readonly Vec[]): number[][] => turns.map((m) => permOf(m, middles) ?? identity(middles.length));

/** Lines through the centre: each is given by a direction, and turned round it is the same line. */
export function actionOnLines(turns: readonly Mat3[], lines: readonly Vec[]): number[][] {
  return turns.map((m) => lines.map((l) => {
    const q = apply(m, l);
    return lines.findIndex((r) => Math.abs(Math.abs(dot(unit(q), unit(r))) - 1) < 1e-6);
  }));
}

/** Points that a group of turns can carry a point to, without repeats. */
export function pointOrbit(turns: readonly Mat3[], p: Vec, tolerance = 1e-6): Vec[] {
  const out: Vec[] = [];
  for (const m of turns) {
    const q = apply(m, p);
    if (!out.some((r) => length(sub(q, r)) < tolerance)) out.push(q);
  }
  return out;
}

