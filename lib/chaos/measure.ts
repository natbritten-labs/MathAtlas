/** What stays predictable: long-run averages, densities, and true orbits that shadow computed ones. */

// ---------------------------------------------------------------------------
// A rule drawn by hand
// ---------------------------------------------------------------------------

/** Straight pieces through heights[0..n] at x = 0, 1/n, …, 1. Every height lies between 0 and 1. */
export function drawn(heights: readonly number[], x: number): number {
  const n = heights.length - 1;
  const i = Math.min(n - 1, Math.max(0, Math.floor(x * n)));
  const t = x * n - i;
  return heights[i] + (heights[i + 1] - heights[i]) * t;
}
/** Average log of the slope, weighted by how often each piece is used. */
export function drawnExponent(heights: readonly number[], density: ArrayLike<number>): number {
  const n = heights.length - 1;
  const m = density.length;
  let sum = 0;
  let all = 0;
  for (let j = 0; j < m; j++) {
    const i = Math.min(n - 1, Math.floor(((j + 0.5) / m) * n));
    sum += density[j] * Math.log(Math.max(1e-9, Math.abs(heights[i + 1] - heights[i]) * n));
    all += density[j];
  }
  return all ? sum / all : 0;
}
/**
 * Ulam's method: cut the line into cells, ask what share of each goes to each other cell, and find the
 * shares that no longer change. Averaged over many turns, so that cycles do not make it flicker.
 */
export function ulam(heights: readonly number[], cells = 200, turns = 600): Float64Array {
  const go: { to: number; share: number }[][] = [];
  for (let j = 0; j < cells; j++) {
    // Straight pieces send an interval to an interval; split at the corner if a corner lies inside.
    const n = heights.length - 1;
    const cuts = [j / cells];
    for (let c = 1; c < n; c++) if (c / n > j / cells + 1e-12 && c / n < (j + 1) / cells - 1e-12) cuts.push(c / n);
    cuts.push((j + 1) / cells);
    const row: { to: number; share: number }[] = [];
    for (let k = 1; k < cuts.length; k++) {
      const weight = (cuts[k] - cuts[k - 1]) * cells;
      const piece = Math.min(n - 1, Math.floor(((cuts[k] + cuts[k - 1]) / 2) * n));
      const f = (x: number) => heights[piece] + (heights[piece + 1] - heights[piece]) * (x * n - piece);
      const lo = Math.min(f(cuts[k - 1]), f(cuts[k])) * cells;
      const hi = Math.max(f(cuts[k - 1]), f(cuts[k])) * cells;
      if (hi - lo < 1e-9) {
        row.push({ to: Math.min(cells - 1, Math.floor(lo)), share: weight });
        continue;
      }
      for (let i = Math.floor(lo); i < hi && i < cells; i++) row.push({ to: i, share: (weight * (Math.min(hi, i + 1) - Math.max(lo, i))) / (hi - lo) });
    }
    go.push(row);
  }
  let now = new Float64Array(cells).fill(1 / cells);
  const mean = new Float64Array(cells);
  for (let t = 0; t < turns; t++) {
    const next = new Float64Array(cells);
    for (let j = 0; j < cells; j++) if (now[j] > 0) for (const { to, share } of go[j]) next[to] += now[j] * share;
    now = next;
    if (t >= turns / 2) for (let j = 0; j < cells; j++) mean[j] += now[j];
  }
  const all = mean.reduce((a, b) => a + b, 0);
  // As a density: its average height is 1.
  return mean.map((v) => (v / all) * cells);
}
/** How often an orbit visits each cell. A speck of dust is added so that rounding cannot trap it. */
export function visits(heights: readonly number[], count: number, cells: number, coin: () => number, start = 0.3141): Float64Array {
  const out = new Float64Array(cells);
  let x = start;
  for (let i = -500; i < count; i++) {
    x = drawn(heights, x) + (coin() - 0.5) * 1e-9;
    x = Math.min(1, Math.max(0, x));
    if (i >= 0) out[Math.min(cells - 1, Math.floor(x * cells))]++;
  }
  return out.map((v) => (v * cells) / count);
}

// ---------------------------------------------------------------------------
// Shadowing for the cat map, where the true orbit can be written down
// ---------------------------------------------------------------------------

/** (x, y) → (2x + y, x + y). Stretches by GROW along one direction and squeezes by the same factor along the other. */
export const GROW = (3 + Math.sqrt(5)) / 2;
const U = [GROW - 1, 1].map((v) => v / Math.hypot(GROW - 1, 1));
const S = [1 / GROW - 1, 1].map((v) => v / Math.hypot(1 / GROW - 1, 1));
/** No noisy orbit is ever farther than this many error sizes from its shadow: the two sums 1/(λ−1) and λ/(λ−1), for unit directions at right angles. */
export const SHADOW_BOUND = Math.hypot(1 / (GROW - 1), GROW / (GROW - 1));

export interface Shadow {
  /** The orbit made with an error at every step. */
  noisy: [number, number][];
  /** A true orbit that stays beside it. */
  shadow: [number, number][];
  /** The true orbit with the same start. */
  same: [number, number][];
  /** Distances of the last two from the noisy orbit. */
  near: number[];
  far: number[];
  /** Largest error by which `shadow` misses the exact rule. */
  slip: number;
}
const wrap = (v: number) => v - Math.floor(v);
const short = (v: number) => v - Math.round(v);
export function shadowRun(start: readonly [number, number], error: number, steps: number, coin: () => number): Shadow {
  const noisy: [number, number][] = [[start[0], start[1]]];
  // Each error in the two natural directions.
  const [eu, es] = [new Float64Array(steps + 1), new Float64Array(steps + 1)];
  const spin = 2 * Math.PI;
  for (let k = 0; k < steps; k++) {
    const [x, y] = noisy[k];
    const a = spin * coin();
    const e = [error * Math.cos(a), error * Math.sin(a)];
    noisy.push([wrap(2 * x + y + e[0]), wrap(x + y + e[1])]);
    eu[k + 1] = e[0] * U[0] + e[1] * U[1];
    es[k + 1] = e[0] * S[0] + e[1] * S[1];
  }
  // Correction c with c[k+1] = A c[k] − e[k+1]: solved from the far end along U, from the start along S.
  const cu = new Float64Array(steps + 1);
  const cs = new Float64Array(steps + 1);
  for (let k = steps - 1; k >= 0; k--) cu[k] = (cu[k + 1] + eu[k + 1]) / GROW;
  for (let k = 0; k < steps; k++) cs[k + 1] = cs[k] / GROW - es[k + 1];
  const shadow = noisy.map(([x, y], k): [number, number] => [wrap(x + cu[k] * U[0] + cs[k] * S[0]), wrap(y + cu[k] * U[1] + cs[k] * S[1])]);
  const same: [number, number][] = [[start[0], start[1]]];
  for (let k = 0; k < steps; k++) same.push([wrap(2 * same[k][0] + same[k][1]), wrap(same[k][0] + same[k][1])]);
  const gap = (a: [number, number], b: [number, number]) => Math.hypot(short(a[0] - b[0]), short(a[1] - b[1]));
  let slip = 0;
  for (let k = 0; k < steps; k++) slip = Math.max(slip, gap(shadow[k + 1], [2 * shadow[k][0] + shadow[k][1], shadow[k][0] + shadow[k][1]]));
  return { noisy, shadow, same, near: noisy.map((p, k) => gap(p, shadow[k])), far: noisy.map((p, k) => gap(p, same[k])), slip };
}
