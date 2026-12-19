/**
 * The two-dimensional wave equation u_tt = c² ∇²u on a grid, for the ripple tank and the driven
 * plate. Leapfrog in time, the five-point Laplacian in space, and a time step chosen from the
 * two-dimensional Courant condition c Δt/h ≤ 1/√2.
 *
 * Cells can be walls (u held at zero, so waves reflect), the edges can reflect (fixed), let the
 * surface slope freely (free, as on a plate held at its centre) or absorb (a sponge layer that
 * damps waves before they reach the edge). Sources are points that oscillate sinusoidally.
 */

export type Edge = 'fixed' | 'free' | 'absorbing';

export interface Source {
  x: number;
  y: number;
  /** Angular frequency in radians per time unit. */
  omega: number;
  amplitude: number;
  phase?: number;
  /**
   * A hard source sets the displacement of its cell. A soft source instead pushes on the cell
   * with a force of this amplitude, which is how a shaker drives a plate at its own frequencies.
   */
  soft?: boolean;
}

export interface MembraneOptions {
  nx: number;
  ny: number;
  /** Wave speed in cells per time unit, or a function of the cell. */
  speed?: number | ((i: number, j: number) => number);
  edge?: Edge;
  /** Courant number c_max Δt/h, clamped to at most 1/√2 for stability. */
  courant?: number;
  /** Width of the absorbing sponge in cells. */
  sponge?: number;
  /** Uniform damping rate everywhere. */
  damping?: number;
}

export const MAX_COURANT_2D = Math.SQRT1_2;

export class Membrane {
  readonly nx: number;
  readonly ny: number;
  readonly dt: number;
  readonly courant: number;
  readonly edge: Edge;
  u: Float32Array;
  prev: Float32Array;
  private next: Float32Array;
  /** r² = (c Δt / h)² per cell. */
  private r2: Float32Array;
  /** Damping factor per cell (γΔt/2). */
  private g: Float32Array;
  wall: Uint8Array;
  sources: Source[] = [];
  /** Running mean of u² since the last reset of the average, for time-averaged pictures. */
  meanSquare: Float32Array;
  private samples = 0;
  t = 0;

  constructor(opts: MembraneOptions) {
    this.nx = Math.max(4, Math.floor(opts.nx));
    this.ny = Math.max(4, Math.floor(opts.ny));
    const size = this.nx * this.ny;
    this.edge = opts.edge ?? 'absorbing';
    const speed = opts.speed ?? 1;
    const cs = new Float32Array(size);
    let cmax = 0;
    for (let j = 0; j < this.ny; j++)
      for (let i = 0; i < this.nx; i++) {
        const c = typeof speed === 'number' ? speed : speed(i, j);
        if (!(c > 0) || !Number.isFinite(c)) throw new Error('Wave speeds must be positive and finite');
        cs[j * this.nx + i] = c;
        cmax = Math.max(cmax, c);
      }
    this.courant = Math.min(MAX_COURANT_2D, Math.max(0.05, opts.courant ?? 0.5));
    this.dt = this.courant / cmax;
    this.r2 = new Float32Array(size);
    for (let k = 0; k < size; k++) this.r2[k] = (cs[k] * this.dt) ** 2;
    this.g = new Float32Array(size).fill(((opts.damping ?? 0) * this.dt) / 2);
    if (this.edge === 'absorbing') {
      const width = Math.max(1, Math.floor(opts.sponge ?? Math.min(16, Math.floor(Math.min(this.nx, this.ny) / 6))));
      for (let j = 0; j < this.ny; j++)
        for (let i = 0; i < this.nx; i++) {
          const d = Math.min(i, j, this.nx - 1 - i, this.ny - 1 - j);
          if (d < width) {
            const s = (width - d) / width;
            this.g[j * this.nx + i] += 0.5 * s * s;
          }
        }
    }
    this.u = new Float32Array(size);
    this.prev = new Float32Array(size);
    this.next = new Float32Array(size);
    this.wall = new Uint8Array(size);
    this.meanSquare = new Float32Array(size);
  }

  index(i: number, j: number): number {
    return j * this.nx + i;
  }

  clear() {
    this.u.fill(0);
    this.prev.fill(0);
    this.next.fill(0);
    this.resetAverage();
    this.t = 0;
  }

  resetAverage() {
    this.meanSquare.fill(0);
    this.samples = 0;
  }

  /** Make a cell a wall (or clear it). */
  setWall(i: number, j: number, on = true) {
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return;
    const k = this.index(i, j);
    this.wall[k] = on ? 1 : 0;
    if (on) {
      this.u[k] = 0;
      this.prev[k] = 0;
    }
  }

  /** A short Gaussian splash centred at (x, y), as from a dropped pebble. */
  splash(x: number, y: number, radius = 2.5, height = 1) {
    const r = Math.ceil(radius * 3);
    for (let j = Math.max(0, Math.floor(y) - r); j <= Math.min(this.ny - 1, Math.floor(y) + r); j++)
      for (let i = Math.max(0, Math.floor(x) - r); i <= Math.min(this.nx - 1, Math.floor(x) + r); i++) {
        const k = this.index(i, j);
        if (this.wall[k]) continue;
        const d2 = (i - x) ** 2 + (j - y) ** 2;
        const v = height * Math.exp(-d2 / (radius * radius));
        this.u[k] += v;
        this.prev[k] += v;
      }
  }

