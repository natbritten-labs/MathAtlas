/**
 * Random motion: a grain knocked about by molecules, diffusion, and the link
 * between friction and fluctuation.
 *
 * Simulations use their own units with k = 1. Functions about real water, real
 * resistors and real beads take SI units and say so.
 */

import { findRoot, makeRng, type Rng } from '@/lib/mechanics/numerics';
import { K_B, R_GAS } from './constants';
import { createGas, type Gas } from './gas';

/* ----------------------------------------------------- A grain among discs */

export const GRAIN_BOX = { width: 1.6, height: 1.1, discRadius: 0.008 };

export interface GrainOptions {
  n: number;
  grainRadius: number;
  grainMass: number;
  temperature: number;
  seed: number;
}

/** n discs of mass 1 and one heavy grain (index 0, in the middle), in a box whose walls are all at the temperature. */
export function createGrainGas({ n, grainRadius, grainMass, temperature, seed }: GrainOptions): Gas {
  const { width, height, discRadius } = GRAIN_BOX;
  const gas = createGas({ n: n + 1, width, height, radius: discRadius, temperature, seed });
  const cx = width / 2;
  const cy = height / 2;
  for (let i = 1; i <= n; i++) {
    while (Math.hypot(gas.x[i] - cx, gas.y[i] - cy) < grainRadius + discRadius) {
      gas.x[i] = discRadius + gas.rng.uniform() * (width - 2 * discRadius);
      gas.y[i] = discRadius + gas.rng.uniform() * (height - 2 * discRadius);
    }
  }
  gas.x[0] = cx;
  gas.y[0] = cy;
  gas.r[0] = grainRadius;
  gas.m[0] = grainMass;
  gas.vx[0] = Math.sqrt(temperature / grainMass) * gas.rng.gaussian();
  gas.vy[0] = Math.sqrt(temperature / grainMass) * gas.rng.gaussian();
  gas.bath = { left: temperature, right: temperature, bottom: temperature, top: temperature };
  return gas;
}

/**
 * Friction coefficient ζ (force ÷ speed) of a disc in a thin gas of discs of
 * mass 1: 2 n a √(2πμT), where n is the number of discs per unit area, a the
 * distance between centres at contact and μ the reduced mass.
 */
export function thinGasFriction(density: number, contact: number, mass: number, temperature: number): number {
  return 2 * density * contact * Math.sqrt((2 * Math.PI * temperature * mass) / (mass + 1));
}

/* -------------------------------------- Averages over time lags, with errors */

export interface LagTracker {
  kind: 'displacement' | 'correlation';
  /** Time between samples. */
  dt: number;
  /** Lags, in samples. */
  lags: number[];
  ringX: Float64Array;
  ringY: Float64Array;
  /** Samples seen since the last restart. */
  seen: number;
  sum: Float64Array;
  count: Float64Array;
  blockSum: Float64Array;
  blockCount: Float64Array;
  blockLength: number;
  blocks: Float64Array[];
}

/**
 * Average over a running series of two components: mean squared displacement
 * |r(t+lag) − r(t)|², or the correlation ½ v(t)·v(t+lag). Errors come from the
 * scatter between blocks of time several times the longest lag.
 */
export function createLagTracker(kind: LagTracker['kind'], dt: number, lags: number[]): LagTracker {
  const longest = Math.max(...lags);
  return {
    kind,
    dt,
    lags,
    ringX: new Float64Array(longest + 1),
    ringY: new Float64Array(longest + 1),
    seen: 0,
    sum: new Float64Array(lags.length),
    count: new Float64Array(lags.length),
    blockSum: new Float64Array(lags.length),
    blockCount: new Float64Array(lags.length),
    blockLength: 4 * longest,
    blocks: [],
  };
}

export function pushSample(t: LagTracker, x: number, y: number): void {
  const size = t.ringX.length;
  const here = t.seen % size;
  t.ringX[here] = x;
  t.ringY[here] = y;
  for (let k = 0; k < t.lags.length; k++) {
    const lag = t.lags[k];
    if (t.seen < lag) continue;
    const then = (t.seen - lag) % size;
    const value =
      t.kind === 'displacement'
        ? (x - t.ringX[then]) ** 2 + (y - t.ringY[then]) ** 2
        : 0.5 * (x * t.ringX[then] + y * t.ringY[then]);
    t.sum[k] += value;
    t.count[k]++;
    t.blockSum[k] += value;
    t.blockCount[k]++;
  }
  t.seen++;
  if (t.seen % t.blockLength === 0) {
    t.blocks.push(t.blockSum.map((s, k) => (t.blockCount[k] > 0 ? s / t.blockCount[k] : NaN)));
    t.blockSum.fill(0);
    t.blockCount.fill(0);
  }
}

export interface LagPoint {
  t: number;
  mean: number;
  /** One standard error; NaN until there are four blocks. */
  error: number;
}

/** The averages so far at every lag that has been reached. */
export function lagPoints(t: LagTracker): LagPoint[] {
  const out: LagPoint[] = [];
  t.lags.forEach((lag, k) => {
    if (!(t.count[k] > 0)) return;
    const [, error] = meanWithError(t.blocks.map((b) => b[k]).filter(Number.isFinite), 4);
    out.push({ t: lag * t.dt, mean: t.sum[k] / t.count[k], error });
  });
  return out;
}

