/** Flows in the plane: a field put together from pieces, its fixed points, and curves that may not cross themselves. */

export type PieceKind = 'sink' | 'source' | 'whirl' | 'saddle';
export interface Piece {
  kind: PieceKind;
  x: number;
  y: number;
}
export const HALF_WIDTH = 3;
export const HALF_HEIGHT = 2;
const REACH = 0.8;
const MATRIX: Record<PieceKind, readonly [number, number, number, number]> = {
  sink: [-1.2, -1.6, 1.6, -1.2],
  source: [1.2, -1.6, 1.6, 1.2],
  whirl: [0, -2, 2, 0],
  saddle: [1.8, 0, 0, -1.8],
};
/** A steady breeze, so that there is a flow with no pieces on the table. */
const BREEZE: readonly [number, number] = [0.35, 0];

export function flowAt(pieces: readonly Piece[], x: number, y: number): [number, number] {
  let [u, v] = BREEZE;
  for (const p of pieces) {
    const [dx, dy] = [x - p.x, y - p.y];
    const w = Math.exp(-(dx * dx + dy * dy) / (2 * REACH * REACH));
    const m = MATRIX[p.kind];
    u += w * (m[0] * dx + m[1] * dy);
    v += w * (m[2] * dx + m[3] * dy);
  }
  return [u, v];
}
export type RestKind = 'attracting' | 'repelling' | 'saddle' | 'centre';
export interface Rest {
  x: number;
  y: number;
  kind: RestKind;
  /** +1, or −1 for a saddle. */
  index: number;
}
function slopes(pieces: readonly Piece[], x: number, y: number): [number, number, number, number] {
  const h = 1e-4;
  const [a, b, c, d] = [flowAt(pieces, x + h, y), flowAt(pieces, x - h, y), flowAt(pieces, x, y + h), flowAt(pieces, x, y - h)];
  return [(a[0] - b[0]) / (2 * h), (c[0] - d[0]) / (2 * h), (a[1] - b[1]) / (2 * h), (c[1] - d[1]) / (2 * h)];
}
/** Every point of the window where the flow stands still, by Newton's method from a fine grid. */
export function restPoints(pieces: readonly Piece[]): Rest[] {
  const out: Rest[] = [];
  const [nx, ny] = [48, 32];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      let x = -HALF_WIDTH + (2 * HALF_WIDTH * i) / nx;
      let y = -HALF_HEIGHT + (2 * HALF_HEIGHT * j) / ny;
      let ok = false;
      for (let k = 0; k < 12; k++) {
        const [u, v] = flowAt(pieces, x, y);
        if (Math.hypot(u, v) < 1e-11) {
          ok = true;
          break;
        }
        const [a, b, c, d] = slopes(pieces, x, y);
        const det = a * d - b * c;
        if (Math.abs(det) < 1e-9) break;
        const [sx, sy] = [(d * u - b * v) / det, (a * v - c * u) / det];
        if (Math.hypot(sx, sy) > 0.6) break;
        x -= sx;
        y -= sy;
      }
      if (!ok || Math.abs(x) > HALF_WIDTH || Math.abs(y) > HALF_HEIGHT || out.some((r) => Math.hypot(r.x - x, r.y - y) < 1e-4)) continue;
      const [a, b, c, d] = slopes(pieces, x, y);
      const det = a * d - b * c;
      const trace = a + d;
      out.push({ x, y, index: det < 0 ? -1 : 1, kind: det < 0 ? 'saddle' : Math.abs(trace) < 0.02 ? 'centre' : trace < 0 ? 'attracting' : 'repelling' });
    }
  return out;
}
/** The four special curves of each crossroads: two along which the flow leaves it and two along which it comes in. */
export function dividers(pieces: readonly Piece[], rests: readonly Rest[]): { out: boolean; points: [number, number][] }[] {
  const lines: { out: boolean; points: [number, number][] }[] = [];
  const unit = (x: number, y: number, way: number): [number, number] => {
    const [u, v] = flowAt(pieces, x, y);
    const s = Math.hypot(u, v) || 1;
    return [(way * u) / s, (way * v) / s];
  };
  for (const r of rests) {
    if (r.kind !== 'saddle') continue;
    const [a, b, c, d] = slopes(pieces, r.x, r.y);
    const half = (a + d) / 2;
    const root = Math.sqrt(Math.max(0, half * half - (a * d - b * c)));
    for (const [rate, way] of [[half + root, 1], [half - root, -1]]) {
      // Whichever row of the matrix gives the longer vector.
      const [p, q] = [[b, rate - a], [rate - d, c]];
      const e = Math.hypot(...p) > Math.hypot(...q) ? p : q;
      const s = Math.hypot(...e);
      if (!s) continue;
      for (const side of [1, -1]) {
        let [x, y] = [r.x + (0.02 * side * e[0]) / s, r.y + (0.02 * side * e[1]) / s];
        const points: [number, number][] = [[r.x, r.y], [x, y]];
        for (let i = 0; i < 700; i++) {
          const [u, v] = unit(x, y, way);
          const [u2, v2] = unit(x + 0.015 * u, y + 0.015 * v, way);
          x += 0.03 * u2;
          y += 0.03 * v2;
          points.push([x, y]);
          if (Math.abs(x) > 1.05 * HALF_WIDTH || Math.abs(y) > 1.05 * HALF_HEIGHT || rests.some((o) => o !== r && Math.hypot(o.x - x, o.y - y) < 0.03)) break;
        }
        lines.push({ out: way > 0, points });
      }
    }
  }
  return lines;
}
/** Whole turns the flow's arrow makes on a walk once round the edge of the window. */
export function edgeTurns(pieces: readonly Piece[], n = 4000): number {
  let total = 0;
  let last: number | null = null;
  for (let i = 0; i <= n; i++) {
    const s = (4 * i) / n;
    const side = Math.min(3, Math.floor(s));
    const t = 2 * (s - side) - 1;
    const [x, y] = [
      [t * HALF_WIDTH, -HALF_HEIGHT],
      [HALF_WIDTH, t * HALF_HEIGHT],
      [-t * HALF_WIDTH, HALF_HEIGHT],
      [-HALF_WIDTH, -t * HALF_HEIGHT],
    ][side];
    const [u, v] = flowAt(pieces, x, y);
    const a = Math.atan2(v, u);
    if (last !== null) total += Math.atan2(Math.sin(a - last), Math.cos(a - last));
    last = a;
  }
  return Math.round(total / (2 * Math.PI));
}

