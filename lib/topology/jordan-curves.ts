/**
 * Jordan curves that are hard to read by eye: the boundary of a random maze, and the Koch
 * snowflake to a chosen depth. Both are simple closed polygons, so ray-crossing parity decides
 * inside and outside for them.
 */
import { type Pt, seededRandom } from './plane-curves';

/**
 * The boundary of a random tree-shaped maze. An n × n grid of rooms is joined into a spanning tree
 * by a randomised depth-first search; the rooms and the corridors between joined rooms fill cells
 * of a (2n + 1) × (2n + 1) grid. Because the filled region is a tree thickened up, it has no holes
 * and no cells touching only at a corner, so its boundary is a single simple closed curve.
 * Coordinates run from 0 to 2n + 1; collinear vertices are merged.
 */
export function mazeCurve(n: number, seed: number): { polygon: Pt[]; filled: boolean[][]; size: number } {
  const rooms = Math.max(1, Math.min(40, Math.floor(n)));
  const size = 2 * rooms + 1;
  const filled: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const rand = seededRandom(seed);
  const seen: boolean[][] = Array.from({ length: rooms }, () => Array<boolean>(rooms).fill(false));
  const stack: [number, number][] = [[0, 0]];
  seen[0][0] = true;
  filled[1][1] = true;
  const dirs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (stack.length) {
    const [i, j] = stack[stack.length - 1];
    const options = dirs.filter(([di, dj]) => {
      const a = i + di;
      const b = j + dj;
      return a >= 0 && b >= 0 && a < rooms && b < rooms && !seen[a][b];
    });
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [di, dj] = options[Math.floor(rand() * options.length)];
    const a = i + di;
    const b = j + dj;
    seen[a][b] = true;
    filled[2 * i + 1 + di][2 * j + 1 + dj] = true;
    filled[2 * a + 1][2 * b + 1] = true;
    stack.push([a, b]);
  }
  return { polygon: regionBoundary(filled), filled, size };
}

/**
 * The boundary of a region made of grid cells (filled[x][y] is the unit cell [x, x+1] × [y, y+1]),
 * traced anticlockwise. Assumes the region is connected, has no holes and no corner-only contacts.
 */
function regionBoundary(filled: boolean[][]): Pt[] {
  const w = filled.length;
  const h = w ? filled[0].length : 0;
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && filled[x][y];
  // Directed boundary edges, keyed by their start corner, with the region on the left.
  const next = new Map<string, Pt>();
  const key = (x: number, y: number) => `${x},${y}`;
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (!filled[x][y]) continue;
      if (!at(x, y - 1)) next.set(key(x, y), [x + 1, y]);
      if (!at(x + 1, y)) next.set(key(x + 1, y), [x + 1, y + 1]);
      if (!at(x, y + 1)) next.set(key(x + 1, y + 1), [x, y + 1]);
      if (!at(x - 1, y)) next.set(key(x, y + 1), [x, y]);
    }
  }
  if (!next.size) return [];
  const startKey = next.keys().next().value as string;
  const [sx, sy] = startKey.split(',').map(Number);
  const corners: Pt[] = [[sx, sy]];
  let cur: Pt = next.get(startKey)!;
  for (let guard = 0; guard <= next.size && key(cur[0], cur[1]) !== startKey; guard++) {
    corners.push(cur);
    cur = next.get(key(cur[0], cur[1]))!;
  }
  // Merge runs of collinear corners.
  const m = corners.length;
  return corners.filter((p, i) => {
    const a = corners[(i - 1 + m) % m];
    const b = corners[(i + 1) % m];
    return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
  });
}

/** The largest depth offered for the snowflake: 3 · 4⁶ = 12 288 edges. */
export const KOCH_MAX_DEPTH = 6;

/**
 * The Koch snowflake after `depth` steps, starting from an equilateral triangle with side 1
 * centred on the origin, traced anticlockwise. Each step replaces every edge by four edges a third
 * as long, with a bump outwards.
 */
export function kochSnowflake(depth: number): Pt[] {
  const d = Math.max(0, Math.min(KOCH_MAX_DEPTH, Math.floor(depth)));
  const r = 1 / Math.sqrt(3);
  let pts: Pt[] = [0, 1, 2].map((k) => {
    const a = Math.PI / 2 + (2 * Math.PI * k) / 3;
    return [r * Math.cos(a), r * Math.sin(a)] as Pt;
  });
  // Anticlockwise order means "outwards" is to the right of each edge.
  for (let step = 0; step < d; step++) {
    const out: Pt[] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const dx = (b[0] - a[0]) / 3;
      const dy = (b[1] - a[1]) / 3;
      const p1: Pt = [a[0] + dx, a[1] + dy];
      const p3: Pt = [a[0] + 2 * dx, a[1] + 2 * dy];
      // Rotate (dx, dy) by −60° to point outwards.
      const c = 0.5;
      const s = -Math.sqrt(3) / 2;
      const p2: Pt = [p1[0] + c * dx - s * dy, p1[1] + s * dx + c * dy];
      out.push(a, p1, p2, p3);
    }
    pts = out;
  }
  return pts;
}

/** Exact perimeter of the depth-d snowflake with unit starting side: 3 · (4/3)^d. */
export const kochPerimeter = (depth: number) => 3 * Math.pow(4 / 3, depth);

/**
 * Exact area of the depth-d snowflake with unit starting side. Step k adds 3 · 4^{k−1} triangles of
 * side 3^{−k}; the total tends to (8/5) · (√3/4) = 2√3/5.
 */
export function kochArea(depth: number): number {
  const tri = (s: number) => (Math.sqrt(3) / 4) * s * s;
  let a = tri(1);
  for (let k = 1; k <= depth; k++) a += 3 * Math.pow(4, k - 1) * tri(Math.pow(3, -k));
  return a;
}
