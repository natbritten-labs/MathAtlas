/** Laplace's and Poisson's equations on a square grid, a sheet over obstacles, pictures patched and pasted, and walkers who know nothing of all this. */
import { conjugate } from './linear';

/** Which cells are unknown, and the values of all others. */
export interface Board {
  nx: number;
  ny: number;
  /** 1: to be solved. 0: value held. 2: outside, nothing passes. */
  kind: Uint8Array;
  value: Float64Array;
}
/**
 * Solves −Δu = q on the unknown cells (h = 1), going on from the values there. Cells of kind 2, and the rim of the board, let nothing through.
 */
export function solveBoard(b: Board, q?: ArrayLike<number>, tolerance = 1e-9): number {
  const { nx, ny, kind, value } = b;
  const cells: number[] = [];
  const place = new Int32Array(nx * ny).fill(-1);
  for (let i = 0; i < nx * ny; i++)
    if (kind[i] === 1) {
      place[i] = cells.length;
      cells.push(i);
    }
  const n = cells.length;
  const near = new Int32Array(4 * n).fill(-1);
  const degree = new Float64Array(n);
  const rhs = new Float64Array(n);
  cells.forEach((i, k) => {
    const [x, y] = [i % nx, Math.floor(i / nx)];
    rhs[k] = q?.[i] ?? 0;
    [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([a, c], d) => {
      if (a < 0 || c < 0 || a >= nx || c >= ny) return;
      const j = c * nx + a;
      if (kind[j] === 2) return;
      degree[k]++;
      if (kind[j] === 0) rhs[k] += value[j];
      else near[4 * k + d] = place[j];
    });
    if (!degree[k]) degree[k] = 1;
  });
  const x = Float64Array.from(cells, (i) => value[i]);
  const { steps } = conjugate(
    (v, out) => {
      for (let k = 0; k < n; k++) {
        let s = degree[k] * v[k];
        for (let d = 4 * k; d < 4 * k + 4; d++) if (near[d] >= 0) s -= v[near[d]];
        out[k] = s;
      }
    },
    rhs,
    x,
    tolerance,
    4000,
  );
  cells.forEach((i, k) => (value[i] = x[k]));
  return steps;
}

/** A sheet under tension with fixed rim that must stay on or above `floor`. Sweeps of over-relaxation, each value pushed back up where it dips through. Returns the largest move of the last sweep. */
export function drape(u: Float64Array, floor: ArrayLike<number>, n: number, sweeps: number, load = 0, omega = 1.88): number {
  let most = 0;
  for (let s = 0; s < sweeps; s++) {
    most = 0;
    for (let colour = 0; colour < 2; colour++)
      for (let y = 1; y < n - 1; y++)
        for (let x = 1 + ((y + colour) & 1); x < n - 1; x += 2) {
          const i = y * n + x;
          const free = u[i] + omega * ((u[i - 1] + u[i + 1] + u[i - n] + u[i + n] - load) / 4 - u[i]);
          const next = free > floor[i] ? free : floor[i];
          most = Math.max(most, Math.abs(next - u[i]));
          u[i] = next;
        }
  }
  return most;
}

/**
 * Pastes a patch into a picture so that no seam shows (Pérez, Gangnet and Blake, 2003): inside `mask` the slopes are those of the patch and the rim is that of
 * the picture. Without a patch the hole is simply filled by Laplace's equation.
 */
export function paste(picture: Float64Array, nx: number, ny: number, mask: Uint8Array, patch: ArrayLike<number> | null): void {
  const kind = Uint8Array.from(mask, (m, i) => {
    const [x, y] = [i % nx, Math.floor(i / nx)];
    return m && x > 0 && y > 0 && x < nx - 1 && y < ny - 1 ? 1 : 0;
  });
  const q = patch && new Float64Array(nx * ny);
  if (q) for (let i = 0; i < q.length; i++) if (kind[i]) q[i] = 4 * patch[i] - patch[i - 1] - patch[i + 1] - patch[i - nx] - patch[i + nx];
  solveBoard({ nx, ny, kind, value: picture }, q ?? undefined, 1e-5);
}

// ---------------------------------------------------------------- walkers

/**
 * One walk to the edge by leaps: from anywhere, the first point a wanderer meets on a circle round it is equally likely to be any point of the circle, so it
 * can leap there at once (Muller 1956). Returns every stop.
 */
export function leaps(distance: (x: number, y: number) => number, x: number, y: number, random: () => number, near = 1e-3, most = 400): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < most; k++) {
    const r = distance(x, y);
    out.push([x, y, r]);
    if (r < near) break;
    const a = 2 * Math.PI * random();
    x += r * Math.cos(a);
    y += r * Math.sin(a);
  }
  return out;
}
/** The same in a cube [−1, 1]^d: where a walker from `start` first meets the surface. */
export function leapInCube(start: ArrayLike<number>, gauss: () => number, near = 1e-3): Float64Array {
  const x = Float64Array.from(start);
  const d = x.length;
  const v = new Float64Array(d);
  for (let k = 0; k < 20000; k++) {
    let r = Infinity;
    let side = 0;
    for (let i = 0; i < d; i++) {
      const gap = 1 - Math.abs(x[i]);
      if (gap < r) [r, side] = [gap, i];
    }
    if (r < near) {
      x[side] = Math.sign(x[side]);
      break;
    }
    let len = 0;
    for (let i = 0; i < d; i++) {
      v[i] = gauss();
      len += v[i] * v[i];
    }
    const f = r / Math.sqrt(len);
    for (let i = 0; i < d; i++) x[i] += f * v[i];
  }
  return x;
}
/** Bell-shaped random numbers from even ones. */
export const gaussian = (random: () => number) => () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

/**
 * The chance that a wanderer in the cube [−1, 1]^d, starting at height `x` on the first axis and in the middle of all others, leaves through the face x₁ = 1. The axes
 * are independent, so it is the integral over time of the flow through that face times the chances of not yet having left along the others. In the middle it is 1/(2d).
 */
export function hotFace(d: number, x: number): number {
  let s = 0;
  const n = 700;
  const [a, b] = [Math.log(2e-3), Math.log(12)];
  for (let i = 0; i <= n; i++) {
    const t = Math.exp(a + ((b - a) * i) / n);
    let [flow, stay] = [0, 0];
    for (let k = 1; k < 90; k++) {
      const e = Math.exp(-((k * Math.PI) ** 2 * t) / 4);
      if (e < 1e-18) break;
      flow += ((k * Math.PI) / 2) * (k % 2 ? 1 : -1) * Math.sin((k * Math.PI * (x + 1)) / 2) * e;
      if (k % 2) stay += (4 / (Math.PI * k)) * (k % 4 === 1 ? 1 : -1) * e;
    }
    s += (i === 0 || i === n ? 0.5 : 1) * flow * Math.min(1, Math.max(0, stay)) ** (d - 1) * t;
  }
  return (s * (b - a)) / n;
}
