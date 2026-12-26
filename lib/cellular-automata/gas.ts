import { mulberry } from './random';

/**
 * Gases made of bits. Every cell holds at most one particle per direction; a step moves all of them one cell along and
 * lets the ones that meet collide. Two grids: HPP on squares (Hardy, de Pazzis and Pomeau 1973) and FHP on triangles
 * (Frisch, Hasslacher and Pomeau 1986), here with a seventh bit for a particle at rest and every collision that keeps
 * the number of particles and the momentum.
 */
export type GasKind = 'square' | 'hexagon';
/** Directions of the hexagonal gas, going round from east; bit 6 is a particle at rest. */
const HEX: readonly (readonly [number, number])[] = Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)] as const);
const SQUARE: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Distance between rows of the hexagonal grid, for cells one apart. */
const ROW = Math.sqrt(3) / 2;

const bitsIn = (s: number) => {
  let n = 0;
  for (let v = s; v; v &= v - 1) n++;
  return n;
};
const COUNT = Uint8Array.from({ length: 256 }, (_, s) => bitsIn(s));
/** Twice the x momentum of a state of the hexagonal gas, and its y momentum over √3/2; both are whole numbers. */
export const HEX_X = Int8Array.from({ length: 256 }, (_, s) => [2, 1, -1, -2, -1, 1].reduce((m, v, k) => m + ((s >> k) & 1) * v, 0));
export const HEX_Y = Int8Array.from({ length: 256 }, (_, s) => [0, 1, 1, 0, -1, -1].reduce((m, v, k) => m + ((s >> k) & 1) * v, 0));

const WALL = 128;
/**
 * What each of the 128 states turns into. States with the same number of particles and the same momentum form a class,
 * and a collision moves to the next in the class, or the one before: two tables, used on alternate steps.
 */
function hexCollisions(): [Uint8Array, Uint8Array] {
  const forward = new Uint8Array(256);
  const back = new Uint8Array(256);
  const classes = new Map<string, number[]>();
  for (let s = 0; s < 128; s++) {
    const key = [COUNT[s], HEX_X[s], HEX_Y[s]].join();
    classes.set(key, [...(classes.get(key) ?? []), s]);
  }
  for (const list of classes.values()) {
    list.forEach((s, i) => {
      forward[s] = list[(i + 1) % list.length];
      back[s] = list[(i + list.length - 1) % list.length];
    });
  }
  // On a wall every particle turns round.
  for (let s = 0; s < 128; s++) {
    const turned = ((s & 7) << 3) | ((s >> 3) & 7) | (s & 64);
    forward[s | WALL] = back[s | WALL] = turned | WALL;
  }
  return [forward, back];
}
const [HEX_NEXT, HEX_BACK] = hexCollisions();
/** In the square gas only a head-on pair collides, and leaves at right angles. */
const SQUARE_NEXT = Uint8Array.from({ length: 256 }, (_, s) => (s & WALL ? ((s & 3) << 2) | ((s >> 2) & 3) | WALL : s === 5 ? 10 : s === 10 ? 5 : s));

export interface Gas {
  kind: GasKind;
  /** Even height for hexagons: each second row is shifted half a cell to the east. */
  width: number;
  height: number;
  cells: Uint8Array;
  spare: Uint8Array;
  step: number;
}
export const newGas = (kind: GasKind, width: number, height: number): Gas => ({ kind, width, height, cells: new Uint8Array(width * height), spare: new Uint8Array(width * height), step: 0 });

