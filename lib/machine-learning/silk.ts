/**
 * The mathematics of the Machine Learning room: a sheet of silk carried through a small neural
 * network. Every hidden layer has three units, so what the network has made of the plane after
 * each layer is a surface in ordinary space, and can be shown as it is.
 *
 * A layer is h ↦ tanh(W h + b). Turning or mirroring a layer's three axes together does not change
 * the shape, so each layer is shown turned in the way that needs no turning from the layer before
 * (the polar decomposition W = R P). What remains is a stretch, a shift and a squeeze. None of the
 * three can tear the sheet or pass it through itself, and neither can the way between them.
 */

import { mulberry32, randn, type Rng } from '@/lib/rl/random';
import { adamStep, createAdam, createMlp, lossAndGradient, meanLoss, type Adam, type Grads, type Mlp } from './mlp';

export const LAYERS = 5;
/** The sheet is the square [−SHEET, SHEET]², in the units the network is given */
export const SHEET = 1.75;

export interface Bead {
  u: number;
  v: number;
  /** 0 gold, 1 blue */
  label: 0 | 1;
}

/**
 * Which colour belongs where, as the sign of a function on the unit disc, positive for gold.
 * Beads are left out where it is small, which leaves a gap between the colours.
 */
const PATTERNS = {
  spirals: (r: number, a: number) => Math.sin(a - 2 * Math.PI * r) * Math.min(1, 1.6 * r),
  rings: (r: number) => 0.9 * Math.cos(3.1 * Math.PI * (r - 0.04)),
  islands: (r: number, a: number) => {
    const d = [0, 1, 2].map((k) => Math.hypot(r * Math.cos(a) - 0.55 * Math.cos((k * 2 * Math.PI) / 3 + 0.5), r * Math.sin(a) - 0.55 * Math.sin((k * 2 * Math.PI) / 3 + 0.5)));
    return 4 * (0.33 - Math.min(...d));
  },
  petals: (r: number, a: number) => Math.sin(3 * a + 1.6 * r) * Math.min(1, 1.6 * r),
  halves: (r: number, a: number) => {
    // Two halves wound into each other, each with an eye of the other colour
    const [x, y] = [r * Math.cos(a), r * Math.sin(a)];
    const [top, low] = [Math.hypot(x, y - 0.5), Math.hypot(x, y + 0.5)];
    if (top < 0.5) return top < 0.28 ? -4 * (0.19 - top) : Math.min(4 * (top - 0.19), 4 * (0.5 - top));
    if (low < 0.5) return low < 0.28 ? 4 * (0.19 - low) : -Math.min(4 * (low - 0.19), 4 * (0.5 - low));
    return Math.sign(x) * Math.min(4 * Math.abs(x), 4 * Math.min(top, low) - 2);
  },
} satisfies Record<string, (r: number, a: number) => number>;

export type PatternName = keyof typeof PATTERNS;

/** About `count` beads, spaced like the seeds of a sunflower, with a gap between the colours */
export function beadPattern(name: PatternName, count: number, turn = 0): Bead[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const beads: Bead[] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 0.5) / count);
    const a = i * golden;
    const side = PATTERNS[name](r, a - turn);
    if (Math.abs(side) > 0.42) beads.push({ u: 1.5 * r * Math.cos(a), v: 1.5 * r * Math.sin(a), label: side > 0 ? 0 : 1 });
  }
  return beads;
}

/** Each layer is held near a turn with this much stretch, by this much pressure */
const STRETCH = 1.8;
const HOLD = 4e-4;
const DECAY = 2e-3;
const RATE = 0.012;
/** How much the random layers stretch the sheet before training */
const START = 1.7;

/**
 * Soft orthogonality, a common aid to training: the sum of squares of WᵀW − STRETCH² I. Without
 * it the network pulls the sheet out to a thread, with one colour at each end. Returns the sum
 * and adds HOLD times its gradient, 4 W (WᵀW − STRETCH² I), to `gradient`.
 */
function stiffness(w: Float64Array, columns: number, gradient?: Float64Array): number {
  let sum = 0;
  for (let a = 0; a < columns; a++) {
    for (let b = 0; b < columns; b++) {
      let e = a === b ? -STRETCH * STRETCH : 0;
      for (let r = 0; r < 3; r++) e += w[r * columns + a] * w[r * columns + b];
      sum += e * e;
      if (gradient) for (let r = 0; r < 3; r++) gradient[r * columns + b] += 4 * HOLD * w[r * columns + a] * e;
    }
  }
  return sum;
}

