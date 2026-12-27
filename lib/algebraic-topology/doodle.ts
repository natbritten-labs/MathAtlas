import { regionsOf } from './saw';

export type Dot = readonly [number, number];
/**
 * A drawing of strokes in the plane, read as a graph: ends and crossings are corners. Counts are for drawings in
 * general position, where no three stretches cross in one point.
 */
export interface DrawingCount {
  crossings: Dot[];
  corners: number;
  edges: number;
  pieces: number;
  loops: number;
  regions: number;
}
const meetOf = (a: Dot, b: Dot, c: Dot, d: Dot): Dot | null => {
  const [rx, ry, sx, sy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const det = rx * sy - ry * sx;
  if (!det) return null;
  const [qx, qy] = [c[0] - a[0], c[1] - a[1]];
  const [t, u] = [(qx * sy - qy * sx) / det, (qx * ry - qy * rx) / det];
  return t >= 0 && t < 1 && u >= 0 && u < 1 ? [a[0] + t * rx, a[1] + t * ry] : null;
};
/** A stroke is closed if its last point repeats its first. */
export const isClosed = (s: readonly Dot[]): boolean => s.length > 2 && s[0][0] === s[s.length - 1][0] && s[0][1] === s[s.length - 1][1];
export function countDrawing(strokes: readonly (readonly Dot[])[]): DrawingCount {
  const parent = strokes.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const crossings: Dot[] = [];
  strokes.forEach((s, i) => strokes.slice(i).forEach((t, k) => {
    const j = i + k;
    for (let a = 0; a + 1 < s.length; a++) for (let b = i === j ? a + 2 : 0; b + 1 < t.length; b++) {
      if (i === j && a === 0 && b === s.length - 2 && isClosed(s)) continue;
      const p = meetOf(s[a], s[a + 1], t[b], t[b + 1]);
      if (!p) continue;
      crossings.push(p);
      parent[find(i)] = find(j);
    }
  }));
  const open = strokes.filter((s) => !isClosed(s)).length;
  // An open stroke starts as two corners and an edge, a closed one as one corner and an edge; each crossing adds a corner and two edges.
  const corners = 2 * open + (strokes.length - open) + crossings.length;
  const edges = strokes.length + 2 * crossings.length;
  const pieces = strokes.filter((_, i) => find(i) === i).length;
  return { crossings, corners, edges, pieces, ...regionsOf(corners, edges, pieces) };
}
/** Paints the regions of a drawing on a grid of w × h boxes. Boxes under the pen get −1, the rest the number of their region. */
export function regionMap(strokes: readonly (readonly Dot[])[], w: number, h: number): { cells: Int32Array; sizes: number[] } {
  const cells = new Int32Array(w * h).fill(-2);
  for (const s of strokes) for (let i = 0; i + 1 < s.length; i++) {
    const [a, b] = [s[i], s[i + 1]];
    const n = Math.ceil(2 * Math.max(Math.abs(b[0] - a[0]) * w, Math.abs(b[1] - a[1]) * h)) + 1;
    for (let k = 0; k <= n; k++) {
      const [x, y] = [Math.floor((a[0] + ((b[0] - a[0]) * k) / n) * w), Math.floor((a[1] + ((b[1] - a[1]) * k) / n) * h)];
      if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = -1;
    }
  }
  const sizes: number[] = [];
  for (let start = 0; start < cells.length; start++) {
    if (cells[start] !== -2) continue;
    const id = sizes.length;
    const stack = [start];
    cells[start] = id;
    let n = 0;
    while (stack.length) {
      const c = stack.pop()!;
      n++;
      const x = c % w;
      for (const [ok, d] of [[x > 0, c - 1], [x < w - 1, c + 1], [c >= w, c - w], [c < w * (h - 1), c + w]] as const) if (ok && cells[d] === -2) {
        cells[d] = id;
        stack.push(d);
      }
    }
    sizes.push(n);
  }
  return { cells, sizes };
}