/** One step on a grid whose edges are joined: all particles move, then those that meet collide. */
export function stepGas(g: Gas): void {
  const { width: w, height: h, cells: c, spare: out } = g;
  if (g.kind === 'square') {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      const below = (y ? y - 1 : h - 1) * w;
      const above = (y < h - 1 ? y + 1 : 0) * w;
      for (let x = 0; x < w; x++) {
        const west = x ? x - 1 : w - 1;
        const east = x < w - 1 ? x + 1 : 0;
        out[row + x] = SQUARE_NEXT[(c[row + west] & 1) | (c[below + x] & 2) | (c[row + east] & 4) | (c[above + x] & 8) | (c[row + x] & WALL)];
      }
    }
  } else {
    const table = g.step & 1 ? HEX_NEXT : HEX_BACK;
    for (let y = 0; y < h; y++) {
      const row = y * w;
      const below = (y ? y - 1 : h - 1) * w;
      const above = (y < h - 1 ? y + 1 : 0) * w;
      // On odd rows the neighbours up and down lie at x and x + 1, on even rows at x − 1 and x.
      const odd = y & 1;
      for (let x = 0; x < w; x++) {
        const west = x ? x - 1 : w - 1;
        const east = x < w - 1 ? x + 1 : 0;
        const l = odd ? x : west;
        const r = odd ? east : x;
        out[row + x] = table[(c[row + west] & 1) | (c[below + l] & 2) | (c[below + r] & 4) | (c[row + east] & 8) | (c[above + r] & 16) | (c[above + l] & 32) | (c[row + x] & (64 | WALL))];
      }
    }
  }
  g.cells = out;
  g.spare = c;
  g.step++;
}
/** Undoes one step of the square gas exactly: collide again, then move every particle back. */
export function unstepSquare(g: Gas): void {
  const { width: w, height: h, cells: c, spare: out } = g;
  for (let i = 0; i < c.length; i++) c[i] = SQUARE_NEXT[c[i]];
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const below = (y ? y - 1 : h - 1) * w;
    const above = (y < h - 1 ? y + 1 : 0) * w;
    for (let x = 0; x < w; x++) out[row + x] = (c[row + (x < w - 1 ? x + 1 : 0)] & 1) | (c[above + x] & 2) | (c[row + (x ? x - 1 : w - 1)] & 4) | (c[below + x] & 8) | (c[row + x] & WALL);
  }
  g.cells = out;
  g.spare = c;
  g.step--;
}
export const particles = (g: Gas): number => g.cells.reduce((n, s) => n + COUNT[s & 127], 0);

/** How full a direction is, on average, in a gas that drifts slowly at (ux, uy) cells per step. */
const filling = (d: number, e: readonly [number, number] | null, ux: number, uy: number, moving: number) => Math.min(1, Math.max(0, e ? d * (1 + moving * (e[0] * ux + e[1] * uy)) : d));
/** Fills columns or a whole grid at random with a drifting gas. The drift may depend on the place, and so may the density, as a multiple of `d`. */
export function fillGas(g: Gas, d: number, drift: (x: number, y: number) => readonly [number, number, number?], random: () => number, columns?: readonly number[]): void {
  const dirs = g.kind === 'hexagon' ? HEX : SQUARE;
  // Mean momentum per particle must be u: Σ e (e·u) k d = (sum over directions) d u, with 7 or 4 bits in all.
  const k = g.kind === 'hexagon' ? 7 / 3 : 2;
  const xs = columns ?? Array.from({ length: g.width }, (_, x) => x);
  for (let y = 0; y < g.height; y++) {
    for (const x of xs) {
      const i = y * g.width + x;
      const wall = g.cells[i] & WALL;
      let s = 0;
      if (!wall) {
        const [ux, uy, dense = 1] = drift(x, y);
        dirs.forEach((e, b) => {
          if (random() < filling(d * dense, e, ux, uy, k)) s |= 1 << b;
        });
        if (g.kind === 'hexagon' && random() < d * dense) s |= 64;
      }
      g.cells[i] = s | wall;
    }
  }
}
/** Drift of the gas along x, averaged over each row. */
export function rowDrift(g: Gas): Float64Array {
  const out = new Float64Array(g.height);
  for (let y = 0; y < g.height; y++) {
    let [m, n] = [0, 0];
    for (let x = 0; x < g.width; x++) {
      const s = g.cells[y * g.width + x] & 127;
      n += COUNT[s];
      m += g.kind === 'hexagon' ? HEX_X[s] / 2 : (s & 1) - ((s >> 2) & 1);
    }
    out[y] = n ? m / n : 0;
  }
  return out;
}
/**
 * Measures the viscosity: start the gas in stripes that drift east and west like a sine wave, and time how fast they die
 * away. The amplitude falls as e^(−ν k² t), with k the wave number.
 */
export function shearDecay(kind: GasKind, d: number, width: number, height: number, u: number, every: number, samples: number, seed: number): { t: number; amplitude: number }[] {
  const g = newGas(kind, width, height);
  const k = (2 * Math.PI) / height;
  fillGas(g, d, (_, y) => [u * Math.sin(k * y), 0], mulberry(seed));
  const out: { t: number; amplitude: number }[] = [];
  for (let i = 0; i <= samples; i++) {
    let a = 0;
    rowDrift(g).forEach((v, y) => (a += v * Math.sin(k * y)));
    out.push({ t: g.step, amplitude: (2 * a) / height });
    for (let s = 0; s < every; s++) stepGas(g);
  }
  return out;
}
/** The viscosity from such a decay, by least squares on the logarithm of the amplitudes that stand out of the noise. */
export function viscosity(kind: GasKind, decay: readonly { t: number; amplitude: number }[], height: number): number | null {
  const good = [];
  for (const p of decay) {
    if (p.amplitude < decay[0].amplitude * 0.25) break;
    good.push(p);
  }
  if (good.length < 3) return null;
  const n = good.length;
  const mt = good.reduce((s, p) => s + p.t, 0) / n;
  const ml = good.reduce((s, p) => s + Math.log(p.amplitude), 0) / n;
  const slope = good.reduce((s, p) => s + (p.t - mt) * (Math.log(p.amplitude) - ml), 0) / good.reduce((s, p) => s + (p.t - mt) ** 2, 0);
  const k = (2 * Math.PI) / (height * (kind === 'hexagon' ? ROW : 1));
  return -slope / (k * k);
}

