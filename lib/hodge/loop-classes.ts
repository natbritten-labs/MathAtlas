/**
 * Loops and their classes, for the "Counting Holes" lesson of the Hodge Conjecture module.
 *
 * On a closed surface (a `Mesh`):
 *  - `classFinder` / `loopClass`: the class of an edge loop in the standard basis a₁, b₁, …, a_g, b_g.
 *    Integrate each of the 2g harmonic forms round the loop and solve against their integrals round
 *    the standard loops (the periods). The integral of a closed form along a loop depends only on the
 *    loop's class, exactly, on the mesh too, so the solution is a vector of integers up to rounding;
 *    `error` reports how far from integers it came out.
 *  - `loopThroughVertices`: a loop through clicked vertices, joined by shortest paths along edges.
 *  - `waistPoints`, `figureEightPoints`: sample curves for the separating loop and a figure-of-eight
 *    on `genusMesh(g)`, to snap with `loopThroughPoints`.
 *  - `treeCotree`: the spanning tree of vertices, the spanning tree of faces across the other edges, and
 *    the 2g edges left over, in the same order `homologyGenerators` (in `./dec`) uses.
 *
 * On the flat square torus (the unit square with opposite sides glued), loops are unwrapped polylines
 * in the plane: a loop of class (m, n) runs from a point P to P + (m, n).
 *  - `primitiveClass`, `intersectionNumber` (m₁n₂ − m₂n₁), `loopPath` (a straight loop, optionally
 *    bent by a wave), `piecesInSquare` (the pieces it leaves in the square), `torusCrossings` (the
 *    points where two loops cross, found geometrically from the pieces, each with its sign), and
 *    `sumPaths` / `blendPaths` (two loops joined into one and straightened into the loop of the sum).
 *  - `gluingWord(g)`: the word a₁b₁a₁⁻¹b₁⁻¹ … a_gb_ga_g⁻¹b_g⁻¹ read round the 4g-gon.
 */
import type { Mesh } from './mesh';
import { genusLevel, holeCentres, RING, SPACING, TUBE } from './mesh';
import {
  d1,
  hodgeDecomposition,
  hodgeStars,
  inner1,
  integrate,
  loopThroughPoints,
  randomOneForm,
  seededRandom,
  solveDense,
  type Loop,
} from './dec';
import { gcd } from './lattice';

type P3 = [number, number, number];

// ---------------------------------------------------------------- classes of loops on a mesh

export interface ClassFinder {
  genus: number;
  /** 2g harmonic forms */
  basis: Float64Array[];
  /** periods[i][j] = ∫ over standard loop j of basis form i */
  periods: number[][];
}

/**
 * Prepare to find classes, one Hodge decomposition per step so a page can spread the work over frames
 * (each step yields the fraction done). For each of 2g random forms: take its harmonic part, then
 * split that again and remove the tiny rotational part left by the iterative solver, so the form is
 * closed to rounding (about 10⁻¹⁷ round each triangle rather than 10⁻⁷) and its integrals depend only
 * on the class to about 10⁻¹⁵. Then integrate round the standard loops (a₁, b₁, a₂, b₂, … snapped to
 * the mesh) for the periods. Returns null if the forms or the standard loops are not a basis.
 */
