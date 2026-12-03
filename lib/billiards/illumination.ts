/**
 * The illumination problem: a candle in a mirrored room — does its light
 * reach every point?
 *
 * Penrose (1958) answered no for a room with curved walls. Two half-ellipses
 * share their foci; a ray that crosses the segment between the foci always
 * reflects back across it, and a ray that misses it always misses it. Pockets
 * placed beyond the foci are then unreachable from the central corridor —
 * whole regions of positive area stay dark.
 *
 * Tokarsky (1995) answered no for straight walls, using the isosceles right
 * triangle. Its mirror images tile the plane, with lattice points of three
 * kinds: 'A' at (odd, even), 'B' at (even, odd) — the two 45° corners — and
 * 'C' where x + y is even, the right angles. Any straight line from an A
 * point to another A point passes through a B or C point first: if the step
 * (a, b) between them is primitive, a and b cannot both be even, so A + (a, b)
 * is not an A point; if it is not primitive, the line passes a lattice point
 * on the way, and halving repeatedly finds one that is not A. Build a room out
 * of tiles in which every B and C point is a corner, and a ray from one A
 * point to another always runs into a corner first. Light from one cannot
 * reach the other.
 *
 * Lelièvre, Monteil and Weiss (2016) showed that this is as dark as a polygon
 * with rational angles gets: a candle anywhere lights all but finitely many
 * points.
 */

import { type Piece, type Table, type Vec, makeTable } from './table';

// ---------------------------------------------------------------------------
// Penrose's room
// ---------------------------------------------------------------------------

export interface PenroseRoom {
  table: Table;
  a: number;
  b: number;
  /** Half-height of the corridor between the two half-ellipses. */
  h: number;
  /** Distance from the centre of each ellipse to its foci. */
  c: number;
  /** Depth of each pocket. */
  pocket: number;
}

export function penroseRoom(a = 2, b = 1.5, h = 0.7, pocket = 0.55): PenroseRoom {
  const c = Math.sqrt(a * a - b * b);
  const walls: Piece[] = [
    { kind: 'ellipse', c: { x: 0, y: h }, a, b, from: 0, to: Math.PI },
    { kind: 'ellipse', c: { x: 0, y: -h }, a, b, from: Math.PI, to: 2 * Math.PI },
  ];
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      // pocket under (t = 1) or over (t = −1) the half-ellipse, beyond the focus on side s
      const y0 = t * h;
      const y1 = t * (h - pocket);
      walls.push({ kind: 'segment', a: { x: s * a, y: y0 }, b: { x: s * a, y: y1 } });
      walls.push({ kind: 'segment', a: { x: s * a, y: y1 }, b: { x: s * c, y: y1 } });
    }
    // the corridor wall, shared with the pockets on its other side
    walls.push({ kind: 'segment', a: { x: s * c, y: -h }, b: { x: s * c, y: h } });
  }
  return { table: makeTable(walls), a, b, h, c, pocket };
}

export type PenroseRegion = 'corridor' | 'upper' | 'lower' | 'pocket' | 'outside';

export function penroseRegion(room: PenroseRoom, p: Vec): PenroseRegion {
  const { a, b, h, c, pocket } = room;
  if (Math.abs(p.y) <= h) {
    if (Math.abs(p.x) < c) return 'corridor';
    if (Math.abs(p.x) < a && Math.abs(p.y) >= h - pocket) return 'pocket';
    return 'outside';
  }
  const cy = p.y > 0 ? h : -h;
  if ((p.x * p.x) / (a * a) + ((p.y - cy) * (p.y - cy)) / (b * b) <= 1) return p.y > 0 ? 'upper' : 'lower';
  return 'outside';
}

// ---------------------------------------------------------------------------
// Tokarsky's lattice
// ---------------------------------------------------------------------------

export type LatticeClass = 'A' | 'B' | 'C';

