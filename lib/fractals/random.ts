/** Fractals made by chance: walks, landscapes, growing clusters and porous sheets. */
import { gaussian, makeRandom } from '@/lib/quantum-mechanics/random';

/** A plane walk of n steps, each normal with standard deviation 1/√n in both directions: Brownian motion for one unit of time. */
export function brownianPath(n: number, seed: number): Float64Array {
  const rand = makeRandom(seed);
  const s = 1 / Math.sqrt(n);
  const out = new Float64Array(2 * (n + 1));
  for (let k = 1; k <= n; k++) {
    out[2 * k] = out[2 * k - 2] + s * gaussian(rand);
    out[2 * k + 1] = out[2 * k - 1] + s * gaussian(rand);
  }
  return out;
}

/** Add points to a Brownian path by halving every step (Lévy's construction): the old points stay where they are. */
export function refineBrownian(path: Float64Array, seed: number): Float64Array {
  const n = path.length / 2 - 1;
  const rand = makeRandom(seed);
  const s = 0.5 / Math.sqrt(n);
  const out = new Float64Array(2 * (2 * n + 1));
  for (let k = 0; k <= n; k++) {
    out[4 * k] = path[2 * k];
    out[4 * k + 1] = path[2 * k + 1];
    if (k < n) {
      out[4 * k + 2] = (path[2 * k] + path[2 * k + 2]) / 2 + s * gaussian(rand);
      out[4 * k + 3] = (path[2 * k + 1] + path[2 * k + 3]) / 2 + s * gaussian(rand);
    }
  }
  return out;
}

/** Mean squared distance covered in `lag` steps, for each lag. */
export function meanSquareMoves(path: Float64Array, lags: readonly number[]): number[] {
  const n = path.length / 2 - 1;
  return lags.map((lag) => {
    let s = 0;
    for (let k = 0; k + lag <= n; k++) s += (path[2 * (k + lag)] - path[2 * k]) ** 2 + (path[2 * (k + lag) + 1] - path[2 * k + 1]) ** 2;
    return s / (n - lag + 1);
  });
}

/**
 * A square landscape of side 2ᵏ + 1 by the diamond–square method (Fournier, Fussell and Carpenter
 * 1982): midpoints are set to the average of their neighbours plus a random shift, whose size falls by
 * 2⁻ᴴ at each halving. The same seed gives the same mountains at every roughness.
 *
 * The sizes are those of fractional Brownian motion, where the mean square of the difference between
 * two heights is (distance)²ᴴ. The error made by guessing a height there from the average of its
 * neighbours fixes how large a shift must be beside the first tilt of the ground. With shifts that
 * are too large for the corners the ground comes out rougher than H says. Towards H = 1 the shifts
 * vanish and a tilted plane is left.
 */
export function landscape(k: number, H: number, seed: number): { side: number; heights: Float64Array } {
  const side = 2 ** k + 1;
  const z = new Float64Array(side * side);
  const rand = makeRandom(seed);
  const at = (i: number, j: number) => z[j * side + i];
  const root = (v: number) => Math.sqrt(Math.max(0, v));
  // Mean squares across a unit square: 1 along a side and 2ᴴ along a diagonal.
  const diagonal = 2 ** H;
  const [tiltX, tiltY, twist] = [root(diagonal / 2) * gaussian(rand), root(diagonal / 2) * gaussian(rand), root(1 - diagonal / 2) * gaussian(rand)];
  for (const i of [0, 1]) for (const j of [0, 1]) {
    const [u, v] = [2 * i - 1, 2 * j - 1];
    z[(j * side + i) * (side - 1)] = (u * tiltX + v * tiltY + u * v * twist) / 2;
  }
  const middle = root(1 / diagonal - 1 / 4 - diagonal / 8);
  const edge = root(1 - diagonal ** 2 / 4);
  for (let step = side - 1; step > 1; step /= 2) {
    const half = step / 2;
    const square = middle * (step / (side - 1)) ** H;
    for (let j = half; j < side; j += step) for (let i = half; i < side; i += step) z[j * side + i] = (at(i - half, j - half) + at(i + half, j - half) + at(i - half, j + half) + at(i + half, j + half)) / 4 + square * gaussian(rand);
    // The midpoints left over have four neighbours in a square turned by 45°, its side shorter by √2.
    const diamond = square / Math.SQRT2 ** H;
    const rim = edge * (half / (side - 1)) ** H;
    for (let j = 0; j < side; j += half) {
      for (let i = (j / half) % 2 ? 0 : half; i < side; i += step) {
        const shift = gaussian(rand);
        // On the rim only the two neighbours along it are used: a third, on one side, would flatten the slope.
        if (i === 0 || i === side - 1) z[j * side + i] = (at(i, j - half) + at(i, j + half)) / 2 + rim * shift;
        else if (j === 0 || j === side - 1) z[j * side + i] = (at(i - half, j) + at(i + half, j)) / 2 + rim * shift;
        else z[j * side + i] = (at(i - half, j) + at(i + half, j) + at(i, j - half) + at(i, j + half)) / 4 + diamond * shift;
      }
    }
  }
  return { side, heights: z };
}

