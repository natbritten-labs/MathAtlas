import { type Point, unitApart } from './points';

/** A finite graph drawn in the plane. For a unit-distance graph every edge has length exactly 1. */
export interface PlaneGraph {
  n: number;
  xs: Float64Array;
  ys: Float64Array;
  edges: [number, number][];
}

export function neighbors(g: { n: number; edges: readonly (readonly [number, number])[] }): number[][] {
  const out: number[][] = Array.from({ length: g.n }, () => []);
  for (const [a, b] of g.edges) {
    out[a].push(b);
    out[b].push(a);
  }
  return out;
}

/**
 * Pairs whose distance is within `slack` of 1 in floating point, found by sorting points into unit cells.
 * They are only candidates: the caller decides each one exactly.
 */
export function nearUnitPairs(xs: ArrayLike<number>, ys: ArrayLike<number>, slack = 1e-7): [number, number][] {
  const cells = new Map<string, number[]>();
  const n = xs.length;
  for (let i = 0; i < n; i++) {
    const k = `${Math.floor(xs[i])},${Math.floor(ys[i])}`;
    const cell = cells.get(k);
    if (cell) cell.push(i);
    else cells.set(k, [i]);
  }
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(xs[i]);
    const cy = Math.floor(ys[i]);
    // The cell grid is one unit wide and slack is tiny, so two cells each way is ample.
    for (let a = cx - 2; a <= cx + 2; a++)
      for (let b = cy - 2; b <= cy + 2; b++)
        for (const j of cells.get(`${a},${b}`) ?? [])
          if (j > i && Math.abs(Math.hypot(xs[i] - xs[j], ys[i] - ys[j]) - 1) < slack) out.push([i, j]);
  }
  return out;
}

/** The graph on some exact points, with an edge for every pair exactly one apart. */
export function unitDistanceGraph(points: readonly Point[]): PlaneGraph {
  const xs = Float64Array.from(points, (p) => p.x.value);
  const ys = Float64Array.from(points, (p) => p.y.value);
  const edges = nearUnitPairs(xs, ys).filter(([a, b]) => unitApart(points[a], points[b]));
  return { n: points.length, xs, ys, edges };
}

/** The part of a graph on some of its vertices, renumbered in the order given. */
export function induced(g: PlaneGraph, keep: readonly number[]): PlaneGraph {
  const at = new Map(keep.map((v, i) => [v, i]));
  return {
    n: keep.length,
    xs: Float64Array.from(keep, (v) => g.xs[v]),
    ys: Float64Array.from(keep, (v) => g.ys[v]),
    edges: g.edges.filter(([a, b]) => at.has(a) && at.has(b)).map(([a, b]) => [at.get(a)!, at.get(b)!]),
  };
}

/** Edges whose two ends share a color. Uncolored vertices, marked −1, never clash. */
export const clashes = (g: { edges: readonly (readonly [number, number])[] }, colors: ArrayLike<number>): [number, number][] =>
  g.edges.filter(([a, b]) => colors[a] >= 0 && colors[a] === colors[b]) as [number, number][];

export const isProper = (g: { n: number; edges: readonly (readonly [number, number])[] }, colors: ArrayLike<number>, k: number): boolean =>
  colors.length === g.n && Array.from(colors).every((c) => Number.isInteger(c) && c >= 0 && c < k) && clashes(g, colors).length === 0;