/** The mean and its standard error from independent values; the error is NaN with fewer than `least`. */
export function meanWithError(values: ArrayLike<number>, least = 2): [number, number] {
  const n = values.length;
  if (n === 0) return [NaN, NaN];
  let mean = 0;
  for (let i = 0; i < n; i++) mean += values[i] / n;
  if (n < Math.max(2, least)) return [mean, NaN];
  let s = 0;
  for (let i = 0; i < n; i++) s += (values[i] - mean) ** 2;
  return [mean, Math.sqrt(s / (n - 1) / n)];
}

/** Whole-number lags spread evenly in the logarithm from 1 to `longest`. */
export function logLags(longest: number, points: number): number[] {
  const out = new Set<number>();
  for (let i = 0; i < points; i++) out.add(Math.round(longest ** (i / (points - 1))));
  return [...out].sort((a, b) => a - b);
}

/* ----------------------------------------------------------- Langevin motion */

/** Mean squared displacement along one axis after time t, for a grain with diffusion constant D and velocity memory τ. */
export function langevinVariance(t: number, D: number, tau: number): number {
  if (!(tau > 0)) return 2 * D * t;
  return Math.max(0, 2 * D * (t + tau * Math.expm1(-t / tau)));
}

/** A path in the plane: the exact Langevin motion (position and velocity together) sampled every dt. */
export interface Path {
  x: Float64Array;
  y: Float64Array;
  dt: number;
}

export function langevinPath(steps: number, dt: number, D: number, tau: number, rng: Rng): Path {
  const v2 = D / tau;
  const c = Math.exp(-dt / tau);
  const gain = -tau * Math.expm1(-dt / tau);
  const varV = -v2 * Math.expm1((-2 * dt) / tau);
  const cov = v2 * gain * -Math.expm1(-dt / tau);
  // Var(x) of the noise: the free variance less the part carried by the starting velocity.
  const varX = Math.max(0, langevinVariance(dt, D, tau) - v2 * gain * gain);
  const sv = Math.sqrt(varV);
  const along = cov / sv;
  const rest = Math.sqrt(Math.max(0, varX - along * along));
  const x = new Float64Array(steps + 1);
  const y = new Float64Array(steps + 1);
  let vx = Math.sqrt(v2) * rng.gaussian();
  let vy = Math.sqrt(v2) * rng.gaussian();
  for (let i = 0; i < steps; i++) {
    const ax = rng.gaussian();
    const ay = rng.gaussian();
    x[i + 1] = x[i] + gain * vx + along * ax + rest * rng.gaussian();
    y[i + 1] = y[i] + gain * vy + along * ay + rest * rng.gaussian();
    vx = c * vx + sv * ax;
    vy = c * vy + sv * ay;
  }
  return { x, y, dt };
}

/** The length of the zigzag through every `stride`-th point of a path, and how many straight pieces it has. */
export function zigzagLength(path: Path, stride: number): { length: number; pieces: number } {
  let length = 0;
  let pieces = 0;
  for (let i = stride; i < path.x.length; i += stride) {
    length += Math.hypot(path.x[i] - path.x[i - stride], path.y[i] - path.y[i - stride]);
    pieces++;
  }
  return { length, pieces };
}

/** Average length of one straight piece of the zigzag, when the grain is seen every dt: √(π/2) times the spread per axis. */
export function meanPiece(dt: number, D: number, tau: number): number {
  return Math.sqrt((Math.PI / 2) * langevinVariance(dt, D, tau));
}

/** One exact step of a trapped grain without inertia (Ornstein–Uhlenbeck): pulled to `centre` with time constant τ, at rest spread `variance`. */
export function trapStep(x: number, centre: number, dt: number, tau: number, variance: number, rng: Rng): number {
  const c = Math.exp(-dt / tau);
  return centre + (x - centre) * c + Math.sqrt(-variance * Math.expm1((-2 * dt) / tau)) * rng.gaussian();
}

/* ----------------------------------------------- Grains in water (SI units) */

/** Viscosity of water, Pa·s, from 0 to 100 °C within about 2.5% (a Vogel-type fit). T in kelvin. */
export function waterViscosity(T: number): number {
  return 2.414e-5 * 10 ** (247.8 / (T - 140));
}

/** Stokes' friction coefficient of a sphere, N·s/m. */
export function stokesDrag(viscosity: number, radius: number): number {
  return 6 * Math.PI * viscosity * radius;
}

/** Stokes–Einstein: the diffusion constant of a sphere, m²/s. */
export function stokesEinstein(T: number, viscosity: number, radius: number): number {
  return (K_B * T) / stokesDrag(viscosity, radius);
}

/**
 * Avogadro's number from watched displacements: N = RT/(6πηaD) with D = ⟨Δx²⟩/2Δt.
 * `sumSquares` (m²) and `count` refer to displacements along single axes. The
 * factor (count − 2)/count makes the estimate unbiased, since it has the
 * measured mean square below the line.
 */
export function perrinEstimate(o: {
  T: number;
  viscosity: number;
  radius: number;
  dt: number;
  sumSquares: number;
  count: number;
}): { D: number; number: number; error: number } {
  if (o.count < 6 || !(o.sumSquares > 0)) return { D: NaN, number: NaN, error: NaN };
  const D = o.sumSquares / (2 * o.dt * (o.count - 2));
  const number = (R_GAS * o.T) / (stokesDrag(o.viscosity, o.radius) * D);
  return { D, number, error: number * Math.sqrt(2 / (o.count - 4)) };
}

