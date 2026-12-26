/** Cutting a solid along edges and laying it flat, overlaps found honestly; and shortest walks over a surface. */
import { edgesOf, faceNormal, type Mesh } from './solids';
import { add, apply, cross, dist, dot, sub, turnAbout, unit, type Vec } from './vec';

type P2 = readonly [number, number];
/** For each face its neighbours across each side, in the order of its corners. */
export function neighbours(faces: readonly (readonly number[])[]): number[][] {
  const owner = new Map<string, number>();
  faces.forEach((f, k) => f.forEach((a, i) => owner.set(`${a},${f[(i + 1) % f.length]}`, k)));
  return faces.map((f) => f.map((a, i) => owner.get(`${f[(i + 1) % f.length]},${a}`) ?? -1));
}

/** How the faces hang together after cutting: each face's parent, −1 for the one that stays on the table. */
export type Hanging = number[];
/** Hang faces from their neighbours starting at `root`; `pick` chooses the next open side to follow. */
export function hang(mesh: Mesh, root: number, pick: (open: { from: number; to: number }[]) => number): Hanging {
  const near = neighbours(mesh.faces);
  const parent: Hanging = mesh.faces.map(() => -1);
  const done = new Set([root]);
  let open = near[root].map((to) => ({ from: root, to }));
  while (open.length) {
    const { from, to } = open.splice(pick(open), 1)[0];
    if (done.has(to)) continue;
    parent[to] = from;
    done.add(to);
    open = open.filter((o) => o.to !== to).concat(near[to].filter((k) => !done.has(k)).map((k) => ({ from: to, to: k })));
  }
  return parent;
}
export const starHanging = (mesh: Mesh, root: number): Hanging => hang(mesh, root, () => 0);
export const stringHanging = (mesh: Mesh, root: number): Hanging => hang(mesh, root, (o) => o.length - 1);
export const randomHanging = (mesh: Mesh, root: number, rnd: () => number): Hanging => hang(mesh, root, (o) => Math.floor(rnd() * o.length));
/** Cut, at every corner but the highest, the edge that climbs most steeply along `up`; hang the faces by what is left. */
export function steepestHanging(mesh: Mesh, root: number, up: Vec): Hanging {
  const cut = new Set<string>();
  const height = mesh.points.map((p) => dot(p, up));
  const top = height.indexOf(Math.max(...height));
  const edges = edgesOf(mesh.faces);
  mesh.points.forEach((p, v) => {
    if (v === top) return;
    let best = -Infinity;
    let key = '';
    for (const [a, b] of edges) {
      if (a !== v && b !== v) continue;
      const slope = dot(unit(sub(mesh.points[a === v ? b : a], p)), up);
      if (slope > best) [best, key] = [slope, `${a},${b}`];
    }
    cut.add(key);
  });
  const near = neighbours(mesh.faces);
  const parent: Hanging = mesh.faces.map(() => -1);
  const seen = new Set([root]);
  const queue = [root];
  for (const k of queue) {
    const f = mesh.faces[k];
    f.forEach((a, i) => {
      const b = f[(i + 1) % f.length];
      const to = near[k][i];
      if (seen.has(to) || cut.has(`${Math.min(a, b)},${Math.max(a, b)}`)) return;
      seen.add(to);
      parent[to] = k;
      queue.push(to);
    });
  }
  return seen.size === mesh.faces.length ? parent : starHanging(mesh, root);
}
/** Hang one face, with everything below it, from another of its neighbours. The same hanging if there is no other. */
export function rehang(mesh: Mesh, parent: Hanging, face: number): Hanging {
  if (parent[face] < 0) return parent;
  const below = new Set([face]);
  let grew = true;
  while (grew) {
    grew = false;
    parent.forEach((p, k) => {
      if (below.has(p) && !below.has(k)) {
        below.add(k);
        grew = true;
      }
    });
  }
  const choices = neighbours(mesh.faces)[face].filter((k) => !below.has(k));
  const at = choices.indexOf(parent[face]);
  return choices.length < 2 ? parent : parent.map((p, k) => (k === face ? choices[(at + 1) % choices.length] : p));
}

