/**
 * The kite grid the hat is cut from, in exact integer coordinates.
 *
 * The hat is a *polykite*: eight copies of a 60-90-120-90 kite glued edge to
 * edge. Those kites are what you get by drawing, in every hexagon of a hexagonal
 * tiling, the three lines through opposite edge midpoints — six kites per
 * hexagon. The result is the Laves tiling [3.4.6.4], and `hat.ts` states the
 * hat's outline as coordinates on it.
 *
 * This file is the grid itself, so a reader can pick kites and see what shape
 * comes out — which is, as nearly as software can manage it, what David Smith
 * was doing with cut-out cardboard in November 2022.
 *
 * ## Coordinates
 *
 * With the hexagon's edge length taken as 2 — so the apothem is sqrt(3) and the
 * kite's short edge is 1, matching `hat.ts` — every vertex of the grid has
 * x a multiple of 1/2 and y a multiple of sqrt(3)/2. So a point is stored as the
 * integer pair (m, n) standing for (m/2, n*sqrt(3)/2), and everything below is
 * integer arithmetic: no tolerances decide which kites touch, which kites a
 * shape contains, or whether two shapes are congruent.
 *
 * The price is that this basis is not the triangular one `metatiles.ts` uses,
 * and a 60-degree rotation is not an integer matrix in it. Nothing here needs
 * to rotate anything — the grid is fixed and shapes are selections of its kites
 * — so that is a price worth paying for coordinates in which `hat.ts`'s own
 * outline is already integral.
 *
 * ## What is checked
 *
 * `hatKites()` is not a stored list of eight kites. It is derived, by asking
 * which kites of the grid have their centroid inside `hatOutline()`, and the
 * tests then check that tracing the boundary of those eight kites returns
 * `hatOutline()` again, vertex for vertex. The round trip is the point: the
 * outline in `hat.ts` and the kite decomposition here are independent
 * statements of the same tile, and either one failing to reproduce the other
 * would mean one of them is wrong.
 */

import type { Point } from './hat';
import { SQRT3, hatOutline } from './hat';

/**
 * A grid point, as the integer pair (m, n) standing for (m/2, n*sqrt(3)/2).
 */
export type KPoint = readonly [m: number, n: number];

export function kiteToCartesian([m, n]: KPoint): Point {
  return { x: m / 2, y: (n * SQRT3) / 2 };
}

/** Convert a Cartesian grid point back to integers, or throw if it is not one. */
export function kiteFromCartesian(p: Point): KPoint {
  const m = Math.round(p.x * 2);
  const n = Math.round((p.y * 2) / SQRT3);
  if (Math.abs(p.x * 2 - m) > 1e-9 || Math.abs((p.y * 2) / SQRT3 - n) > 1e-9) {
    throw new Error(`(${p.x}, ${p.y}) is not a point of the kite grid`);
  }
  return [m, n];
}

/**
 * The six hexagon edge midpoints, at 30, 90, ..., 330 degrees, distance sqrt(3).
 *
 * `HEX_MIDPOINTS[k]` and `HEX_VERTICES[k]` are the two corners of kite `k` other
 * than the hexagon centre and the next midpoint, so the three run 30, 60, 90
 * degrees for k = 0 and turn with k.
 */
export const HEX_MIDPOINTS: readonly KPoint[] = [
  [3, 1],
  [0, 2],
  [-3, 1],
  [-3, -1],
  [0, -2],
  [3, -1],
];

/** The six hexagon vertices, at 60, 120, ..., 0 degrees, distance 2. */
export const HEX_VERTICES: readonly KPoint[] = [
  [2, 2],
  [-2, 2],
  [-4, 0],
  [-2, -2],
  [2, -2],
  [4, 0],
];

/**
 * The two steps between neighbouring hexagon centres: 2*sqrt(3) at 90 and at 30
 * degrees. Every centre is an integer combination of them.
 */