/** Settling of a sphere heavier than its fluid by `excess` (kg/m³): its diffusion constant, its falling speed and the height kT/m′g over which its numbers fall by e. */
export function settling(o: { T: number; viscosity: number; radius: number; excess: number; gravity: number }): {
  D: number;
  speed: number;
  height: number;
} {
  const D = stokesEinstein(o.T, o.viscosity, o.radius);
  const weight = (4 / 3) * Math.PI * o.radius ** 3 * o.excess * o.gravity;
  return { D, speed: weight / stokesDrag(o.viscosity, o.radius), height: weight > 0 ? (K_B * o.T) / weight : Infinity };
}

/** Mean height in a layer whose density falls by e every `height`, in a vessel of depth `depth`. */
export function layerMean(height: number, depth: number): number {
  if (!Number.isFinite(height)) return depth / 2;
  return height - depth / Math.expm1(depth / height);
}

/** The e-folding height that gives a mean height, or infinity if the layer is no thicker at the bottom. */
export function layerHeight(mean: number, depth: number): number {
  if (!(mean > 0)) return NaN;
  if (mean >= 0.499 * depth) return Infinity;
  return findRoot((h) => layerMean(h, depth) - mean, 1e-4 * depth, 1e3 * depth, 1e-9 * depth, 300);
}

/* ---------------------------------------------------------------- Diffusion */

/** The time in which the spread along one axis grows to L. */
export function diffusionTime(L: number, D: number): number {
  return (L * L) / (2 * D);
}

/** The density along a line between two walls, obeying the diffusion equation with a steady drift v. */
export interface Field {
  width: number;
  D: number;
  v: number;
  /** Amount in each cell. */
  u: Float64Array;
  /** Net amount that has crossed each inner cell boundary, rightwards. */
  through: Float64Array;
}

export function createField(cells: number, width: number, D: number, v = 0): Field {
  return { width, D, v, u: new Float64Array(cells), through: new Float64Array(Math.max(0, cells - 1)) };
}

/** z/(eᶻ − 1), the weight that makes a cell-to-cell flux vanish exactly in the Boltzmann distribution. */
function bernoulli(z: number): number {
  return Math.abs(z) < 1e-6 ? 1 - z / 2 : z / Math.expm1(z);
}

/** Advance the field by t, explicitly, in steps short enough to be stable. Nothing leaves at the ends. */
export function stepField(f: Field, t: number): void {
  const n = f.u.length;
  const dx = f.width / n;
  const p = (f.v * dx) / f.D;
  const right = (f.D / (dx * dx)) * bernoulli(-p);
  const left = (f.D / (dx * dx)) * bernoulli(p);
  const steps = Math.max(1, Math.ceil(t * (right + left) * 1.25));
  const h = t / steps;
  for (let s = 0; s < steps; s++) {
    let incoming = 0;
    for (let i = 0; i < n; i++) {
      const outgoing = i < n - 1 ? h * (right * f.u[i] - left * f.u[i + 1]) : 0;
      f.u[i] += incoming - outgoing;
      if (i < n - 1) f.through[i] += outgoing;
      incoming = outgoing;
    }
  }
}

/** Fick's law at the cell boundary nearest x: −D × the gradient of the density (plus the drift), per unit time. */
export function fieldFlux(f: Field, x: number): number {
  const n = f.u.length;
  const dx = f.width / n;
  const i = Math.max(0, Math.min(n - 2, Math.round(x / dx) - 1));
  const p = (f.v * dx) / f.D;
  return (f.D / (dx * dx)) * (bernoulli(-p) * f.u[i] - bernoulli(p) * f.u[i + 1]);
}

/** Free walkers in a box with reflecting walls. */
export interface Walkers {
  n: number;
  x: Float64Array;
  y: Float64Array;
  width: number;
  height: number;
  D: number;
  /** Steady drift along x. */
  v: number;
  rng: Rng;
}

export function createWalkers(capacity: number, width: number, height: number, D: number, seed: number, v = 0): Walkers {
  return { n: 0, x: new Float64Array(capacity), y: new Float64Array(capacity), width, height, D, v, rng: makeRng(seed) };
}

/** Put one walker down, if there is room for it in the arrays. */
export function addWalker(w: Walkers, x: number, y: number): boolean {
  if (w.n >= w.x.length) return false;
  w.x[w.n] = reflect(x, w.width);
  w.y[w.n] = reflect(y, w.height);
  w.n++;
  return true;
}

/** Fold a coordinate back between 0 and `size`. */
function reflect(v: number, size: number): number {
  const period = 2 * size;
  let m = v % period;
  if (m < 0) m += period;
  return m > size ? period - m : m;
}

/**
 * Every walker takes one random step of spread √(2D dt) per axis. A drift is
 * brought in by refusing a fraction 1 − e^{vΔx/D} of the steps against it, which
 * gives an average velocity v for short steps and exactly the Boltzmann
 * distribution at rest. Returns the net number that crossed x = `line` rightwards.
 */