/**
 * The Reynolds number of a flow past something `size` cells across: drift × size over viscosity. In this gas the flow
 * carries itself along more weakly than a real one, by the factor g(d) (after Frisch and others 1987), so the drift counts for less.
 */
export const reynolds = (d: number, drift: number, size: number, nu: number): number => (((7 / 12) * (1 - 2 * d)) / (1 - d)) * drift * size / nu;

/* The wind tunnel. */

export interface Tunnel {
  gas: Gas;
  /** Filling of each direction, and drift far away from the obstacle. */
  d: number;
  speed: number;
  random: () => number;
  /** Averages over blocks of cells, kept as a running mean: density, and momentum along and across. */
  block: number;
  across: number;
  down: number;
  mass: Float32Array;
  mx: Float32Array;
  my: Float32Array;
}
export function newTunnel(width: number, height: number, block: number, { d = 0.28, speed = 0.25, seed = 1 } = {}): Tunnel {
  const gas = newGas('hexagon', width, height);
  const random = mulberry(seed);
  fillGas(gas, d, () => [speed, 0], random);
  const across = Math.floor(width / block);
  const down = Math.floor(height / block);
  const n = across * down;
  return { gas, d, speed, random, block, across, down, mass: new Float32Array(n), mx: new Float32Array(n), my: new Float32Array(n) };
}
/** Makes cells solid or free. Solid cells turn particles round. */
export function setWall(t: Tunnel, x: number, y: number, solid: boolean): void {
  const { width, height, cells } = t.gas;
  if (x < 6 || y < 0 || x >= width - 6 || y >= height) return;
  cells[y * width + x] = solid ? WALL : cells[y * width + x] & WALL ? 0 : cells[y * width + x];
}
export const isWall = (t: Tunnel, x: number, y: number): boolean => !!(t.gas.cells[y * t.gas.width + x] & WALL);
/** Steps, with fresh drifting gas in the first and last columns, and adds the state to the running averages. */
export function runTunnel(t: Tunnel, steps: number, memory = 0.9): void {
  const { gas, block, across, down } = t;
  const edge = [0, 1, gas.width - 2, gas.width - 1];
  for (let s = 0; s < steps; s++) {
    fillGas(t.gas, t.d, () => [t.speed, 0], t.random, edge);
    stepGas(gas);
  }
  const { cells, width } = gas;
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      let [n, x, y] = [0, 0, 0];
      for (let b = 0; b < block; b++) {
        const row = (j * block + b) * width + i * block;
        for (let a = 0; a < block; a++) {
          const s = cells[row + a];
          if (s & WALL) continue;
          n += COUNT[s];
          x += HEX_X[s];
          y += HEX_Y[s];
        }
      }
      const at = j * across + i;
      t.mass[at] = t.mass[at] * memory + n * (1 - memory);
      t.mx[at] = t.mx[at] * memory + (x / 2) * (1 - memory);
      t.my[at] = t.my[at] * memory + y * ROW * (1 - memory);
    }
  }
}
/** Drift in a block: along and across the tunnel, in cells per step. */
export const driftAt = (t: Tunnel, i: number, j: number): [number, number] => {
  const at = j * t.across + i;
  return t.mass[at] > 0.5 ? [t.mx[at] / t.mass[at], t.my[at] / t.mass[at]] : [0, 0];
};
/** How fast the gas turns in a block, from the drift of its neighbours; positive is anticlockwise when y points up. */
export function spin(t: Tunnel, i: number, j: number): number {
  const l = driftAt(t, Math.max(0, i - 1), j);
  const r = driftAt(t, Math.min(t.across - 1, i + 1), j);
  const a = driftAt(t, i, Math.max(0, j - 1));
  const b = driftAt(t, i, Math.min(t.down - 1, j + 1));
  return (r[1] - l[1]) / (2 * t.block) - (b[0] - a[0]) / (2 * t.block * ROW);
}
