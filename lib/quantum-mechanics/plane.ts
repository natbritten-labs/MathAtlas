/**
 * One particle in the plane: iħ∂ψ/∂t = −(ħ²/2m)∇²ψ + V(x, y)ψ on a grid of square cells.
 *
 * The real and imaginary parts of ψ take turns, half a step apart (P. B. Visscher, Computers in
 * Physics 5, 596, 1991):
 *     R ← R + (dt/ħ) H I,     I ← I − (dt/ħ) H R.
 * Each cell needs only its four neighbours, so the same scheme runs on the graphics card
 * (plane-shaders.ts). It is stable only while dt < 2ħ/(largest energy the grid can hold), and
 * `maxStep` enforces that. The conserved total is Σ R(t)² + I(t − dt/2)·I(t + dt/2).
 *
 * Cells marked as wall hold ψ at zero. The outside of the grid is a wall too, unless an absorbing
 * edge is switched on: a layer in which ψ fades. What it removes is gone from the total, and the
 * demos show that loss.
 */
import { H2M, HBAR } from './units';

export interface Grid {
  nx: number;
  ny: number;
  /** Cell size, nm. */
  h: number;
  mass: number;
}

export interface Scene extends Grid {
  /** Potential in each cell, eV. */
  V: Float32Array;
  /** 1 where the cell is solid wall. */
  wall: Uint8Array;
}

export function makeScene(grid: Grid): Scene {
  const n = grid.nx * grid.ny;
  return { ...grid, V: new Float32Array(n), wall: new Uint8Array(n) };
}

/** Largest stable time step (fs) for potentials within ±vMax, with a margin of 10%. */
export function maxStep({ h, mass }: Pick<Grid, 'h' | 'mass'>, vMax: number): number {
  const top = (8 * H2M) / mass / (h * h) + Math.abs(vMax);
  return (0.9 * 2 * HBAR) / top;
}

/** The strongest potential the demos let a reader paint, eV. The time step allows for it from the start. */
export const V_LIMIT = 1;

export interface Launch {
  /** Centre, nm. */
  x: number;
  y: number;
  /** Spread σ of the density along and across, nm. */
  sx: number;
  sy: number;
  /** Wave numbers, 1/nm. */
  kx: number;
  ky: number;
}

/** Fill R and I with a normalised Gaussian packet (Σ|ψ|²h² = 1), zero in walls. */
export function launchPacket(scene: Scene, p: Launch, R: Float32Array, I: Float32Array): void {
  const { nx, ny, h, wall } = scene;
  let s = 0;
  for (let j = 0; j < ny; j++) {
    const y = (j + 0.5) * h - p.y;
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * h - p.x;
      const k = j * nx + i;
      const a = wall[k] ? 0 : Math.exp((-x * x) / (4 * p.sx * p.sx) - (y * y) / (4 * p.sy * p.sy));
      const f = p.kx * x + p.ky * y;
      R[k] = a * Math.cos(f);
      I[k] = a * Math.sin(f);
      s += a * a;
    }
  }
  const f = s > 0 ? 1 / Math.sqrt(s * h * h) : 0;
  for (let k = 0; k < nx * ny; k++) {
    R[k] *= f;
    I[k] *= f;
  }
}

/** Factor by which ψ shrinks at each half step in the absorbing layer, 1 elsewhere. */
export function edgeFade(grid: Grid, dt: number, width: number, strength: number): Float32Array {
  const { nx, ny, h } = grid;
  const out = new Float32Array(nx * ny).fill(1);
  if (!(width > 0) || !(strength > 0)) return out;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const d = Math.min(i + 0.5, nx - i - 0.5, j + 0.5, ny - j - 0.5) * h;
      if (d < width) out[j * nx + i] = Math.exp((-strength * ((width - d) / width) ** 2 * dt) / HBAR);
    }
  }
  return out;
}

/** The solver on the processor. */
export class PlaneSolver {
  readonly R: Float32Array;
  readonly I: Float32Array;
  private previous: Float32Array;
  readonly dt: number;
  private fade: Float32Array | null = null;
  time = 0;

  constructor(
    readonly scene: Scene,
    dt = maxStep(scene, V_LIMIT),
  ) {
    const n = scene.nx * scene.ny;
    this.dt = Math.min(dt, maxStep(scene, V_LIMIT));
    this.R = new Float32Array(n);
    this.I = new Float32Array(n);
    this.previous = new Float32Array(n);
  }

  setAbsorber(width: number, strength: number) {
    this.fade = width > 0 && strength > 0 ? edgeFade(this.scene, this.dt, width, strength) : null;
  }

  launch(p: Launch) {
    launchPacket(this.scene, p, this.R, this.I);
    this.stagger();
  }

  /** Move I half a step ahead of R, so that the two can take turns. */
  private stagger() {
    this.time = 0;
    this.previous.set(this.I);
    this.kick(this.I, this.R, -0.5, null);
    // `previous` should hold I half a step behind: reflect it.
    for (let k = 0; k < this.I.length; k++) this.previous[k] = 2 * this.previous[k] - this.I[k];
  }

