/**
 * Colorings made of equal tiles. Every tiling here is a lattice tiling: tile (i, j) is one convex polygon moved by
 * i·u + j·v. The distances between points of two convex tiles fill an interval, so two tiles of one color clash
 * inside when that interval has 1 strictly within it, and only at their edges when 1 is an end of it.
 */
export type Vec = readonly [number, number];
export type Shape = 'hexagons' | 'squares' | 'bricks';

export interface Tiling {
  shape: Shape;
  /** Corners of tile (0, 0), counterclockwise about the origin. */
  polygon: Vec[];
  u: Vec;
  v: Vec;
  /** The longest distance within a tile. */
  diameter: number;
}

/** How long a brick is compared with its height. */
export const BRICK_RATIO = 1.5;

export function tiling(shape: Shape, diameter: number): Tiling {
  if (shape === 'hexagons') {
    const r = diameter / 2;
    const polygon = Array.from({ length: 6 }, (_, i): Vec => [r * Math.cos(Math.PI / 6 + (i * Math.PI) / 3), r * Math.sin(Math.PI / 6 + (i * Math.PI) / 3)]);
    const s = r * Math.sqrt(3);
    return { shape, polygon, u: [s, 0], v: [s / 2, 1.5 * r], diameter };
  }
  const ratio = shape === 'squares' ? 1 : BRICK_RATIO;
  const h = diameter / Math.hypot(1, ratio);
  const w = ratio * h;
  return { shape, polygon: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], u: [w, 0], v: shape === 'squares' ? [0, h] : [w / 2, h], diameter };
}

export const centerOf = (t: Tiling, i: number, j: number): Vec => [i * t.u[0] + j * t.v[0], i * t.u[1] + j * t.v[1]];

/** The tile a point lies in. Points on an edge go to one of the tiles that share it. */
export function tileAt(t: Tiling, x: number, y: number): [number, number] {
  const det = t.u[0] * t.v[1] - t.u[1] * t.v[0];
  const a = Math.round((x * t.v[1] - y * t.v[0]) / det);
  const b = Math.round((t.u[0] * y - t.u[1] * x) / det);
  let best: [number, number] = [a, b];
  let least = Infinity;
  for (let i = a - 2; i <= a + 2; i++)
    for (let j = b - 2; j <= b + 2; j++) {
      const [cx, cy] = centerOf(t, i, j);
      const out = overshoot(t.polygon, x - cx, y - cy);
      if (out < least - 1e-12) [best, least] = [[i, j], out];
    }
  return best;
}

/** Largest signed distance outside any side; at most 0 for points of the polygon. */
function overshoot(poly: readonly Vec[], x: number, y: number): number {
  let out = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    out = Math.max(out, ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / Math.hypot(bx - ax, by - ay));
  }
  return out;
}

const nearestOnSide = (p: Vec, a: Vec, b: Vec): Vec => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return [a[0] + t * dx, a[1] + t * dy];
};
const gap = (p: Vec, q: Vec): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

export interface Reach {
  min: number;
  max: number;
  near: [Vec, Vec];
  far: [Vec, Vec];
}

/** Nearest and farthest pairs between a polygon and its copy moved by `shift`. */
export function reach(poly: readonly Vec[], shift: Vec): Reach {
  const other = poly.map(([x, y]): Vec => [x + shift[0], y + shift[1]]);
  const out: Reach = { min: Infinity, max: -Infinity, near: [poly[0], other[0]], far: [poly[0], other[0]] };
  if (Math.hypot(...(shift as [number, number])) < 1e-12) {
    out.min = 0;
    out.near = [[0, 0], [0, 0]];
  }
  for (const p of poly)
    for (const q of other)
      if (gap(p, q) > out.max) {
        out.max = gap(p, q);
        out.far = [p, q];
      }
  if (out.min > 0)
    for (let i = 0; i < poly.length; i++)
      for (let j = 0; j < poly.length; j++) {
        const p = poly[i];
        const q = nearestOnSide(p, other[j], other[(j + 1) % poly.length]);
        if (gap(p, q) < out.min) [out.min, out.near] = [gap(p, q), [p, q]];
        const r = other[j];
        const s = nearestOnSide(r, poly[i], poly[(i + 1) % poly.length]);
        if (gap(r, s) < out.min) [out.min, out.near] = [gap(r, s), [s, r]];
      }
  return out;
}

const TINY = 1e-9;
/** none: never 1 apart. edge: only points on the borders can be. inside: interior points are. */
export type Contact = 'none' | 'edge' | 'inside';
export function contact(r: { min: number; max: number }): Contact {
  if (r.min > 1 + TINY || r.max < 1 - TINY) return 'none';
  return r.min < 1 - TINY && r.max > 1 + TINY ? 'inside' : 'edge';
}