const HEX_STEPS: readonly [KPoint, KPoint] = [
  [0, 4],
  [6, 2],
];

/**
 * One kite: which hexagon it belongs to, and which of that hexagon's six it is.
 *
 * Kite `index` runs counterclockwise from the centre through the midpoint at
 * 30 + 60*index degrees, so index 0 is the kite whose hexagon vertex points at
 * 60 degrees.
 */
export interface Kite {
  centre: KPoint;
  index: number;
}

/** The four corners of a kite, counterclockwise, starting at the hexagon centre. */
export function kiteCorners(kite: Kite): KPoint[] {
  const [cm, cn] = kite.centre;
  const k = ((kite.index % 6) + 6) % 6;
  const mid = HEX_MIDPOINTS[k];
  const vertex = HEX_VERTICES[k];
  const next = HEX_MIDPOINTS[(k + 1) % 6];
  return [
    [cm, cn],
    [cm + mid[0], cn + mid[1]],
    [cm + vertex[0], cn + vertex[1]],
    [cm + next[0], cn + next[1]],
  ];
}

/** The kite's four corners in Cartesian coordinates, ready to draw. */
export function kitePolygon(kite: Kite): Point[] {
  return kiteCorners(kite).map(kiteToCartesian);
}

/** A stable identity for a kite, for sets and for React keys. */
export function kiteKey(kite: Kite): string {
  return `${kite.centre[0]},${kite.centre[1]},${((kite.index % 6) + 6) % 6}`;
}

export function kiteFromKey(key: string): Kite {
  const [m, n, index] = key.split(',').map(Number);
  return { centre: [m, n], index };
}

/**
 * The kite's centroid, multiplied by four so it stays an integer pair.
 *
 * A kite's centroid is strictly inside it, and every boundary this file draws is
 * made of kite edges, so testing a centroid against a polykite outline is never
 * a boundary case and never needs a tolerance.
 */
export function kiteCentroid4(kite: Kite): KPoint {
  const corners = kiteCorners(kite);
  let m = 0;
  let n = 0;
  for (const c of corners) {
    m += c[0];
    n += c[1];
  }
  return [m, n];
}

/**
 * Hexagon centres within `radius` steps of the origin, in the hexagonal sense —
 * the usual axial-coordinate ball, so the patch comes out hexagonal rather than
 * a rhombus with two long corners.
 */
export function hexCentres(radius: number): KPoint[] {
  const out: KPoint[] = [];
  for (let i = -radius; i <= radius; i++) {
    for (let j = Math.max(-radius, -i - radius); j <= Math.min(radius, -i + radius); j++) {
      out.push([
        i * HEX_STEPS[0][0] + j * HEX_STEPS[1][0],
        i * HEX_STEPS[0][1] + j * HEX_STEPS[1][1],
      ]);
    }
  }
  return out;
}

/** Every kite of every hexagon within `radius` — six times `hexCentres`. */
export function kitesAround(radius: number): Kite[] {
  const out: Kite[] = [];
  for (const centre of hexCentres(radius)) {
    for (let index = 0; index < 6; index++) out.push({ centre, index });
  }
  return out;
}

/**
 * The four kites sharing an edge with this one.
 *
 * Two are its neighbours inside the same hexagon, across the centre-to-midpoint
 * cuts. The other two are in the hexagons across the two edge midpoints the kite
 * touches — hexagon centres are `2 * midpoint` apart, and the kite facing you
 * from the other side is found by counting round from your own index.
 */
export function kiteNeighbours(kite: Kite): Kite[] {
  const k = ((kite.index % 6) + 6) % 6;
  const [cm, cn] = kite.centre;
  const across = (mid: KPoint): KPoint => [cm + 2 * mid[0], cn + 2 * mid[1]];
  return [
    { centre: [cm, cn], index: (k + 5) % 6 },
    { centre: [cm, cn], index: (k + 1) % 6 },
    { centre: across(HEX_MIDPOINTS[k]), index: (k + 2) % 6 },
    { centre: across(HEX_MIDPOINTS[(k + 1) % 6]), index: (k + 4) % 6 },
  ];
}

