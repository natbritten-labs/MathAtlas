import { mulberry } from './random';

/**
 * Smooth worlds after Lenia (Chan 2019): cells hold any value from 0 to 1, neighbours are weighed by a smooth ring, and
 * instead of being switched a cell is pushed up or down a little by a smooth bump of that weighted sum. Written for this site.
 */
export interface SmoothRule {
  /** Radius of the ring, in cells. */
  radius: number;
  /** Where the bump has its peak, and its width. */
  middle: number;
  spread: number;
  /** Time step: the share of the push that is applied. */
  dt: number;
}
export const CREATURE_RULE: SmoothRule = { radius: 13, middle: 0.15, spread: 0.015, dt: 0.1 };

/** Weight of a neighbour at `r` radii, before the weights are scaled to sum to 1. */
export const ring = (r: number): number => (r <= 0 || r >= 1 ? 0 : Math.exp(4 - 1 / (r * (1 - r))));
/** The push, from −1 to 1, at weighted sum `u`. */
export const push = (u: number, middle: number, spread: number): number => 2 * Math.exp(-((u - middle) ** 2) / (2 * spread * spread)) - 1;

export interface Kernel {
  dx: Int16Array;
  dy: Int16Array;
  weight: Float32Array;
}
const kernels = new Map<number, Kernel>();
export function kernelOf(radius: number): Kernel {
  const known = kernels.get(radius);
  if (known) return known;
  const [dx, dy, w]: number[][] = [[], [], []];
  for (let y = -Math.ceil(radius); y <= radius; y++) {
    for (let x = -Math.ceil(radius); x <= radius; x++) {
      const v = ring(Math.hypot(x, y) / radius);
      if (v > 1e-6) {
        dx.push(x);
        dy.push(y);
        w.push(v);
      }
    }
  }
  const sum = w.reduce((a, b) => a + b, 0);
  const k = { dx: Int16Array.from(dx), dy: Int16Array.from(dy), weight: Float32Array.from(w, (v) => v / sum) };
  kernels.set(radius, k);
  return k;
}

