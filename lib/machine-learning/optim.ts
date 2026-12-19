/**
 * Loss surfaces in two parameters and the optimisers that roll down them: plain gradient
 * descent, the heavy-ball momentum of Polyak (1964), and Adam (Kingma and Ba, 2014). The surfaces
 * have exact gradients and Hessians so the demos can say precisely when a step size is too big.
 */

import { mulberry32, randn } from '@/lib/rl/random';

export type Vec2 = [number, number];

export interface Surface {
  label: string;
  f: (p: Vec2) => number;
  grad: (p: Vec2) => Vec2;
  /** The view, [−extent, extent]² (shifted by centre). */
  extent: number;
  centre: Vec2;
  /** Known local minima (for labelling basins). */
  minima: Vec2[];
  start: Vec2;
}

const WELLS: { c: Vec2; depth: number; width: number }[] = [
  { c: [-1.1, 0.7], depth: 1.0, width: 0.55 },
  { c: [1.0, 0.9], depth: 0.7, width: 0.5 },
  { c: [0.3, -1.0], depth: 1.25, width: 0.45 },
];

function wells(p: Vec2): { f: number; g: Vec2 } {
  let f = 0.08 * (p[0] * p[0] + p[1] * p[1]);
  const g: Vec2 = [0.16 * p[0], 0.16 * p[1]];
  for (const w of WELLS) {
    const dx = p[0] - w.c[0];
    const dy = p[1] - w.c[1];
    const e = w.depth * Math.exp(-(dx * dx + dy * dy) / (2 * w.width * w.width));
    f -= e;
    g[0] += (e * dx) / (w.width * w.width);
    g[1] += (e * dy) / (w.width * w.width);
  }
  return { f, g };
}

export type SurfaceKind = 'valley' | 'rosenbrock' | 'saddle' | 'wells';

export const SURFACES: Record<SurfaceKind, Surface> = {
  valley: {
    label: 'Narrow valley',
    // f = ½(0.5x² + 5y²): Hessian eigenvalues 0.5 and 5, so GD is stable for η < 0.4.
    f: ([x, y]) => 0.5 * (0.5 * x * x + 5 * y * y),
    grad: ([x, y]) => [0.5 * x, 5 * y],
    extent: 2,
    centre: [0, 0],
    minima: [[0, 0]],
    start: [-1.8, 0.9],
  },
  rosenbrock: {
    label: 'Banana',
    // Rosenbrock's function with a = 1, b = 10: minimum at (1, 1) at the end of a curved valley.
    f: ([x, y]) => (1 - x) ** 2 + 10 * (y - x * x) ** 2,
    grad: ([x, y]) => [-2 * (1 - x) - 40 * x * (y - x * x), 20 * (y - x * x)],
    extent: 2,
    centre: [0, 0.5],
    minima: [[1, 1]],
    start: [-1.5, 2],
  },
  saddle: {
    label: 'Saddle',
    // f = x²/2 − y²/2 + y⁴/8: a saddle at the origin between minima at (0, ±√2).
    f: ([x, y]) => 0.5 * x * x - 0.5 * y * y + (y ** 4) / 8,
    grad: ([x, y]) => [x, -y + (y ** 3) / 2],
    extent: 2,
    centre: [0, 0],
    minima: [
      [0, Math.SQRT2],
      [0, -Math.SQRT2],
    ],
    start: [-1.8, 0],
  },
  wells: {
    label: 'Three wells',
    f: (p) => wells(p).f,
    grad: (p) => wells(p).g,
    extent: 2,
    centre: [0, 0],
    minima: [],
    start: [-1.8, -1.6],
  },
};

// The wells' minima sit near, not exactly at, the well centres; find them by running GD.
SURFACES.wells.minima = WELLS.map((w) => {
  let p: Vec2 = [w.c[0], w.c[1]];
  for (let i = 0; i < 4000; i++) {
    const g = wells(p).g;
    p = [p[0] - 0.05 * g[0], p[1] - 0.05 * g[1]];
  }
  return p;
});

export type OptimizerKind = 'gd' | 'momentum' | 'adam';