/** Every face's corners in space when each hinge has been opened by a part `t` of the way to flat. */
export function openUp(mesh: Mesh, parent: Hanging, t: number): number[][][] {
  const root = parent.indexOf(-1);
  const children = mesh.faces.map(() => [] as number[]);
  parent.forEach((p, k) => p >= 0 && children[p].push(k));
  const normals = mesh.faces.map((f) => faceNormal(mesh.points, f));
  const out: number[][][] = mesh.faces.map(() => []);
  const visit = (k: number, move: (p: Vec) => number[]) => {
    out[k] = mesh.faces[k].map((i) => move(mesh.points[i]));
    for (const c of children[k]) {
      const f = mesh.faces[k];
      const i = f.findIndex((a, j) => {
        const g = mesh.faces[c];
        const at = g.indexOf(a);
        return at >= 0 && g[(at + g.length - 1) % g.length] === f[(j + 1) % f.length];
      });
      const [a, b] = [mesh.points[f[i]], mesh.points[f[(i + 1) % f.length]]];
      const axis = unit(sub(b, a));
      const angle = Math.atan2(dot(cross(normals[c], normals[k]), axis), dot(normals[c], normals[k]));
      const m = turnAbout(axis, angle * t);
      visit(c, (p) => move(add(a, apply(m, sub(p, a)))));
    }
  };
  visit(root, (p) => p.slice());
  return out;
}
/** The flat net, as polygons of the plane of the face that stays put. */
export function net(mesh: Mesh, parent: Hanging): P2[][] {
  const root = parent.indexOf(-1);
  const f = mesh.faces[root];
  const n = faceNormal(mesh.points, f);
  const u = unit(sub(mesh.points[f[1]], mesh.points[f[0]]));
  const v = cross(n, u);
  return openUp(mesh, parent, 1).map((loop) => loop.map((p): P2 => [dot(p, u), dot(p, v)]));
}
/** Whether two convex polygons share more than a border. */
export function overlap(a: readonly P2[], b: readonly P2[], slack = 1e-7): boolean {
  for (const poly of [a, b])
    for (let i = 0; i < poly.length; i++) {
      const [p, q] = [poly[i], poly[(i + 1) % poly.length]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, ny] = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
      const range = (s: readonly P2[]) => s.reduce<[number, number]>(([lo, hi], [x, y]) => [Math.min(lo, x * nx + y * ny), Math.max(hi, x * nx + y * ny)], [Infinity, -Infinity]);
      const [ra, rb] = [range(a), range(b)];
      if (ra[1] <= rb[0] + slack || rb[1] <= ra[0] + slack) return false;
    }
  return true;
}
/** Pairs of faces that lie over one another in a net. */
export function overlaps(polygons: readonly (readonly P2[])[]): [number, number][] {
  const boxes = polygons.map((p) => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]);
  const out: [number, number][] = [];
  for (let i = 0; i < polygons.length; i++) for (let j = i + 1; j < polygons.length; j++) {
    const [a, b] = [boxes[i], boxes[j]];
    if (a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]) continue;
    if (overlap(polygons[i], polygons[j])) out.push([i, j]);
  }
  return out;
}

export interface Walk {
  length: number;
  /** Faces crossed, in order. */
  faces: number[];
  /** Points of the walk in space: the start, each edge crossing, the end. */
  points: number[][];
  /** The faces laid flat along the walk, with the straight line. */
  flat: P2[][];
  line: [P2, P2];
}
/** A point of a face, held to its plane. */
export interface Spot {
  face: number;
  point: number[];
}
/**
 * The shortest walks over a convex solid. Faces are unrolled one after another, keeping only the part of each
 * side that a straight line from the start can still reach; a shortest walk crosses each face at most once.
 * Returns the best walk for every different row of faces, shortest first.
 */
