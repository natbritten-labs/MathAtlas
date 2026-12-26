/** What a single point does: potentials with mirror images, readings that can be swapped, and a leak found from a few sensors. */
import { solveBoard, type Board } from './laplace';

export type Room = 'open' | 'wall' | 'corner' | 'gap' | 'disc';
export interface Charge {
  x: number;
  y: number;
  q: number;
}
/** Half the distance between the walls of the gap; the radius of the disc. */
export const HALF = 1;
/** How many reflections of a pair of walls are kept, each way. */
export const KEPT = 30;
export const allowed = (room: Room, x: number, y: number): boolean => (room === 'open' ? true : room === 'wall' ? y > 0 : room === 'corner' ? x > 0 && y > 0 : room === 'gap' ? Math.abs(y) < HALF : x * x + y * y < HALF * HALF);
/** The images of a charge. `flip` is −1 for walls held at zero and +1 for walls that let nothing through. */
export function images(room: Room, c: Charge, flip: -1 | 1): Charge[] {
  const { x, y, q } = c;
  if (room === 'wall') return [{ x, y: -y, q: flip * q }];
  if (room === 'corner') return [{ x: -x, y, q: flip * q }, { x, y: -y, q: flip * q }, { x: -x, y: -y, q }];
  if (room === 'gap') {
    const out: Charge[] = [];
    for (let k = -KEPT; k <= KEPT; k++) {
      if (k) out.push({ x, y: 4 * k * HALF + y, q });
      out.push({ x, y: (4 * k + 2) * HALF - y, q: flip * q });
    }
    return out;
  }
  if (room === 'disc') {
    const r2 = x * x + y * y;
    // From the middle, the image is infinitely far away: a constant.
    return r2 < 1e-9 ? [] : [{ x: (x * HALF * HALF) / r2, y: (y * HALF * HALF) / r2, q: flip * q }];
  }
  return [];
}
/** The potential of a point: −q ln(distance)/2π, with all images. Solves −Δu = q at the charge and nothing elsewhere. */
export function potential(room: Room, charges: readonly Charge[], flip: -1 | 1): (x: number, y: number) => number {
  const all = charges.map((c) => ({ c, im: images(room, c, flip) }));
  return (x, y) => {
    let s = 0;
    for (const { c, im } of all) {
      s -= (c.q * Math.log(Math.max(1e-12, (x - c.x) ** 2 + (y - c.y) ** 2))) / (4 * Math.PI);
      for (const i of im) s -= (i.q * Math.log((x - i.x) ** 2 + (y - i.y) ** 2)) / (4 * Math.PI);
      // The constant that makes the rim of the disc exactly zero.
      if (room === 'disc' && flip === -1 && im.length) s += (c.q * Math.log(Math.hypot(c.x, c.y) / HALF)) / (2 * Math.PI);
    }
    return s;
  };
}

/** The height of a sheet everywhere when it is pushed at one cell. */
export function pushed(room: Pick<Board, 'nx' | 'ny' | 'kind'>, at: number): Float64Array {
  const value = new Float64Array(room.nx * room.ny);
  const q = new Float64Array(value.length);
  q[at] = 1;
  solveBoard({ ...room, value }, q, 1e-10);
  return value;
}

// ---------------------------------------------------------------- a leak in the wind

export interface Yard {
  nx: number;
  ny: number;
  /** 1 where a building stands. */
  solid: Uint8Array;
  /** The wind far away, in cells per unit of time. */
  wind: readonly [number, number];
  /** The wind between two cells is the difference of this between them; it flows round the buildings without piling up. */
  potential: Float64Array;
  /** How fast the stuff spreads, and how fast it fades away. */
  spread: number;
  fade: number;
}
export function newYard(nx: number, ny: number, solid: Uint8Array, wind: readonly [number, number], spread: number, fade: number): Yard {
  const potential = Float64Array.from({ length: nx * ny }, (_, i) => wind[0] * (i % nx) + wind[1] * Math.floor(i / nx));
  const kind = Uint8Array.from({ length: nx * ny }, (_, i) => (solid[i] ? 2 : i % nx === 0 || i % nx === nx - 1 || i < nx || i >= nx * (ny - 1) ? 0 : 1));
  solveBoard({ nx, ny, kind, value: potential }, undefined, 1e-9);
  return { nx, ny, solid, wind, potential, spread, fade };
}
/**
 * Steady concentrations: −spread·Δc + ∇·(wind c) + fade·c = source, with upwind differences. `backwards` solves the adjoint problem, with the matrix transposed,
 * which amounts to wind and time reversed: its value at a cell is what a sensor at the source would read if the leak were in that cell. Gauss and Seidel's sweeps,
 * from both ends in turn.
 */
export function plume(y: Yard, at: number, backwards = false): Float64Array {
  const { nx, ny, solid, wind, potential, spread, fade } = y;
  const n = nx * ny;
  const c = new Float64Array(n);
  const own = new Float64Array(n);
  const from = new Float64Array(4 * n);
  for (let i = 0; i < n; i++) {
    const [x, r] = [i % nx, Math.floor(i / nx)];
    own[i] = fade;
    [[1, 0, wind[0]], [-1, 0, -wind[0]], [0, 1, wind[1]], [0, -1, -wind[1]]].forEach(([dx, dy, far], d) => {
      const [a, b] = [x + dx, r + dy];
      const fence = a < 0 || b < 0 || a >= nx || b >= ny;
      const j = b * nx + a;
      if (solid[i] || (!fence && solid[j])) return;
      // What leaves cell i for its neighbour is out·c[i], and what comes back is into·c[j]. All that reaches the fence is gone.
      const along = fence ? far : potential[j] - potential[i];
      const out = spread + Math.max(0, along);
      own[i] += out;
      if (!fence) from[4 * i + d] = backwards ? out : spread + Math.max(0, -along);
    });
  }
  const near = [1, -1, nx, -nx];
  for (let sweep = 0; sweep < 1500; sweep++) {
    let change = 0;
    let size = 0;
    for (let k = 0; k < n; k++) {
      const i = sweep & 1 ? n - 1 - k : k;
      if (solid[i]) continue;
      let s = i === at ? 1 : 0;
      for (let d = 0; d < 4; d++) if (from[4 * i + d]) s += from[4 * i + d] * c[i + near[d]];
      const v = s / own[i];
      change = Math.max(change, Math.abs(v - c[i]));
      size = Math.max(size, v);
      c[i] = v;
    }
    if (change < 1e-10 * size) break;
  }
  return c;
}
/**
 * How well a leak in each cell, of the strength that suits it best, explains the readings: the chance relative to the best cell, for errors of a given size.
 * `answers[s][i]` is what sensor s would read for a leak of strength 1 in cell i.
 */
export function suspects(answers: readonly ArrayLike<number>[], readings: readonly number[], error: number, solid: Uint8Array): Float64Array {
  const n = solid.length;
  const miss = new Float64Array(n).fill(Infinity);
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    if (solid[i]) continue;
    let [ab, aa] = [0, 0];
    answers.forEach((a, s) => {
      ab += a[i] * readings[s];
      aa += a[i] * a[i];
    });
    const q = aa > 0 ? Math.max(0, ab / aa) : 0;
    let m = 0;
    answers.forEach((a, s) => (m += (q * a[i] - readings[s]) ** 2));
    miss[i] = m;
    best = Math.min(best, m);
  }
  return miss.map((m) => (Number.isFinite(m) ? Math.exp(-(m - best) / (2 * error * error)) : 0));
}
