/**
 * A flat world with a charge that can be carried about by hand, and every field it makes: Ex, Ey in
 * the page and B out of it, on Yee's staggered grid. The current of the moving charge is laid down
 * so that charge is conserved exactly on the grid (after Esirkepov, 2001), which makes Gauss's law hold to
 * rounding error for ever once it holds at the start. Scaled units: cell 1, light speed 1, ε₀ = μ₀ = 1.
 */
import { edgeRate } from './fdtd';

export const STAGE_DT = 0.6;

export interface Stage {
  n: number;
  m: number;
  /** ex at (i + ½, j), ey at (i, j + ½), b at (i + ½, j + ½), in two parts for the absorbing edge. */
  ex: Float64Array;
  ey: Float64Array;
  bx: Float64Array;
  by: Float64Array;
  jx: Float64Array;
  jy: Float64Array;
  rho: Float64Array;
  x: number;
  y: number;
  q: number;
  t: number;
  /** Values half a step or a step ago, for rates of change. */
  oldE: { ex: Float64Array; ey: Float64Array };
  oldB: Float64Array;
}

const HALF = 5;
/** Smooth blob, quadratic spline stretched to be 9 cells wide, as weights on nodes that sum to 1. */
function blob(p: number, n: number): Float64Array {
  const w = new Float64Array(n);
  let s = 0;
  for (let i = Math.max(0, Math.ceil(p - HALF)); i <= Math.min(n - 1, Math.floor(p + HALF)); i++) {
    const u = Math.abs(i - p) / HALF;
    const v = (1 - u * u) ** 3;
    w[i] = v;
    s += v;
  }
  for (let i = 0; i < n; i++) w[i] /= s;
  return w;
}

/** The charge q starts on top of an equal and opposite one that stays put, so every field starts at nothing. */
export function makeStage(n: number, m: number, q: number): Stage {
  const f = () => new Float64Array(n * m);
  return { n, m, ex: f(), ey: f(), bx: f(), by: f(), jx: f(), jy: f(), rho: f(), x: n / 2, y: m / 2, q, t: 0, oldE: { ex: f(), ey: f() }, oldB: f() };
}

