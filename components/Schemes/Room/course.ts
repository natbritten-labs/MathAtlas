import { smooth } from '@/components/shared/room/stage';
import { landings, type Landing } from '@/lib/schemes/chart';
import type { IntPoly } from '@/lib/schemes/int-poly';
import { COLUMN, CROWDED, spotOf, type Column, type Spot } from './layout';
import { U0, U1 } from './way';

/** Points drawn from one column to the next, more where the way winds between islands */
const fine = (c: Column | undefined) => (!c || c.p <= CROWDED ? 110 : 26);
/** Where the points for each column begin. Those before the first column come first. */
const BEGIN = [fine(undefined)];
for (const c of COLUMN) BEGIN.push(BEGIN[c.index] + fine(c));
export const LONG = BEGIN[COLUMN.length] + 1;
/** Seconds for one column to change, and the wait from each column to the next */
const TURN = 0.9, WAIT = 0.0058;

/** Points worked out between one stop and the next */
const STROKE = 40;

type Way = [number, number];
export interface Route { f: IntPoly; found: Landing[][]; spots: Spot[][]; /** Points (u, v) along each strand */ ways: Float32Array[] }

/**
 * The places that one strand passes on its way through a column. It touches its
 * own island and goes round all the others, so that touching always means something.
 */
function through(c: Column, l: Landing, s: Spot, side: number): Way[] {
  const half = side * c.step * 0.5, crowded = c.p <= CROWDED, clear = side * c.step * 0.56;
  const last = c.u + c.step * (0.95 + 0.95 * Math.max(0, (c.p - 3) / 2));
  // It comes in level, clear of the islands on either side
  const early = c.u - c.step * 0.42;
  if (l.degree === 1) return crowded ? [[c.u, s.v], [c.u + c.step * 0.95, s.v + clear], [last + c.step * 0.3, s.v + clear]] : [[c.u, s.v]];
  const out: Way[] = crowded && c.index ? [[early, s.v + half], [c.u, s.v + half]] : [[c.u, s.v + half]];
  if (crowded && s.u - c.u > c.step * 1.2) out.push([s.u - c.step * 0.95, s.v + half]);
  out.push([s.u, s.v]);
  if (crowded && last - s.u > c.step * 0.5) out.push([s.u + c.step * 0.95, s.v + half], ...(last - s.u > c.step * 1.5 ? [[last, s.v + half] as Way] : []));
  return out;
}

/**
 * One line through all its stops that never turns a corner, nor swings past a stop.
 * The slopes are those of Fritsch and Carlson. Where the line turns back it is drawn
 * with long handles, so that it goes round in a full curve and not in a point.
 */
function pen(stops: Way[]): Way[] {
  const n = stops.length, rise = stops.slice(1).map((b, i) => (b[1] - stops[i][1]) / (b[0] - stops[i][0]));
  const slope = stops.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [rise[i - 1], rise[i]], h = stops[i][0] - stops[i - 1][0], k = stops[i + 1][0] - stops[i][0];
    return a * b <= 0 ? 0 : (3 * (h + k)) / ((2 * k + h) / a + (k + 2 * h) / b);
  });
  const line: Way[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [u0, v0] = stops[i], [u1, v1] = stops[i + 1], h = u1 - u0, a = slope[i] === 0 ? 0.62 : 1 / 3, b = slope[i + 1] === 0 ? 0.62 : 1 / 3;
    for (let j = 0; j < STROKE; j++) {
      const t = j / STROKE, r = 1 - t, p = r * r * r, q = 3 * r * r * t, s = 3 * r * t * t, w = t * t * t;
      line.push([p * u0 + q * (u0 + h * a) + s * (u1 - h * b) + w * u1, p * v0 + q * (v0 + slope[i] * h * a) + s * (v1 - slope[i + 1] * h * b) + w * v1]);
    }
  }
  return [...line, stops[n - 1]];
}

/** `n` places at equal distances along a line, from one place on it up to another */
function spaced(line: Way[], n: number): Way[] {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  let i = 0;
  return Array.from({ length: n }, (_, j) => {
    const to = (far[far.length - 1] * j) / n;
    while (i < line.length - 2 && far[i + 1] < to) i++;
    const q = (to - far[i]) / (far[i + 1] - far[i] || 1);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * q, line[i][1] + (line[i + 1][1] - line[i][1]) * q];
  });
}

export function routeOf(f: IntPoly): Route {
  const found = COLUMN.map((c) => landings(f, c.p)), spots = found.map((all, i) => all.map((l) => spotOf(COLUMN[i], l)));
  const count = f.length - 1, legs: Way[][][] = Array.from({ length: count }, () => []);
  found.forEach((all, i) => {
    // A larger island takes as many strands as its degree, and a pinch takes two at once
    let s = 0;
    all.forEach((l, j) => { for (let n = 0, shared = l.degree * l.times; n < shared; n++) { legs[s].push(through(COLUMN[i], l, spots[i][j], shared > 1 ? (n === 0 ? -1 : 1) : s < (count - 1) / 2 ? -1 : 1)); s++; } });
  });
  const begin = U0 + 3.1, end = U1 - 1.2;
  const ways = legs.map((leg, s) => {
    const out = new Float32Array(LONG * 2), side = s - (count - 1) / 2, line = pen([[begin, side * 0.1], ...leg.flat(), [end, 0]]);
    // Every column begins at a stop of its own
    let from = 0;
    const lay = (at: number, n: number, until: number, apart: number) => {
      let to = from;
      while (to < line.length - 1 && line[to][0] < until - 1e-6) to++;
      spaced(line.slice(from, to + 1), n).forEach(([u, v], j) => out.set([u, v + side * apart], (at + j) * 2));
      from = to;
    };
    lay(0, BEGIN[0], 0, 0.045);
    COLUMN.forEach((c, i) => lay(BEGIN[i], BEGIN[i + 1] - BEGIN[i], COLUMN[i + 1]?.u ?? end, Math.min(0.045, c.step * 0.15)));
    out.set([end, 0], (LONG - 1) * 2);
    return out;
  });
  return { f, found, spots, ways };
}

/** How far column i has changed, `t` seconds after a new equation was chosen */
export const turned = (t: number, i: number) => smooth((t - i * WAIT) / TURN);
export const TURNING = TURN + COLUMN.length * WAIT;

const COLUMN_OF = new Uint16Array(LONG);
COLUMN.forEach((c) => COLUMN_OF.fill(c.index, BEGIN[c.index], BEGIN[c.index + 1]));

/** Three strands as rows of points (u, v) with their direction, on the way from one equation to another */
export function drawStrands(out: Float32Array, from: Route, to: Route, t: number) {
  for (let s = 0; s < 3; s++) {
    const a = from.ways[Math.min(s, from.ways.length - 1)], b = to.ways[Math.min(s, to.ways.length - 1)], o = s * LONG * 4;
    for (let i = 0; i < LONG; i++) {
      const w = t >= TURNING ? 1 : turned(t, COLUMN_OF[i]);
      out[o + 4 * i] = a[2 * i] + (b[2 * i] - a[2 * i]) * w;
      out[o + 4 * i + 1] = a[2 * i + 1] + (b[2 * i + 1] - a[2 * i + 1]) * w;
    }
    for (let i = 0; i < LONG; i++) {
      const p = o + 4 * Math.max(0, i - 1), n = o + 4 * Math.min(LONG - 1, i + 1), du = out[n] - out[p], dv = out[n + 1] - out[p + 1], l = Math.hypot(du, dv) || 1;
      out[o + 4 * i + 2] = du / l;
      out[o + 4 * i + 3] = dv / l;
    }
  }
}
