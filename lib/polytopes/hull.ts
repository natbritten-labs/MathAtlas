/**
 * Convex hulls in any dimension, one point at a time.
 *
 * The hull is kept as simplices (triangles in space, tetrahedra in four dimensions). A new point outside
 * it sees some of them; those go, and the point is joined to the rim of the hole. Simplices in the same
 * plane are merged into true facets at the end, so cubes and other shapes with many corners in one plane
 * come out right.
 */
import { add, cross, dot, mean, norm, reduce, scale, sub, unit, type Vec } from './vec';

export interface Simplex {
  corners: number[];
  normal: number[];
  offset: number;
  alive: boolean;
}
export interface HullStep {
  point: number;
  /** Simplices taken away and added, by index. Both empty when the point was already inside. */
  gone: number[];
  added: number[];
}

/** The unit normal of the hyperplane through d points in d dimensions, or null when they do not span one. */
export function planeNormal(pts: readonly Vec[], tolerance = 1e-10): number[] | null {
  const d = pts[0].length;
  const edges = pts.slice(1).map((p) => sub(p, pts[0]));
  if (d === 2) {
    const [x, y] = edges[0];
    return Math.hypot(x, y) > tolerance ? unit([y, -x]) : null;
  }
  if (d === 3) {
    const n = cross(edges[0], edges[1]);
    return norm(n) > tolerance * (norm(edges[0]) * norm(edges[1]) + tolerance) ? unit(n) : null;
  }
  const { rank, kernel } = reduce(edges, tolerance * Math.max(...edges.map(norm)));
  return rank === d - 1 ? unit(kernel[0]) : null;
}

export class Hull {
  readonly simplices: Simplex[] = [];
  readonly points: readonly Vec[];
  readonly dimension: number;
  /** The points it started from, or null when all the points lie in one flat. */
  readonly start: number[] | null;
  private readonly centre: number[] = [];
  private readonly eps: number;
  private readonly used = new Set<number>();

  constructor(points: readonly Vec[]) {
    this.points = points;
    this.dimension = points[0]?.length ?? 0;
    const size = points.reduce((m, p) => Math.max(m, ...p.map(Math.abs)), 0);
    this.eps = 1e-9 * Math.max(size, 1e-6);
    this.start = this.findStart();
    if (!this.start) return;
    this.centre = mean(this.start.map((i) => points[i]));
    this.start.forEach((_, skip) => this.addSimplex(this.start!.filter((_, k) => k !== skip)));
    this.start.forEach((i) => this.used.add(i));
  }
  /** Corners of a first simplex that is as fat as is easy to get. */
  private findStart(): number[] | null {
    const { points: P, dimension: d } = this;
    if (P.length < d + 1) return null;
    const chosen = [0];
    const basis: number[][] = [];
    while (chosen.length <= d) {
      let best = this.eps * 100;
      let at = -1;
      let rest: number[] = [];
      for (let i = 0; i < P.length; i++) {
        let v = sub(P[i], P[chosen[0]]);
        for (const b of basis) v = sub(v, scale(b, dot(v, b)));
        const n = norm(v);
        if (n > best) [best, at, rest] = [n, i, v];
      }
      if (at < 0) return null;
      basis.push(unit(rest));
      chosen.push(at);
    }
    return chosen;
  }
  private addSimplex(corners: number[]): number {
    const pts = corners.map((i) => this.points[i]);
    let normal = planeNormal(pts, 1e-13) ?? unit(sub(mean(pts), this.centre));
    let offset = dot(normal, pts[0]);
    if (dot(normal, this.centre) > offset) {
      normal = scale(normal, -1);
      offset = -offset;
    }
    this.simplices.push({ corners, normal, offset, alive: true });
    return this.simplices.length - 1;
  }
  /** Take in one more of the points. */
  insert(i: number): HullStep {
    const step: HullStep = { point: i, gone: [], added: [] };
    if (!this.start || this.used.has(i)) return step;
    this.used.add(i);
    const p = this.points[i];
    this.simplices.forEach((s, k) => {
      if (s.alive && dot(s.normal, p) > s.offset + this.eps) step.gone.push(k);
    });
    if (!step.gone.length) return step;
    // A ridge that belongs to only one of the simplices that go is on the rim of the hole.
    const rim = new Map<string, number[]>();
    for (const k of step.gone) {
      const s = this.simplices[k];
      s.alive = false;
      for (let skip = 0; skip < s.corners.length; skip++) {
        const ridge = s.corners.filter((_, q) => q !== skip);
        const key = ridge.slice().sort((a, b) => a - b).join(',');
        if (rim.has(key)) rim.delete(key);
        else rim.set(key, ridge);
      }
    }
    for (const ridge of rim.values()) step.added.push(this.addSimplex([...ridge, i]));
    return step;
  }
  insertAll(): this {
    for (let i = 0; i < this.points.length; i++) this.insert(i);
    return this;
  }
  alive(): Simplex[] {
    return this.simplices.filter((s) => s.alive);
  }
}