export function stepStage(s: Stage, tx: number, ty: number): void {
  const { n, m, ex, ey, bx, by, jx, jy, rho, q } = s;
  const dt = STAGE_DT;
  // The hand may ask for anything; the charge goes no faster than 0.6 of light speed, and stays off the edge.
  const far = Math.hypot(tx - s.x, ty - s.y);
  const go = Math.min(1, (0.6 * dt) / Math.max(far, 1e-12));
  const lo = 22;
  const nx = Math.max(lo, Math.min(n - lo, s.x + (tx - s.x) * go));
  const ny = Math.max(lo, Math.min(m - lo, s.y + (ty - s.y) * go));
  s.oldE.ex.set(ex);
  s.oldE.ey.set(ey);
  for (let k = 0; k < bx.length; k++) s.oldB[k] = bx[k] + by[k];
  // B from curl E.
  for (let j = 0; j < m; j++) {
    const ry = edgeRate(j + 0.5, m);
    const ay = Math.exp(-ry * dt);
    const cy = ry > 1e-9 ? (1 - ay) / ry : dt;
    for (let i = 0; i < n; i++) {
      const rx = edgeRate(i + 0.5, n);
      const ax = rx > 0 ? Math.exp(-rx * dt) : 1;
      const cx = rx > 1e-9 ? (1 - ax) / rx : dt;
      const k = j * n + i;
      const right = i + 1 < n ? ey[k + 1] : 0;
      const up = j + 1 < m ? ex[k + n] : 0;
      bx[k] = ax * bx[k] - cx * (right - ey[k]);
      by[k] = ay * by[k] + cy * (up - ex[k]);
    }
  }
  // Current of the charge going first along x, then along y.
  jx.fill(0);
  jy.fill(0);
  const x0 = blob(s.x, n);
  const x1 = blob(nx, n);
  const y0 = blob(s.y, m);
  const y1 = blob(ny, m);
  for (let j = 0; j < m; j++) {
    if (y0[j] === 0) continue;
    let run = 0;
    for (let i = 0; i < n; i++) {
      run -= (x1[i] - x0[i]) * q * y0[j];
      jx[j * n + i] = run / dt;
    }
  }
  for (let i = 0; i < n; i++) {
    if (x1[i] === 0) continue;
    let run = 0;
    for (let j = 0; j < m; j++) {
      run -= (y1[j] - y0[j]) * q * x1[i];
      jy[j * n + i] = run / dt;
    }
  }
  for (let j = 0; j < m; j++) {
    const ry = edgeRate(j, m);
    const ay = ry > 0 ? Math.exp(-ry * dt) : 1;
    const cy = ry > 1e-9 ? (1 - ay) / ry : dt;
    for (let i = 0; i < n; i++) {
      const rx = edgeRate(i, n);
      const ax = rx > 0 ? Math.exp(-rx * dt) : 1;
      const cx = rx > 1e-9 ? (1 - ax) / rx : dt;
      const k = j * n + i;
      const b = bx[k] + by[k];
      const below = j > 0 ? bx[k - n] + by[k - n] : 0;
      const left = i > 0 ? bx[k - 1] + by[k - 1] : 0;
      ex[k] = ay * ex[k] + cy * (b - below - jx[k]);
      ey[k] = ax * ey[k] - cx * (b - left + jy[k]);
    }
  }
  s.x = nx;
  s.y = ny;
  // Charge on the nodes: the moving one and its fixed partner.
  const fx = blob(n / 2, n);
  const fy = blob(m / 2, m);
  rho.fill(0);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (x1[i] * y1[j] !== 0 || fx[i] * fy[j] !== 0) rho[j * n + i] = q * (x1[i] * y1[j] - fx[i] * fy[j]);
  s.t += dt;
}

export interface Budget {
  /** Flux of E out of the box, and the charge inside. */
  gauss: [number, number];
  /** Flux of B out through the lid, and in through the floor. Nothing varies up and down in a flat world, so they are one number. */
  magnetic: [number, number];
  /** E summed round the box, and minus the rate of change of the B inside. */
  faraday: [number, number];
  /** B summed round the box's right-hand wall, and the current plus rate of change of E through it. */
  ampere: [number, number];
}
/** Both sides of all four laws for the box of nodes i0…i1, j0…j1, each worked out from the grid separately. */
export function budget(s: Stage, i0: number, i1: number, j0: number, j1: number): Budget {
  const { n, ex, ey, bx, by, jx, rho, oldE, oldB } = s;
  let flux = 0;
  let charge = 0;
  let round = 0;
  let change = 0;
  let through = 0;
  let up = 0;
  for (let j = j0; j <= j1; j++) flux += ex[j * n + i1] - ex[j * n + i0 - 1];
  for (let i = i0; i <= i1; i++) flux += ey[j1 * n + i] - ey[(j0 - 1) * n + i];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) charge += rho[j * n + i];
  // Faraday uses the E that drove the last step of B.
  for (let i = i0; i < i1; i++) round += oldE.ex[j0 * n + i] - oldE.ex[j1 * n + i];
  for (let j = j0; j < j1; j++) round += oldE.ey[j * n + i1] - oldE.ey[j * n + i0];
  for (let j = j0; j < j1; j++)
    for (let i = i0; i < i1; i++) {
      const k = j * n + i;
      up += bx[k] + by[k];
      change -= (bx[k] + by[k] - oldB[k]) / STAGE_DT;
    }
  for (let j = j0; j <= j1; j++) {
    const k = j * n + i1;
    through += jx[k] + (ex[k] - oldE.ex[k]) / STAGE_DT;
  }
  const b = (j: number) => bx[j * n + i1] + by[j * n + i1];
  return { gauss: [flux, charge], magnetic: [up, up], faraday: [round, change], ampere: [b(j1) - b(j0 - 1), through] };
}