export function* classFinderSteps(mesh: Mesh, standard: Loop[], seed = 1): Generator<number, ClassFinder | null, void> {
  const expected = mesh.edgeCount - mesh.vertexCount - mesh.faceCount + 2;
  if (standard.length !== expected) return null;
  const basis: Float64Array[] = [];
  if (expected > 0) {
    const stars = hodgeStars(mesh);
    const random = seededRandom(seed);
    const steps = 2 * expected;
    let done = 0;
    for (let tries = 0; basis.length < expected && tries < expected + 6; tries++) {
      const h = hodgeDecomposition(mesh, stars, randomOneForm(mesh, random)).harmonic;
      yield ++done / steps;
      const before = Math.sqrt(inner1(stars, h, h));
      for (let pass = 0; pass < 2; pass++)
        for (const b of basis) {
          const c = inner1(stars, h, b);
          for (let e = 0; e < h.length; e++) h[e] -= c * b[e];
        }
      const size = Math.sqrt(inner1(stars, h, h));
      if (!(size > 1e-6 * before)) continue;
      const again = hodgeDecomposition(mesh, stars, h);
      for (let e = 0; e < h.length; e++) h[e] = (h[e] - again.coexact[e]) / size;
      basis.push(h);
      yield ++done / steps;
    }
    if (basis.length !== expected) return null;
  }
  const periods = basis.map((h) => standard.map((loop) => integrate(h, loop)));
  if (basis.length > 0) {
    try {
      solveDense(periods, periods.map((_, i) => periods.map((__, j) => (i === j ? 1 : 0))));
    } catch {
      return null;
    }
  }
  return { genus: basis.length / 2, basis, periods };
}

