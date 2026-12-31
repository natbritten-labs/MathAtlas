/**
 * A rose window with one pane for every Gaussian integer a + bi up to a certain size. The stone
 * tracery is built from circles and lines that touch each other, and every pane keeps the place its
 * number has in the plane, give or take a little, so that it fits its opening as cut glass does.
 */
import { divG, factorG, mulG, normG, type G } from './gaussian';
import { isGaussianPrimeAt, oddSieve } from './landscape';

/** The window holds the numbers a + bi with a² + b² ≤ REACH² */
export const REACH = 32;
/** Petals, and round lights between their heads */
const PETALS = 16;
const HALF = Math.PI / PETALS;
const [S, C] = [Math.sin(HALF), Math.cos(HALF)];
const RIM = REACH + 0.95;
/** Round lights that touch the rim, with a gap between neighbours for the numbers on the axes */
const ROUND = 4.55;
const LIGHTS = RIM - ROUND;
/** Centres of the petal heads, which touch the spokes and the round lights */
const lean = (LIGHTS * C + ROUND * S) / (1 - S * S);
const HEADS = lean - Math.sqrt(lean * lean - (LIGHTS * LIGHTS - ROUND * ROUND) / (1 - S * S));

export const TRACERY = { petals: PETALS, half: HALF, sin: S, cos: C, rim: RIM, eye: 8.55, lights: LIGHTS, round: ROUND, heads: HEADS, bar: 0.31 };

/** A point in the frame of its petal: along the petal, and across it with both halves folded together */
function fold(x: number, y: number) {
  const k = Math.round(Math.atan2(y, x) / (2 * HALF));
  const [c, s] = [Math.cos(2 * HALF * k), Math.sin(2 * HALF * k)];
  return { k, u: x * c + y * s, v: Math.abs(y * c - x * s) };
}

/** How far a point is from the middle of the nearest bar of stone */
export function toStone(x: number, y: number): number {
  const { u, v } = fold(x, y);
  const r = Math.hypot(x, y);
  const along = Math.min(HEADS * C, Math.max(TRACERY.eye, u * C + v * S));
  let d = Math.min(Math.abs(r - TRACERY.eye), Math.abs(RIM - r), Math.hypot(u - along * C, v - along * S));
  const w = u - HEADS;
  if (w * C > -v * S) d = Math.min(d, Math.abs(Math.hypot(w, v) - HEADS * S));
  return Math.min(d, Math.abs(Math.hypot(u - LIGHTS * C, v - LIGHTS * S) - ROUND));
}

/** Which kind of opening a point is in, such that openings on two sides of a bar never agree */
export function opening(x: number, y: number): number {
  const { k, u, v } = fold(x, y);
  if (Math.hypot(x, y) < TRACERY.eye) return 1;
  if (Math.hypot(u - LIGHTS * C, v - LIGHTS * S) < ROUND) return 4 + (Math.abs(Math.floor(Math.atan2(y, x) / (2 * HALF))) % 2);
  const w = u - HEADS;
  if (w * C <= -v * S || Math.hypot(w, v) < HEADS * S) return 2 + (Math.abs(k) % 2);
  // What is left lies round the round lights, or in a corner between two petals
  return u > LIGHTS * C || v * (LIGHTS * C - HEADS) < w * LIGHTS * S ? 6 : 7;
}

export type Kind = 'dark' | 'ramified' | 'inert' | 'split1' | 'split5';
export interface Pane { a: number; b: number; x: number; y: number; opening: number; kind: Kind }

/** 1 + i and its turns, a whole prime that stays prime, or a factor of a prime that leaves 1 or 5 on division by 8 */
function kindOf(bits: Uint8Array, a: number, b: number): Kind {
  if (!isGaussianPrimeAt(bits, a, b)) return 'dark';
  if (!a || !b) return 'inert';
  const n = a * a + b * b;
  return n === 2 ? 'ramified' : n % 8 === 1 ? 'split1' : 'split5';
}