/* ------------------------------------------------------------------ */
/* Areas and containment, exactly                                      */
/* ------------------------------------------------------------------ */

/**
 * Twice the shoelace sum in (m, n) coordinates, which is an integer.
 *
 * Cartesian area is `sqrt(3)/8` times this, so one kite comes out at 8 and the
 * hat at 64. `kiteCount` converts.
 */
export function latticeShoelace(polygon: readonly KPoint[]): number {
  let total = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    total += p[0] * q[1] - q[0] * p[1];
  }
  return total;
}

/** Area of a grid polygon in Cartesian units. */
export function kiteGridArea(polygon: readonly KPoint[]): number {
  return (Math.abs(latticeShoelace(polygon)) * SQRT3) / 8;
}

/** Area in kites. Always an integer for a union of grid kites. */
export function kiteCount(polygon: readonly KPoint[]): number {
  return Math.abs(latticeShoelace(polygon)) / 8;
}

/**
 * Is the point (x/4, y/4) in (m, n) units strictly inside the polygon? Exact.
 *
 * The quartering is there for `kiteCentroid4`; any integer point can be tested
 * by passing it multiplied by four.
 */
function containsQuarterPoint(
  polygon: readonly KPoint[],
  x: number,
  y: number,
): boolean {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = polygon[i][0] * 4;
    const ay = polygon[i][1] * 4;
    const bx = polygon[j][0] * 4;
    const by = polygon[j][1] * 4;
    if (ay > y !== by > y) {
      const den = by - ay;
      const num = (bx - ax) * (y - ay);
      const lhs = (x - ax) * den;
      if (den > 0 ? lhs < num : lhs > num) inside = !inside;
    }
  }
  return inside;
}

/** The kites of the grid whose centroid lies inside a grid polygon. */
function kitesInside(polygon: readonly KPoint[], searchRadius = 3): Kite[] {
  return kitesAround(searchRadius).filter((kite) => {
    const [x, y] = kiteCentroid4(kite);
    return containsQuarterPoint(polygon, x, y);
  });
}

/* ------------------------------------------------------------------ */
/* Outlines                                                            */
/* ------------------------------------------------------------------ */

/**
 * Packing bounds for the segment keys below.
 *
 * A vertex key is under 2^20 and a segment key multiplies one by 2^20 and adds
 * another, so a segment key stays under 2^40 and every comparison here is exact
 * integer arithmetic on safe integers. Coordinates are therefore limited to
 * +/- 512, which at six units per hexagon is a patch some eighty hexagons
 * across — far more than any demo draws.
 */
const KEY_SPAN = 1024;
const KEY_HALF = 512;
const SEGMENT_SPAN = KEY_SPAN * KEY_SPAN;

function pointKey([m, n]: KPoint): number {
  if (m < -KEY_HALF || m >= KEY_HALF || n < -KEY_HALF || n >= KEY_HALF) {
    throw new Error(`grid point (${m}, ${n}) is outside the range this packing allows`);
  }
  return (m + KEY_HALF) * KEY_SPAN + (n + KEY_HALF);
}

function pointFromKey(key: number): KPoint {
  const n = (key % KEY_SPAN) - KEY_HALF;
  const m = (key - (n + KEY_HALF)) / KEY_SPAN - KEY_HALF;
  return [m, n];
}

/**
 * The boundary of a set of kites, as closed loops in grid coordinates.
 *
 * Every kite edge is either a centre-to-midpoint segment or a midpoint-to-vertex
 * one, and no kite edge is ever subdivided by a neighbour, so the boundary comes
 * out by cancelling directed segments: a segment interior to the selection is
 * walked once each way by the two kites that share it, and cancels. Whatever
 * survives is the boundary, with the outside counterclockwise and any hole
 * clockwise.
 *
 * Collinear runs are merged, which is what turns the hat's eight kites — 32
 * directed segments before cancellation — into a thirteen-sided polygon rather
 * than a fourteen-sided one.
 */