export interface OptimizerSettings {
  lr: number;
  /** Momentum coefficient (heavy ball) or Adam's β₁. */
  beta: number;
  /** Standard deviation of Gaussian noise added to each gradient, imitating minibatches. */
  noise?: number;
  seed?: number;
}

export interface RunResult {
  path: Vec2[];
  losses: number[];
  /** True if the run left the region |p| < 1e3 or produced a non-finite value. */
  diverged: boolean;
}

/** Run an optimiser for up to `steps` steps (capped at 5000). */
export function runOptimizer(surface: Surface, kind: OptimizerKind, start: Vec2, s: OptimizerSettings, steps: number): RunResult {
  const rng = mulberry32(s.seed ?? 1);
  let p: Vec2 = [start[0], start[1]];
  const path: Vec2[] = [p];
  const losses = [surface.f(p)];
  let v: Vec2 = [0, 0];
  let m2: Vec2 = [0, 0];
  const beta2 = 0.999;
  let diverged = false;
  for (let t = 1; t <= Math.min(5000, steps); t++) {
    const g0 = surface.grad(p);
    const g: Vec2 = s.noise ? [g0[0] + s.noise * randn(rng), g0[1] + s.noise * randn(rng)] : g0;
    if (kind === 'gd') p = [p[0] - s.lr * g[0], p[1] - s.lr * g[1]];
    else if (kind === 'momentum') {
      v = [s.beta * v[0] + g[0], s.beta * v[1] + g[1]];
      p = [p[0] - s.lr * v[0], p[1] - s.lr * v[1]];
    } else {
      v = [s.beta * v[0] + (1 - s.beta) * g[0], s.beta * v[1] + (1 - s.beta) * g[1]];
      m2 = [beta2 * m2[0] + (1 - beta2) * g[0] * g[0], beta2 * m2[1] + (1 - beta2) * g[1] * g[1]];
      const c1 = 1 - s.beta ** t;
      const c2 = 1 - beta2 ** t;
      p = [p[0] - (s.lr * (v[0] / c1)) / (Math.sqrt(m2[0] / c2) + 1e-8), p[1] - (s.lr * (v[1] / c1)) / (Math.sqrt(m2[1] / c2) + 1e-8)];
    }
    const loss = surface.f(p);
    if (!Number.isFinite(loss) || Math.abs(p[0]) > 1e3 || Math.abs(p[1]) > 1e3) {
      diverged = true;
      break;
    }
    path.push(p);
    losses.push(loss);
  }
  return { path, losses, diverged };
}

/** First step at which the run is within `tol` of a known minimum, or null if never. */
export function stepsToConverge(run: RunResult, surface: Surface, tol = 1e-2): number | null {
  for (let i = 0; i < run.path.length; i++) {
    const p = run.path[i];
    if (surface.minima.some((m) => Math.hypot(p[0] - m[0], p[1] - m[1]) < tol)) return i;
  }
  return null;
}

/** Index of the known minimum nearest to p (within `radius`), or −1. */
export function nearestMinimum(surface: Surface, p: Vec2, radius = 0.2): number {
  let best = -1;
  let bestD = radius;
  surface.minima.forEach((m, i) => {
    const d = Math.hypot(p[0] - m[0], p[1] - m[1]);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * Basins of attraction: for each start on a cells × cells grid over the view, the index of the
 * minimum plain gradient descent ends in (−1 if it ends nowhere near one). Row-major from the top.
 */
export function basinMap(surface: Surface, cells: number, lr: number, steps: number): Int8Array {
  const out = new Int8Array(cells * cells);
  const [cx, cy] = surface.centre;
  const e = surface.extent;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const start: Vec2 = [cx - e + ((c + 0.5) / cells) * 2 * e, cy + e - ((r + 0.5) / cells) * 2 * e];
      const run = runOptimizer(surface, 'gd', start, { lr, beta: 0 }, steps);
      out[r * cells + c] = run.diverged ? -1 : nearestMinimum(surface, run.path[run.path.length - 1]);
    }
  }
  return out;
}