  step() {
    const { nx, ny, u, prev, next, r2, g, wall } = this;
    const free = this.edge === 'free';
    for (let j = 0; j < ny; j++) {
      const row = j * nx;
      for (let i = 0; i < nx; i++) {
        const k = row + i;
        if (wall[k]) {
          next[k] = 0;
          continue;
        }
        const onEdge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
        if (onEdge && !free) {
          next[k] = 0;
          continue;
        }
        // Free edges mirror the missing neighbour (zero slope across the edge).
        const l = i > 0 ? u[k - 1] : u[k + 1];
        const r = i < nx - 1 ? u[k + 1] : u[k - 1];
        const d = j > 0 ? u[k - nx] : u[k + nx];
        const up = j < ny - 1 ? u[k + nx] : u[k - nx];
        // A wall neighbour counts as zero displacement.
        const lap =
          (i > 0 && wall[k - 1] ? 0 : l) +
          (i < nx - 1 && wall[k + 1] ? 0 : r) +
          (j > 0 && wall[k - nx] ? 0 : d) +
          (j < ny - 1 && wall[k + nx] ? 0 : up) -
          4 * u[k];
        const gk = g[k];
        next[k] = (2 * u[k] - (1 - gk) * prev[k] + r2[k] * lap) / (1 + gk);
      }
    }
    const t = this.t + this.dt;
    for (const s of this.sources) {
      const i = Math.round(s.x);
      const j = Math.round(s.y);
      if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
      const k = this.index(i, j);
      if (wall[k]) continue;
      const drive = s.amplitude * Math.sin(s.omega * t + (s.phase ?? 0));
      if (s.soft) next[k] += (drive * this.dt * this.dt) / (1 + g[k]);
      else next[k] = drive;
    }
    this.prev = u;
    this.u = next;
    this.next = prev;
    this.t = t;
    const n = ++this.samples;
    const m = this.meanSquare;
    const cur = this.u;
    for (let k = 0; k < m.length; k++) m[k] += (cur[k] * cur[k] - m[k]) / n;
  }

  /** Discrete energy: ½Σ u_t² + ½c²Σ |∇u|² (unit cells), using the last two steps. */
  energy(): number {
    const { nx, ny, u, prev, dt, wall } = this;
    let e = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (wall[k]) continue;
        const v = (u[k] - prev[k]) / dt;
        e += 0.5 * v * v;
        const c2 = this.r2[k] / (dt * dt);
        if (i < nx - 1) e += 0.25 * c2 * ((u[k + 1] - u[k]) * (prev[k + 1] - prev[k]));
        if (j < ny - 1) e += 0.25 * c2 * ((u[k + nx] - u[k]) * (prev[k + nx] - prev[k]));
        if (i > 0) e += 0.25 * c2 * ((u[k] - u[k - 1]) * (prev[k] - prev[k - 1]));
        if (j > 0) e += 0.25 * c2 * ((u[k] - u[k - nx]) * (prev[k] - prev[k - nx]));
      }
    return e;
  }
}

/**
 * Natural angular frequency of the grid with free edges for the mode cos(mπi/(nx−1))·cos(nπj/(ny−1)),
 * including the leapfrog time step, so a drive at this frequency is exactly on resonance.
 */
export function freeGridFrequency(m: number, n: number, nx: number, ny: number, dt: number): number {
  const lambda = 4 * Math.sin((m * Math.PI) / (2 * (nx - 1))) ** 2 + 4 * Math.sin((n * Math.PI) / (2 * (ny - 1))) ** 2;
  return (2 / dt) * Math.asin(Math.min(1, (dt * Math.sqrt(lambda)) / 2));
}

/** Mark the cells of a thick line segment from (x0, y0) to (x1, y1) as walls. */
export function drawWall(m: Membrane, x0: number, y0: number, x1: number, y1: number, thickness = 1.2) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len * 2));
  const r = Math.ceil(thickness);
  for (let s = 0; s <= steps; s++) {
    const x = x0 + ((x1 - x0) * s) / steps;
    const y = y0 + ((y1 - y0) * s) / steps;
    for (let dj = -r; dj <= r; dj++)
      for (let di = -r; di <= r; di++) if (di * di + dj * dj <= thickness * thickness) m.setWall(Math.round(x) + di, Math.round(y) + dj);
  }
}

/** Natural frequencies of a square membrane of side L with free edges: (πc/L)√(m² + n²). */
export function freeSquareFrequency(m: number, n: number, c: number, L: number): number {
  return ((Math.PI * c) / L) * Math.hypot(m, n);
}

/**
 * Huygens' construction: every point of a wavefront sends out a wavelet of radius r, and the new
 * front is their envelope, the points at distance exactly r from the old front. Returns the
 * points of the circles (sampled) whose distance to every point of the old front is at least r,
 * within a tolerance: the forward and backward envelopes. `forward` picks the side.
 */
export function huygensEnvelope(
  front: readonly [number, number][],
  r: number,
  keep: (p: [number, number]) => boolean = () => true,
  perCircle = 90,
): [number, number][] {
  const out: [number, number][] = [];
  const tol = r * 0.004 + 1e-9;
  for (const [cx, cy] of front) {
    for (let k = 0; k < perCircle; k++) {
      const a = (2 * Math.PI * k) / perCircle;
      const p: [number, number] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      let ok = true;
      for (const [qx, qy] of front) {
        if (Math.hypot(p[0] - qx, p[1] - qy) < r - tol) {
          ok = false;
          break;
        }
      }
      if (ok && keep(p)) out.push(p);
    }
  }
  return out;
}
