/** Polytopes whose corners are arrangements: orders, bracketings, timetables; and polytopes with as many faces as can be. */
import { facets, faceCounts, faceLattice } from './hull';
import { areaVector, edgesOf, faceNormal, meshFromPoints, meshFromWalls, pyramid, settle, type Mesh } from './solids';
import { add, dot, mean, mix, norm, scale, type Vec } from './vec';

/** Every order of the numbers 1 to n. */
export function orders(n: number): number[][] {
  if (n === 0) return [[]];
  return orders(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n, ...p.slice(i)]));
}
/** The flat space where four numbers have a fixed sum, laid out as ordinary space with lengths kept. */
const FRAME = [[1, 1, -1, -1], [1, -1, 1, -1], [1, -1, -1, 1]].map((r) => r.map((v) => v / 2));
export const toThree = (p: Vec): number[] => FRAME.map((r) => dot(r, p));
/** The corner with places p: entry k is the place of item k. Orders one swap of neighbours apart share an edge. */
export const placesOf = (order: readonly number[]): number[] => order.map((_, i) => order.indexOf(i + 1) + 1);

export type Links = readonly (readonly [number, number])[];
export const LINKS: Record<string, { name: string; links: Links; solid: string }> = {
  path: { name: 'A row', links: [[0, 1], [1, 2], [2, 3]], solid: 'associahedron' },
  ring: { name: 'A ring', links: [[0, 1], [1, 2], [2, 3], [3, 0]], solid: 'cyclohedron' },
  star: { name: 'A star', links: [[0, 1], [0, 2], [0, 3]], solid: 'stellohedron' },
  all: { name: 'All linked', links: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], solid: 'permutohedron' },
  none: { name: 'No links', links: [], solid: 'tetrahedron' },
};
/** Whether a set of the four dots hangs together through the links. */
export function connected(set: number, links: Links, n = 4): boolean {
  if (!set) return false;
  let seen = set & -set;
  for (let k = 0; k < n; k++) for (const [a, b] of links) {
    const [p, q] = [1 << a, 1 << b];
    if (set & p && set & q && (seen & p || seen & q)) seen |= p | q;
  }
  return seen === set;
}
/**
 * The solid of a drawing with four dots (Carr and Devadoss): a wall for every connected set of dots short of all
 * of them. Each wall is placed so that the numbers in the set add up to at least the count of connected sets
 * inside it, which for a row of dots gives Loday's associahedron (Postnikov).
 */
export function solidOfLinks(links: Links, ease: (set: number) => number = () => 0): (Mesh & { wall: number[]; sets: number[] }) | null {
  const full = 15;
  const inside = (s: number) => {
    let c = 0;
    for (let t = 1; t <= full; t++) if ((t & s) === t && connected(t, links)) c++;
    return c;
  };
  const total = connected(full, links) ? inside(full) : inside(full) + 1;
  const sets = Array.from({ length: full - 1 }, (_, i) => i + 1).filter((s) => connected(s, links));
  const members = (s: number) => [0, 1, 2, 3].map((i) => (s >> i) & 1);
  const walls = sets.map((s) => {
    const m = members(s);
    const size = m.reduce((a, b) => a + b, 0);
    // Σ over the set ≥ inside(s): written for deviations from the mean total/4 in the flat space.
    return { normal: toThree(m).map((v) => -v), offset: (total * size) / 4 - inside(s) + ease(s) };
  });
  // Share out each connected set evenly among its dots: that point is inside every wall.
  const middle = [0, 1, 2, 3].map((i) => [...new Set([...sets, full])].reduce((s, t) => s + ((t >> i) & 1 ? 1 / members(t).reduce((a, b) => a + b, 0) : 0), 0));
  const mesh = meshFromWalls(walls, toThree(middle));
  return mesh && { ...mesh, sets };
}
export const dotsIn = (set: number): number[] => [0, 1, 2, 3].filter((i) => (set >> i) & 1);