/** The error that training lowers: mean cross-entropy, the pressure on the layers, and a slight one towards a shallow last layer */
export function silkLoss(net: Mlp, beads: readonly Bead[]): number {
  let extra = 0;
  for (let l = 0; l < LAYERS; l++) extra += HOLD * stiffness(net.W[l], net.sizes[l]);
  for (const v of net.W[LAYERS]) extra += 0.5 * DECAY * v * v;
  const { X, Y } = examples(beads);
  return meanLoss(net, X, Y) + extra;
}

export function silkGradient(net: Mlp, X: readonly number[][], Y: readonly number[]): Grads {
  const { grads } = lossAndGradient(net, X, Y);
  for (let l = 0; l < LAYERS; l++) stiffness(net.W[l], net.sizes[l], grads.W[l]);
  net.W[LAYERS].forEach((v, i) => { grads.W[LAYERS][i] += DECAY * v; });
  return grads;
}

export interface Training {
  net: Mlp;
  adam: Adam;
  X: number[][];
  Y: number[];
}

export function startTraining(beads: readonly Bead[], seed: number | Rng): Training {
  const rng = typeof seed === 'number' ? mulberry32(seed) : seed;
  const net = createMlp([2, ...new Array(LAYERS).fill(3), 2], 'tanh', 'softmax', rng);
  // Random turns, all stretched alike. Weights that are random one by one would often squash the sheet to a line.
  for (let l = 0; l < LAYERS; l++) {
    const w = net.W[l];
    const full = l ? Array.from(w) : [w[0], w[1], randn(rng), w[2], w[3], randn(rng), w[4], w[5], randn(rng)];
    const turn = nearestTurn(full);
    const columns = net.sizes[l];
    for (let i = 0; i < w.length; i++) w[i] = START * turn[3 * Math.floor(i / columns) + (i % columns)];
    for (let i = 0; i < 3; i++) net.b[l][i] = 0.35 * randn(rng);
  }
  return { net, adam: createAdam(net), ...examples(beads) };
}

export const examples = (beads: readonly Bead[]) => ({ X: beads.map((b) => [b.u, b.v]), Y: beads.map((b) => b.label as number) });

/** One small change of every weight */
export function trainStep(t: Training): void {
  adamStep(t.net, t.adam, silkGradient(t.net, t.X, t.Y), RATE * Math.min(1, (t.adam.t + 1) / 40));
}

export const copyNet = (net: Mlp): Mlp => ({ ...net, W: net.W.map((w) => w.slice()), b: net.b.map((b) => b.slice()) });

/** The network part of the way from one training step to the next */
export function between(a: Mlp, b: Mlp, f: number): Mlp {
  const mix = (p: Float64Array, q: Float64Array) => p.map((v, i) => v + (q[i] - v) * f);
  return { ...a, W: a.W.map((w, l) => mix(w, b.W[l])), b: a.b.map((v, l) => mix(v, b.b[l])) };
}

// ---- three by three matrices, row by row

export type Mat3 = number[];
export type Vec3 = [number, number, number];
const IDENTITY: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export const times = (a: Mat3, b: Mat3): Mat3 => a.map((_, i) => {
  const [r, c] = [3 * Math.floor(i / 3), i % 3];
  return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6];
});
export const transpose = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const apply = (m: Mat3, [x, y, z]: Vec3): Vec3 => [
  m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z,
];
const cofactors = (m: Mat3): Mat3 => [
  m[4] * m[8] - m[5] * m[7], m[5] * m[6] - m[3] * m[8], m[3] * m[7] - m[4] * m[6],
  m[2] * m[7] - m[1] * m[8], m[0] * m[8] - m[2] * m[6], m[1] * m[6] - m[0] * m[7],
  m[1] * m[5] - m[2] * m[4], m[2] * m[3] - m[0] * m[5], m[0] * m[4] - m[1] * m[3],
];
export const determinant = (m: Mat3) => { const c = cofactors(m); return m[0] * c[0] + m[1] * c[1] + m[2] * c[2]; };

