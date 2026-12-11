/**
 * The configuration space of a two-joint robot arm in the plane. The shoulder is fixed at the
 * origin; the arm is set by two angles, θ₁ at the shoulder and θ₂ at the elbow (measured from the
 * direction of the upper arm). Each angle is a point of a circle, so the configurations form a
 * torus: the square [0, 2π)² with opposite sides identified. Round obstacles forbid the
 * configurations where either link touches them; those are found on a grid, and the free cells
 * are split into components by flood fill with wrap-around.
 */
import { type Pt, distanceToSegment } from './plane-curves';

export interface Disc {
  c: Pt;
  r: number;
}

export interface Arm {
  l1: number;
  l2: number;
}

export const ARM: Arm = { l1: 0.5, l2: 0.38 };

export function joints(arm: Arm, t1: number, t2: number): { elbow: Pt; hand: Pt } {
  const elbow: Pt = [arm.l1 * Math.cos(t1), arm.l1 * Math.sin(t1)];
  const hand: Pt = [elbow[0] + arm.l2 * Math.cos(t1 + t2), elbow[1] + arm.l2 * Math.sin(t1 + t2)];
  return { elbow, hand };
}

export function collides(arm: Arm, t1: number, t2: number, obstacles: readonly Disc[]): boolean {
  const { elbow, hand } = joints(arm, t1, t2);
  for (const o of obstacles) {
    if (distanceToSegment(o.c, [0, 0], elbow) < o.r) return true;
    if (distanceToSegment(o.c, elbow, hand) < o.r) return true;
  }
  return false;
}

export interface ConfigGrid {
  n: number;
  /** free[i * n + j]: θ₁ = 2π(i + ½)/n, θ₂ = 2π(j + ½)/n. */
  free: Uint8Array;
  /** Component label of each free cell (−1 for blocked). */
  component: Int32Array;
  components: number;
  /** Cells in each component. */
  sizes: number[];
}

export const cellAngle = (n: number, i: number) => (2 * Math.PI * (i + 0.5)) / n;
export const cellOf = (n: number, theta: number) => {
  const t = ((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return Math.min(n - 1, Math.floor((t / (2 * Math.PI)) * n));
};

export function configGrid(arm: Arm, obstacles: readonly Disc[], n = 72): ConfigGrid {
  const free = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) free[i * n + j] = collides(arm, cellAngle(n, i), cellAngle(n, j), obstacles) ? 0 : 1;
  const component = new Int32Array(n * n).fill(-1);
  const sizes: number[] = [];
  const stack: number[] = [];
  for (let s = 0; s < n * n; s++) {
    if (!free[s] || component[s] >= 0) continue;
    const label = sizes.length;
    let size = 0;
    component[s] = label;
    stack.push(s);
    while (stack.length) {
      const c = stack.pop()!;
      size++;
      const i = Math.floor(c / n);
      const j = c % n;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const k = ((i + di + n) % n) * n + ((j + dj + n) % n);
        if (free[k] && component[k] < 0) {
          component[k] = label;
          stack.push(k);
        }
      }
    }
    sizes.push(size);
  }
  return { n, free, component, components: sizes.length, sizes };
}

/** Shortest path of free cells from a to b on the torus grid (breadth first, wrapping), or null. */
export function gridPath(g: ConfigGrid, a: [number, number], b: [number, number]): [number, number][] | null {
  const n = g.n;
  const sa = a[0] * n + a[1];
  const sb = b[0] * n + b[1];
  if (!g.free[sa] || !g.free[sb] || g.component[sa] !== g.component[sb]) return null;
  const prev = new Int32Array(n * n).fill(-1);
  prev[sa] = sa;
  const queue = [sa];
  for (let h = 0; h < queue.length; h++) {
    const c = queue[h];
    if (c === sb) break;
    const i = Math.floor(c / n);
    const j = c % n;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const k = ((i + di + n) % n) * n + ((j + dj + n) % n);
      if (g.free[k] && prev[k] < 0) {
        prev[k] = c;
        queue.push(k);
      }
    }
  }
  if (prev[sb] < 0) return null;
  const path: [number, number][] = [];
  for (let c = sb; ; c = prev[c]) {
    path.push([Math.floor(c / n), c % n]);
    if (c === sa) break;
  }
  return path.reverse();
}

/** Obstacle layouts for the demo (synthetic). */
export const OBSTACLE_SETS: { id: string; label: string; discs: Disc[] }[] = [
  { id: 'none', label: 'No obstacles', discs: [] },
  { id: 'post', label: 'One post', discs: [{ c: [0.55, 0.3], r: 0.12 }] },
  { id: 'two', label: 'Two posts', discs: [{ c: [0.5, 0.45], r: 0.1 }, { c: [-0.45, -0.5], r: 0.12 }] },
  { id: 'close', label: 'Post by the shoulder', discs: [{ c: [0.0, -0.3], r: 0.1 }] },
  { id: 'pair', label: 'Posts either side', discs: [{ c: [0.0, -0.3], r: 0.1 }, { c: [0.0, 0.3], r: 0.1 }] },
];