/** Two interior points exactly one apart, one in each tile, for tiles whose contact is `inside`. */
export function witness(poly: readonly Vec[], shift: Vec): [Vec, Vec] {
  const r = reach(poly, shift);
  const pull = (p: Vec, c: Vec, f: number): Vec => [p[0] + (c[0] - p[0]) * f, p[1] + (c[1] - p[1]) * f];
  // Move the extreme pairs a little way towards the centers, less if that would lose the crossing.
  for (let f = 0.25; ; f /= 2) {
    const near: [Vec, Vec] = [pull(r.near[0], [0, 0], f), pull(r.near[1], shift, f)];
    const far: [Vec, Vec] = [pull(r.far[0], [0, 0], f), pull(r.far[1], shift, f)];
    if (gap(...near) >= 1 || gap(...far) <= 1) {
      if (f < 1e-12) return near;
      continue;
    }
    let lo = 0;
    let hi = 1;
    const at = (t: number): [Vec, Vec] => [pull(near[0], far[0], t), pull(near[1], far[1], t)];
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (gap(...at(mid)) < 1) lo = mid;
      else hi = mid;
    }
    return at(hi);
  }
}

/* ---------------------------------------------------------- repeating patches */

/** The painter's patch is this many tiles each way, and repeats for ever. */
export const PATCH = 7;
/** Color of tile (i, j), row by row; −1 for not painted. */
export type Patch = readonly number[];
const wrap = (a: number): number => ((a % PATCH) + PATCH) % PATCH;
export const cellOf = (i: number, j: number): number => wrap(j) * PATCH + wrap(i);

export interface Clash {
  cell: number;
  other: number;
  kind: Exclude<Contact, 'none'>;
  /** Tile coordinates of the first tile, and of the second. */
  from: [number, number];
  to: [number, number];
}

/** Steps between tiles that can hold points one apart, with the kind of contact. One of each pair ±t is kept. */
export function dangerousSteps(t: Tiling): { step: [number, number]; kind: Exclude<Contact, 'none'> }[] {
  const out: { step: [number, number]; kind: Exclude<Contact, 'none'> }[] = [];
  const area = Math.abs(t.u[0] * t.v[1] - t.u[1] * t.v[0]);
  const limit = Math.ceil(((1 + 2 * t.diameter) * Math.max(Math.hypot(...(t.u as [number, number])), Math.hypot(...(t.v as [number, number])))) / area) + 1;
  for (let i = -limit; i <= limit; i++)
    for (let j = 0; j <= limit; j++) {
      if (j === 0 && i < 0) continue;
      const kind = contact(reach(t.polygon, centerOf(t, i, j)));
      if (kind !== 'none') out.push({ step: [i, j], kind });
    }
  return out;
}

export function findClashes(t: Tiling, patch: Patch): Clash[] {
  const steps = dangerousSteps(t);
  const out: Clash[] = [];
  for (let j = 0; j < PATCH; j++)
    for (let i = 0; i < PATCH; i++) {
      const c = patch[cellOf(i, j)];
      if (c < 0) continue;
      for (const { step, kind } of steps) {
        const to: [number, number] = [i + step[0], j + step[1]];
        if (patch[cellOf(...to)] === c) out.push({ cell: cellOf(i, j), other: cellOf(...to), kind, from: [i, j], to });
      }
    }
  return out;
}

/* --------------------------------------------- the recipe: a lattice of one color */

export interface Recipe {
  /** Color of tile (i, j). */
  colorOf: (i: number, j: number) => number;
  /** Least distance between two tiles of one color, for tiles of diameter 1. */
  gap: number;
  /** The sublattice: tiles (a, 0) + (b, d) steps, in Hermite form. */
  basis: [Vec, Vec];
}

/** The best way to give `count` colors to a tiling so that each color is the same pattern, moved. */
export function bestRecipe(shape: Shape, count: number): Recipe {
  const t = tiling(shape, 1);
  let best: Recipe | null = null;
  for (let d = 1; d <= count; d++) {
    if (count % d) continue;
    const a = count / d;
    for (let b = 0; b < a; b++) {
      // Same color: (i, j) = m(a, 0) + n(b, d).
      let least = Infinity;
      for (let n = 0; n <= 6; n++)
        for (let m = -8; m <= 8; m++) {
          if (n === 0 && m <= 0) continue;
          least = Math.min(least, reach(t.polygon, centerOf(t, m * a + n * b, n * d)).min);
        }
      if (!best || least > best.gap + 1e-9)
        best = {
          gap: least,
          basis: [[a, 0], [b, d]],
          colorOf: (i, j) => {
            const n = Math.floor(j / d);
            const row = j - n * d;
            const col = (((i - n * b) % a) + a) % a;
            return row * a + col;
          },
        };
    }
  }
  return best!;
}

/** Tile diameters for which a recipe obeys the rule: from 1/gap up to 1. Null when there are none. */
export const workingSizes = (r: Recipe): [number, number] | null => (r.gap >= 1 - TINY ? [1 / r.gap, 1] : null);

export const recipePatch = (r: Recipe): number[] => Array.from({ length: PATCH * PATCH }, (_, c) => r.colorOf(c % PATCH, Math.floor(c / PATCH)));
