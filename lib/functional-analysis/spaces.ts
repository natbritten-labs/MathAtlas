/** Completeness: which sequences of functions close in, and whether anything is there when they do. */
import { N, size, type Curve, type Measure } from './curves';

const FINE = 2048;
export const SEQUENCES = {
  ramps: { name: 'Steeper ramps', at: (n: number, x: number) => Math.max(-1, Math.min(1, 2 * n * (x - 0.5))) },
  corners: { name: 'Sharper corners', at: (n: number, x: number) => 2 * Math.sqrt((x - 0.5) ** 2 + 0.05 / n ** 2) - 0.5 },
  spikes: { name: 'Taller spikes', at: (n: number, x: number) => Math.max(0, n ** 0.25 * (1 - 4 * n * Math.abs(x - 0.5))) },
  ripples: { name: 'Faster ripples', at: (n: number, x: number) => Math.sin(2 * Math.PI * n * x) },
} as const;
export type SequenceId = keyof typeof SEQUENCES;
export const STAGES = [1, 2, 4, 8, 16, 32, 64, 128];
/** Distances between the members at the stages, on a grid fine enough for the last of them. */
export function distances(id: SequenceId, how: Measure): number[][] {
  const list = STAGES.map((n) => Float64Array.from({ length: FINE }, (_, i) => SEQUENCES[id].at(n, (i + 0.5) / FINE)));
  return list.map((f) => list.map((g) => size(f.map((v, i) => v - g[i]), how)));
}

export const STEP_SHAPES = {
  teeth: { name: 'Teeth', at: (k: number, x: number) => 1 - Math.abs(2 * ((2 ** k * x) % 1) - 1) },
  hills: { name: 'Hills', at: (k: number, x: number) => Math.exp(-(((x - ((k * 0.618) % 1)) * (4 + 3 * k)) ** 2)) },
  waves: { name: 'Waves', at: (k: number, x: number) => Math.sin(2 * Math.PI * (k + 1) * x) },
} as const;
export type StepShape = keyof typeof STEP_SHAPES;
/** Where a walk of function-steps ± ratio^k has got to, and how much walking is left: the sum of all later lengths. */
export function walk(kind: StepShape, ratio: number, signs: readonly number[], n = 512): { at: Curve; left: number } {
  const at = new Float64Array(n);
  signs.forEach((s, k) => {
    for (let i = 0; i < n; i++) at[i] += s * ratio ** k * STEP_SHAPES[kind].at(k, (i + 0.5) / n);
  });
  return { at, left: ratio < 1 ? ratio ** signs.length / (1 - ratio) : Infinity };
}

/** Weierstrass's energy ∫ x² u′² over [−1, 1], for a curve through (−1, −1) and (1, 1) drawn on the grid. */
export function weierstrassEnergy(u: Curve): number {
  const h = 2 / (N + 1);
  let s = 0;
  for (let i = 0; i <= N; i++) {
    const [a, b] = [-1 + i * h, -1 + (i + 1) * h];
    const rise = (i === N ? 1 : u[i]) - (i === 0 ? -1 : u[i - 1]);
    s += ((rise / h) ** 2 * (b ** 3 - a ** 3)) / 3;
  }
  return s;
}
/** His own family of better and better curves, arctan(x⁄ε) ⁄ arctan(1⁄ε), at the grid's points of [−1, 1]. */
export const weierstrassCurve = (e: number): Curve => Float64Array.from({ length: N }, (_, i) => Math.atan((-1 + (2 * (i + 1)) / (N + 1)) / e) / Math.atan(1 / e));
/** Its exact energy. */
export function weierstrassExact(e: number): number {
  const a = Math.atan(1 / e);
  return (e * (a - e / (1 + e * e))) / a ** 2;
}
/** A step downhill: every point moves towards its best place between its neighbours. */
export function relaxWeierstrass(u: Curve, sweeps: number): Curve {
  const out = u.slice();
  const h = 2 / (N + 1);
  const w = Array.from({ length: N + 1 }, (_, i) => ((-1 + (i + 1) * h) ** 3 - (-1 + i * h) ** 3) / 3);
  for (let s = 0; s < sweeps; s++)
    for (let i = 0; i < N; i++) out[i] = (w[i] * (i ? out[i - 1] : -1) + w[i + 1] * (i < N - 1 ? out[i + 1] : 1)) / (w[i] + w[i + 1]);
  return out;
}