const chance = (a: number, b: number, k: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Every pane of the window, with its middle. The middles have the same eightfold symmetry as the primes. */
export function panes(): Pane[] {
  const size = 2 * REACH + 1;
  const index = (a: number, b: number) => (b + REACH) * size + a + REACH;
  const inside = (a: number, b: number) => a * a + b * b <= REACH * REACH;
  const px = new Float64Array(size * size);
  const py = new Float64Array(size * size);
  // Only the wedge 0 ≤ b ≤ a is worked out. Turning and reflecting it gives the rest.
  const spread = (a: number, b: number, x: number, y: number) => {
    if (!b) y = 0;
    if (a === b) x = y = (x + y) / 2;
    if (!a) x = 0;
    for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      px[index(s * a, t * b)] = s * x; py[index(s * a, t * b)] = t * y;
      px[index(s * b, t * a)] = s * y; py[index(s * b, t * a)] = t * x;
    }
  };
  const wedge: G[] = [];
  for (let a = 0; a <= REACH; a++) for (let b = 0; b <= a; b++) if (inside(a, b)) wedge.push([a, b]);
  for (const [a, b] of wedge) spread(a, b, a + 0.9 * (chance(a, b, 1) - 0.5), b + 0.9 * (chance(a, b, 2) - 0.5));
  // Let the middles push each other apart, and keep them clear of the stone
  const clear = TRACERY.bar + 0.24;
  for (let round = 0; round < 44; round++) {
    // At the end the stone has the last word
    const [home, push] = round < 26 ? [0.02, 0.3] : [0, 0.3];
    const moved = wedge.map(([a, b]): G => {
      let [x, y] = [px[index(a, b)], py[index(a, b)]];
      let [fx, fy] = [0, 0];
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        if (!(i || j) || !inside(a + i, b + j)) continue;
        const [dx, dy] = [x - px[index(a + i, b + j)], y - py[index(a + i, b + j)]];
        const d = Math.hypot(dx, dy);
        if (d < 0.8) { fx += (dx / d) * (0.8 - d) * push; fy += (dy / d) * (0.8 - d) * push; }
      }
      // A weak pull home, so that a pane stays where its number is
      x += fx + (a - x) * home; y += fy + (b - y) * home;
      const d = toStone(x, y);
      if (d < clear) {
        const e = 1e-3;
        const [gx, gy] = [toStone(x + e, y) - toStone(x - e, y), toStone(x, y + e) - toStone(x, y - e)];
        const g = Math.hypot(gx, gy) || 1;
        x += (gx / g) * (clear - d); y += (gy / g) * (clear - d);
      }
      return [x, y];
    });
    wedge.forEach(([a, b], i) => spread(a, b, ...moved[i]));
  }
  const bits = oddSieve(2 * REACH * REACH);
  const out: Pane[] = [];
  for (let b = -REACH; b <= REACH; b++) for (let a = -REACH; a <= REACH; a++) {
    if (!inside(a, b)) continue;
    const [x, y] = [px[index(a, b)], py[index(a, b)]];
    out.push({ a, b, x, y, opening: opening(x, y), kind: kindOf(bits, a, b) });
  }
  return out;
}

const UNITS: G[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/**
 * Gaussian primes whose product is exactly z, which must not be 0 or a unit. Turning a factor by a
 * quarter does not change what it divides, so each is turned to read like a + bi or a − bi with
 * a > b, as in 5 = (2 + i)(2 − i). What is left over is hidden in the last factor that can take it.
 */
export function splitG(z: G): G[] {
  const { primes } = factorG(z);
  let evens = 0;
  const out = primes.map((p): G => (p[1] > p[0] || (p[0] === p[1] && evens++ % 2) ? [p[1], -p[0]] : p));
  const product = out.reduce<G>((v, p) => mulG(v, p), [1, 0]);
  const unit = divG(z, product).q;
  if (unit[0] === 1) return out;
  let at = out.length - 1;
  while (at > 0 && !out[at][1]) at--;
  if (!out[at][1]) at = out.length - 1;
  const [a, b] = mulG(out[at], unit);
  out[at] = [a || 0, b || 0];
  return out;
}

export const isUnit = (z: G): boolean => UNITS.some((u) => u[0] === z[0] && u[1] === z[1]);

/** The whole prime that a Gaussian prime divides */
export function primeBelow(z: G): number {
  return z[0] && z[1] ? normG(z) : Math.abs(z[0] + z[1]);
}

/** Middles of the closest groups of primes of one kind, closest first, all of them at least `apart` from each other and from `taken` */
export function groupsOf(all: Pane[], kind: Kind, count: number, apart: number, taken: G[] = []): G[] {
  const same = all.filter((p) => p.kind === kind);
  const groups = same.map((p) => {
    let [sum, x, y] = [0, 0, 0];
    for (const q of same) {
      const w = Math.exp(-((p.x - q.x) ** 2 + (p.y - q.y) ** 2) / 2);
      sum += w; x += w * q.x; y += w * q.y;
    }
    return { sum, at: [x / sum, y / sum] as G };
  }).sort((a, b) => b.sum - a.sum);
  const out: G[] = [];
  for (const { at } of groups) {
    if (out.length === count) break;
    if ([...taken, ...out].every((o) => Math.hypot(o[0] - at[0], o[1] - at[1]) >= apart)) out.push(at);
  }
  return out;
}