/** Root-mean-square difference of height between points `lag` apart along rows and columns. */
export function heightDifferences(z: Float64Array, side: number, lags: readonly number[]): number[] {
  return lags.map((lag) => {
    let [s, n] = [0, 0];
    for (let j = 0; j < side; j++) {
      for (let i = 0; i + lag < side; i++) {
        s += (z[j * side + i + lag] - z[j * side + i]) ** 2 + (z[(i + lag) * side + j] - z[i * side + j]) ** 2;
        n += 2;
      }
    }
    return Math.sqrt(s / n);
  });
}

/** A cluster grown by diffusion-limited aggregation on a square lattice (Witten and Sander 1981), a few particles at a time. */
export class Cluster {
  readonly side: number;
  /** 0 for empty, otherwise the order of arrival. */
  readonly grid: Int32Array;
  readonly xs: number[] = [];
  readonly ys: number[] = [];
  /** Radius of the cluster after each arrival. */
  readonly reach: number[] = [];
  radius = 0;
  private rand: () => number;

  constructor(
    side: number,
    seed: number,
    /** Chance of sticking at each touch. Below 1 the wanderer slips into the gaps. */
    public stick = 1,
  ) {
    this.side = side;
    this.grid = new Int32Array(side * side);
    this.rand = makeRandom(seed);
    this.put(side >> 1, side >> 1);
  }

  private put(x: number, y: number) {
    this.xs.push(x);
    this.ys.push(y);
    this.grid[y * this.side + x] = this.xs.length;
    this.radius = Math.max(this.radius, Math.hypot(x - (this.side >> 1), y - (this.side >> 1)));
    this.reach.push(this.radius);
  }

  /** The cluster stops when it nears the edge of its lattice. */
  get full() {
    return this.radius > this.side / 2 - 8;
  }

  /** Let one particle in from far away and follow it until it sticks. */
  add(): boolean {
    if (this.full) return false;
    const { side, grid, rand } = this;
    const c = side >> 1;
    const launch = this.radius + 5;
    const far = Math.max(2.2 * this.radius + 20, launch + 20);
    let a = 2 * Math.PI * rand();
    let x = c + Math.round(launch * Math.cos(a));
    let y = c + Math.round(launch * Math.sin(a));
    for (let guard = 0; guard < 2e6; guard++) {
      const r = Math.hypot(x - c, y - c);
      if (r > far) {
        // Too far to matter: start again from the launching circle.
        a = 2 * Math.PI * rand();
        x = c + Math.round(launch * Math.cos(a));
        y = c + Math.round(launch * Math.sin(a));
        continue;
      }
      if (r > launch + 2) {
        // Nothing can be hit within r − radius − 2, so jump to a random point of that circle.
        const jump = Math.max(1, Math.floor(r - this.radius - 3));
        a = 2 * Math.PI * rand();
        x += Math.round(jump * Math.cos(a));
        y += Math.round(jump * Math.sin(a));
        continue;
      }
      const d = Math.floor(4 * rand());
      const nx = x + (d === 0 ? 1 : d === 1 ? -1 : 0);
      const ny = y + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (nx < 1 || ny < 1 || nx >= side - 1 || ny >= side - 1 || !grid[ny * side + nx]) {
        x = nx;
        y = ny;
        if (x < 1 || y < 1 || x >= side - 1 || y >= side - 1) continue;
        const k = y * side + x;
        if ((grid[k + 1] || grid[k - 1] || grid[k + side] || grid[k - side]) && rand() < this.stick) {
          this.put(x, y);
          return true;
        }
      }
    }
    return false;
  }

