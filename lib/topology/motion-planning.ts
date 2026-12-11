/**
 * Motion planning for a disc-shaped robot among polygonal obstacles. The robot's position is one
 * point of its configuration space; the configurations that hit an obstacle form the obstacle
 * grown by the robot's radius (its Minkowski sum with the disc). A path exists exactly when start
 * and goal lie in the same connected component of the free space, which is found here on a grid by
 * flood fill, then searched by breadth-first search and straightened by line-of-sight checks.
 */
import { type Pt, distanceToSegment, segmentsIntersect, windingNumber } from './plane-curves';

/** Distance between segments ab and cd. */
function segmentDistance(a: Pt, b: Pt, c: Pt, d: Pt): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(distanceToSegment(a, c, d), distanceToSegment(b, c, d), distanceToSegment(c, a, b), distanceToSegment(d, a, b));
}

const insidePolygon = (poly: readonly Pt[], p: Pt) => {
  const w = windingNumber(poly, p, 0);
  return w === null || w !== 0;
};

/** Clearance of a point: distance to the nearest obstacle or wall of the unit square (0 if inside one). */
function clearance(p: Pt, obstacles: readonly (readonly Pt[])[]): number {
  let best = Math.min(p[0], 1 - p[0], p[1], 1 - p[1]);
  for (const poly of obstacles) {
    if (insidePolygon(poly, p)) return 0;
    for (let i = 0; i < poly.length; i++) best = Math.min(best, distanceToSegment(p, poly[i], poly[(i + 1) % poly.length]));
  }
  return Math.max(0, best);
}

/** Can a disc of this radius slide straight from a to b? */
export function segmentFree(a: Pt, b: Pt, radius: number, obstacles: readonly (readonly Pt[])[]): boolean {
  for (const p of [a, b]) if (Math.min(p[0], 1 - p[0], p[1], 1 - p[1]) < radius) return false;
  for (const poly of obstacles) {
    if (insidePolygon(poly, a)) return false;
    for (let i = 0; i < poly.length; i++) if (segmentDistance(a, b, poly[i], poly[(i + 1) % poly.length]) < radius) return false;
  }
  return true;
}

export interface Plan {
  /** grid[i][j]: is the cell centre ((i + ½)/n, (j + ½)/n) a free configuration? */
  free: boolean[][];
  /** Component label of each free cell (−1 for blocked). */
  component: number[][];
  components: number;
  /** Straightened path from start to goal, or null if they are in different components or blocked. */
  path: Pt[] | null;
  /** Why there is no path, if there is none. */
  reason: 'start-blocked' | 'goal-blocked' | 'disconnected' | null;
}

const cellOf = (p: Pt, n: number): [number, number] => [Math.min(n - 1, Math.max(0, Math.floor(p[0] * n))), Math.min(n - 1, Math.max(0, Math.floor(p[1] * n)))];

/** Plan a path for a disc robot of radius `radius` in the unit square, on an n × n grid. */
export function planPath(obstacles: readonly (readonly Pt[])[], radius: number, start: Pt, goal: Pt, n = 64): Plan {
  const free: boolean[][] = [];
  for (let i = 0; i < n; i++) {
    const col: boolean[] = [];
    for (let j = 0; j < n; j++) col.push(clearance([(i + 0.5) / n, (j + 0.5) / n], obstacles) > radius);
    free.push(col);
  }
  const component: number[][] = free.map((col) => col.map(() => -1));
  let components = 0;
  const parent: Int32Array = new Int32Array(n * n).fill(-1);
  const nbrs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!free[i][j] || component[i][j] >= 0) continue;
      const label = components++;
      const stack: [number, number][] = [[i, j]];
      component[i][j] = label;
      while (stack.length) {
        const [a, b] = stack.pop()!;
        for (const [da, db] of nbrs) {
          const x = a + da;
          const y = b + db;
          if (x < 0 || y < 0 || x >= n || y >= n || !free[x][y] || component[x][y] >= 0) continue;
          component[x][y] = label;
          stack.push([x, y]);
        }
      }
    }
  }
  const [si, sj] = cellOf(start, n);
  const [gi, gj] = cellOf(goal, n);
  const startOk = clearance(start, obstacles) > radius;
  const goalOk = clearance(goal, obstacles) > radius;
  if (!startOk || !free[si][sj]) return { free, component, components, path: null, reason: 'start-blocked' };
  if (!goalOk || !free[gi][gj]) return { free, component, components, path: null, reason: 'goal-blocked' };
  if (component[si][sj] !== component[gi][gj]) return { free, component, components, path: null, reason: 'disconnected' };
  // Breadth-first search over 4-neighbours (the same adjacency the components use).
  const queue: number[] = [si * n + sj];
  parent[si * n + sj] = si * n + sj;
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q];
    if (c === gi * n + gj) break;
    const a = Math.floor(c / n);
    const b = c % n;
    for (const [da, db] of nbrs) {
      const x = a + da;
      const y = b + db;
      if (x < 0 || y < 0 || x >= n || y >= n || !free[x][y] || parent[x * n + y] >= 0) continue;
      parent[x * n + y] = c;
      queue.push(x * n + y);
    }
  }
  const cells: Pt[] = [];
  for (let c = gi * n + gj, guard = 0; guard <= n * n; guard++) {
    cells.push([(Math.floor(c / n) + 0.5) / n, ((c % n) + 0.5) / n]);
    if (c === si * n + sj) break;
    c = parent[c];
  }
  cells.reverse();
  const raw: Pt[] = [start, ...cells, goal];
  // Straighten: from each kept point jump to the furthest point still in plain view.
  const path: Pt[] = [raw[0]];
  let k = 0;
  while (k < raw.length - 1) {
    let next = k + 1;
    for (let m = raw.length - 1; m > k + 1; m--) {
      if (segmentFree(raw[k], raw[m], radius, obstacles)) {
        next = m;
        break;
      }
    }
    path.push(raw[next]);
    k = next;
  }
  return { free, component, components, path, reason: null };
}

/** Length of a polyline. */
export const pathLength = (path: readonly Pt[]) => path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