/** `classFinderSteps` run to the end in one go. */
export function classFinder(mesh: Mesh, standard: Loop[], seed = 1): ClassFinder | null {
  const steps = classFinderSteps(mesh, standard, seed);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** The largest |∫ round a triangle| of the finder's forms: how far they are from closed (zero in theory). */
export function closureDefect(mesh: Mesh, finder: ClassFinder): number {
  let worst = 0;
  for (const h of finder.basis) {
    const c = d1(mesh, h);
    for (let f = 0; f < c.length; f++) worst = Math.max(worst, Math.abs(c[f]));
  }
  return worst;
}

export interface LoopClass {
  /** the class as integers: the coefficients of a₁, b₁, a₂, b₂, … */
  coefficients: number[];
  /** the coefficients before rounding */
  raw: number[];
  /** the largest distance of a raw coefficient from its integer */
  error: number;
}

/** The class of a closed chain of edges (a loop) in the standard basis. On the sphere: the empty class, error 0. */
export function loopClass(finder: ClassFinder, loop: Loop): LoopClass {
  const n = finder.basis.length;
  if (n === 0) return { coefficients: [], raw: [], error: 0 };
  const v = finder.basis.map((h) => [integrate(h, loop)]);
  const raw = solveDense(finder.periods, v).map((row) => row[0]);
  const coefficients = raw.map((x) => Math.round(x) + 0); // + 0 turns −0 into 0
  const error = raw.reduce((m, x, i) => Math.max(m, Math.abs(x - coefficients[i])), 0);
  return { coefficients, raw, error };
}

/** Whether every coefficient is zero: the loop is a boundary (null-homologous). */
export function isZeroClass(c: LoopClass): boolean {
  return c.coefficients.every((x) => x === 0);
}

/**
 * The loop through the given vertices in order, each joined to the next (and the last to the first)
 * by a shortest path along edges. Null if there are fewer than three distinct waypoints or the result
 * folds back onto itself completely (it then bounds nothing and goes nowhere).
 */
export function loopThroughVertices(mesh: Mesh, vertices: number[]): Loop | null {
  const distinct = vertices.filter((v, i, list) => i === 0 || v !== list[i - 1]);
  if (distinct.length > 1 && distinct[0] === distinct[distinct.length - 1]) distinct.pop();
  if (new Set(distinct).size < 3) return null;
  const p = mesh.positions;
  try {
    const loop = loopThroughPoints(
      mesh,
      distinct.map((v) => [p[3 * v], p[3 * v + 1], p[3 * v + 2]] as P3),
    );
    return loop.vertices.length >= 3 ? loop : null;
  } catch {
    return null;
  }
}

/**
 * Points round the waist of `genusMesh(g)` between holes i and i + 1 (the plane section half way
 * between their centres): a loop that cuts the surface in two, so its class is zero, although it
 * cannot be shrunk to a point. Null if g < 2 or i is out of range.
 */
export function waistPoints(g: number, i = 0, samples = 64, lift = 1): P3[] | null {
  if (!(g >= 2) || !(i >= 0) || i > g - 2) return null;
  const c = holeCentres(g);
  const x = (c[i] + c[i + 1]) / 2;
  const f = genusLevel(g);
  const out: P3[] = [];
  const far = RING + 2 * TUBE;
  for (let k = 0; k < samples; k++) {
    const t = (2 * Math.PI * k) / samples;
    const dy = Math.cos(t);
    const dz = Math.sin(t);
    // Walk out from the inside point (x, 0, 0) to the first crossing of the surface, then bisect.
    let lo = 0;
    let hi = far;
    const steps = 200;
    for (let s = 1; s <= steps; s++) {
      const r = (far * s) / steps;
      if (f(x, r * dy, r * dz) >= 0) {
        hi = r;
        lo = (far * (s - 1)) / steps;
        break;
      }
    }
    for (let it = 0; it < 50; it++) {
      const mid = (lo + hi) / 2;
      if (f(x, mid * dy, mid * dz) < 0) lo = mid;
      else hi = mid;
    }
    const r = lift * hi;
    out.push([x, r * dy, r * dz]);
  }
  return out;
}

/**
 * Points of a figure-of-eight along the top of `genusMesh(g)`: once round hole i anticlockwise (seen
 * from above) and once round hole i + 1 clockwise, crossing itself where the two rings meet. The
 * standard bᵢ run clockwise, so its class is −bᵢ + bᵢ₊₁. Null if g < 2 or i is out of range.
 */
export function figureEightPoints(g: number, i = 0, samples = 96, lift = 1): P3[] | null {
  if (!(g >= 2) || !(i >= 0) || i > g - 2) return null;
  const c = holeCentres(g);
  const h = Math.sqrt(Math.max(0, RING * RING - (SPACING * SPACING) / 4));
  const z = lift * TUBE * 1.02;
  const t1 = Math.atan2(-h, SPACING / 2);
  const t2 = Math.atan2(-h, -SPACING / 2);
  const half = Math.floor(samples / 2);
  const out: P3[] = [];
  for (let k = 0; k < half; k++) {
    const t = t1 + (2 * Math.PI * k) / half;
    out.push([c[i] + RING * Math.cos(t), RING * Math.sin(t), z]);
  }
  for (let k = 0; k < half; k++) {
    const t = t2 - (2 * Math.PI * k) / half;
    out.push([c[i + 1] + RING * Math.cos(t), RING * Math.sin(t), z]);
  }
  return out;
}

// ---------------------------------------------------------------- tree and cotree

export interface TreeCotree {
  /** the edges of a spanning tree of the vertices, in the order a breadth-first search adds them (V − 1 of them) */
  tree: number[];
  /** the edges crossed by a spanning tree of the faces that avoids the first tree, in order (F − 1 of them) */
  cotree: number[];
  /** the two faces each cotree edge joins, [from, to] in the order the search crossed it */
  cotreeFaces: [number, number][];
  /** the edges in neither tree, in increasing order: exactly 2g of them; each closes one loop of `homologyGenerators` */
  leftover: number[];
}

/**
 * The tree–cotree split of the edges, by the same breadth-first searches as `homologyGenerators` (from
 * vertex 0 and from face 0), so `leftover[k]` is the edge that closes `homologyGenerators(mesh)[k]`.
 */
export function treeCotree(mesh: Mesh): TreeCotree {
  const { vertexCount: V, edgeCount: E, faceCount: F, edges } = mesh;
  const vertexEdges: number[][] = Array.from({ length: V }, () => []);
  for (let e = 0; e < E; e++) {
    vertexEdges[edges[2 * e]].push(e);
    vertexEdges[edges[2 * e + 1]].push(e);
  }
  const inTree = new Uint8Array(E);
  const seenV = new Uint8Array(V);
  const tree: number[] = [];
  seenV[0] = 1;
  const queue = [0];
  for (let q = 0; q < queue.length; q++) {
    const v = queue[q];
    for (const e of vertexEdges[v]) {
      const u = edges[2 * e] === v ? edges[2 * e + 1] : edges[2 * e];
      if (seenV[u]) continue;
      seenV[u] = 1;
      inTree[e] = 1;
      tree.push(e);
      queue.push(u);
    }
  }
  const edgeFaces: number[][] = Array.from({ length: E }, () => []);
  for (let f = 0; f < F; f++) for (let k = 0; k < 3; k++) edgeFaces[mesh.faceEdges[3 * f + k]].push(f);
  const inCotree = new Uint8Array(E);
  const seenF = new Uint8Array(F);
  const cotree: number[] = [];
  const cotreeFaces: [number, number][] = [];
  seenF[0] = 1;
  const fq = [0];
  for (let q = 0; q < fq.length; q++) {
    const f = fq[q];
    for (let k = 0; k < 3; k++) {
      const e = mesh.faceEdges[3 * f + k];
      if (inTree[e]) continue;
      const other = edgeFaces[e][0] === f ? edgeFaces[e][1] : edgeFaces[e][0];
      if (seenF[other]) continue;
      seenF[other] = 1;
      inCotree[e] = 1;
      cotree.push(e);
      cotreeFaces.push([f, other]);
      fq.push(other);
    }
  }
  const leftover: number[] = [];
  for (let e = 0; e < E; e++) if (!inTree[e] && !inCotree[e]) leftover.push(e);
  return { tree, cotree, cotreeFaces, leftover };
}

// ---------------------------------------------------------------- the 4g-gon

export interface Letter {
  /** 'a' or 'b' */
  name: 'a' | 'b';
  /** which hole, from 1 */
  index: number;
  inverse: boolean;
}

/**
 * The word read round the polygon whose edges, glued in pairs, make the surface with g holes:
 * a₁b₁a₁⁻¹b₁⁻¹ … a_gb_ga_g⁻¹b_g⁻¹, 4g letters. For the sphere (g = 0) the word is aa⁻¹, a 2-gon
 * folded shut.
 */
export function gluingWord(g: number): Letter[] {
  if (!(g >= 1)) return [
    { name: 'a', index: 1, inverse: false },
    { name: 'a', index: 1, inverse: true },
  ];
  const out: Letter[] = [];
  for (let i = 1; i <= g; i++)
    out.push(
      { name: 'a', index: i, inverse: false },
      { name: 'b', index: i, inverse: false },
      { name: 'a', index: i, inverse: true },
      { name: 'b', index: i, inverse: true },
    );
  return out;
}

// ---------------------------------------------------------------- the flat torus

export type P2 = [number, number];

/** A class (m, n) as k times a primitive class (p, q) with gcd(p, q) = 1 and k ≥ 1. Null for (0, 0). */
export function primitiveClass(m: number, n: number): { p: number; q: number; k: number } | null {
  const k = gcd(m, n);
  if (k === 0) return null;
  return { p: m / k + 0, q: n / k + 0, k };
}

/** The intersection number of classes (m₁, n₁) and (m₂, n₂) on the torus: the determinant m₁n₂ − m₂n₁. */
export function intersectionNumber(c1: P2, c2: P2): number {
  return c1[0] * c2[1] - c2[0] * c1[1] + 0;
}

/**
 * A loop of class (m, n) as an unwrapped polyline from `start` to start + (m, n): a straight line,
 * or with `amplitude` > 0 bent sideways by `waves` whole sine waves (still a closed loop of the same
 * class). Segments are short (under 1/24 of a side), so the pieces in the square follow it closely.
 */
export function loopPath(cls: P2, start: P2, amplitude = 0, waves = 3): P2[] {
  const [m, n] = cls;
  const length = Math.hypot(m, n);
  if (!(length > 0)) return [start, start];
  const nx = -n / length;
  const ny = m / length;
  const bent = amplitude > 0;
  const count = Math.max(2, Math.ceil(length * (bent ? 96 : 24)));
  const out: P2[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const w = bent ? amplitude * Math.sin(2 * Math.PI * waves * t) : 0;
    out.push([start[0] + m * t + w * nx, start[1] + n * t + w * ny]);
  }
  out[count] = [start[0] + m, start[1] + n];
  return out;
}

/** One straight sub-segment of a loop inside the unit square, from a to b. */
interface Piece {
  a: P2;
  b: P2;
}

/**
 * Cut an unwrapped polyline at every line x = integer or y = integer and move each part into the unit
 * square. Returns the pieces as polylines (consecutive parts in the same copy of the square are kept
 * together). A primitive straight loop of class (p, q) leaves |p| + |q| pieces.
 */
export function piecesInSquare(path: P2[]): P2[][] {
  const out: P2[][] = [];
  let current: P2[] | null = null;
  let shift: P2 | null = null;
  for (const { a, b, s } of subSegments(path)) {
    if (!current || !shift || shift[0] !== s[0] || shift[1] !== s[1]) {
      current = [a];
      shift = s;
      out.push(current);
    }
    current.push(b);
  }
  // A closed loop that starts inside the square leaves its first piece in two halves: join them.
  if (out.length > 1 && path.length > 1) {
    const first = out[0];
    const last = out[out.length - 1];
    const a = first[0];
    const z = last[last.length - 1];
    if (Math.abs(a[0] - z[0]) < 1e-9 && Math.abs(a[1] - z[1]) < 1e-9) {
      out[0] = [...last, ...first.slice(1)];
      out.pop();
    }
  }
  return out;
}

/** The parts of a polyline between grid lines, each moved into the unit square, with the integer shift used. */
function subSegments(path: P2[]): (Piece & { s: P2 })[] {
  const out: (Piece & { s: P2 })[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [x0, y0] = path[i];
    const [x1, y1] = path[i + 1];
    const cuts = [0, 1];
    for (const [u0, u1] of [
      [x0, x1],
      [y0, y1],
    ]) {
      if (u0 === u1) continue;
      const lo = Math.min(u0, u1);
      const hi = Math.max(u0, u1);
      for (let k = Math.floor(lo) + 1; k < hi; k++) {
        const t = (k - u0) / (u1 - u0);
        if (t > 0 && t < 1) cuts.push(t);
      }
    }
    cuts.sort((p, q) => p - q);
    for (let c = 0; c + 1 < cuts.length; c++) {
      const ta = cuts[c];
      const tb = cuts[c + 1];
      if (!(tb - ta > 1e-12)) continue;
      const a: P2 = [x0 + (x1 - x0) * ta, y0 + (y1 - y0) * ta];
      const b: P2 = [x0 + (x1 - x0) * tb, y0 + (y1 - y0) * tb];
      const s: P2 = [Math.floor((a[0] + b[0]) / 2), Math.floor((a[1] + b[1]) / 2)];
      out.push({ a: [a[0] - s[0], a[1] - s[1]], b: [b[0] - s[0], b[1] - s[1]], s });
    }
  }
  return out;
}

export interface Crossing {
  /** where, in the unit square */
  point: P2;
  /** +1 when the second loop crosses the first from its right to its left (the orientation of (1, 0) then (0, 1)), −1 otherwise */
  sign: number;
}

/**
 * Every point where loop B crosses loop A on the torus, found by intersecting their pieces in the
 * square (each sub-segment taken half-open, so a crossing on a cut is counted once). A loop traversed
 * k times passes each of its points k times, so crossings come with multiplicity.
 */
export function torusCrossings(pathA: P2[], pathB: P2[]): Crossing[] {
  const A = subSegments(pathA);
  const B = subSegments(pathB);
  const out: Crossing[] = [];
  for (const sa of A) {
    const ax0 = Math.min(sa.a[0], sa.b[0]);
    const ax1 = Math.max(sa.a[0], sa.b[0]);
    const ay0 = Math.min(sa.a[1], sa.b[1]);
    const ay1 = Math.max(sa.a[1], sa.b[1]);
    const dax = sa.b[0] - sa.a[0];
    const day = sa.b[1] - sa.a[1];
    for (const sb of B) {
      if (Math.max(sb.a[0], sb.b[0]) < ax0 || Math.min(sb.a[0], sb.b[0]) > ax1) continue;
      if (Math.max(sb.a[1], sb.b[1]) < ay0 || Math.min(sb.a[1], sb.b[1]) > ay1) continue;
      const dbx = sb.b[0] - sb.a[0];
      const dby = sb.b[1] - sb.a[1];
      const den = dax * dby - day * dbx;
      if (den === 0) continue;
      const ex = sb.a[0] - sa.a[0];
      const ey = sb.a[1] - sa.a[1];
      const t = (ex * dby - ey * dbx) / den;
      const u = (ex * day - ey * dax) / den;
      if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push({ point: [sa.a[0] + t * dax, sa.a[1] + t * day], sign: den > 0 ? 1 : -1 });
    }
  }
  return out;
}

/**
 * Two loops joined into one, and the straight loop of their sum, as polylines with the same number of
 * points so one can be slid into the other (`blendPaths`). The joined loop starts at `meet` on loop 1
 * (a crossing, or any point of loop 1), runs once round loop 1, then once round loop 2 from the point
 * `meet2` (equal to `meet` when they cross; otherwise reached by a short bridge out and back), and ends
 * at meet + (m₁ + m₂, n₁ + n₂). Both are closed loops of class c₁ + c₂.
 */
export function sumPaths(c1: P2, c2: P2, meet: P2, meet2: P2 = meet, samples = 240): { joined: P2[]; straight: P2[] } {
  const total: P2 = [c1[0] + c2[0], c1[1] + c2[1]];
  // Choose the copy of meet2 nearest to meet for the bridge.
  const m2: P2 = [meet2[0] - Math.round(meet2[0] - meet[0]), meet2[1] - Math.round(meet2[1] - meet[1])];
  const corners: P2[] = [
    meet,
    [meet[0] + c1[0], meet[1] + c1[1]],
    [m2[0] + c1[0], m2[1] + c1[1]],
    [m2[0] + total[0], m2[1] + total[1]],
    [meet[0] + total[0], meet[1] + total[1]],
  ];
  const lengths = corners.slice(1).map((p, i) => Math.hypot(p[0] - corners[i][0], p[1] - corners[i][1]));
  const sum = lengths.reduce((s, x) => s + x, 0);
  const joined: P2[] = [];
  const straight: P2[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    straight.push([meet[0] + total[0] * t, meet[1] + total[1] * t]);
    if (!(sum > 0)) {
      joined.push([meet[0], meet[1]]);
      continue;
    }
    let along = t * sum;
    let k = 0;
    while (k < lengths.length - 1 && along > lengths[k]) {
      along -= lengths[k];
      k++;
    }
    const f = lengths[k] > 0 ? Math.min(1, along / lengths[k]) : 0;
    joined.push([corners[k][0] + (corners[k + 1][0] - corners[k][0]) * f, corners[k][1] + (corners[k + 1][1] - corners[k][1]) * f]);
  }
  return { joined, straight };
}

/** The path (1 − λ)·a + λ·b, point by point (a and b the same length). */
export function blendPaths(a: P2[], b: P2[], lambda: number): P2[] {
  const l = Math.max(0, Math.min(1, lambda));
  if (l === 1) return b.map((p) => [p[0], p[1]]);
  return a.map((p, i) => [p[0] + (b[i][0] - p[0]) * l, p[1] + (b[i][1] - p[1]) * l]);
}