// ---------------------------------------------------------------------------
// A path that may not cross itself
// ---------------------------------------------------------------------------

export type Spot = readonly [number, number];
export function segmentsCross(a: Spot, b: Spot, c: Spot, d: Spot): boolean {
  const side = (p: Spot, q: Spot, r: Spot) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
/** Where the step from the end of the path to `next` would first cross the path, or null. */
export function crossing(path: readonly Spot[], next: Spot): number | null {
  const end = path[path.length - 1];
  for (let i = 0; i + 2 < path.length; i++) if (segmentsCross(path[i], path[i + 1], end, next)) return i;
  return null;
}
export const ROOM_W = 240;
export const ROOM_H = 160;
/**
 * The cells that the end of a path can still reach. The path is a wall two cells thick; positions
 * run from 0 to 1 both ways. `gates` are further walls. Returns the reachable cells and their share of the whole.
 */
export function roomLeft(path: readonly Spot[], gates: readonly (readonly [Spot, Spot])[] = []): { cells: Uint8Array; share: number } {
  const cells = new Uint8Array(ROOM_W * ROOM_H);
  if (!path.length) return { cells: cells.fill(1), share: 1 };
  const WALL = 2;
  const cell = ([x, y]: Spot): [number, number] => [Math.min(ROOM_W - 1, Math.max(0, Math.floor(x * ROOM_W))), Math.min(ROOM_H - 1, Math.max(0, Math.floor(y * ROOM_H)))];
  const [ex, ey] = cell(path[path.length - 1]);
  const walls: (readonly [Spot, Spot])[] = [...gates];
  for (let i = 0; i + 1 < path.length; i++) walls.push([path[i], path[i + 1]]);
  for (const [a, b] of walls) {
    const n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * ROOM_W, (b[1] - a[1]) * ROOM_H) * 2));
    for (let k = 0; k <= n; k++) {
      const [x, y] = cell([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      cells[y * ROOM_W + x] = WALL;
      if (x + 1 < ROOM_W) cells[y * ROOM_W + x + 1] = WALL;
      if (y + 1 < ROOM_H) cells[(y + 1) * ROOM_W + x] = WALL;
    }
  }
  // The tip itself stands clear of its own wall.
  const stack: number[] = [];
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const [x, y] = [ex + dx, ey + dy];
      if (x < 0 || y < 0 || x >= ROOM_W || y >= ROOM_H || cells[y * ROOM_W + x]) continue;
      // Only cells on the near side: nothing of the wall between them and the tip.
      const [mx, my] = [Math.round(ex + dx / 2), Math.round(ey + dy / 2)];
      if ((mx !== ex || my !== ey) && cells[my * ROOM_W + mx] === WALL && Math.hypot(mx - ex, my - ey) > 1.5) continue;
      cells[y * ROOM_W + x] = 1;
      stack.push(y * ROOM_W + x);
    }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % ROOM_W;
    const visit = (j: number) => {
      if (!cells[j]) {
        cells[j] = 1;
        stack.push(j);
      }
    };
    if (x > 0) visit(i - 1);
    if (x < ROOM_W - 1) visit(i + 1);
    if (i >= ROOM_W) visit(i - ROOM_W);
    if (i < ROOM_W * (ROOM_H - 1)) visit(i + ROOM_W);
  }
  let open = 0;
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === 1) open++;
    else cells[i] = 0;
  }
  return { cells, share: open / cells.length };
}
/**
 * Bars across the lane between two turns that run side by side the same way. The arrows of a flow point
 * along both turns there, so nothing can go back down the lane.
 */
export function oneWayBars(path: readonly Spot[], width: number): [Spot, Spot][] {
  const out: [Spot, Spot][] = [];
  const way = (i: number): Spot => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  // Always the same points, so that bars once set stay where they are as the path goes on.
  for (let i = 2 * Math.floor((path.length - 5) / 2); i > 0; i -= 2) {
    const u = way(i);
    let best = width;
    let at = -1;
    for (let j = 0; j < i - 12; j++) {
      const d = Math.hypot(path[i][0] - path[j][0], path[i][1] - path[j][1]);
      if (d >= best) continue;
      const v = way(j);
      if (u[0] * v[0] + u[1] * v[1] > 0.6) [best, at] = [d, j];
    }
    if (at >= 0) out.push([path[i], path[at]]);
  }
  return out;
}
/** Net turns of a path about its own middle: positive for anticlockwise with y up. */
export function turnsOf(path: readonly Spot[]): number {
  let total = 0;
  for (let i = 0; i + 2 < path.length; i++) {
    const a = Math.atan2(path[i + 1][1] - path[i][1], path[i + 1][0] - path[i][0]);
    const b = Math.atan2(path[i + 2][1] - path[i + 1][1], path[i + 2][0] - path[i + 1][0]);
    total += Math.atan2(Math.sin(b - a), Math.cos(b - a));
  }
  return total / (2 * Math.PI);
}