export function stepWalkers(w: Walkers, dt: number, line = NaN): number {
  const s = Math.sqrt(2 * w.D * dt);
  let net = 0;
  for (let i = 0; i < w.n; i++) {
    const before = w.x[i];
    let after = reflect(before + s * w.rng.gaussian(), w.width);
    if (w.v !== 0 && w.rng.uniform() > Math.exp((w.v * (after - before)) / w.D)) after = before;
    w.x[i] = after;
    w.y[i] = reflect(w.y[i] + s * w.rng.gaussian(), w.height);
    if (before < line && after >= line) net++;
    else if (before >= line && after < line) net--;
  }
  return net;
}

/** Walkers released in the middle of a strip of half-width 1 with D = ½, until they first touch an edge. The mean time is exactly 1 = L²/2D. */
export interface Escape {
  x: Float64Array;
  out: Uint8Array;
  inside: number;
  t: number;
  times: number[];
  rng: Rng;
}

export function createEscape(n: number, seed: number): Escape {
  return { x: new Float64Array(n), out: new Uint8Array(n), inside: n, t: 0, times: [], rng: makeRng(seed) };
}

/** One step of the escape. A walker that ends a step inside may still have touched the edge during it; the chance is that of a Brownian bridge. */
export function stepEscape(e: Escape, dt: number): void {
  const s = Math.sqrt(dt);
  e.t += dt;
  for (let i = 0; i < e.x.length; i++) {
    if (e.out[i]) continue;
    const a = e.x[i];
    const b = a + s * e.rng.gaussian();
    e.x[i] = b;
    const touchedRight = b >= 1 || e.rng.uniform() < Math.exp((-2 * (1 - a) * (1 - b)) / dt);
    const touchedLeft = b <= -1 || e.rng.uniform() < Math.exp((-2 * (1 + a) * (1 + b)) / dt);
    if (touchedRight || touchedLeft) {
      e.out[i] = 1;
      e.x[i] = touchedRight && !(touchedLeft && b < 0) ? 1 : -1;
      e.inside--;
      e.times.push(e.t - dt / 2);
    }
  }
}

/* -------------------------------------------------------------- Coming home */

/**
 * Chance that a walk on the line, square or cubic lattice has come back to its
 * start within 2, 4, 6 … steps (Pólya's problem), exactly: the chance u of
 * being home after 2n steps, turned into first returns by renewal.
 */
export function returnChances(dimension: 1 | 2 | 3, pairs: number): Float64Array {
  const u = homeChances(dimension, pairs);
  const first = new Float64Array(pairs + 1);
  const out = new Float64Array(pairs + 1);
  for (let n = 1; n <= pairs; n++) {
    let f = u[n];
    for (let k = 1; k < n; k++) f -= first[k] * u[n - k];
    first[n] = f;
    out[n] = out[n - 1] + f;
  }
  return out;
}

function homeChances(dimension: 1 | 2 | 3, pairs: number): Float64Array {
  const u = new Float64Array(pairs + 1);
  u[0] = 1;
  if (dimension === 3) {
    if (pairs >= 1) u[1] = 1 / 6;
    for (let n = 2; n <= pairs; n++) {
      u[n] =
        ((2 * (2 * n - 1) * (10 * n * n - 10 * n + 3) * u[n - 1]) / 36 -
          (36 * (n - 1) * (2 * n - 1) * (2 * n - 3) * u[n - 2]) / 1296) /
        n ** 3;
    }
    return u;
  }
  let line = 1;
  for (let n = 1; n <= pairs; n++) {
    line *= (2 * n - 1) / (2 * n);
    u[n] = dimension === 1 ? line : line * line;
  }
  return u;
}

/** Pólya's constant: the chance that a walk on the cubic lattice ever comes home, 0.3405… */
export function polyaConstant(pairs = 4000): number {
  const u = homeChances(3, pairs);
  let visits = 0;
  for (let n = 0; n <= pairs; n++) visits += u[n];
  // Beyond the table u falls as 2(3/4πn)^{3/2}; its tail sums to nearly the integral from pairs + ½.
  visits += 4 * (3 / (4 * Math.PI)) ** 1.5 / Math.sqrt(pairs + 0.5);
  return 1 - 1 / visits;
}

export interface LatticeWalks {
  dimension: 1 | 2 | 3;
  n: number;
  /** Three coordinates per walker. */
  at: Int32Array;
  home: Uint8Array;
  returned: number;
  steps: number;
  rng: Rng;
}

export function createLatticeWalks(dimension: 1 | 2 | 3, n: number, seed: number): LatticeWalks {
  return { dimension, n, at: new Int32Array(3 * n), home: new Uint8Array(n), returned: 0, steps: 0, rng: makeRng(seed) };
}

/** Every walker takes one step along a lattice direction; those that reach home are marked, and stop. */
export function stepLatticeWalks(w: LatticeWalks): void {
  w.steps++;
  for (let i = 0; i < w.n; i++) {
    if (w.home[i]) continue;
    const direction = w.rng.int(2 * w.dimension);
    const p = 3 * i;
    w.at[p + (direction >> 1)] += direction & 1 ? 1 : -1;
    if (w.at[p] === 0 && w.at[p + 1] === 0 && w.at[p + 2] === 0) {
      w.home[i] = 1;
      w.returned++;
    }
  }
}

/* --------------------------------------------------------------- A membrane */

/** Walkers in a box divided by a membrane: fixed, with channels the small ones fit through, or free to slide, letting only the water pass. */
export interface Membrane {
  n: number;
  x: Float64Array;
  y: Float64Array;
  /** 1 for walkers too big for the channels. */
  big: Uint8Array;
  width: number;
  height: number;
  /** Where the membrane stands. */
  at: number;
  channels: number;
  /** Half the height of each channel. */
  half: number;
  free: boolean;
  D: number;
  rng: Rng;
}

