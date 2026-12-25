import type { Edge } from './graph';

/**
 * Layout by forces: every vertex repels every other, edges pull like springs, and the picture settles. The
 * repulsion is summed with a quadtree (Barnes and Hut, 1986), so that thousands of vertices move at once.
 */
export class ForceLayout {
  readonly x: Float32Array;
  readonly y: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly mass: Float32Array;
  /** How warm the picture is: large moves at 1, at rest near 0. */
  heat = 1;
  /** Vertices held in place, by the reader's hand. */
  readonly held = new Set<number>();
  // The tree: four children per node, or a vertex in a leaf.
  private child = new Int32Array(0);
  private cx = new Float32Array(0);
  private cy = new Float32Array(0);
  private cm = new Float32Array(0);
  private leaf = new Int32Array(0);
  private nodes = 0;

  constructor(readonly n: number, readonly edges: readonly Edge[], rand: () => number, start?: { x: ArrayLike<number>; y: ArrayLike<number> }) {
    const spread = Math.sqrt(n);
    this.x = Float32Array.from({ length: n }, (_, i) => (start ? start.x[i] : spread * (rand() - 0.5)));
    this.y = Float32Array.from({ length: n }, (_, i) => (start ? start.y[i] : spread * (rand() - 0.5)));
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.mass = new Float32Array(n).fill(1);
    for (const [a, b] of edges) {
      this.mass[a]++;
      this.mass[b]++;
    }
  }

  private build() {
    const { x, y, n } = this;
    const most = 4 * n + 64;
    if (this.leaf.length < most) {
      this.child = new Int32Array(4 * most);
      this.cx = new Float32Array(most);
      this.cy = new Float32Array(most);
      this.cm = new Float32Array(most);
      this.leaf = new Int32Array(most);
    }
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, x[i]);
      x1 = Math.max(x1, x[i]);
      y0 = Math.min(y0, y[i]);
      y1 = Math.max(y1, y[i]);
    }
    const size = Math.max(x1 - x0, y1 - y0, 1e-3) * 1.001;
    const { child, cx, cy, cm, leaf } = this;
    const make = () => {
      const k = this.nodes++;
      child.fill(-1, 4 * k, 4 * k + 4);
      cx[k] = cy[k] = cm[k] = 0;
      leaf[k] = -1;
      return k;
    };
    this.nodes = 0;
    make();
    for (let i = 0; i < n; i++) {
      let [k, s, ox, oy] = [0, size, x0, y0];
      for (let depth = 0; ; depth++) {
        const m = this.mass[i];
        cx[k] += m * x[i];
        cy[k] += m * y[i];
        cm[k] += m;
        // Points that coincide, or a tree that is full, stop here; their pull is still counted in the totals.
        if (depth > 22 || this.nodes > most - 4) break;
        const old = leaf[k];
        if (depth > 0 && old < 0 && child[4 * k] < 0 && child[4 * k + 1] < 0 && child[4 * k + 2] < 0 && child[4 * k + 3] < 0) {
          leaf[k] = i;
          break;
        }
        s /= 2;
        if (old >= 0) {
          // Push the vertex that was alone here one level down.
          leaf[k] = -1;
          const q = (x[old] >= ox + s ? 1 : 0) + (y[old] >= oy + s ? 2 : 0);
          const c = make();
          child[4 * k + q] = c;
          leaf[c] = old;
          cx[c] = this.mass[old] * x[old];
          cy[c] = this.mass[old] * y[old];
          cm[c] = this.mass[old];
        }
        const q = (x[i] >= ox + s ? 1 : 0) + (y[i] >= oy + s ? 2 : 0);
        if (q & 1) ox += s;
        if (q & 2) oy += s;
        if (child[4 * k + q] < 0) {
          const c = make();
          child[4 * k + q] = c;
        }
        k = child[4 * k + q];
      }
    }
    return size;
  }

  /** The push on vertex i from all others. `opening` 0 sums every pair exactly. */
  push(i: number, size: number, opening: number): [number, number] {
    const { child, cx, cy, cm, leaf, x, y, mass } = this;
    let [fx, fy] = [0, 0];
    const stack = [0];
    const sizes = [size];
    while (stack.length) {
      const k = stack.pop()!;
      const s = sizes.pop()!;
      if (leaf[k] === i || !cm[k]) continue;
      const dx = x[i] - cx[k] / cm[k];
      const dy = y[i] - cy[k] / cm[k];
      const d2 = dx * dx + dy * dy;
      const inner = child[4 * k] >= 0 || child[4 * k + 1] >= 0 || child[4 * k + 2] >= 0 || child[4 * k + 3] >= 0;
      if (leaf[k] >= 0 || !inner || s * s < opening * opening * d2) {
        const f = (mass[i] * cm[k]) / (d2 + 0.02);
        fx += f * dx;
        fy += f * dy;
      } else {
        for (let q = 0; q < 4; q++) {
          if (child[4 * k + q] < 0) continue;
          stack.push(child[4 * k + q]);
          sizes.push(s / 2);
        }
      }
    }
    return [fx, fy];
  }

  /** One round of moves. */
  step(opening = 0.9): void {
    const { n, x, y, vx, vy, edges, mass } = this;
    if (!n) return;
    const size = this.build();
    for (let i = 0; i < n; i++) {
      const [fx, fy] = this.push(i, size, opening);
      const pull = 0.02 * mass[i];
      vx[i] = 0.5 * vx[i] + (0.12 * (fx - pull * x[i] * 4)) / mass[i];
      vy[i] = 0.5 * vy[i] + (0.12 * (fy - pull * y[i] * 4)) / mass[i];
    }
    for (const [a, b] of edges) {
      const [dx, dy] = [x[b] - x[a], y[b] - y[a]];
      const f = 0.28 * Math.min(1, Math.hypot(dx, dy) / 4);
      vx[a] += (f * dx) / mass[a] ** 0.7;
      vy[a] += (f * dy) / mass[a] ** 0.7;
      vx[b] -= (f * dx) / mass[b] ** 0.7;
      vy[b] -= (f * dy) / mass[b] ** 0.7;
    }
    const most = 0.15 * Math.sqrt(n) * this.heat + 0.02;
    for (let i = 0; i < n; i++) {
      if (this.held.has(i)) {
        vx[i] = vy[i] = 0;
        continue;
      }
      const v = Math.hypot(vx[i], vy[i]) * this.heat;
      const f = this.heat * (v > most ? most / v : 1);
      x[i] += f * vx[i];
      y[i] += f * vy[i];
    }
    this.heat = Math.max(this.held.size ? 0.12 : 0, this.heat * 0.99);
  }

  /** The size of the last square the tree was built in, for tests of `push`. */
  prepare = () => this.build();
}
