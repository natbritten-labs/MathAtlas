/**
 * An invented lake with a fixed number of flamingos on it, and ways to
 * estimate that number from a few squares.
 *
 * The lake is cut into 1,000 equal squares. A simple random sample of them,
 * drawn without replacement, gives the estimate N x̄, whose standard error is
 * N √(s²/n · (1 − n/N)). Birds crowd into the shallows, so the squares differ
 * a great deal, and how often the 95% ranges catch the truth is measured in
 * the tests, not assumed.
 */

import { tQuantile } from './distributions';
import { summarise } from './intervals';
import { mulberry32, sampleWithoutReplacement, type Rng } from './random';

export const COLUMNS = 40;
export const ROWS = 25;
export const SQUARES = COLUMNS * ROWS;
/** The side of a square, in metres */
export const SIDE = 10;
export const LAKE_WIDTH = COLUMNS * SIDE;
export const LAKE_DEPTH = ROWS * SIDE;

/** How many squares a sample can have. Each is twice the one before. */
export const SAMPLE_SIZES = [20, 40, 80, 160] as const;

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- the lake

/** Smooth noise from −1 to 1, the same on every visit */
function makeNoise(seed: number) {
  const rng = mulberry32(seed);
  const size = 64;
  const grid = Float32Array.from({ length: size * size }, () => rng() * 2 - 1);
  const at = (i: number, j: number) => grid[(j & (size - 1)) * size + (i & (size - 1))];
  const once = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    let [u, v] = [x - i, y - j];
    [u, v] = [u * u * u * (u * (6 * u - 15) + 10), v * v * v * (v * (6 * v - 15) + 10)];
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return top + (low - top) * v;
  };
  return (x: number, y: number, octaves: number) => {
    let [sum, scale, total] = [0, 1, 0];
    for (let k = 0; k < octaves; k++) {
      sum += scale * once(x, y);
      total += scale;
      scale *= 0.5;
      // Each finer layer is turned, so that the grid of the noise never shows
      [x, y] = [1.62 * x + 1.18 * y + 7.3, -1.18 * x + 1.62 * y + 3.1];
    }
    return (sum / total) * 1.7;
  };
}

const noise = makeNoise(41);

/** Sandbars and salt spits: a line of points, each with half the bar's width there, in metres. Less than 0 is a shoal that stays under water. */
const BARS: [number, number, number][][] = [
  // the long spit along the near side
  [[-250, 134, 34], [-196, 108, 20], [-152, 100, 9], [-112, 108, 5], [-72, 120, 3], [-30, 126, 1]],
  [[-250, -34, 32], [-212, -26, 18], [-182, -6, 8], [-162, 26, 3], [-150, 52, 1]],
  [[250, 20, 38], [212, 26, 20], [184, 10, 9], [166, -24, 4], [164, -58, 3], [172, -88, 1]],
  [[250, 122, 42], [200, 116, 18], [160, 104, 7], [124, 104, 3], [90, 116, 1]],
  // the shoal that rings the pool
  [[-120, 88, -9], [-152, 40, -10], [-154, -14, -9], [-128, -58, -8], [-80, -88, -7], [-20, -102, -8], [44, -100, -7], [100, -82, -8], [136, -46, -9], [148, 6, -10], [138, 58, -9], [104, 88, -9]],
];

/** 1 in the clear deep pool, 0 outside it */
const pool = (x: number, z: number) => ease(1.10, 0.90, Math.hypot(x / 124, (z - 2) / 84) + 0.20 * noise(x / 52, z / 52 + 60, 2));

const near = (x: number, z: number) => {
  let least = 1e9;
  for (const bar of BARS) {
    for (let k = 1; k < bar.length; k++) {
      const [ax, az, aw] = bar[k - 1];
      const [bx, bz, bw] = bar[k];
      const [dx, dz] = [bx - ax, bz - az];
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      least = Math.min(least, Math.hypot(x - ax - dx * t, z - az - dz * t) - aw - (bw - aw) * t);
    }
  }
  return least;
};

/** How deep the water is: 0 at the waterline, about 1 in the middle of the pool, and less than 0 on dry salt. x runs across, z towards the viewer. */
export function depthAt(x: number, z: number): number {
  const [wx, wz] = [x + 17 * noise(x / 74, z / 74, 3), z + 15 * noise(x / 74 + 20, z / 74 + 9, 3)];
  const banks = near(wx, wz) / 58;
  // The lake shoals towards the near side and the two ends, and is deepest in the pool and at the far side
  const bowl = 1.02 - ease(0.80, 1.4, Math.abs(wx) / 200) * 0.6 - ease(0.85, 1.5, wz / 125) * 0.7;
  const d = Math.min(banks, bowl) + 0.30 * pool(x, z) + 0.5 * ease(-108, -160, wz);
  return d + 0.06 * noise(x / 30, z / 30, 3);
}