export function createMembrane(o: {
  left: number;
  right: number;
  bigLeft: number;
  bigRight: number;
  channels: number;
  free: boolean;
  seed: number;
}): Membrane {
  const rng = makeRng(o.seed);
  const n = o.left + o.right + o.bigLeft + o.bigRight;
  const m: Membrane = {
    n,
    x: new Float64Array(n),
    y: new Float64Array(n),
    big: new Uint8Array(n),
    width: 2,
    height: 1,
    at: 1,
    channels: o.channels,
    half: 0.02,
    free: o.free,
    D: 0.1,
    rng,
  };
  for (let i = 0; i < n; i++) {
    const big = i >= o.left + o.right;
    const onLeft = big ? i - o.left - o.right < o.bigLeft : i < o.left;
    m.big[i] = big ? 1 : 0;
    m.x[i] = (onLeft ? 0 : 1) + rng.uniform();
    m.y[i] = rng.uniform();
  }
  return m;
}

/** Whether a height is inside one of the evenly spaced channels. */
export function inChannel(m: Membrane, y: number): boolean {
  if (m.channels < 1) return false;
  const pitch = m.height / m.channels;
  return Math.abs(y - (Math.floor(y / pitch) + 0.5) * pitch) < m.half;
}

/** One step of every walker, and, for a free membrane, several tries at a small slide, refused if a walker is in the way. */
export function stepMembrane(m: Membrane, dt: number): void {
  const s = Math.sqrt(2 * m.D * dt);
  let reachLeft = 0;
  let reachRight = m.width;
  for (let i = 0; i < m.n; i++) {
    const before = m.x[i];
    const y0 = m.y[i];
    let x = reflect(before + s * m.rng.gaussian(), m.width);
    const y = reflect(y0 + s * m.rng.gaussian(), m.height);
    const left = before < m.at;
    if (left !== x < m.at) {
      const where = y0 + ((y - y0) * (m.at - before)) / (x - before || 1);
      if (m.free || m.big[i] || !inChannel(m, where)) {
        x = 2 * m.at - x;
        // A long jump reflected past the far wall: stay put instead.
        if (x < 0 || x > m.width || left !== x < m.at) x = before;
      }
    }
    m.x[i] = x;
    m.y[i] = y;
    if (x < m.at) reachLeft = Math.max(reachLeft, x);
    else reachRight = Math.min(reachRight, x);
  }
  if (!m.free) return;
  for (let k = 0; k < 12; k++) {
    const to = m.at + 0.02 * (m.rng.uniform() - 0.5);
    if (to > reachLeft && to <= reachRight && to > 0 && to < m.width) m.at = to;
  }
}

/** Where a sliding membrane settles: mean and spread of its place, as a fraction of the box, with nL and nR walkers on its sides. */
export function slidingMembrane(nL: number, nR: number): { mean: number; spread: number } {
  const a = nL + 1;
  const b = nR + 1;
  return { mean: a / (a + b), spread: Math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1))) };
}

/* ------------------------------------------- A grain in an endless thin gas */

/**
 * A grain in a thin gas whose discs (mass 1) hit the grain but not one
 * another. The surroundings are a torus. A disc that reaches its seam is replaced
 * by a fresh one, coming in at a random place on the seam with a thermal velocity,
 * so the gas far away is always at the set temperature and at rest (nothing the
 * grain does to it comes back round the torus), and the grain never meets a wall.
 */
export interface ThinBath {
  n: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  side: number;
  T: number;
  /** Grain: place counted without wrapping, velocity, mass, and distance between centres at contact. */
  X: number;
  Y: number;
  VX: number;
  VY: number;
  M: number;
  contact: number;
  /** Outside force on the grain. */
  fx: number;
  fy: number;
  t: number;
  rng: Rng;
}

export function createThinBath(o: { n: number; side: number; contact: number; M: number; T: number; seed: number }): ThinBath {
  const rng = makeRng(o.seed);
  const b: ThinBath = {
    n: o.n,
    x: new Float64Array(o.n),
    y: new Float64Array(o.n),
    vx: new Float64Array(o.n),
    vy: new Float64Array(o.n),
    side: o.side,
    T: o.T,
    X: o.side / 2,
    Y: o.side / 2,
    VX: Math.sqrt(o.T / o.M) * rng.gaussian(),
    VY: Math.sqrt(o.T / o.M) * rng.gaussian(),
    M: o.M,
    contact: o.contact,
    fx: 0,
    fy: 0,
    t: 0,
    rng,
  };
  const s = Math.sqrt(o.T);
  for (let i = 0; i < o.n; i++) {
    do {
      b.x[i] = rng.uniform() * o.side;
      b.y[i] = rng.uniform() * o.side;
    } while (Math.hypot(b.x[i] - b.X, b.y[i] - b.Y) < o.contact);
    b.vx[i] = s * rng.gaussian();
    b.vy[i] = s * rng.gaussian();
  }
  return b;
}

/** The friction coefficient kinetic theory gives the grain in this bath. */
export function bathFriction(b: ThinBath): number {
  return thinGasFriction(b.n / (b.side * b.side - Math.PI * b.contact * b.contact), b.contact, b.M, b.T);
}