export function polykiteOutline(kites: readonly Kite[]): KPoint[][] {
  const net = new Map<number, number>();
  const segmentKey = (from: KPoint, to: KPoint) => pointKey(from) * SEGMENT_SPAN + pointKey(to);

  for (const kite of kites) {
    const corners = kiteCorners(kite);
    for (let i = 0; i < corners.length; i++) {
      const from = corners[i];
      const to = corners[(i + 1) % corners.length];
      const reverse = segmentKey(to, from);
      const seen = net.get(reverse) ?? 0;
      if (seen > 0) {
        if (seen === 1) net.delete(reverse);
        else net.set(reverse, seen - 1);
        continue;
      }
      const forward = segmentKey(from, to);
      net.set(forward, (net.get(forward) ?? 0) + 1);
    }
  }

  const outgoing = new Map<number, number[]>();
  for (const [key, count] of net) {
    if (count <= 0) continue;
    const to = key % SEGMENT_SPAN;
    const from = (key - to) / SEGMENT_SPAN;
    const list = outgoing.get(from) ?? [];
    for (let i = 0; i < count; i++) list.push(to);
    outgoing.set(from, list);
  }

  const loops: KPoint[][] = [];
  for (const startKey of Array.from(outgoing.keys())) {
    while ((outgoing.get(startKey)?.length ?? 0) > 0) {
      const loop: KPoint[] = [];
      let current = startKey;
      for (;;) {
        const list = outgoing.get(current);
        if (!list || list.length === 0) break;
        loop.push(pointFromKey(current));
        current = list.pop()!;
        if (current === startKey) break;
      }
      if (loop.length >= 3) loops.push(mergeCollinear(loop));
    }
  }
  return loops;
}

/** Drop vertices in the middle of a straight run. */
function mergeCollinear(loop: readonly KPoint[]): KPoint[] {
  const out: KPoint[] = [];
  const n = loop.length;
  for (let i = 0; i < n; i++) {
    const prev = loop[(i + n - 1) % n];
    const here = loop[i];
    const next = loop[(i + 1) % n];
    const cross =
      (here[0] - prev[0]) * (next[1] - here[1]) - (here[1] - prev[1]) * (next[0] - here[0]);
    if (cross !== 0) out.push(here);
  }
  return out.length >= 3 ? out : [...loop];
}

/** Cartesian polygons for a set of grid loops, ready to draw. */
export function outlineToPolygons(loops: readonly (readonly KPoint[])[]): Point[][] {
  return loops.map((loop) => loop.map(kiteToCartesian));
}

/**
 * A verdict on a selection of kites: is it one piece, is it free of holes, and
 * what is its outline?
 *
 * A polykite is a legitimate tile only when its boundary is a single loop —
 * one loop means connected and hole-free at once, since a second component or
 * an enclosed hole each contribute a loop of their own.
 */
interface PolykiteShape {
  kites: number;
  loops: KPoint[][];
  /** The single counterclockwise boundary, when there is exactly one. */
  outline: KPoint[] | null;
  connected: boolean;
  holes: number;
  sides: number;
  /** Area in kites, from the boundary rather than from the count. */
  area: number;
}

export function describePolykite(kites: readonly Kite[]): PolykiteShape {
  const loops = polykiteOutline(kites);
  const positive = loops.filter((loop) => latticeShoelace(loop) > 0);
  const holes = loops.length - positive.length;
  const connected = positive.length === 1;
  const outline = connected && holes === 0 ? positive[0] : null;
  return {
    kites: kites.length,
    loops,
    outline,
    connected,
    holes,
    sides: outline ? outline.length : 0,
    area: loops.reduce((total, loop) => total + latticeShoelace(loop), 0) / 8,
  };
}