/** How thickly the birds stand, from 0 to 1. They follow the shallows in strands, gather in rafts, and mostly keep out of the pool. */
function crowding(x: number, z: number): number {
  const d = depthAt(x, z);
  if (d < 0.015) return 0;
  const inside = ease(200, 186, Math.abs(x)) * ease(125, 113, Math.abs(z));
  if (inside <= 0) return 0;
  const strand = 0.5 + 0.5 * Math.sin(d * 36 + 2.2 * noise(x / 46, z / 46, 2));
  const shallows = ease(0.02, 0.09, d) * ease(0.86, 0.42, d);
  const patch = ease(-0.95, 0.0, noise(x / 60 + 5, z / 60 + 31, 3));
  const along = shallows * patch * (0.10 + 0.90 * ease(0.26, 0.80, strand));
  // Rafts further out, drawn into threads by the wind
  const thread = 1 - Math.abs(noise(x / 52 + 11, z / 30 + 2, 3));
  const raft = ease(0.30, 0.55, d) * ease(0.66, 0.95, thread) * ease(-0.45, 0.25, noise(x / 78 + 50, z / 66 + 8, 2));
  const deep = pool(x, z);
  return inside * (clamp(along + 0.7 * raft + 0.012) * (1 - deep) + 0.004 * deep);
}

export interface Lake {
  /** x and z of every bird, two numbers each */
  places: Float32Array;
  /** The square each bird stands in */
  home: Uint16Array;
  /** Birds in each square, row by row from the far side */
  counts: Uint16Array;
  /** How many birds there are: the exact count */
  truth: number;
}

/** The square at a place, or −1 outside the lake */
export function squareAt(x: number, z: number): number {
  const i = Math.floor((x + LAKE_WIDTH / 2) / SIDE);
  const j = Math.floor((z + LAKE_DEPTH / 2) / SIDE);
  return i < 0 || j < 0 || i >= COLUMNS || j >= ROWS ? -1 : j * COLUMNS + i;
}

/** The middle of a square */
export const middleOf = (square: number): [number, number] => [
  ((square % COLUMNS) + 0.5) * SIDE - LAKE_WIDTH / 2, (Math.floor(square / COLUMNS) + 0.5) * SIDE - LAKE_DEPTH / 2,
];

/** Put the birds down: many places are tried, and one is kept if birds like it there and no other stands too close */
export function makeLake(): Lake {
  const rng = mulberry32(2027);
  const cell = 0.56;          // no two in one cell or, nearly, within this distance
  const wide = Math.ceil(LAKE_WIDTH / cell) + 2;
  const taken = new Int32Array(wide * (Math.ceil(LAKE_DEPTH / cell) + 2)).fill(-1);
  const places: number[] = [];
  const home: number[] = [];
  const counts = new Uint16Array(SQUARES);
  const step = 2.5;           // the crowding is worked out on a grid, which is much quicker
  const across = Math.ceil(LAKE_WIDTH / step);
  const down = Math.ceil(LAKE_DEPTH / step);
  const crowd = new Float32Array(across * down);
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) crowd[j * across + i] = crowding((i + 0.5) * step - LAKE_WIDTH / 2, (j + 0.5) * step - LAKE_DEPTH / 2);
  for (let tries = 0; tries < 420_000; tries++) {
    const [u, v, w] = [rng() * LAKE_WIDTH, rng() * LAKE_DEPTH, rng()];
    if (w > crowd[Math.floor(v / step) * across + Math.floor(u / step)]) continue;
    const at = Math.floor(v / cell + 1) * wide + Math.floor(u / cell + 1);
    const [x, z] = [u - LAKE_WIDTH / 2, v - LAKE_DEPTH / 2];
    let free = taken[at] < 0;
    for (const next of [-1, 1, -wide, wide]) {
      const other = taken[at + next] ?? -1;
      if (other >= 0 && Math.hypot(places[2 * other] - x, places[2 * other + 1] - z) < cell) free = false;
    }
    if (!free) continue;
    taken[at] = home.length;
    places.push(x, z);
    const square = squareAt(x, z);
    home.push(square);
    counts[square]++;
  }
  return { places: Float32Array.from(places), home: Uint16Array.from(home), counts, truth: home.length };
}

// ---- estimating

export interface Estimate {
  /** The squares that were counted */
  squares: number[];
  /** Birds per square in the sample */
  mean: number;
  /** The mean times the number of squares */
  total: number;
  /** The standard error of the total, worked out from the sample alone */
  se: number;
  /** The 95% range for the total, by Student's t */
  lo: number;
  hi: number;
}

const EVERY = Array.from({ length: SQUARES }, (_, k) => k);

/** n squares chosen by chance, each set of n as likely as any other */
export const chooseSquares = (rng: Rng, n: number) => sampleWithoutReplacement(rng, EVERY, n);

const tables = new Map<number, number>();
const tFor = (n: number) => {
  let t = tables.get(n);
  if (t === undefined) { t = tQuantile(0.975, n - 1); tables.set(n, t); }
  return t;
};

/** What the counts in some squares say about the whole lake */
export function estimate(counts: ArrayLike<number>, squares: number[]): Estimate {
  const n = squares.length;
  const { mean, sd } = summarise(squares.map((k) => counts[k]));
  const total = SQUARES * mean;
  const se = SQUARES * (sd / Math.sqrt(n)) * Math.sqrt(1 - n / SQUARES);
  const margin = n > 1 ? tFor(n) * se : NaN;
  return { squares, mean, total, se, lo: total - margin, hi: total + margin };
}

/** The spread the estimates really have, which takes every square to know */
export function trueSpread(counts: ArrayLike<number>, n: number): number {
  const { sd } = summarise(counts);
  return SQUARES * (sd / Math.sqrt(n)) * Math.sqrt(1 - n / SQUARES);
}