/** Advance by dt in steps in which the fastest disc moves a sixth of the contact distance. */
export function stepThinBath(b: ThinBath, dt: number): void {
  let remaining = dt;
  while (remaining > 1e-12 * (1 + dt)) {
    let fastest = b.VX * b.VX + b.VY * b.VY;
    for (let i = 0; i < b.n; i++) {
      const s = b.vx[i] * b.vx[i] + b.vy[i] * b.vy[i];
      if (s > fastest) fastest = s;
    }
    const h = Math.min(remaining, b.contact / 6 / Math.sqrt(Math.max(fastest, 1e-12)));
    thinStep(b, h);
    remaining -= h;
  }
}

/** A fresh disc at a random place on the seam, coming in from either side of it with a thermal velocity (weighted by flux). */
function enter(b: ThinBath, i: number): void {
  const { side, rng } = b;
  const s = Math.sqrt(b.T);
  const reach2 = b.contact * b.contact;
  for (let tries = 0; tries < 50; tries++) {
    const inward = s * Math.sqrt(-2 * Math.log(1 - rng.uniform()));
    const along = s * rng.gaussian();
    const place = rng.uniform() * side;
    const edge = rng.int(4);
    const deep = 1e-9 * side;
    const normal = edge & 1 ? -inward : inward;
    const from = edge & 1 ? side - deep : deep;
    b.x[i] = edge < 2 ? from : place;
    b.y[i] = edge < 2 ? place : from;
    b.vx[i] = edge < 2 ? normal : along;
    b.vy[i] = edge < 2 ? along : normal;
    const dx = b.x[i] - b.X - side * Math.round((b.x[i] - b.X) / side);
    const dy = b.y[i] - b.Y - side * Math.round((b.y[i] - b.Y) / side);
    if (dx * dx + dy * dy >= reach2) return;
  }
}

function thinStep(b: ThinBath, h: number): void {
  const { n, x, y, vx, vy, side, contact, M } = b;
  // Half the push before the move and half after.
  b.VX += (0.5 * h * b.fx) / M;
  b.VY += (0.5 * h * b.fy) / M;
  b.X += b.VX * h;
  b.Y += b.VY * h;
  const reach2 = contact * contact;
  for (let i = 0; i < n; i++) {
    x[i] += vx[i] * h;
    y[i] += vy[i] * h;
    if (x[i] < 0 || x[i] >= side || y[i] < 0 || y[i] >= side) enter(b, i);
    let dx = x[i] - b.X;
    let dy = y[i] - b.Y;
    dx -= side * Math.round(dx / side);
    dy -= side * Math.round(dy / side);
    const d2 = dx * dx + dy * dy;
    if (d2 >= reach2) continue;
    const wx = vx[i] - b.VX;
    const wy = vy[i] - b.VY;
    const closing = dx * wx + dy * wy;
    if (closing >= 0) continue;
    // Back to the instant of contact, bounce, forward again.
    const w2 = wx * wx + wy * wy;
    const tau = Math.min(h, (closing + Math.sqrt(Math.max(0, closing * closing - w2 * (d2 - reach2)))) / w2);
    const cx = dx - wx * tau;
    const cy = dy - wy * tau;
    const length = Math.hypot(cx, cy) || contact;
    const nx = cx / length;
    const ny = cy / length;
    const push = (2 * (wx * nx + wy * ny)) / (1 + 1 / M);
    x[i] -= push * nx * tau;
    y[i] -= push * ny * tau;
    vx[i] -= push * nx;
    vy[i] -= push * ny;
    b.VX += (push / M) * nx;
    b.VY += (push / M) * ny;
    b.X += (push / M) * nx * tau;
    b.Y += (push / M) * ny * tau;
  }
  b.VX += (0.5 * h * b.fx) / M;
  b.VY += (0.5 * h * b.fy) / M;
  b.t += h;
}

/**
 * The Einstein relation measured: one grain left alone (its spread gives D) and
 * an identical one pulled (its steady speed gives the mobility μ = speed ÷ force).
 */
export interface EinsteinTrial {
  T: number;
  contact: number;
  left: ThinBath;
  pulled: ThinBath;
  force: number;
  /** Length of one stretch of time: many times the grain's velocity memory. */
  stretch: number;
  squares: number[];
  speeds: number[];
}

export function createEinsteinTrial(T: number, contact: number, seed: number): EinsteinTrial {
  const make = (s: number) => createThinBath({ n: 240, side: 1, contact, M: 12, T, seed: s });
  const left = make(seed);
  const pulled = make(seed + 50_021);
  const friction = bathFriction(left);
  const memory = left.M / friction;
  // Pulled to about an eighth of a disc's thermal speed, where drag is still proportional to speed.
  pulled.fx = 0.125 * Math.sqrt(T) * friction;
  pulled.VX += 0.125 * Math.sqrt(T);
  stepThinBath(left, 6 * memory);
  stepThinBath(pulled, 6 * memory);
  return { T, contact, left, pulled, force: pulled.fx, stretch: 12 * memory, squares: [], speeds: [] };
}