export interface SmoothWorld {
  width: number;
  height: number;
  cells: Float32Array;
  sums: Float32Array;
}
export const newSmooth = (width: number, height: number): SmoothWorld => ({ width, height, cells: new Float32Array(width * height), sums: new Float32Array(width * height) });
/** One step on a grid whose edges are joined. Cells spread their weight outwards, so empty space costs nothing. */
export function stepSmooth(s: SmoothWorld, r: SmoothRule): void {
  const { width: w, height: h, cells, sums } = s;
  const { dx, dy, weight } = kernelOf(r.radius);
  sums.fill(0);
  const jumps = new Int32Array(dx.length);
  for (let k = 0; k < dx.length; k++) jumps[k] = dy[k] * w + dx[k];
  const m = Math.ceil(r.radius);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const at = y * w + x;
      const v = cells[at];
      if (v < 1e-4) continue;
      if (x >= m && y >= m && x < w - m && y < h - m) for (let k = 0; k < jumps.length; k++) sums[at + jumps[k]] += v * weight[k];
      else for (let k = 0; k < jumps.length; k++) sums[((y + dy[k] + h) % h) * w + ((x + dx[k] + w) % w)] += v * weight[k];
    }
  }
  const c = 1 / (2 * r.spread * r.spread);
  for (let i = 0; i < cells.length; i++) {
    const d = sums[i] - r.middle;
    const e = d * d * c;
    const v = cells[i] + r.dt * (e > 12 ? -1 : 2 * Math.exp(-e) - 1);
    cells[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
}
export interface Weigh {
  mass: number;
  /** Centre of mass on the joined grid. */
  x: number;
  y: number;
  /** How far the mass lies from the centre, on average. */
  size: number;
}
export function weigh(s: SmoothWorld): Weigh {
  const { width: w, height: h, cells } = s;
  let [mass, cx, sx, cy, sy] = [0, 0, 0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = cells[y * w + x];
    if (!v) continue;
    mass += v;
    cx += v * Math.cos((2 * Math.PI * x) / w);
    sx += v * Math.sin((2 * Math.PI * x) / w);
    cy += v * Math.cos((2 * Math.PI * y) / h);
    sy += v * Math.sin((2 * Math.PI * y) / h);
  }
  if (!mass) return { mass: 0, x: 0, y: 0, size: 0 };
  const x0 = (((Math.atan2(sx, cx) / (2 * Math.PI)) * w) + w) % w;
  const y0 = (((Math.atan2(sy, cy) / (2 * Math.PI)) * h) + h) % h;
  let far = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = cells[y * w + x];
    if (!v) continue;
    const a = Math.abs(x - x0);
    const b = Math.abs(y - y0);
    far += v * Math.hypot(Math.min(a, w - a), Math.min(b, h - b));
  }
  return { mass, x: x0, y: y0, size: far / mass };
}
/** A random blob: smooth noise in a disc, for looking for creatures. */
export function blob(size: number, seed: number): Float32Array {
  const random = mulberry(seed);
  const n = 5;
  const knots = Array.from({ length: (n + 1) ** 2 }, () => random());
  const [ax, ay] = [random() * 2 - 1, random() * 2 - 1];
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [u, v] = [(x / size) * n, (y / size) * n];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [f, g] = [u - i, v - j];
      const at = (a: number, b: number) => knots[b * (n + 1) + a];
      const noise = at(i, j) * (1 - f) * (1 - g) + at(i + 1, j) * f * (1 - g) + at(i, j + 1) * (1 - f) * g + at(i + 1, j + 1) * f * g;
      const [px, py] = [(2 * x) / size - 1, (2 * y) / size - 1];
      const r = Math.hypot(px, py);
      out[y * size + x] = r < 1 ? Math.max(0, Math.min(1, noise * 1.3 * (1 + 0.8 * (ax * px + ay * py)) * Math.min(1, 3 * (1 - r)))) : 0;
    }
  }
  return out;
}
export function stamp(s: SmoothWorld, patch: ArrayLike<number>, size: number, x: number, y: number): void {
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const at = ((Math.round(y - size / 2) + j + 2 * s.height) % s.height) * s.width + ((Math.round(x - size / 2) + i + 2 * s.width) % s.width);
    s.cells[at] = Math.max(s.cells[at], patch[j * size + i]);
  }
}
export type Fate = 'dies' | 'spreads' | 'stays' | 'swims';
/** Lets a patch live alone for a while and says what became of it. */
export function fateOf(patch: ArrayLike<number>, size: number, r: SmoothRule, steps = 300, grid = 96): { fate: Fate; speed: number; world: SmoothWorld } {
  const s = newSmooth(grid, grid);
  stamp(s, patch, size, grid / 2, grid / 2);
  let last: Weigh | null = null;
  let gone = 0;
  let measured = 0;
  for (let t = 1; t <= steps; t++) {
    stepSmooth(s, r);
    if (t % 20) continue;
    const now = weigh(s);
    if (now.mass < 1) return { fate: 'dies', speed: 0, world: s };
    if (now.size > r.radius * 1.6) return { fate: 'spreads', speed: 0, world: s };
    if (last && t > steps / 2) {
      const wrap = (d: number) => ((d + 1.5 * grid) % grid) - grid / 2;
      gone += Math.hypot(wrap(now.x - last.x), wrap(now.y - last.y));
      measured += 20;
    }
    last = now;
  }
  const speed = measured ? gone / measured : 0;
  return { fate: speed > 0.02 ? 'swims' : 'stays', speed, world: s };
}
/** Side of the patch the swimmer is kept in. */
export const CREATURE = 40;
let swimmer: Float32Array | null = null;
/** The swimmer that random blob 27 of size 35 grows into, cut out after 300 steps. It is the creature Bert Chan named Orbium. */
export function creature(): Float32Array {
  if (swimmer) return swimmer;
  swimmer = cutOut(fateOf(blob(35, 27), 35, CREATURE_RULE).world);
  return swimmer;
}
/** The patch round the centre of mass. */
export function cutOut(world: SmoothWorld, size = CREATURE): Float32Array {
  const c = weigh(world);
  const { width: w, height: h, cells } = world;
  return Float32Array.from({ length: size * size }, (_, k) => cells[((Math.round(c.y) - size / 2 + Math.floor(k / size) + 2 * h) % h) * w + ((Math.round(c.x) - size / 2 + (k % size) + 2 * w) % w)]);
}
/** The patch turned by quarter turns. */
export function quarterTurns(patch: Float32Array, turns: number, size = CREATURE): Float32Array {
  let p = patch;
  for (let t = 0; t < turns % 4; t++) {
    const q = p;
    p = Float32Array.from({ length: size * size }, (_, k) => q[(size - 1 - (k % size)) * size + Math.floor(k / size)]);
  }
  return p;
}
