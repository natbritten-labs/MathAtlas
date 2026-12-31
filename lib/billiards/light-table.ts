/**
 * The table of light: an ellipse, a circle and a stadium, and balls that run
 * on them for thousands of strokes.
 *
 * A stroke is kept as a whole chord, from cushion to cushion. The ball's place
 * is read off the chord, so stopping for each picture adds no rounding, and
 * every new corner is put back on the wall before the next chord leaves it.
 */

import { causticAxes, causticKind, causticParameter, foci, periodicCaustic, causticOrbit } from './ellipse';
import { circleTable, ellipseTable, firstHit, reflect, stadiumTable, type Table, type Vec } from './table';

export type Shape = 'ellipse' | 'circle' | 'stadium';

/** Half the long axis is 1. The stadium is two half circles of radius `end`, joined by sides 2 × `side` long. */
export const SIZE = { a: 1, b: 0.66, circle: 0.8, side: 0.36, end: 0.64 };

const TABLES: Record<Shape, Table> = {
  ellipse: ellipseTable(SIZE.a, SIZE.b),
  circle: circleTable(SIZE.circle),
  stadium: stadiumTable(SIZE.side, SIZE.end),
};

export const FOCI = foci(SIZE.a, SIZE.b);

const unit = (d: Vec): Vec => { const l = Math.hypot(d.x, d.y); return { x: d.x / l, y: d.y / l }; };

/** How far outside the wall a point is, as a share of its distance from the middle: 0 on the wall, negative inside */
export function beyond(shape: Shape, p: Vec): number {
  if (shape === 'ellipse') return Math.hypot(p.x / SIZE.a, p.y / SIZE.b) - 1;
  if (shape === 'circle') return Math.hypot(p.x, p.y) / SIZE.circle - 1;
  return Math.hypot(Math.max(0, Math.abs(p.x) - SIZE.side), p.y) / SIZE.end - 1;
}

/** Put a point that rounding has moved by a hair back on the wall */
function settle(shape: Shape, p: Vec): Vec {
  const k = 1 + beyond(shape, p);
  if (shape !== 'stadium') return { x: p.x / k, y: p.y / k };
  const middle = Math.min(SIZE.side, Math.max(-SIZE.side, p.x));
  return { x: middle + (p.x - middle) / k, y: p.y / k };
}

export interface Runner {
  shape: Shape;
  from: Vec;
  dir: Vec;
  to: Vec;
  length: number;
  /** How far along this chord the ball is */
  along: number;
  bounces: number;
  /** For a shot through a focus, the focus this chord makes for */
  focus: Vec | null;
  /** The next direction, worked out when the chord is laid */
  next: Vec;
}

/** Lay the chord that leaves `from` in direction `dir` */
function chord(shape: Shape, from: Vec, dir: Vec): Pick<Runner, 'from' | 'dir' | 'to' | 'length' | 'next'> {
  const hit = firstHit(TABLES[shape], from, dir);
  // Only a ball that lies on the wall and is aimed along it meets nothing
  if (!hit) return { from, dir, to: from, length: 1e-6, next: unit({ x: -from.x, y: -from.y }) };
  return { from, dir, to: settle(shape, hit.point), length: hit.t, next: unit(reflect(dir, hit.normal)) };
}

/** Does the line through p in direction d go through a focus still ahead? */
function focusAhead(p: Vec, d: Vec): Vec | null {
  for (const f of FOCI) {
    const [x, y] = [f.x - p.x, f.y - p.y];
    if (Math.abs(d.x * y - d.y * x) < 1e-9 && d.x * x + d.y * y > 1e-9) return f;
  }
  return null;
}

/**
 * Shoot a ball. In the ellipse a shot through a focus is unstable: rounding
 * would throw it off after some twenty bounces. It is followed by its own
 * theorem instead, which says that each new chord makes for the other focus.
 */