/** One more stretch of both runs. */
export function runEinsteinTrial(e: EinsteinTrial): void {
  const { left, pulled, stretch } = e;
  const x = left.X;
  const y = left.Y;
  const p = pulled.X;
  stepThinBath(left, stretch);
  stepThinBath(pulled, stretch);
  // Undo the ballistic start of each stretch: over t = 12τ the variance is 2D(t − τ(1 − e^{−12})).
  const effective = 2 * stretch * (1 - 1 / 12);
  e.squares.push(((left.X - x) ** 2 + (left.Y - y) ** 2) / (2 * effective));
  e.speeds.push((pulled.X - p) / stretch);
}

export interface EinsteinResult {
  D: number;
  dError: number;
  mobility: number;
  mError: number;
  ratio: number;
  rError: number;
}

export function einsteinResult(e: EinsteinTrial): EinsteinResult {
  const [D, dError] = meanWithError(e.squares, 6);
  const [speed, sError] = meanWithError(e.speeds, 6);
  const mobility = speed / e.force;
  const mError = sError / e.force;
  const ratio = D / mobility;
  return { D, dError, mobility, mError, ratio, rError: Math.abs(ratio) * Math.hypot(dError / D, mError / mobility) };
}

/** Green–Kubo: the area under a correlation function known at equally spaced lags from 0, by the trapezium rule. */
export function runningIntegral(values: ArrayLike<number>, dt: number): number[] {
  const out: number[] = [0];
  for (let i = 1; i < values.length; i++) out.push(out[i - 1] + 0.5 * dt * (values[i] + values[i - 1]));
  return out;
}

/* ---------------------------------------------------------------- Spectra */

/** In-place fast Fourier transform; the length must be a power of two. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const a = (-2 * Math.PI) / size;
    for (let k = 0; k < size / 2; k++) {
      const c = Math.cos(a * k);
      const s = Math.sin(a * k);
      for (let i = k; i < n; i += size) {
        const j = i + size / 2;
        const tr = re[j] * c - im[j] * s;
        const ti = re[j] * s + im[j] * c;
        re[j] = re[i] - tr;
        im[j] = im[i] - ti;
        re[i] += tr;
        im[i] += ti;
      }
    }
  }
}

/** One-sided power spectrum of a stretch of samples dt apart (a power of two of them): entry k is at frequency k/(n dt), and the entries times the frequency spacing sum to the mean square. */
export function periodogram(samples: ArrayLike<number>, dt: number): Float64Array {
  const n = samples.length;
  const re = Float64Array.from(samples);
  const im = new Float64Array(n);
  fft(re, im);
  const out = new Float64Array(n / 2 + 1);
  for (let k = 0; k <= n / 2; k++) {
    out[k] = ((re[k] * re[k] + im[k] * im[k]) * dt * (k === 0 || k === n / 2 ? 1 : 2)) / n;
  }
  return out;
}

/** One-sided spectrum of a trapped grain: 4σ²τ/(1 + (2πfτ)²), a Lorentzian with its corner at 1/2πτ. */
export function lorentzian(f: number, tau: number, variance: number): number {
  return (4 * variance * tau) / (1 + (2 * Math.PI * f * tau) ** 2);
}

/** The same motion seen only every dt: the exact spectrum of the samples, which bends up towards the highest frequency. */
export function sampledLorentzian(f: number, dt: number, tau: number, variance: number): number {
  const c = Math.exp(-dt / tau);
  return (2 * dt * variance * (1 - c * c)) / (1 - 2 * c * Math.cos(2 * Math.PI * f * dt) + c * c);
}

/* ------------------------------------------------------ Johnson noise (SI) */

/** Mean square noise voltage of a resistor within a band of width Δf, V². */
export function johnsonSquare(R: number, T: number, band: number): number {
  return 4 * K_B * T * R * band;
}

/** Mean square of a noisy voltage seen for a time: 2 × band × duration independent samples, plus the amplifier's own noise (V²). */
export function johnsonReading(
  o: { R: number; T: number; band: number; duration: number; amplifier: number },
  rng: Rng,
): { square: number; error: number } {
  const n = Math.max(8, Math.round(2 * o.band * o.duration));
  const s2 = johnsonSquare(o.R, o.T, o.band) + o.amplifier;
  let sum = 0;
  if (n > 5000) sum = n + Math.sqrt(2 * n) * rng.gaussian(); // the sum of so many squares is itself Gaussian
  else for (let i = 0; i < n; i++) sum += rng.gaussian() ** 2;
  const square = (s2 * sum) / n;
  return { square, error: square * Math.sqrt(2 / n) };
}

/** A straight line through points with errors: intercept, slope and the slope's error. NaN without two different x. */
export function fitLine(points: readonly { x: number; y: number; error: number }[]): { intercept: number; slope: number; error: number } {
  let s = 0;
  let sx = 0;
  let sy = 0;
  for (const p of points) {
    const w = 1 / (p.error * p.error);
    s += w;
    sx += w * p.x;
    sy += w * p.y;
  }
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    const w = 1 / (p.error * p.error);
    sxx += w * (p.x - sx / s) ** 2;
    sxy += w * (p.x - sx / s) * p.y;
  }
  if (!(sxx > 0)) return { intercept: NaN, slope: NaN, error: NaN };
  const slope = sxy / sxx;
  return { intercept: (sy - slope * sx) / s, slope, error: Math.sqrt(1 / sxx) };
}

/**
 * The same for readings whose errors are fixed fractions of what they measure.
 * The weights are worked out from the fitted line and not from the readings, or
 * those that happen to be low would count for more and drag the line down.
 */
