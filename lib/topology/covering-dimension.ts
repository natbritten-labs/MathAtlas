/**
 * Lebesgue's covering dimension, measured on brick covers. A space has covering dimension n when
 * every open cover can be refined so that no point lies in more than n + 1 sets, and n is the least
 * such number. Lebesgue's covering theorem: if the n-dimensional cube is covered by finitely many
 * closed sets, none meeting two opposite faces, then some point lies in at least n + 1 of them.
 * So bricks can cover a segment with overlaps of 2, a square with overlaps of 3, and never fewer.
 */
import { seededRandom } from './plane-curves';

/** A closed axis-parallel rectangle [x0, x1] × [y0, y1]. */
export interface Brick {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * A wall of bricks covering the unit square: `rows` rows of equal height, each with bricks of
 * width 1/`perRow`, row k shifted by offsets[k] times a brick width. Bricks are clipped to the square.
 */
export function brickWall(rows: number, perRow: number, offsets: readonly number[]): Brick[] {
  const R = Math.max(1, Math.min(16, Math.floor(rows)));
  const C = Math.max(1, Math.min(16, Math.floor(perRow)));
  const w = 1 / C;
  const out: Brick[] = [];
  for (let r = 0; r < R; r++) {
    const off = (((offsets[r] ?? 0) % 1) + 1) % 1;
    const y0 = r / R;
    const y1 = (r + 1) / R;
    for (let k = -1; k <= C; k++) {
      const x0 = Math.max(0, (k + off) * w);
      const x1 = Math.min(1, (k + 1 + off) * w);
      if (x1 - x0 > 1e-12) out.push({ x0, x1, y0, y1 });
    }
  }
  return out;
}

/** A random cover by bricks: random row heights, and random brick widths in each row. */
export function randomWall(seed: number, rows = 6, perRow = 6): Brick[] {
  const rand = seededRandom(seed);
  const cuts = (n: number) => {
    const raw = Array.from({ length: n }, () => 0.4 + rand());
    const total = raw.reduce((s, v) => s + v, 0);
    const out = [0];
    let acc = 0;
    for (const v of raw) {
      acc += v / total;
      out.push(Math.min(1, acc));
    }
    out[out.length - 1] = 1;
    return out;
  };
  const ys = cuts(rows);
  const out: Brick[] = [];
  for (let r = 0; r < rows; r++) {
    const xs = cuts(perRow);
    for (let k = 0; k < perRow; k++) out.push({ x0: xs[k], x1: xs[k + 1], y0: ys[r], y1: ys[r + 1] });
  }
  return out;
}

const contains = (b: Brick, x: number, y: number) => b.x0 <= x && x <= b.x1 && b.y0 <= y && y <= b.y1;

/**
 * The largest number of bricks sharing a point, and a point where it happens. For closed boxes
 * the bricks meeting at a common point all contain the corner (largest x0, largest y0) of their
 * intersection, so it is enough to test the points (x0 of one brick, y0 of another).
 */
export function maxOverlap(bricks: readonly Brick[]): { depth: number; at: [number, number] } {
  const xs = [...new Set(bricks.map((b) => b.x0))];
  const ys = [...new Set(bricks.map((b) => b.y0))];
  let depth = 0;
  let at: [number, number] = [0, 0];
  for (const x of xs) {
    for (const y of ys) {
      let k = 0;
      for (const b of bricks) if (contains(b, x, y)) k++;
      if (k > depth) {
        depth = k;
        at = [x, y];
      }
    }
  }
  return { depth, at };
}

/** Every point where at least `depth` bricks meet (among the candidate corners). */
export function overlapPoints(bricks: readonly Brick[], depth: number): [number, number][] {
  const pts = new Set<string>();
  const out: [number, number][] = [];
  for (const a of bricks) {
    for (const b of bricks) {
      for (const [x, y] of [
        [a.x0, b.y0],
        [a.x1, b.y0],
        [a.x0, b.y1],
        [a.x1, b.y1],
      ]) {
        const key = `${x},${y}`;
        if (pts.has(key)) continue;
        pts.add(key);
        let k = 0;
        for (const c of bricks) if (contains(c, x, y)) k++;
        if (k >= depth) out.push([x, y]);
      }
    }
  }
  return out;
}

/** Does every point of the unit square lie in some brick? Checked on all cells cut out by brick edges. */
export function coversSquare(bricks: readonly Brick[]): boolean {
  const xs = [...new Set([0, 1, ...bricks.flatMap((b) => [b.x0, b.x1])])].filter((v) => v >= 0 && v <= 1).sort((a, b) => a - b);
  const ys = [...new Set([0, 1, ...bricks.flatMap((b) => [b.y0, b.y1])])].filter((v) => v >= 0 && v <= 1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let j = 0; j + 1 < ys.length; j++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      const y = (ys[j] + ys[j + 1]) / 2;
      if (!bricks.some((b) => contains(b, x, y))) return false;
    }
  }
  return true;
}

/** Does any brick meet two opposite sides of the square? (Lebesgue's theorem needs none to.) */
export const meetsOppositeSides = (bricks: readonly Brick[]) => bricks.some((b) => (b.x0 <= 0 && b.x1 >= 1) || (b.y0 <= 0 && b.y1 >= 1));

/** Closed intervals covering [0, 1]: random lengths, consecutive ones overlapping by `overlap`. */
export function intervalCover(seed: number, count: number, overlap: number): [number, number][] {
  const rand = seededRandom(seed);
  const raw = Array.from({ length: count }, () => 0.5 + rand());
  const total = raw.reduce((s, v) => s + v, 0);
  const out: [number, number][] = [];
  let acc = 0;
  for (const v of raw) {
    const a = acc;
    acc += v / total;
    out.push([Math.max(0, a - overlap / 2), Math.min(1, acc + overlap / 2)]);
  }
  out[out.length - 1][1] = 1;
  return out;
}

/** The largest number of closed intervals sharing a point. */
export function intervalMaxOverlap(intervals: readonly [number, number][]): number {
  let best = 0;
  for (const [x] of intervals) best = Math.max(best, intervals.filter(([a, b]) => a <= x && x <= b).length);
  return best;
}

/**
 * Components of a shape on a pixel grid after removing one pixel, by flood fill. `inside(i, j)`
 * says which pixels belong to the shape. Used for the "remove a point" test that tells a segment
 * (two pieces) from a disc (one piece).
 */
export function componentsWithout(width: number, height: number, inside: (i: number, j: number) => boolean, removed: [number, number]): number {
  const seen = new Uint8Array(width * height);
  let count = 0;
  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      const k = i * height + j;
      if (seen[k] || !inside(i, j) || (i === removed[0] && j === removed[1])) continue;
      count++;
      const stack = [k];
      seen[k] = 1;
      while (stack.length) {
        const c = stack.pop()!;
        const ci = Math.floor(c / height);
        const cj = c % height;
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const ni = ci + di;
          const nj = cj + dj;
          if (ni < 0 || nj < 0 || ni >= width || nj >= height) continue;
          const nk = ni * height + nj;
          if (seen[nk] || !inside(ni, nj) || (ni === removed[0] && nj === removed[1])) continue;
          seen[nk] = 1;
          stack.push(nk);
        }
      }
    }
  }
  return count;
}