  /** Particles within r of the seed, for each r. */
  massWithin(radii: readonly number[]): number[] {
    const c = this.side >> 1;
    const d = this.xs.map((x, k) => Math.hypot(x - c, this.ys[k] - c));
    return radii.map((r) => d.reduce((n, v) => n + (v <= r ? 1 : 0), 0));
  }
}

export interface Percolation {
  side: number;
  /** Label of the cluster at each open cell, 0 where closed. */
  labels: Int32Array;
  /** Sizes by label. */
  sizes: number[];
  largest: number;
  /** Labels joining the top edge to the bottom. */
  spanning: Set<number>;
}

/** One random number per cell; a cell is open when its number is below p, so raising p only opens cells. */
export function percolationField(side: number, seed: number): Float32Array {
  const rand = makeRandom(seed);
  return Float32Array.from({ length: side * side }, rand);
}

/** Label the clusters of open cells joined through their sides (union–find). */
export function percolate(field: Float32Array, side: number, p: number): Percolation {
  const parent = new Int32Array(side * side).fill(-1);
  const find = (k: number) => {
    while (parent[k] !== k) k = parent[k] = parent[parent[k]];
    return k;
  };
  for (let k = 0; k < field.length; k++) {
    if (field[k] >= p) continue;
    parent[k] = k;
    if (k % side && parent[k - 1] >= 0) parent[find(k)] = find(k - 1);
    if (k >= side && parent[k - side] >= 0) parent[find(k)] = find(k - side);
  }
  const labels = new Int32Array(side * side);
  const names = new Map<number, number>();
  const sizes = [0];
  for (let k = 0; k < field.length; k++) {
    if (parent[k] < 0) continue;
    const root = find(k);
    if (!names.has(root)) {
      names.set(root, sizes.length);
      sizes.push(0);
    }
    labels[k] = names.get(root)!;
    sizes[labels[k]]++;
  }
  let largest = 0;
  for (let k = 1; k < sizes.length; k++) if (sizes[k] > (sizes[largest] ?? 0) || !largest) largest = k;
  const top = new Set<number>();
  for (let i = 0; i < side; i++) if (labels[i]) top.add(labels[i]);
  const spanning = new Set<number>();
  for (let i = 0; i < side; i++) {
    const l = labels[(side - 1) * side + i];
    if (l && top.has(l)) spanning.add(l);
  }
  return { side, labels, sizes, largest, spanning };
}

/** Numerical threshold for site percolation on the square lattice (Jacobsen 2015): no exact value is known. */
export const SITE_THRESHOLD = 0.59274605;

/** The lowest p at which this sheet first joins top to bottom. */
export function thresholdOf(field: Float32Array, side: number): number {
  let [lo, hi] = [0, 1];
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) / 2;
    if (percolate(field, side, mid).spanning.size) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Discs dropped at random in a unit square without regard to one another: nothing fractal about it. */
export function randomDiscs(count: number, cover: number, seed: number): { x: number; y: number; r: number }[] {
  const rand = makeRandom(seed);
  const r = Math.sqrt(cover / (Math.PI * count));
  return Array.from({ length: count }, () => ({ x: rand(), y: rand(), r }));
}