/* ------------------------------------------------------------------ */
/* The hat, derived rather than stored                                 */
/* ------------------------------------------------------------------ */

/** `hatOutline()` in grid coordinates — the same thirteen vertices as integers. */
export function hatGridOutline(): KPoint[] {
  return hatOutline().map(kiteFromCartesian);
}

/**
 * The eight kites of the hat, found by asking the grid which kites the outline
 * contains rather than by writing eight kites down.
 */
export function hatKites(): Kite[] {
  return kitesInside(hatGridOutline(), 2);
}

/* ------------------------------------------------------------------ */
/* Congruence, exactly                                                 */
/* ------------------------------------------------------------------ */

/**
 * The direction of a grid vector as twelfths of a turn.
 *
 * Every edge of every kite runs at a multiple of 30 degrees, so this is exact in
 * the only sense that matters: it throws rather than round if it is ever handed
 * something else.
 */
export function directionIndex([m, n]: KPoint): number {
  const angle = Math.atan2(n * SQRT3, m);
  const twelfths = (angle * 6) / Math.PI;
  const k = Math.round(twelfths);
  if (Math.abs(twelfths - k) > 1e-9) {
    throw new Error(`vector (${m}, ${n}) is not at a multiple of 30 degrees`);
  }
  return ((k % 12) + 12) % 12;
}

/** Four times the squared length of a grid vector. An integer. */
export function squaredLength4([m, n]: KPoint): number {
  return m * m + 3 * n * n;
}

/**
 * The same polygon, wound counterclockwise.
 *
 * Which way a vertex list runs is a choice, not a property of the shape — and
 * the two files here disagree about it, since `hatOutline()` is listed clockwise
 * while `polykiteOutline` traces counterclockwise. Comparing signatures without
 * settling that first would report every shape as the mirror of itself half the
 * time, so every comparison below normalises first.
 */
export function counterclockwise(polygon: readonly KPoint[]): KPoint[] {
  return latticeShoelace(polygon) < 0 ? [...polygon].reverse() : [...polygon];
}

/**
 * A polygon as a sequence of (squared length, direction) pairs — everything
 * about its shape and nothing about where it sits.
 *
 * Taken counterclockwise, so it also carries the shape's handedness. Two grid
 * polygons are congruent by a rotation and a translation exactly when one
 * signature is a cyclic shift of the other with a constant added to every
 * direction; a reflection means comparing against `mirrorPolygon` instead.
 */
export function shapeSignature(polygon: readonly KPoint[]): { length: number; direction: number }[] {
  const loop = counterclockwise(polygon);
  return loop.map((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const edge: KPoint = [q[0] - p[0], q[1] - p[1]];
    return { length: squaredLength4(edge), direction: directionIndex(edge) };
  });
}

function signaturesMatch(
  a: readonly { length: number; direction: number }[],
  b: readonly { length: number; direction: number }[],
): boolean {
  if (a.length !== b.length) return false;
  const n = a.length;
  for (let shift = 0; shift < n; shift++) {
    const turn = (((b[shift].direction - a[0].direction) % 12) + 12) % 12;
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const other = b[(i + shift) % n];
      if (other.length !== a[i].length) ok = false;
      else if (((a[i].direction + turn) % 12) !== other.direction) ok = false;
    }
    if (ok) return true;
  }
  return false;
}

/** The mirror image of a grid polygon, across the horizontal axis. */
export function mirrorPolygon(polygon: readonly KPoint[]): KPoint[] {
  return polygon.map(([m, n]) => [m, -n] as KPoint);
}

/** Are two grid polygons congruent by a rotation and a translation alone? */
export function directlyCongruent(a: readonly KPoint[], b: readonly KPoint[]): boolean {
  return signaturesMatch(shapeSignature(a), shapeSignature(b));
}

/** Are two grid polygons congruent, allowing a reflection? */
export function congruent(a: readonly KPoint[], b: readonly KPoint[]): boolean {
  return directlyCongruent(a, b) || directlyCongruent(a, mirrorPolygon(b));
}