/** Energy ∫ (f′² − 1)² + f², and the price of each corner. */
export function zigzagEnergy(teeth: number, price: number): number {
  // 2·teeth straight pieces of slope ±1, swinging evenly about 0.
  return 1 / (48 * teeth * teeth) + 2 * teeth * price;
}
export const zigzag = (teeth: number, n = N): Curve =>
  Float64Array.from({ length: n }, (_, i) => {
    const t = (((i + 0.5) / n) * teeth) % 1;
    return ((t < 0.5 ? t : 1 - t) - 0.25) / teeth;
  });
export function drawnEnergy(f: Curve): { slope: number; height: number } {
  let slope = 0;
  for (let i = 1; i < f.length; i++) slope += (((f[i] - f[i - 1]) * f.length) ** 2 - 1) ** 2 / (f.length - 1);
  let height = 0;
  for (const v of f) height += (v * v) / f.length;
  return { slope, height };
}

/** Layers of two materials. Solves −(a u′)′ = 1, u(0) = u(1) = 0, exactly on a fine grid. */
export function layered(a: number, b: number, share: number, layers: number): { u: Float64Array; top: number } {
  const cells = layers * Math.max(8, Math.ceil(800 / layers));
  const h = 1 / cells;
  const slow = (i: number) => 1 / ((((i + 0.5) * h * layers) % 1) < share ? a : b);
  // a u′ = c − x, so u is an integral, and c makes it come back to 0.
  let [s0, s1] = [0, 0];
  for (let i = 0; i < cells; i++) {
    s0 += slow(i) * h;
    s1 += slow(i) * (i + 0.5) * h * h;
  }
  const c = s1 / s0;
  const u = new Float64Array(cells + 1);
  for (let i = 0; i < cells; i++) u[i + 1] = u[i] + slow(i) * (c - (i + 0.5) * h) * h;
  return { u, top: u.reduce((m, v) => Math.max(m, v), 0) };
}
export const harmonicMean = (a: number, b: number, share: number) => 1 / (share / a + (1 - share) / b);
export const plainMean = (a: number, b: number, share: number) => share * a + (1 - share) * b;

/** Four ways for functions of length 1 to go away without going anywhere. n = 1, 2, 3 … */
export const ESCAPES = {
  ripple: { name: 'Ripple faster', at: (n: number, x: number) => Math.SQRT2 * Math.sin(n * Math.PI * x) },
  narrow: { name: 'Grow narrow', at: (n: number, x: number) => (x < 2 ** -n * 1.0000001 && x > 2 ** -n / 2 ? Math.sqrt(2 ** (n + 1)) : 0) },
  slide: { name: 'Slide away', at: (n: number, x: number) => (Math.abs(x - n) < 0.5 ? Math.SQRT2 * Math.cos(Math.PI * (x - n)) : 0) },
} as const;
export type EscapeId = keyof typeof ESCAPES;
/** ∫ f_n g for a probe g drawn on the grid; for sliding bumps the grid is stretched over [0, 12]. */
export function probe(id: EscapeId, n: number, g: Curve): number {
  const across = id === 'slide' ? 12 : 1;
  const fine = 4096;
  let s = 0;
  for (let i = 0; i < fine; i++) {
    const t = (i + 0.5) / fine;
    s += ESCAPES[id].at(n, t * across) * g[Math.min(g.length - 1, Math.floor(t * g.length))];
  }
  return (s * across) / fine;
}
