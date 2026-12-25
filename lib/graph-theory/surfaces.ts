import { traceFaces } from './planarity';
import { components, makeGraph, neighbours, type Graph, type Pt } from './graph';

/** Drawings on closed surfaces: the order of the edges round each vertex settles the faces, and they settle the surface. */

/** Handles needed for a drawing on an orientable surface, from Euler's formula, summed over the pieces of the graph. */
export function genus(round: readonly (readonly number[])[]): { faces: number[][]; genus: number } {
  const n = round.length;
  const edges = round.reduce((s, r) => s + r.length, 0) / 2;
  const faces = traceFaces(round);
  const g = makeGraph(n, round.flatMap((r, v) => r.map((w) => [v, w])));
  const alone = round.filter((r) => !r.length).length;
  const pieces = components(g).count;
  // A vertex with no edges has one face that the walk cannot see.
  return { faces, genus: (2 * pieces - (n - edges + faces.length + alone)) / 2 };
}

/** Swaps two neighbours in the order round a vertex. */
export function swap(round: readonly (readonly number[])[], v: number, i: number, j: number): number[][] {
  return round.map((r, u) => {
    const next = [...r];
    if (u === v) [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
}

/** Looks for an order with fewest handles by moving one edge at a time and cooling slowly; an upper bound, not a proof. */
export function fewestHandles(g: Graph, rand: () => number, tries = 6000, start: readonly (readonly number[])[] = neighbours(g)): { round: number[][]; genus: number } {
  const busy = start.flatMap((r, v) => (r.length > 2 ? [v] : []));
  let best = start.map((r) => [...r]);
  let most = traceFaces(best).length;
  // Euler's formula allows no more faces than this, nor can there be more than two sides per three on a face.
  const pieces = components(g).count;
  const top = 2 * pieces - g.n + g.edges.length;
  for (let run = 0; run < 4 && busy.length && most < top; run++) {
    let now = run % 2 ? best : start.map((r) => [...r]);
    let faces = traceFaces(now).length;
    for (let k = 0; k < tries && most < top; k++) {
      const v = busy[Math.floor(rand() * busy.length)];
      const row = [...now[v]];
      const [w] = row.splice(Math.floor(rand() * row.length), 1);
      row.splice(Math.floor(rand() * (row.length + 1)), 0, w);
      const next = now.map((r, u) => (u === v ? row : r));
      const f = traceFaces(next).length;
      if (f < faces && rand() >= Math.exp((f - faces) / (0.9 * (1 - k / tries) + 0.05))) continue;
      [now, faces] = [next, f];
      if (f > most) [best, most] = [next, f];
    }
  }
  return { round: best, genus: genus(best).genus };
}

/** Handles that the complete graph on n vertices needs (Ringel and Youngs, 1968). */
export const completeGenus = (n: number) => (n < 3 ? 0 : Math.ceil(((n - 3) * (n - 4)) / 12));
/** Colours that suffice, and are sometimes needed, on a closed surface with this many handles (Heawood, 1890; Ringel and Youngs, 1968; Appel and Haken, 1976, for none). */
export const heawood = (handles: number) => Math.floor((7 + Math.sqrt(1 + 48 * handles)) / 2);

const wrap = (v: number) => v - Math.floor(v);
/** Points of the flat torus have coordinates from 0 to 1, and leaving by one side means coming back by the other. */
export const onTorus = ([x, y]: Pt): Pt => [wrap(x), wrap(y)];

/** An edge on the torus: from a point, a straight line that goes round `turns` times before it ends. */
export interface TorusEdge {
  a: number;
  b: number;
  turns: readonly [number, number];
}

const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;

/** Pairs of edges that cross on the torus, by comparing one with every nearby copy of the other. */
export function torusCrossings(at: readonly Pt[], edges: readonly TorusEdge[]): { pair: [number, number]; point: Pt }[] {
  const out: { pair: [number, number]; point: Pt }[] = [];
  const line = (e: TorusEdge) => [at[e.a][0], at[e.a][1], at[e.b][0] + e.turns[0] - at[e.a][0], at[e.b][1] + e.turns[1] - at[e.a][1]];
  const span = (lo: number, hi: number) => [Math.ceil(lo), Math.floor(hi)];
  for (let i = 0; i < edges.length; i++) {
    const [px, py, dx, dy] = line(edges[i]);
    for (let j = i; j < edges.length; j++) {
      const [qx, qy, ex, ey] = line(edges[j]);
      const [x0, x1] = span(Math.min(px, px + dx) - Math.max(qx, qx + ex), Math.max(px, px + dx) - Math.min(qx, qx + ex));
      const [y0, y1] = span(Math.min(py, py + dy) - Math.max(qy, qy + ey), Math.max(py, py + dy) - Math.min(qy, qy + ey));
      for (let m = x0; m <= x1; m++) {
        for (let n = y0; n <= y1; n++) {
          if (i === j && (m < 0 || (m === 0 && n <= 0))) continue;
          const det = cross(dx, dy, ex, ey);
          if (Math.abs(det) < 1e-12) continue;
          const s = cross(qx + m - px, qy + n - py, ex, ey) / det;
          const t = cross(qx + m - px, qy + n - py, dx, dy) / det;
          const e = 1e-7;
          // Shared ends are not crossings.
          if (s < e || s > 1 - e || t < e || t > 1 - e) continue;
          out.push({ pair: [i, j], point: onTorus([px + s * dx, py + s * dy]) });
        }
      }
    }
  }
  return out;
}

/** The complete graph on seven vertices on a torus without a crossing: vertices in a row that winds round, each joined one, two and three places on. */
export function sevenOnTorus(): { at: Pt[]; edges: TorusEdge[] } {
  // The lattice of all points (i/7, 3i/7) up to whole steps; its neighbours are the six nearest.
  const at = Array.from({ length: 7 }, (_, i): Pt => onTorus([(i + 0.5) / 7, (3 * i + 0.5) / 7]));
  const steps: Pt[] = [[1 / 7, 3 / 7], [2 / 7, -1 / 7], [3 / 7, 2 / 7]];
  const edges = steps.flatMap(([dx, dy], k) =>
    at.map(([x, y], i): TorusEdge => {
      const j = (i + k + 1) % 7;
      return { a: i, b: j, turns: [Math.round(x + dx - at[j][0]), Math.round(y + dy - at[j][1])] };
    }),
  );
  return { at, edges };
}

/** The order of the neighbours round each vertex in that drawing. */
export const sevenRound = (): number[][] => Array.from({ length: 7 }, (_, i) => [1, 3, 2, 6, 4, 5].map((s) => (i + s) % 7));

/** The colour of a point of the torus map with seven countries that all touch: the nearest of the seven capitals. */
export function sevenCountries(x: number, y: number): number {
  const { at } = SEVEN;
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < 7; i++) {
    for (let m = -1; m <= 1; m++) {
      for (let n = -1; n <= 1; n++) {
        const d = metric(x - at[i][0] - m, y - at[i][1] - n);
        if (d < least) [least, best] = [d, i];
      }
    }
  }
  return best;
}
const SEVEN = sevenOnTorus();
/** Distance in which the three kinds of step above have equal length and the other lattice points lie further away. */
function metric(x: number, y: number): number {
  // Write (x, y) in terms of the first two steps, then use the triangular lattice they span.
  const [a, b, c, d] = [1 / 7, 3 / 7, 2 / 7, -1 / 7];
  const det = a * d - b * c;
  const u = (x * d - y * c) / det;
  const v = (a * y - b * x) / det;
  return u * u + v * v - u * v;
}