/** The nearest rotation (or mirrored rotation) to m, by Newton's iteration */
export function nearestTurn(m: Mat3): Mat3 {
  let r = m;
  for (let k = 0; k < 60; k++) {
    const c = cofactors(r);
    const d = r[0] * c[0] + r[1] * c[1] + r[2] * c[2];
    const det = Math.abs(d) < 1e-12 ? 1e-12 : d;
    const g = Math.abs(det) ** (-1 / 3); // brings the sizes near 1, where the iteration is fast
    const next = r.map((v, i) => 0.5 * (g * v + c[i] / (det * g)));
    const change = Math.max(...next.map((v, i) => Math.abs(v - r[i])));
    r = next;
    if (change < 1e-12) break;
  }
  return r;
}

/** One layer, as it is shown: x ↦ turn · tanh(turnᵀ · (stretch · x + shift)) */
interface Fold {
  stretch: Mat3;
  shift: Vec3;
  turn: Mat3;
}
export interface SilkFrame {
  folds: Fold[];
  /** How far the network leans towards blue at a point of the last layer: normal · x + offset. The pane is where this is 0. */
  normal: Vec3;
  offset: number;
}

export function silkFrame(net: Mlp): SilkFrame {
  let before = IDENTITY;
  const folds: Fold[] = [];
  for (let l = 0; l < LAYERS; l++) {
    const w = net.W[l];
    let m: Mat3;
    if (l === 0) {
      // The sheet is flat, so where the direction across it goes is free: straight out of the image
      const n = [w[2] * w[5] - w[4] * w[3], w[4] * w[1] - w[0] * w[5], w[0] * w[3] - w[2] * w[1]];
      const size = Math.hypot(...n) || 1;
      m = [w[0], w[1], n[0] / size, w[2], w[3], n[1] / size, w[4], w[5], n[2] / size];
    } else m = times(Array.from(w), transpose(before));
    const turn = transpose(nearestTurn(m));
    folds.push({ stretch: times(turn, m), shift: apply(turn, Array.from(net.b[l]) as Vec3), turn });
    before = turn;
  }
  const [w, b] = [net.W[LAYERS], net.b[LAYERS]];
  return { folds, normal: apply(before, [w[3] - w[0], w[4] - w[1], w[5] - w[2]]), offset: b[1] - b[0] };
}

const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * Where a point of the sheet is after `depth` layers. In between, first the stretch and shift are done, then the squeeze.
 * `height` lifts it off the flat sheet, for cloth that billows before any layer has folded it. The network knows nothing of it.
 */
export function foldPoint({ folds }: SilkFrame, u: number, v: number, depth: number, height = 0): Vec3 {
  let [x, y, z] = [u, v, height];
  for (let l = 0; l < LAYERS && depth > l; l++) {
    const { stretch: s, shift: c, turn: t } = folds[l];
    const a = ease((depth - l) / 0.55);
    const q = ease((depth - l - 0.45) / 0.55);
    const px = x + a * (s[0] * x + s[1] * y + s[2] * z + c[0] - x);
    const py = y + a * (s[3] * x + s[4] * y + s[5] * z + c[1] - y);
    const pz = z + a * (s[6] * x + s[7] * y + s[8] * z + c[2] - z);
    const [h0, h1, h2] = [Math.tanh(t[0] * px + t[3] * py + t[6] * pz), Math.tanh(t[1] * px + t[4] * py + t[7] * pz), Math.tanh(t[2] * px + t[5] * py + t[8] * pz)];
    x = px + q * (t[0] * h0 + t[1] * h1 + t[2] * h2 - px);
    y = py + q * (t[3] * h0 + t[4] * h1 + t[5] * h2 - py);
    z = pz + q * (t[6] * h0 + t[7] * h1 + t[8] * h2 - pz);
  }
  return [x, y, z];
}

/** How many of the beads the network puts on the right side of its pane */
export function rightBeads(frame: SilkFrame, beads: readonly Bead[]): number {
  let right = 0;
  for (const { u, v, label } of beads) {
    const [x, y, z] = foldPoint(frame, u, v, LAYERS);
    const [a, b, c] = frame.normal;
    if (a * x + b * y + c * z + frame.offset > 0 === (label === 1)) right++;
  }
  return right;
}