export function latticeClass(x: number, y: number): LatticeClass {
  if ((((x + y) % 2) + 2) % 2 === 0) return 'C';
  return ((x % 2) + 2) % 2 === 1 ? 'A' : 'B';
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** The first lattice point on the segment from lattice point p towards q (q itself if none comes first). */
export function firstLatticePoint(p: [number, number], q: [number, number]): [number, number] {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const g = gcd(dx, dy) || 1;
  return [p[0] + dx / g, p[1] + dy / g];
}

/** The two tiles of the unit square with lower-left corner (i, j), as integer triangles. */
export function squareTiles(i: number, j: number): [number, number][][] {
  if ((((i + j) % 2) + 2) % 2 === 0)
    return [
      [
        [i, j],
        [i + 1, j],
        [i, j + 1],
      ],
      [
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ],
    ];
  return [
    [
      [i, j],
      [i + 1, j],
      [i + 1, j + 1],
    ],
    [
      [i, j],
      [i + 1, j + 1],
      [i, j + 1],
    ],
  ];
}

/**
 * Trace the boundary of a union of tiles as a polygon (anticlockwise), with
 * collinear vertices kept, so every lattice point on the wall is listed.
 */
export function tileBoundary(tiles: [number, number][][]): [number, number][] {
  const key = (p: [number, number]) => `${p[0]},${p[1]}`;
  const count = new Map<string, number>();
  const directed: [[number, number], [number, number]][] = [];
  for (const t of tiles) {
    // orient each tile anticlockwise
    const [p, q, r] = t;
    const ccw = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    const tri = ccw ? [p, q, r] : [p, r, q];
    for (let i = 0; i < 3; i++) {
      const a = tri[i];
      const b = tri[(i + 1) % 3];
      directed.push([a, b]);
      const k = [key(a), key(b)].sort().join('/');
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  const next = new Map<string, [number, number]>();
  let start: [number, number] | null = null;
  for (const [a, b] of directed) {
    if (count.get([key(a), key(b)].sort().join('/')) === 1) {
      next.set(key(a), b);
      start ??= a;
    }
  }
  if (!start) return [];
  const loop: [number, number][] = [start];
  let cur = next.get(key(start))!;
  for (let guard = 0; guard < 10000 && key(cur) !== key(start); guard++) {
    loop.push(cur);
    cur = next.get(key(cur))!;
  }
  return loop;
}

/** Interior angle of a boundary polygon at each vertex, in multiples of 45°. */
export function cornerEighths(loop: [number, number][]): number[] {
  return loop.map((p, i) => {
    const prev = loop[(i + loop.length - 1) % loop.length];
    const next = loop[(i + 1) % loop.length];
    const u = Math.atan2(prev[1] - p[1], prev[0] - p[0]);
    const v = Math.atan2(next[1] - p[1], next[0] - p[0]);
    let ang = u - v;
    while (ang <= 0) ang += 2 * Math.PI;
    return Math.round(ang / (Math.PI / 4));
  });
}

/** Turn a tile room into a billiard table: its boundary with straight runs merged. */
export function tileRoomTable(tiles: [number, number][][]): { table: Table; corners: Vec[]; wallPoints: [number, number][] } {
  const loop = tileBoundary(tiles);
  const eighths = cornerEighths(loop);
  const corners: Vec[] = [];
  loop.forEach((p, i) => {
    if (eighths[i] !== 4) corners.push({ x: p[0], y: p[1] });
  });
  const walls: Piece[] = corners.map((a, i) => ({ kind: 'segment', a, b: corners[(i + 1) % corners.length] }));
  return { table: makeTable(walls), corners, wallPoints: loop };
}

/**
 * A dark room found for this module by a small search, using Tokarsky's
 * rules: 27 tiles, every B and C lattice point a corner, and the two A
 * points (1, 0) and (5, 0) inside. Neither can light the other.
 */
export const DARK_ROOM_TILES: [number, number][][] = [[[0,-1],[1,-1],[1,0]],[[0,-1],[1,0],[0,0]],[[0,0],[1,0],[0,1]],[[1,0],[1,1],[0,1]],[[1,-1],[2,-1],[1,0]],[[2,-1],[2,0],[1,0]],[[1,0],[2,0],[2,1]],[[1,0],[2,1],[1,1]],[[4,-1],[5,-1],[5,0]],[[4,-1],[5,0],[4,0]],[[4,0],[5,0],[4,1]],[[5,0],[5,1],[4,1]],[[5,-1],[6,-1],[5,0]],[[6,-1],[6,0],[5,0]],[[5,0],[6,0],[6,1]],[[5,0],[6,1],[5,1]],[[3,0],[2,0],[2,-1]],[[3,0],[2,-1],[3,-1]],[[3,0],[3,-1],[4,-1]],[[3,0],[4,-1],[4,0]],[[1,-2],[1,-1],[0,-1]],[[-1,0],[0,0],[0,1]],[[1,1],[2,1],[1,2]],[[3,-2],[3,-1],[2,-1]],[[5,-2],[5,-1],[4,-1]],[[4,1],[5,1],[5,2]],[[6,-1],[7,0],[6,0]]];

export const DARK_ROOM_CANDLE: Vec = { x: 1, y: 0 };
export const DARK_ROOM_DARK_POINT: Vec = { x: 5, y: 0 };