export interface Facet {
  corners: number[];
  normal: number[];
  offset: number;
}
/** The facets of the hull, each with every corner that lies on it, coplanar simplices merged. */
export function facets(points: readonly Vec[], tolerance = 1e-7): Facet[] {
  const hull = new Hull(points).insertAll();
  if (!hull.start) return [];
  const size = Math.max(1e-6, ...points.map(norm));
  const found: Facet[] = [];
  const corners = new Set<number>();
  for (const s of hull.alive()) {
    const same = found.some((f) => dot(f.normal, s.normal) > 1 - 1e-9 && Math.abs(f.offset - s.offset) < tolerance * size);
    if (!same) found.push({ corners: [], normal: s.normal, offset: s.offset });
    s.corners.forEach((c) => corners.add(c));
  }
  for (const f of found) f.corners = [...corners].filter((c) => Math.abs(dot(f.normal, points[c]) - f.offset) < tolerance * size).sort((a, b) => a - b);
  // Points that sit in the middle of an edge or a face are not corners: a corner lies on facets whose normals span the space.
  const d = hull.dimension;
  for (const c of corners) {
    const on = found.filter((f) => f.corners.includes(c));
    if (on.length < d || reduce(on.map((f) => f.normal), 1e-7).rank < d) for (const f of on) f.corners = f.corners.filter((k) => k !== c);
  }
  return found;
}

/**
 * All faces of a polytope from the corners of its facets: a face is whatever a set of facets has in common.
 * Entry k of the answer lists the faces of dimension k.
 */
export function faceLattice(cells: readonly (readonly number[])[], dimension: number): number[][][] {
  const levels: number[][][] = Array.from({ length: dimension }, () => []);
  levels[dimension - 1] = cells.map((c) => c.slice().sort((a, b) => a - b));
  for (let k = dimension - 1; k > 0; k--) {
    const upper = levels[k];
    const sets = upper.map((f) => new Set(f));
    const touching = new Map<number, number[]>();
    upper.forEach((f, i) => f.forEach((v) => touching.set(v, [...(touching.get(v) ?? []), i])));
    const seen = new Map<string, number[]>();
    upper.forEach((f, i) => {
      // The largest common parts of this face with others are its own facets.
      const parts = new Map<string, number[]>();
      for (const j of new Set(f.flatMap((v) => touching.get(v)!))) {
        if (j === i) continue;
        const common = f.filter((v) => sets[j].has(v));
        if (common.length >= k) parts.set(common.join(','), common);
      }
      const all = [...parts.values()];
      for (const [key, p] of parts) if (!all.some((q) => q.length > p.length && p.every((v) => q.includes(v)))) seen.set(key, p);
    });
    levels[k - 1] = [...seen.values()];
  }
  return levels;
}
export const faceCounts = (lattice: readonly (readonly number[][])[]): number[] => lattice.map((l) => l.length);
/** V − E + F − … , which is 2 in three dimensions and 0 in four. */
export const eulerSum = (counts: readonly number[]): number => counts.reduce((s, c, k) => s + (k % 2 ? -c : c), 0);

/** Corners of a cone's cross-section put in order round their middle, seen from outside along `normal`. */
export function orderLoop(points: readonly Vec[], corners: readonly number[], normal: Vec): number[] {
  const middle = mean(corners.map((i) => points[i]));
  const u = unit(sub(points[corners[0]], middle));
  const v = cross(normal, u);
  const angle = (i: number) => Math.atan2(dot(sub(points[i], middle), v), dot(sub(points[i], middle), u));
  return corners.slice().sort((a, b) => angle(a) - angle(b));
}

/**
 * The corners of the shape cut out by half-spaces normal·x ≤ offset, given a point strictly inside.
 * Each corner also says which half-spaces meet there. Uses duality: corners of the shape are facets of the
 * hull of the normals, each divided by its distance from the inside point. Null if the shape is unbounded.
 */
export function cornersOf(walls: readonly { normal: Vec; offset: number }[], inside: Vec): { point: number[]; walls: number[] }[] | null {
  const dual = walls.map((w) => scale(w.normal, 1 / (w.offset - dot(w.normal, inside))));
  if (dual.some((v) => v.some((x) => !Number.isFinite(x)))) return null;
  const f = facets(dual);
  if (!f.length || f.some((g) => g.offset < 1e-9)) return null;
  return f.map((g) => ({ point: add(inside, scale(g.normal, 1 / g.offset)), walls: g.corners }));
}
