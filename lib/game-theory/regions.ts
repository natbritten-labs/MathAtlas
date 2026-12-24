/** Shapes the lessons draw: where each reply is best, and which payoffs a kind of agreement can reach. */
import { bestCorrelated, type Bimatrix } from './bimatrix';
import { toNumber } from './exact';

/** The part of a triangle of mixes where `row` pays at least as much as every other row, as corner points. */
export function bestReplyRegion(a: readonly (readonly number[])[], row: number): number[][] {
  let shape: number[][] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  a.forEach((other, k) => {
    if (k === row) return;
    const lead = (p: readonly number[]) => p.reduce((s, v, i) => s + v * (a[row][i] - other[i]), 0);
    shape = shape.flatMap((p, i) => {
      const next = shape[(i + 1) % shape.length];
      const [u, v] = [lead(p), lead(next)];
      const out = u >= 0 ? [p] : [];
      if (u * v < 0) out.push(p.map((x, j) => x + (u / (u - v)) * (next[j] - x)));
      return out;
    });
  });
  return shape;
}

export type Point = readonly [number, number];

/** The outline of the smallest convex shape around some points, anticlockwise, without points on its sides. */
export function hull(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]).filter((p, i, all) => i === 0 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-9);
  if (sorted.length < 3) return sorted;
  const turn = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 1e-9) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** Whether a point lies in an outline made by `hull`, which may be a single point or a segment. */
export function inHull(p: Point, shape: readonly Point[], slack = 1e-6): boolean {
  if (shape.length === 1) return Math.hypot(p[0] - shape[0][0], p[1] - shape[0][1]) <= slack;
  if (shape.length === 2) {
    const [a, b] = shape;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(p[0] - b[0], p[1] - b[1]) - long <= slack;
  }
  return shape.every((a, i) => {
    const b = shape[(i + 1) % shape.length];
    return ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]) >= -slack;
  });
}

/** Every pair of average payoffs that some correlated equilibrium gives, as an outline: ask for the best one in ever finer directions. */
export function correlatedRegion(g: Bimatrix): Point[] {
  const best = (u: number, v: number): Point => {
    // Whole-number directions keep the linear program exact.
    const e = bestCorrelated(g, Math.round(u * 1000), Math.round(v * 1000));
    return [toNumber(e.rowGets), toNumber(e.columnGets)];
  };
  let shape = hull([best(1, 0), best(0, 1), best(-1, 0), best(0, -1)]);
  for (let round = 0; round < 6; round++) {
    const found = shape.flatMap((p, i) => {
      const n = shape[(i + 1) % shape.length];
      const [dx, dy] = [n[0] - p[0], n[1] - p[1]];
      const long = Math.hypot(dx, dy);
      if (long < 1e-9) return [];
      const c = best(dy / long, -dx / long);
      return (c[0] - p[0]) * dy - (c[1] - p[1]) * dx > 1e-6 * long ? [c] : [];
    });
    if (found.length === 0) break;
    shape = hull([...shape, ...found]);
  }
  return shape;
}

/** Tiles of a square board that a player cannot tell apart when it may be turned or flipped: groups of matching places. */
export function lookalikes(board: readonly number[]): number[][] {
  const n = Math.round(Math.sqrt(board.length));
  const at = (r: number, c: number) => r * n + c;
  const moves: ((r: number, c: number) => number)[] = [
    (r, c) => at(r, c), (r, c) => at(c, n - 1 - r), (r, c) => at(n - 1 - r, n - 1 - c), (r, c) => at(n - 1 - c, r),
    (r, c) => at(r, n - 1 - c), (r, c) => at(n - 1 - r, c), (r, c) => at(c, r), (r, c) => at(n - 1 - c, n - 1 - r),
  ];
  const keep = moves.filter((m) => board.every((v, i) => board[m(Math.floor(i / n), i % n)] === v));
  const seen = new Set<number>();
  return board.flatMap((_, i) => {
    if (seen.has(i)) return [];
    const group = [...new Set(keep.map((m) => m(Math.floor(i / n), i % n)))].sort((a, b) => a - b);
    group.forEach((g) => seen.add(g));
    return [group];
  });
}

/** Colonel Blotto with three posts: each side splits its force, posts are shuffled, and the score is posts won less posts lost. */
export function blotto(force: number): { splits: number[][]; sixths: number[][] } {
  const splits: number[][] = [];
  for (let a = force; a >= 0; a--) for (let b = Math.min(a, force - a); b >= 0; b--) if (force - a - b <= b) splits.push([a, b, force - a - b]);
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  return { splits, sixths: splits.map((x) => splits.map((y) => orders.reduce((s, o) => s + o.reduce((t, k, i) => t + Math.sign(x[i] - y[k]), 0), 0))) };
}