export function launch(shape: Shape, from: Vec, dir: Vec): Runner {
  const d = unit(dir);
  const atFocus = FOCI.find((f) => Math.hypot(f.x - from.x, f.y - from.y) < 1e-9);
  const ahead = shape !== 'ellipse' ? null : atFocus ?? focusAhead(from, d);
  return { shape, along: 0, bounces: 0, focus: ahead, ...chord(shape, from, d) };
}

export const place = (r: Runner): Vec => ({ x: r.from.x + r.dir.x * r.along, y: r.from.y + r.dir.y * r.along });

/** Let the ball run a distance. `drawn` gets each piece of path it covers, and whether the piece begins a new chord. */
export function travel(r: Runner, distance: number, drawn: (from: Vec, to: Vec, fresh: boolean) => void): void {
  let left = distance;
  let fresh = false;
  while (left > 0) {
    const go = Math.min(left, r.length - r.along);
    const start = place(r);
    left -= go;
    r.along += go;
    const arrived = r.along >= r.length;
    drawn(start, arrived ? r.to : place(r), fresh);
    if (!arrived) return;
    fresh = true;
    let dir = r.next;
    if (r.focus) {
      r.focus = r.focus === FOCI[0] ? FOCI[1] : FOCI[0];
      dir = unit({ x: r.focus.x - r.to.x, y: r.focus.y - r.to.y });
    }
    Object.assign(r, chord(r.shape, r.to, dir), { along: 0, bounces: r.bounces + 1 });
  }
}

/** The corners of a shot's first `count` bounces, starting point included */
export function corners(shape: Shape, from: Vec, dir: Vec, count: number): Vec[] {
  const r = launch(shape, from, dir);
  const points = [from];
  for (let i = 0; i < count; i++) {
    points.push(r.to);
    travel(r, r.length - r.along, () => {});
  }
  return points;
}

export type Hidden = 'ellipse' | 'hyperbola' | 'focal' | 'long axis' | 'short axis' | 'circle' | 'diameter' | 'none';

/** Which hidden curve every stroke of this shot touches */
export function hiddenCurve(shape: Shape, from: Vec, dir: Vec): Hidden {
  if (shape === 'stadium') return 'none';
  const d = unit(dir);
  if (shape === 'circle') return Math.abs(from.x * d.y - from.y * d.x) < 1e-3 ? 'diameter' : 'circle';
  if (Math.abs(from.y) < 1e-9 && Math.abs(d.y) < 1e-9) return 'long axis';
  const lambda = causticParameter(SIZE.a, SIZE.b, from, d);
  // On the short axis the hyperbola has closed up into a line
  if (causticAxes(SIZE.a, SIZE.b, lambda).ax < 1e-3) return 'short axis';
  return causticKind(SIZE.a, SIZE.b, lambda);
}

/** Pull an aim that all but goes through a focus onto it */
export function steady(shape: Shape, from: Vec, dir: Vec, within = 0.012): Vec {
  const d = unit(dir);
  if (shape !== 'ellipse') return d;
  for (const f of FOCI) {
    const to = { x: f.x - from.x, y: f.y - from.y };
    const far = Math.hypot(to.x, to.y);
    if (far > 0.05 && d.x * to.x + d.y * to.y > 0 && Math.abs(d.x * to.y - d.y * to.x) < within * far) return unit(to);
  }
  return d;
}

/** A shot from the wall at parameter φ whose path closes after q bounces and p turns, so its strokes are spread evenly */
export function closingShot(p: number, q: number, phi: number): { from: Vec; dir: Vec } {
  const [from, to] = causticOrbit(SIZE.a, SIZE.b, periodicCaustic(SIZE.a, SIZE.b, p, q), phi, 1);
  return { from, dir: unit({ x: to.x - from.x, y: to.y - from.y }) };
}

/** Directions from the left focus to places spread evenly round the wall, leaving out the long axis */
export function burst(count: number): Vec[] {
  return Array.from({ length: count }, (_, i) => {
    const phi = (2 * Math.PI * (i + 0.5)) / count;
    return unit({ x: SIZE.a * Math.cos(phi) - FOCI[0].x, y: SIZE.b * Math.sin(phi) });
  });
}
