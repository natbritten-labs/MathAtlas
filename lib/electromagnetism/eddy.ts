/**
 * Eddy currents in a thin metal plate sliding through the field of a magnet's pole. The current is
 * the curl of a stream function ψ, which obeys div(ρ grad ψ) = −v·grad B in the plate, with ψ = 0 on
 * its rim. Slots are cells of enormous resistivity.
 */
import { makeSheet, solve, type Sheet } from './laplace';

export interface Plate {
  nx: number;
  ny: number;
  /** Width of a cell, m, and thickness of the plate, m. */
  h: number;
  thickness: number;
  rho: number;
  metal: Uint8Array;
  sheet: Sheet;
}
export function makePlate(nx: number, ny: number, h: number, thickness: number, rho: number, metal: Uint8Array): Plate {
  const sheet = makeSheet(nx, ny);
  return { nx, ny, h, thickness, rho, metal, sheet };
}

/** Field of the pole at a point of the plate: a round pole of radius R with a soft edge. */
export const poleField = (B: number, R: number, dx: number, dy: number, edge = 0.12) => B / (1 + Math.exp((Math.hypot(dx, dy) - R) / (edge * R)));

export interface Eddies {
  /** Stream function in amperes: the current between two contours is the difference of their values. */
  psi: Float64Array;
  /** Force on the plate, N, and heat, W. */
  fx: number;
  fy: number;
  heat: number;
}

/** Currents, force and heat for a plate moving at (vx, vy) with the pole centred at grid position (px, py), in cells. */
export function eddies(p: Plate, B: number, R: number, px: number, py: number, vx: number, vy: number): Eddies {
  const { nx, ny, h, metal, sheet, thickness } = p;
  const n = nx * ny;
  const b = new Float64Array(n);
  for (let k = 0; k < n; k++) b[k] = poleField(B, R, ((k % nx) - px) * h, (Math.floor(k / nx) - py) * h);
  // Unit resistivity in the metal, a very large one elsewhere; the rim of the grid is held at zero.
  for (let k = 0; k < n; k++) {
    const i = k % nx;
    const j = Math.floor(k / nx);
    const rim = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
    sheet.held[k] = rim ? 1 : 0;
    if (rim) sheet.V[k] = 0;
    sheet.k[k] = metal[k] ? 1 : 1e4;
    sheet.source[k] = 0;
    if (rim || !metal[k]) continue;
    const gx = (b[k + 1] - b[k - 1]) / 2;
    const gy = (b[k + nx] - b[k - nx]) / 2;
    sheet.source[k] = ((vx * gx + vy * gy) * h * thickness) / p.rho;
  }
  solve(sheet, 1e-5, 1500);
  const psi = sheet.V;
  // Force = ∮ over current loops of a dipole layer: F = ∫ ψ grad B dA. Heat from the currents.
  let fx = 0;
  let fy = 0;
  let heat = 0;
  for (let j = 1; j < ny - 1; j++)
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (!metal[k]) continue;
      fx -= ((psi[k] * (b[k + 1] - b[k - 1])) / 2) * h;
      fy -= ((psi[k] * (b[k + nx] - b[k - nx])) / 2) * h;
      heat += psi[k] * sheet.source[k];
    }
  heat *= p.rho / thickness;
  return { psi, fx, fy, heat };
}