export function fitNoise(points: readonly { x: number; y: number; error: number }[]): { intercept: number; slope: number; error: number } {
  let fit = fitLine(points);
  for (let pass = 0; pass < 4 && Number.isFinite(fit.slope); pass++) {
    const { intercept, slope } = fit;
    fit = fitLine(points.map((p) => ({ ...p, error: (p.error / p.y) * Math.max(0.2 * p.y, intercept + slope * p.x) })));
  }
  return fit;
}

/* ------------------------------------------------------- A flashing ratchet */

/** A sawtooth of height V (in kT) and period 1: low at 0, high at `peak`. D = 1. A load pulls backwards with force `load` (in kT per period). */
export interface RatchetShape {
  V: number;
  peak: number;
  load: number;
}

export function sawtooth(x: number, { V, peak }: RatchetShape): number {
  const u = x - Math.floor(x);
  return u < peak ? (V * u) / peak : (V * (1 - u)) / (1 - peak);
}

/** Every walker takes one short step, with the sawtooth on or off. */
export function stepRatchet(x: Float64Array, shape: RatchetShape, on: boolean, dt: number, rng: Rng): void {
  const s = Math.sqrt(2 * dt);
  const up = -shape.V / shape.peak;
  const down = shape.V / (1 - shape.peak);
  for (let i = 0; i < x.length; i++) {
    const u = x[i] - Math.floor(x[i]);
    const force = (on ? (u < shape.peak ? up : down) : 0) - shape.load;
    x[i] += force * dt + s * rng.gaussian();
  }
}

/** Average energy of the walkers in the sawtooth, in kT. */
export function ratchetEnergy(x: Float64Array, shape: RatchetShape): number {
  let e = 0;
  for (let i = 0; i < x.length; i++) e += sawtooth(x[i], shape);
  return x.length ? e / x.length : 0;
}

/**
 * Steady state of the flashing ratchet, from the diffusion equation on a ring
 * of cells: how far a walker moves per cycle, on average, in periods, and how
 * much energy switching the sawtooth puts in, in kT per walker per cycle.
 */
export function ratchetPrediction(shape: RatchetShape, onTime: number, offTime: number): { shift: number; energyIn: number } {
  const N = 60;
  const on = onTime > 0 ? propagator(shape, true, onTime, N) : identity(N + 1);
  const off = offTime > 0 ? propagator(shape, false, offTime, N) : identity(N + 1);
  const cycle = multiply(on, off, N + 1);
  // Distribution after very many cycles; column N collects the displacement and is left out.
  let settled: Float64Array = cycle.slice();
  for (let k = 0; k < 14; k++) settled = multiply(settled, settled, N + 1);
  const p = new Float64Array(N + 1);
  let total = 0;
  for (let j = 0; j < N; j++) {
    p[j] = settled[j];
    total += p[j];
  }
  for (let j = 0; j < N; j++) p[j] /= total;
  const afterOn = apply(p, on, N + 1);
  let start = 0;
  let end = 0;
  for (let j = 0; j < N; j++) {
    const U = sawtooth((j + 0.5) / N, shape);
    start += p[j] * U;
    end += afterOn[j] * U;
  }
  const after = apply(p, cycle, N + 1);
  return { shift: after[N], energyIn: start - end };
}

function identity(size: number): Float64Array {
  const m = new Float64Array(size * size);
  for (let i = 0; i < size; i++) m[i * size + i] = 1;
  return m;
}

function multiply(a: Float64Array, b: Float64Array, size: number): Float64Array {
  const out = new Float64Array(size * size);
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < size; k++) {
      const v = a[i * size + k];
      if (v === 0) continue;
      for (let j = 0; j < size; j++) out[i * size + j] += v * b[k * size + j];
    }
  }
  return out;
}

function apply(p: Float64Array, m: Float64Array, size: number): Float64Array {
  const out = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    if (p[i] === 0) continue;
    for (let j = 0; j < size; j++) out[j] += p[i] * m[i * size + j];
  }
  return out;
}

/** Probability of going from cell i (row) to cell j in time t; the extra column is the displacement gathered from cell i. */
function propagator(shape: RatchetShape, on: boolean, t: number, N: number): Float64Array {
  const size = N + 1;
  const dx = 1 / N;
  const rates = new Float64Array(size * size);
  let largest = 0;
  for (let i = 0; i < N; i++) {
    const here = on ? sawtooth((i + 0.5) * dx, shape) : 0;
    let out = 0;
    for (const s of [1, -1]) {
      const there = on ? sawtooth((i + 0.5 + s) * dx, shape) : 0;
      const rate = bernoulli(there - here + s * shape.load * dx) / (dx * dx);
      rates[i * size + ((i + s + N) % N)] += rate;
      rates[i * size + N] += s * dx * rate;
      out += rate;
    }
    rates[i * size + i] -= out;
    largest = Math.max(largest, out);
  }
  // Exponential by scaling and squaring.
  const halvings = Math.max(0, Math.ceil(Math.log2(largest * t * 4)));
  const h = t / 2 ** halvings;
  let sum = identity(size);
  let term = identity(size);
  for (let k = 1; k <= 8; k++) {
    term = multiply(term, rates, size);
    for (let i = 0; i < term.length; i++) {
      term[i] *= h / k;
      sum[i] += term[i];
    }
  }
  for (let k = 0; k < halvings; k++) sum = multiply(sum, sum, size);
  return sum;
}
