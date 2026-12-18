/**
 * An electron wave passing two slits with a hidden solenoid between them, on a square lattice.
 *
 * The Hamiltonian is nearest-neighbour hopping, −Σ (e^{iθ} ψ*_x ψ_y + c.c.), with the magnetic flux
 * entering only through the link phases θ (Peierls). The evolution multiplies exact 2 × 2 rotations,
 * one per link, in a symmetric order, so the probability is conserved to rounding and a gauge
 * transformation changes no density at all. Walls are sites with every link removed.
 */

export type StringDirection = 'up' | 'down';

export interface AbConfig {
  nx: number;
  ny: number;
  /** Wall column, the half-width of the block between the slits, and the slit height, in sites. */
  wall: number;
  block: number;
  slit: number;
  /** Flux in units of the flux quantum h/e. */
  flux: number;
  /** Which way the line of twisted links runs from the solenoid: two gauges for one field. */
  string: StringDirection;
  wavenumber: number;
}

export const AB_DEFAULT: AbConfig = { nx: 190, ny: 112, wall: 62, block: 7, slit: 5, flux: 0, string: 'up', wavenumber: 0.95 };

export interface AbSim {
  config: AbConfig;
  re: Float64Array;
  im: Float64Array;
  open: Uint8Array;
  damp: Float64Array;
  /** Phase of the horizontal link leaving each site (only links crossing the string are non-zero). */
  cosX: Float64Array;
  sinX: Float64Array;
  /** Probability accumulated at the screen, by height. */
  screen: Float64Array;
  time: number;
}

export const AB_STEP = 0.35;

/** Is this site solid wall? */
export function isWall(c: AbConfig, x: number, y: number): boolean {
  if (x < c.wall || x > c.wall + 2) return false;
  const d = Math.abs(y - (c.ny - 1) / 2);
  return d < c.block || d >= c.block + c.slit;
}

export function screenColumn(c: AbConfig): number {
  return c.nx - 26;
}

export function makeAbSim(config: AbConfig): AbSim {
  const { nx, ny, wall, flux, wavenumber } = config;
  const n = nx * ny;
  const sim: AbSim = {
    config,
    re: new Float64Array(n),
    im: new Float64Array(n),
    open: new Uint8Array(n),
    damp: new Float64Array(n).fill(1),
    cosX: new Float64Array(n).fill(1),
    sinX: new Float64Array(n),
    screen: new Float64Array(ny),
    time: 0,
  };
  const mid = (ny - 1) / 2;
  const x0 = 34;
  let total = 0;
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = y * nx + x;
      sim.open[i] = isWall(config, x, y) ? 0 : 1;
      const edge = Math.min(x, nx - 1 - x, y, ny - 1 - y);
      if (edge < 14) sim.damp[i] = Math.exp(-0.05 * (1 - edge / 14) ** 2);
      // The solenoid sits inside the solid block between the slits, at (wall + 1.5, mid).
      const above = y > mid;
      if (x === wall + 1 && (config.string === 'up' ? above : !above)) {
        const phase = 2 * Math.PI * flux * (config.string === 'up' ? 1 : -1);
        sim.cosX[i] = Math.cos(phase);
        sim.sinX[i] = Math.sin(phase);
      }
      // The packet starts wholly on the near side of the wall.
      const a = x >= wall ? 0 : Math.exp(-((x - x0) ** 2) / (2 * 9 ** 2) - (y - mid) ** 2 / (2 * 17 ** 2));
      sim.re[i] = a * Math.cos(wavenumber * x);
      sim.im[i] = a * Math.sin(wavenumber * x);
      total += a * a;
    }
  }
  const f = 1 / Math.sqrt(total);
  for (let i = 0; i < n; i++) {
    sim.re[i] *= f;
    sim.im[i] *= f;
  }
  return sim;
}

/** Rotate the pair of sites (i, j) by exp(i·dt·(e^{iθ}|i⟩⟨j| + h.c.)). */
function turnPairs(sim: AbSim, horizontal: boolean, parity: number, c: number, s: number) {
  const { nx, ny } = sim.config;
  const { re, im, open, cosX, sinX } = sim;
  const step = horizontal ? 1 : nx;
  const xEnd = horizontal ? nx - 1 : nx;
  const yEnd = horizontal ? ny : ny - 1;
  for (let y = horizontal ? 0 : parity; y < yEnd; y += horizontal ? 1 : 2) {
    for (let x = horizontal ? parity : 0; x < xEnd; x += horizontal ? 2 : 1) {
      const i = y * nx + x;
      const j = i + step;
      if (!open[i] || !open[j]) continue;
      const ar = re[i];
      const ai = im[i];
      let br = re[j];
      let bi = im[j];
      const cp = horizontal ? cosX[i] : 1;
      const sp = horizontal ? sinX[i] : 0;
      if (sp !== 0 || cp !== 1) {
        const t = cp * br - sp * bi;
        bi = sp * br + cp * bi;
        br = t;
      }
      re[i] = c * ar - s * bi;
      im[i] = c * ai + s * br;
      const nr = c * br - s * ai;
      const ni = c * bi + s * ar;
      re[j] = cp * nr + sp * ni;
      im[j] = cp * ni - sp * nr;
    }
  }
}

/** One time step; `absorb` switches on the absorbing border and the screen. */
export function stepAb(sim: AbSim, absorb = true): void {
  const half = AB_STEP / 2;
  const ch = Math.cos(half);
  const sh = Math.sin(half);
  const order: [boolean, number][] = [[true, 0], [true, 1], [false, 0]];
  for (const [h, p] of order) turnPairs(sim, h, p, ch, sh);
  turnPairs(sim, false, 1, Math.cos(AB_STEP), Math.sin(AB_STEP));
  for (const [h, p] of order.slice().reverse()) turnPairs(sim, h, p, ch, sh);
  sim.time += AB_STEP;
  if (!absorb) return;
  const { re, im, damp, screen } = sim;
  const { nx, ny } = sim.config;
  for (let i = 0; i < re.length; i++) {
    re[i] *= damp[i];
    im[i] *= damp[i];
  }
  const col = screenColumn(sim.config);
  for (let y = 0; y < ny; y++) {
    const i = y * nx + col;
    screen[y] += re[i] * re[i] + im[i] * im[i];
  }
}

export function totalProbability(sim: AbSim): number {
  let p = 0;
  for (let i = 0; i < sim.re.length; i++) p += sim.re[i] ** 2 + sim.im[i] ** 2;
  return p;
}

/** Time steps for the packet to cross the box and land on the screen. */
export function abSteps(c: AbConfig): number {
  return Math.ceil((1.25 * c.nx) / (2 * Math.sin(c.wavenumber)) / AB_STEP);
}

/** The height of the centre of the pattern's main band, from its first Fourier mode at the fringe spacing. */
export function fringeSpacing(c: AbConfig): number {
  const slitDistance = 2 * c.block + c.slit;
  return ((2 * Math.PI) / c.wavenumber) * ((screenColumn(c) - c.wall - 2) / slitDistance);
}