/** A solid's corners and edges as a graph, with the number of steps between any two corners. */
export function stepsBetween(m: Pick<Mesh, 'points' | 'faces'>): { near: number[][]; steps: number[][]; across: number; pair: [number, number] } {
  const near: number[][] = m.points.map(() => []);
  for (const [a, b] of edgesOf(m.faces)) {
    near[a].push(b);
    near[b].push(a);
  }
  let across = 0;
  let pair: [number, number] = [0, 0];
  const steps = m.points.map((_, s) => {
    const d = m.points.map(() => -1);
    d[s] = 0;
    const queue = [s];
    for (const v of queue) for (const w of near[v]) if (d[w] < 0) {
      d[w] = d[v] + 1;
      queue.push(w);
      if (d[w] > across) [across, pair] = [d[w], [s, w]];
    }
    return d;
  });
  return { near, steps, across, pair };
}
/** A shortest way between two corners along edges. */
export function wayBetween(near: readonly (readonly number[])[], steps: readonly (readonly number[])[], a: number, b: number): number[] {
  const path = [a];
  while (path[path.length - 1] !== b) {
    const at = path[path.length - 1];
    const next = near[at].find((v) => steps[b][v] === steps[b][at] - 1);
    if (next === undefined) break;
    path.push(next);
  }
  return path;
}

/** Rows and columns scaled in turn until each adds to one (Sinkhorn). Entries must be positive. */
export function balanceTable(table: readonly (readonly number[])[], rounds = 2000): number[][] {
  const n = table.length;
  let t = table.map((r) => r.map((v) => Math.max(v, 1e-6)));
  for (let k = 0; k < rounds; k++) {
    t = t.map((r) => {
      const s = r.reduce((a, b) => a + b, 0);
      return r.map((v) => v / s);
    });
    const cols = Array.from({ length: n }, (_, j) => t.reduce((s, r) => s + r[j], 0));
    if (Math.max(...cols.map((c) => Math.abs(c - 1))) < 1e-12) break;
    t = t.map((r) => r.map((v, j) => v / cols[j]));
  }
  return t;
}
/**
 * A balanced table as a mixture of plain assignments (Birkhoff 1946): again and again take an assignment that uses
 * only positive entries, as much of it as its smallest entry allows. Each round empties an entry.
 */
export function mixture(table: readonly (readonly number[])[], tolerance = 1e-7): { share: number; to: number[] }[] {
  const n = table.length;
  const t = table.map((r) => r.slice());
  const all = orders(n).map((p) => p.map((v) => v - 1));
  const out: { share: number; to: number[] }[] = [];
  let left = 1;
  while (left > tolerance * n && out.length < n * n) {
    let best = 0;
    let to = all[0];
    for (const p of all) {
      const least = Math.min(...p.map((j, i) => t[i][j]));
      if (least > best) [best, to] = [least, p];
    }
    if (best <= tolerance) break;
    out.push({ share: best, to });
    to.forEach((j, i) => (t[i][j] -= best));
    left -= best;
  }
  return out;
}