export function shortestWalks(mesh: Mesh, from: Spot, to: Spot, keep = 4): Walk[] {
  const { points, faces } = mesh;
  const near = neighbours(faces);
  const lengths = faces.map((f) => f.map((a, i) => dist(points[a], points[f[(i + 1) % f.length]])));
  const local = (k: number, p: Vec): P2 => {
    const f = faces[k];
    const u = unit(sub(points[f[1]], points[f[0]]));
    const v = cross(faceNormal(points, f), u);
    const w = sub(p, points[f[0]]);
    return [dot(w, u), dot(w, v)];
  };
  const own = faces.map((f, k) => f.map((i) => local(k, points[i])));
  const target = local(to.face, to.point);
  const s = local(from.face, from.point);
  const found: Walk[] = [];
  let bound = Infinity;
  const side = (o: P2, a: P2, p: P2) => (a[0] - o[0]) * (p[1] - o[1]) - (a[1] - o[1]) * (p[0] - o[0]);
  const visit = (k: number, place: (p: P2) => P2, right: P2 | null, left: P2 | null, path: number[], flat: P2[][], doors: [number, number][]) => {
    const here = own[k].map(place);
    const trail = [...flat, here];
    if (k === to.face) {
      const e = place(target);
      if (!right || !left || (side(s, right, e) >= -1e-9 && side(s, left, e) <= 1e-9)) {
        const length = Math.hypot(e[0] - s[0], e[1] - s[1]);
        const crossing = doors.map(([a, b], i) => {
          const f = trail[i];
          const g = faces[path[i]];
          const [p, q] = [f[g.indexOf(a)], f[g.indexOf(b)]];
          const [da, db] = [side(s, e, p), side(s, e, q)];
          const t = Math.abs(da - db) > 1e-14 ? Math.max(0, Math.min(1, da / (da - db))) : 0.5;
          return points[a].map((v, j) => v + (points[b][j] - v) * t);
        });
        found.push({ length, faces: path, points: [from.point, ...crossing, to.point], flat: trail, line: [s, e] });
        found.sort((x, y) => x.length - y.length);
        if (found.length >= keep) bound = found[keep - 1].length;
      }
      if (path.length > 1) return;
    }
    const f = faces[k];
    f.forEach((a, i) => {
      const next = near[k][i];
      if (next < 0 || path.includes(next)) return;
      const b = f[(i + 1) % f.length];
      // Seen from the start, side a→b of the face runs anticlockwise: a on the right, b on the left.
      let [r, l] = [here[i], here[(i + 1) % f.length]];
      if (side(s, r, l) <= 1e-12) return;
      const [pa, pb] = [r, l];
      if (right && side(s, right, r) < 0) r = right;
      if (left && side(s, left, l) > 0) l = left;
      if (side(s, r, l) <= 1e-12) return;
      const d = Math.abs(side(pa, pb, s)) / (lengths[k][i] || 1);
      if (d > bound) return;
      // Lay the neighbour down beside this face: its side b→a goes onto ours.
      const g = faces[next];
      const j = g.indexOf(b);
      const [qb, qa] = [own[next][j], own[next][(j + 1) % g.length]];
      const turn = Math.atan2(pa[1] - pb[1], pa[0] - pb[0]) - Math.atan2(qa[1] - qb[1], qa[0] - qb[0]);
      const [c, z] = [Math.cos(turn), Math.sin(turn)];
      visit(next, (p) => [pb[0] + c * (p[0] - qb[0]) - z * (p[1] - qb[1]), pb[1] + z * (p[0] - qb[0]) + c * (p[1] - qb[1])], r, l, [...path, next], trail, [...doors, [a, b]]);
    });
  };
  visit(from.face, (p) => p, null, null, [from.face], [], []);
  return found.slice(0, keep);
}
/** The point where a ray meets a convex solid, and on which face. */
export function hit(mesh: Mesh, origin: Vec, towards: Vec): Spot | null {
  let enter = -Infinity;
  let leave = Infinity;
  let face = -1;
  mesh.faces.forEach((f, k) => {
    const n = faceNormal(mesh.points, f);
    const gap = dot(n, mesh.points[f[0]]) - dot(n, origin);
    const speed = dot(n, towards);
    if (Math.abs(speed) < 1e-12) {
      if (gap < 0) leave = -Infinity;
    } else if (speed < 0) {
      if (gap / speed > enter) [enter, face] = [gap / speed, k];
    } else leave = Math.min(leave, gap / speed);
  });
  return face < 0 || enter > leave ? null : { face, point: origin.map((v, i) => v + enter * towards[i]) };
}