  /** to ← to + s·(dt/ħ)·H·from */
  private kick(to: Float32Array, from: Float32Array, s: number, fade: Float32Array | null) {
    const { nx, ny, h, mass, V, wall } = this.scene;
    const f = (s * this.dt) / HBAR;
    const c = H2M / mass / (h * h);
    const n = nx * ny;
    for (let j = 0; j < ny; j++) {
      const row = j * nx;
      for (let i = 0; i < nx; i++) {
        const k = row + i;
        if (wall[k]) {
          to[k] = 0;
          continue;
        }
        const sum = (i > 0 ? from[k - 1] : 0) + (i + 1 < nx ? from[k + 1] : 0) + (k >= nx ? from[k - nx] : 0) + (k + nx < n ? from[k + nx] : 0);
        to[k] += f * ((4 * c + V[k]) * from[k] - c * sum);
      }
    }
    if (fade) for (let k = 0; k < n; k++) to[k] *= fade[k];
  }

  step(count = 1) {
    for (let s = 0; s < count; s++) {
      this.kick(this.R, this.I, 1, this.fade);
      this.previous.set(this.I);
      this.kick(this.I, this.R, -1, this.fade);
      this.time += this.dt;
    }
  }

  /** Probability density in each cell, 1/nm². It can dip below zero by rounding, so it is clipped. */
  density(out: Float32Array = new Float32Array(this.R.length)): Float32Array {
    for (let k = 0; k < out.length; k++) out[k] = Math.max(0, this.R[k] * this.R[k] + this.I[k] * this.previous[k]);
    return out;
  }

  /** Total probability on the grid: 1 until something is absorbed. */
  norm(): number {
    let s = 0;
    for (let k = 0; k < this.R.length; k++) s += this.R[k] * this.R[k] + this.I[k] * this.previous[k];
    return s * this.scene.h ** 2;
  }

  /** ψ at this instant as [Re, Im] arrays: I is averaged over the two half steps around R. */
  imaginary(out: Float32Array = new Float32Array(this.I.length)): Float32Array {
    for (let k = 0; k < out.length; k++) out[k] = 0.5 * (this.I[k] + this.previous[k]);
    return out;
  }
}

/** Mean position and spreads of a density on the grid, nm. */
export function densityMoments(d: ArrayLike<number>, { nx, ny, h }: Grid): { total: number; x: number; y: number; sx: number; sy: number } {
  let s = 0;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  for (let j = 0; j < ny; j++) {
    const y = (j + 0.5) * h;
    for (let i = 0; i < nx; i++) {
      const p = d[j * nx + i];
      const x = (i + 0.5) * h;
      s += p;
      sx += p * x;
      sy += p * y;
      sxx += p * x * x;
      syy += p * y * y;
    }
  }
  if (!(s > 0)) return { total: 0, x: 0, y: 0, sx: 0, sy: 0 };
  const x = sx / s;
  const y = sy / s;
  return { total: s * h * h, x, y, sx: Math.sqrt(Math.max(0, sxx / s - x * x)), sy: Math.sqrt(Math.max(0, syy / s - y * y)) };
}

/** Paint a disc of wall, potential or nothing at (x, y) nm. */
export type Brush = { kind: 'wall' } | { kind: 'potential'; V: number } | { kind: 'erase' };

export function paint(scene: Scene, x: number, y: number, radius: number, brush: Brush): void {
  const { nx, ny, h, V, wall } = scene;
  const r = Math.max(radius, h / 2);
  const i0 = Math.max(0, Math.floor((x - r) / h));
  const i1 = Math.min(nx - 1, Math.ceil((x + r) / h));
  const j0 = Math.max(0, Math.floor((y - r) / h));
  const j1 = Math.min(ny - 1, Math.ceil((y + r) / h));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (((i + 0.5) * h - x) ** 2 + ((j + 0.5) * h - y) ** 2 > r * r) continue;
      const k = j * nx + i;
      if (brush.kind === 'wall') {
        wall[k] = 1;
        V[k] = 0;
      } else if (brush.kind === 'erase') {
        wall[k] = 0;
        V[k] = 0;
      } else {
        wall[k] = 0;
        V[k] = Math.max(-V_LIMIT, Math.min(V_LIMIT, brush.V));
      }
    }
  }
}

/** Fill a scene from functions of position (nm): the potential, and where the walls are. */
export function fillScene(scene: Scene, V: ((x: number, y: number) => number) | null, wall: ((x: number, y: number) => boolean) | null): void {
  const { nx, ny, h } = scene;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * h;
      const y = (j + 0.5) * h;
      const k = j * nx + i;
      scene.wall[k] = wall?.(x, y) ? 1 : 0;
      scene.V[k] = scene.wall[k] || !V ? 0 : Math.max(-V_LIMIT, Math.min(V_LIMIT, V(x, y)));
    }
  }
}