export const choose = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return Math.round(c);
};
/** Points on the curve (t, t², t³, …), moved to balance round the origin and made of like size in every direction. */
export function cyclic(n: number, d: number): number[][] {
  // On the trigonometric curve instead, for even d: the same faces, and as symmetrical as can be.
  const even = d % 2 === 0;
  return Array.from({ length: n }, (_, i) => {
    if (even) return Array.from({ length: d }, (_v, k) => (k % 2 ? Math.sin : Math.cos)(((2 * Math.PI * i) / n) * (Math.floor(k / 2) + 1)));
    const t = n === 1 ? 0 : -1 + (2 * i) / (n - 1);
    // Chebyshev polynomials span the same space as the powers, and keep the points well apart.
    return Array.from({ length: d }, (_v, k) => Math.cos((k + 1) * Math.acos(t)));
  });
}
/** Gale's rule: a set of d points spans a facet when every gap in it is closed off by an even run. */
export function galeEven(set: readonly number[], n: number): boolean {
  const on = new Set(set);
  const off = Array.from({ length: n }, (_, i) => i).filter((i) => !on.has(i));
  for (let i = 1; i < off.length; i++) if ((off[i] - off[i - 1] - 1) % 2) return false;
  return true;
}
/** Numbers of faces of dimension 0, 1, … from h-numbers, for a polytope whose facets are all simplices. */
export function facesFromH(h: readonly number[]): number[] {
  const d = h.length - 1;
  return Array.from({ length: d }, (_, k) => h.reduce((s, v, i) => s + v * choose(d - i, k + 1 - i), 0));
}
/** The h-numbers from the numbers of faces. They read the same backwards (Dehn and Sommerville). */
export function hFromFaces(f: readonly number[]): number[] {
  const d = f.length;
  const all = [1, ...f];
  return Array.from({ length: d + 1 }, (_, k) => all.slice(0, k + 1).reduce((s, v, i) => s + ((k - i) % 2 ? -1 : 1) * choose(d - i, k - i) * v, 0));
}
/** The most faces of each dimension that n corners allow in dimension d (McMullen 1970), as h-numbers. */
export const mostH = (n: number, d: number): number[] => Array.from({ length: d + 1 }, (_, i) => choose(n - d - 1 + Math.min(i, d - i), Math.min(i, d - i)));
/** The fewest, among polytopes whose facets are simplices (Barnette 1973). */
export const leastH = (n: number, d: number): number[] => Array.from({ length: d + 1 }, (_, i) => (i === 0 || i === d ? 1 : n - d));
/** Faces of every dimension of the hull of some points. */
export function countFaces(points: readonly Vec[]): number[] {
  const d = points[0].length;
  return faceCounts(faceLattice(facets(points).map((f) => f.corners), d));
}

/** Bounds for the number of steps across a polytope of dimension d with n walls. */
export const stepBounds = (n: number, d: number) => ({
  hirsch: n - d,
  /** Todd (2014), sharpening Kalai and Kleitman (1992). */
  todd: d <= 1 ? 1 : (n - d) ** Math.log2(d),
  /** Larman (1970), improved by Barnette. */
  larman: d <= 2 ? Math.floor(n / 2) : (n * 2 ** (d - 3)) / 3,
});
/** A solid with V corners and F faces, as a recipe: a pyramid on `base` sides, then corners cut or faces raised. Null when none exists (Steinitz). */
export function recipe(V: number, F: number): { base: number; cuts: number; raises: number } | null {
  if (V < 4 || F < 4 || V > 2 * F - 4 || F > 2 * V - 4) return null;
  const d = V - F;
  return d >= 0 ? { base: V - 2 * d - 1, cuts: d, raises: 0 } : { base: F + 2 * d - 1, cuts: 0, raises: -d };
}
/** The solid that the recipe makes, evened out. Checked in the tests for every order up to 16 corners and 16 faces. */
export function toOrder(V: number, F: number): Mesh | null {
  const plan = recipe(V, F);
  if (!plan) return null;
  let m = settle(pyramid(plan.base), 4000);
  for (let i = 0; i < plan.cuts; i++) {
    // Cut a corner where three faces meet: the one with the longest sides round it.
    const round = m.points.map((_, v) => m.faces.filter((f) => f.includes(v)));
    const three = round.flatMap((r, v) => (r.length === 3 ? [v] : []));
    const size = (v: number) => round[v].reduce((s, f) => s + f.length, 0);
    const v = three.reduce((a, b) => (size(b) < size(a) ? b : a));
    const near = edgesOf(m.faces).flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : []));
    m = settle(meshFromPoints([...m.points.filter((_, k) => k !== v), ...near.map((b) => mix(m.points[v], m.points[b], 1 / 3))]), 4000);
  }
  for (let i = 0; i < plan.raises; i++) {
    const three = m.faces.filter((f) => f.length === 3);
    const wide = (f: readonly number[]) => norm(areaVector(m.points, f));
    const f = three.reduce((a, b) => (wide(b) > wide(a) + 1e-9 ? b : a));
    m = settle(meshFromPoints([...m.points, add(mean(f.map((k) => m.points[k])), scale(faceNormal(m.points, f), 1e-2))]), 4000);
  }
  return m;
}
