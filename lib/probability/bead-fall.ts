/**
 * The maths of the machine that opens the Probability module: a Galton board with 24 rows of
 * pins. A bead's way down is one independent left-or-right choice at every pin, kept as 24 bits.
 */

import { binomialPmf, choose, logGamma } from '@/lib/statistics/distributions';
import { cauchy, type Rng } from './random';

export const ROWS = 24;
/** Every way down through the pins */
export const ALL_PATHS = 2 ** ROWS;

/** How the machine treats a bead: its chance of going right at a pin, and the size of a sideways kick after the last one */
export interface Rule {
  p: number;
  /** Scale of the Cauchy kick, 0 for none. Half of all kicks are shorter than this. */
  kick: number;
}

export interface Fall {
  /** Bit r is 1 if the bead went right at row r */
  bits: number;
  rights: number;
  /** Channels it was thrown sideways, to the right if positive */
  jump: number;
}

export function dropBead(rng: Rng, { p, kick }: Rule): Fall {
  let bits = 0;
  let rights = 0;
  for (let r = 0; r < ROWS; r++) {
    if (rng() < p) { bits |= 1 << r; rights++; }
  }
  return { bits, rights, jump: kick ? Math.round(kick * cauchy(rng)) : 0 };
}

/** How many of the ways down lead to a channel */
export function pathsTo(channel: number): number {
  return Math.round(choose(ROWS, channel));
}

/**
 * The share of beads that belong in channel x, exactly. It also makes sense between the
 * channels, which is how the smooth line is drawn through the exact values.
 */
export function expectedShare({ p, kick }: Rule, x: number): number {
  if (!kick) {
    if (x <= -1 || x >= ROWS + 1) return 0;
    return Math.exp(logGamma(ROWS + 1) - logGamma(x + 1) - logGamma(ROWS - x + 1) + x * Math.log(p) + (ROWS - x) * Math.log(1 - p));
  }
  let share = 0;
  for (let k = 0; k <= ROWS; k++) {
    share += (binomialPmf(k, ROWS, p) * (Math.atan((x - k + 0.5) / kick) - Math.atan((x - k - 0.5) / kick))) / Math.PI;
  }
  return share;
}

/**
 * Beads heaped in a glass channel, lowest first: x, y, z of each centre, with the channel's floor
 * at y = 0 and its middle at x = z = 0. Each bead comes straight down onto the others, at the
 * lowest of a few places, so no two overlap.
 */
export function heapUp(rng: Rng, radius: number, width: number, depth: number, count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const [w, d, cell] = [width / 2 - radius, depth / 2 - radius, 2 * radius];
  const [nx, nz] = [Math.ceil(width / cell), Math.ceil(depth / cell)];
  const cells: number[][] = Array.from({ length: nx * nz }, () => []);
  for (let i = 0; i < count; i++) {
    let best = [0, Infinity, 0];
    for (let tries = 0; tries < 14; tries++) {
      const [x, z] = [(2 * rng() - 1) * w, (2 * rng() - 1) * d];
      const [cx, cz] = [Math.floor((x + width / 2) / cell), Math.floor((z + depth / 2) / cell)];
      let y = radius;
      for (let a = Math.max(0, cx - 1); a <= Math.min(nx - 1, cx + 1); a++) {
        for (let b = Math.max(0, cz - 1); b <= Math.min(nz - 1, cz + 1); b++) {
          for (const j of cells[a * nz + b]) {
            const gap = cell * cell - (out[j] - x) ** 2 - (out[j + 2] - z) ** 2;
            if (gap > 0) y = Math.max(y, out[j + 1] + Math.sqrt(gap));
          }
        }
      }
      if (y < best[1]) best = [x, y, z];
    }
    out.set(best, i * 3);
    const own = cells[Math.floor((best[0] + width / 2) / cell) * nz + Math.floor((best[2] + depth / 2) / cell)];
    own.push(i * 3);
    // Only the top few beads of a cell can ever be touched again
    if (own.length > 8) own.splice(own.reduce((low, j, at) => (out[j + 1] < out[own[low] + 1] ? at : low), 0), 1);
  }
  return out;
}
