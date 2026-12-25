/**
 * Lightning as a growing conductor: the dielectric breakdown model of Niemeyer, Pietronero and
 * Wiesmann (Physical Review Letters 52, 1033, 1984). At every step the potential is solved again,
 * and one cell beside the channel joins it with a chance proportional to (field)^η.
 */
import { makeSheet, solve, type Sheet } from './laplace';

export interface Bolt {
  sheet: Sheet;
  eta: number;
  /** Cells of the channel in the order they joined, each with the cell it grew from. */
  path: { cell: number; from: number }[];
  /** Cells of grounded things: the soil, buildings, rods. */
  ground: Uint8Array;
  struck: number | null;
  random: () => number;
}

export const CLOUD = 1;

/** `heights[i]` is how many cells of column i, from the bottom, are grounded. */
export function startBolt(nx: number, ny: number, heights: readonly number[], at: number, eta: number, random: () => number): Bolt {
  const sheet = makeSheet(nx, ny);
  const ground = new Uint8Array(nx * ny);
  for (let i = 0; i < nx; i++) {
    const h = Math.max(1, Math.min(ny - 8, Math.round(heights[i] ?? 1)));
    for (let j = ny - h; j < ny; j++) {
      ground[j * nx + i] = 1;
      sheet.held[j * nx + i] = 1;
    }
    sheet.held[i] = 1;
    sheet.V[i] = CLOUD;
    for (let j = 1; j < ny - h; j++) sheet.V[j * nx + i] = CLOUD * (1 - j / (ny - h));
  }
  const seed = nx + Math.max(1, Math.min(nx - 2, Math.round(at)));
  sheet.held[seed] = 1;
  sheet.V[seed] = CLOUD;
  solve(sheet, 1e-4);
  return { sheet, eta, path: [{ cell: seed, from: seed - nx }], ground, struck: null, random };
}

/** Grow by up to `n` cells; stops when the channel touches something grounded. */
export function grow(b: Bolt, n: number): void {
  const { nx, V, held } = b.sheet;
  const total = V.length;
  for (let s = 0; s < n && b.struck === null; s++) {
    const options: { cell: number; from: number; w: number }[] = [];
    const taken = new Set<number>();
    let sum = 0;
    for (const { cell } of b.path) {
      const i = cell % nx;
      for (const [d, reach] of [[-1, 1], [1, 1], [-nx, 1], [nx, 1], [nx - 1, Math.SQRT2], [nx + 1, Math.SQRT2], [-nx - 1, Math.SQRT2], [-nx + 1, Math.SQRT2]] as const) {
        const c = cell + d;
        if (c < nx || c >= total || Math.abs((c % nx) - i) > 1 || taken.has(c)) continue;
        if (held[c] && !b.ground[c]) continue;
        const w = Math.max(0, (CLOUD - V[c]) / reach) ** b.eta;
        if (!(w > 0)) continue;
        taken.add(c);
        options.push({ cell: c, from: cell, w });
        sum += w;
      }
    }
    if (!options.length || !(sum > 0)) return;
    let pick = b.random() * sum;
    let chosen = options[options.length - 1];
    for (const o of options) {
      pick -= o.w;
      if (pick <= 0) {
        chosen = o;
        break;
      }
    }
    b.path.push({ cell: chosen.cell, from: chosen.from });
    if (b.ground[chosen.cell]) {
      b.struck = chosen.cell;
      return;
    }
    held[chosen.cell] = 1;
    V[chosen.cell] = CLOUD;
    solve(b.sheet, 2e-3, 60);
  }
}

/** The cells from the strike back to the cloud. */
export function mainChannel(b: Bolt): number[] {
  if (b.struck === null) return [];
  const from = new Map(b.path.map((p) => [p.cell, p.from]));
  const out = [b.struck];
  for (let c = b.struck; from.has(c) && out.length < b.path.length + 2; ) {
    c = from.get(c) as number;
    out.push(c);
  }
  return out;
}