/**
 * Is this selection of kites the hat?
 *
 * `reflected` distinguishes the two handednesses, which matters: the hat is
 * chiral, and a hat tiling needs both.
 */
interface HatVerdict {
  isHat: boolean;
  reflected: boolean;
}

/* ------------------------------------------------------------------ */
/* How many shapes there were to find                                  */
/* ------------------------------------------------------------------ */

/**
 * A canonical name for a polykite's shape, the same for every congruent copy.
 *
 * Built from the boundary signature, taken over all twelve rotations, both
 * handednesses and every starting edge, and the smallest string kept. The
 * boundary determines the kites — they are exactly the ones it encloses — so
 * naming the boundary names the polykite.
 *
 * Returns null for a selection that is not a single hole-free piece.
 */
export function canonicalPolykite(kites: readonly Kite[]): string | null {
  const shape = describePolykite(kites);
  if (!shape.outline) return null;
  const forms: string[] = [];
  for (const loop of [shape.outline, mirrorPolygon(shape.outline)]) {
    const signature = shapeSignature(loop);
    const n = signature.length;
    for (let shift = 0; shift < n; shift++) {
      for (let turn = 0; turn < 12; turn++) {
        let text = '';
        for (let i = 0; i < n; i++) {
          const edge = signature[(i + shift) % n];
          text += `${edge.length}:${(edge.direction + turn) % 12},`;
        }
        forms.push(text);
      }
    }
  }
  forms.sort();
  return forms[0];
}

/**
 * Every polykite of `size` kites, one representative per congruence class,
 * counting a shape and its mirror image as the same shape.
 *
 * Grown one kite at a time from a single kite, deduplicating by
 * `canonicalPolykite` at every size. That is exhaustive because any connected
 * polykite can be built up one cell at a time keeping it connected throughout,
 * and because congruent shapes have congruent extensions, so pruning to one
 * representative per class loses nothing.
 *
 * Sizes one to eight give 1, 2, 4, 10, 27, 85, 262 and 871 — and the last of
 * those is the number that makes David Smith's search a search. `POLYKITE_CENSUS`
 * records it and the tests recompute it.
 */
export function enumeratePolykites(size: number): Kite[][] {
  if (!Number.isInteger(size) || size < 1) throw new Error('size must be a positive integer');
  let frontier: Kite[][] = [[{ centre: [0, 0], index: 0 }]];
  for (let current = 2; current <= size; current++) {
    const next = new Map<string, Kite[]>();
    for (const shape of frontier) {
      const occupied = new Set(shape.map(kiteKey));
      for (const cell of shape) {
        for (const neighbour of kiteNeighbours(cell)) {
          if (occupied.has(kiteKey(neighbour))) continue;
          const candidate = [...shape, neighbour];
          const name = canonicalPolykite(candidate);
          if (name && !next.has(name)) next.set(name, candidate);
        }
      }
    }
    frontier = Array.from(next.values());
  }
  return frontier;
}

/**
 * How many polykites there are of each size from one to eight, up to congruence
 * and counting mirror images as one shape.
 *
 * Computed by `enumeratePolykites`; written down here so a page can quote it
 * without spending a second of the reader's time, and asserted in the tests so
 * it cannot go stale.
 */
export const POLYKITE_CENSUS: readonly number[] = [1, 2, 4, 10, 27, 85, 262, 871];

export function matchesHat(kites: readonly Kite[]): HatVerdict {
  const shape = describePolykite(kites);
  if (!shape.outline) return { isHat: false, reflected: false };
  const hat = hatGridOutline();
  if (directlyCongruent(shape.outline, hat)) return { isHat: true, reflected: false };
  if (directlyCongruent(shape.outline, mirrorPolygon(hat))) return { isHat: true, reflected: true };
  return { isHat: false, reflected: false };
}
