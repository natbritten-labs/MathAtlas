/**
 * The arrow of time: an exactly reversible gas, Ehrenfest's urns, Kac's ring,
 * and the toys behind "Which Way Is the Film Running?".
 *
 * The gas is of soft discs moved by the velocity Verlet rule. Positions and
 * displacements per step are whole numbers of a tiny unit of length, and every
 * force is rounded to a whole number before it is added on (the idea of
 * Levesque and Verlet, 1993). Additions of whole numbers below 2^53 are exact,
 * so reversing every velocity retraces the motion bit for bit. The ordinary
 * version is the same code without the rounding. Forces use only + − × ÷, whose
 * results are fixed by the floating-point standard.
 */
import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { C_LIGHT, H_PLANCK, K_B } from './constants';

/* ------------------------------------------------------------------ the gas */

/** The length of one unit of position, in box units. */
export const GRAIN = 2 ** -50;
/** Height of the repulsive core, in units of kT (the temperature is 1). */
const CORE = 20;

export type GasStart = 'corner' | 'ring' | 'halves' | 'left' | 'whole';

export interface ReversibleGas {
  n: number;
  /** Whole-number arithmetic, or ordinary floating point. */
  exact: boolean;
  width: number;
  height: number;
  /** Radius as drawn. Discs begin to push at a separation of 2.5 radii. */
  radius: number;
  /** Time per step. */
  dt: number;
  /** Positions, and displacements per step, in units of GRAIN. */
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  kind: Uint8Array;
  steps: number;
  /** Temperature of the walls, if they are a heat bath. */
  bath: number | null;
  rng: Rng;
  kx: Float64Array;
  ky: Float64Array;
  head: Int32Array;
  next: Int32Array;
  cols: number;
  rows: number;
}

export interface ReversibleGasOptions {
  n: number;
  radius: number;
  start: GasStart;
  seed: number;
  exact?: boolean;
  bath?: number | null;
  width?: number;
  height?: number;
}

const wholeNumber = (v: number) => (v < 0 ? -Math.floor(0.5 - v) : Math.floor(v + 0.5));

/** Whether a fresh disc may be put at (x, y) under the chosen start. */
function allowed(start: GasStart, x: number, y: number, width: number, height: number): boolean {
  if (start === 'corner') return x < 0.36 * width && y < 0.55 * height;
  if (start === 'left') return x < 0.5 * width;
  if (start === 'ring') {
    const r = Math.hypot(x - width / 2, y - height / 2);
    return r > 0.24 * height && r < 0.42 * height;
  }
  return true;
}

export function createReversibleGas({
  n,
  radius,
  start,
  seed,
  exact = true,
  bath = null,
  width = 1.5,
  height = 1,
}: ReversibleGasOptions): ReversibleGas {
  const rng = makeRng(seed);
  const sigma = 2.5 * radius;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  let gap = 0.92 * sigma;
  for (let i = 0; i < n; i++) {
    for (let attempt = 1; ; attempt++) {
      const px = radius + rng.uniform() * (width - 2 * radius);
      const py = radius + rng.uniform() * (height - 2 * radius);
      let ok = allowed(start, px, py, width, height);
      for (let j = 0; ok && j < i; j++) ok = (px - x[j]) ** 2 + (py - y[j]) ** 2 > gap * gap;
      if (ok) {
        x[i] = px;
        y[i] = py;
        break;
      }
      if (attempt % 4000 === 0) gap *= 0.97;
    }
  }
  const dt = sigma / 60;
  const cols = Math.max(1, Math.floor(width / sigma));
  const rows = Math.max(1, Math.floor(height / sigma));
  const gas: ReversibleGas = {
    n,
    exact,
    width,
    height,
    radius,
    dt,
    x: x.map((v) => wholeNumber(v / GRAIN)),
    y: y.map((v) => wholeNumber(v / GRAIN)),
    vx: new Float64Array(n).map(() => wholeNumber((rng.gaussian() * dt) / GRAIN)),
    vy: new Float64Array(n).map(() => wholeNumber((rng.gaussian() * dt) / GRAIN)),
    kind: Uint8Array.from(x, (v) => (start === 'halves' && v >= width / 2 ? 1 : 0)),
    steps: 0,
    bath,
    rng,
    kx: new Float64Array(n),
    ky: new Float64Array(n),
    head: new Int32Array(cols * rows),
    next: new Int32Array(n),
    cols,
    rows,
  };
  findKicks(gas);
  return gas;
}

/** A separate copy of a gas, sharing only its random numbers. */
export function copyGas(gas: ReversibleGas): ReversibleGas {
  return {
    ...gas,
    x: gas.x.slice(),
    y: gas.y.slice(),
    vx: gas.vx.slice(),
    vy: gas.vy.slice(),
    kind: gas.kind.slice(),
    kx: gas.kx.slice(),
    ky: gas.ky.slice(),
    head: gas.head.slice(),
    next: gas.next.slice(),
  };
}

/**
 * Half of each disc's change of displacement per step, from the present
 * positions alone. Each pair's push is made a whole number before it is added
 * to either disc, so the sums are exact, in any order, and momentum balances.
 */
function findKicks(gas: ReversibleGas): void {
  const { n, exact, x, y, kx, ky, head, next, cols, rows, dt } = gas;
  const sigma = (2.5 * gas.radius) / GRAIN;
  const sigma2 = sigma * sigma;
  const pair = ((dt * dt) / 2) * ((6 * CORE) / (2.5 * gas.radius) ** 2);
  const reach = gas.radius / GRAIN;
  // The walls push with (3 CORE/reach³)(penetration)²: 20 kT to bring a centre to the wall.
  const wall = (((dt * dt) / 2) * 3 * CORE * GRAIN) / gas.radius ** 3;
  const w = gas.width / GRAIN;
  const h = gas.height / GRAIN;
  kx.fill(0);
  ky.fill(0);
  head.fill(-1);
  const toCol = cols / w;
  const toRow = rows / h;
  const push = (depth: number) => {
    const k = wall * depth * depth;
    return exact ? wholeNumber(k) : k;
  };
  for (let i = 0; i < n; i++) {
    if (x[i] < reach) kx[i] += push(reach - x[i]);
    if (x[i] > w - reach) kx[i] -= push(x[i] - (w - reach));
    if (y[i] < reach) ky[i] += push(reach - y[i]);
    if (y[i] > h - reach) ky[i] -= push(y[i] - (h - reach));
    const c = Math.min(cols - 1, Math.max(0, Math.floor(x[i] * toCol)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(y[i] * toRow)));
    for (let dr = -1; dr <= 1; dr++) {
      if (r + dr < 0 || r + dr >= rows) continue;
      for (let dc = -1; dc <= 1; dc++) {
        if (c + dc < 0 || c + dc >= cols) continue;
        // Only discs already filed are found, so each pair is met once.
        for (let j = head[(r + dr) * cols + c + dc]; j >= 0; j = next[j]) {
          const dx = x[i] - x[j];
          const dy = y[i] - y[j];
          const s = (dx * dx + dy * dy) / sigma2;
          if (s >= 1) continue;
          const f = pair * (1 - s) * (1 - s);
          const fx = exact ? wholeNumber(f * dx) : f * dx;
          const fy = exact ? wholeNumber(f * dy) : f * dy;
          kx[i] += fx;
          ky[i] += fy;
          kx[j] -= fx;
          ky[j] -= fy;
        }
      }
    }
    next[i] = head[r * cols + c];
    head[r * cols + c] = i;
  }
}

/** Advance by a whole number of steps of the velocity Verlet rule. */
export function stepReversible(gas: ReversibleGas, steps: number): void {
  const { n, x, y, vx, vy, kx, ky } = gas;
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) {
      vx[i] += kx[i];
      vy[i] += ky[i];
      x[i] += vx[i];
      y[i] += vy[i];
    }
    findKicks(gas);
    if (gas.bath === null) {
      for (let i = 0; i < n; i++) {
        vx[i] += kx[i];
        vy[i] += ky[i];
      }
    } else finishAtBath(gas, gas.bath);
    gas.steps++;
  }
}

/** The second half-kick with heat-bath walls: a disc that has just come out of a wall's reach leaves with a fresh thermal velocity. */
function finishAtBath(gas: ReversibleGas, temperature: number): void {
  const { n, x, y, vx, vy, kx, ky, rng, exact } = gas;
  const reach = gas.radius / GRAIN;
  const w = gas.width / GRAIN;
  const h = gas.height / GRAIN;
  const unit = (Math.sqrt(temperature) * gas.dt) / GRAIN;
  const fresh = (v: number) => (exact ? wholeNumber(v * unit) : v * unit);
  const away = () => Math.sqrt(-2 * Math.log(1 - rng.uniform()));
  for (let i = 0; i < n; i++) {
    // Here vx and vy are the displacements just made, so x − vx is where the disc was.
    const fromX = x[i] - vx[i];
    const fromY = y[i] - vy[i];
    const left = fromX < reach && x[i] >= reach;
    const right = fromX > w - reach && x[i] <= w - reach;
    const bottom = fromY < reach && y[i] >= reach;
    const top = fromY > h - reach && y[i] <= h - reach;
    vx[i] += kx[i];
    vy[i] += ky[i];
    if (left || right) {
      vx[i] = fresh(left ? away() : -away());
      vy[i] = fresh(rng.gaussian());
    } else if (bottom || top) {
      vy[i] = fresh(bottom ? away() : -away());
      vx[i] = fresh(rng.gaussian());
    }
  }
}

export function reverseVelocities(gas: ReversibleGas): void {
  for (let i = 0; i < gas.n; i++) {
    gas.vx[i] = 0 - gas.vx[i];
    gas.vy[i] = 0 - gas.vy[i];
  }
}

/** Move one disc sideways by a fraction of its radius, and by at least one unit. Returns the shift in box units. */
export function nudge(gas: ReversibleGas, i: number, fraction: number): number {
  const units = Math.max(1, wholeNumber((fraction * gas.radius) / GRAIN));
  const direction = gas.x[i] * GRAIN < gas.width / 2 ? 1 : -1;
  gas.x[i] += direction * units;
  findKicks(gas);
  return units * GRAIN;
}

/** Total energy in units of kT: kinetic, plus the springiness of every contact. */
export function totalEnergy(gas: ReversibleGas): number {
  const scale = GRAIN / gas.dt;
  const sigma2 = ((2.5 * gas.radius) / GRAIN) ** 2;
  const reach = gas.radius / GRAIN;
  const w = gas.width / GRAIN;
  const h = gas.height / GRAIN;
  const wall = (depth: number) => (depth > 0 ? CORE * (depth / reach) ** 3 : 0);
  let e = 0;
  for (let i = 0; i < gas.n; i++) {
    e += ((gas.vx[i] * scale) ** 2 + (gas.vy[i] * scale) ** 2) / 2;
    e += wall(reach - gas.x[i]) + wall(gas.x[i] - w + reach) + wall(reach - gas.y[i]) + wall(gas.y[i] - h + reach);
    for (let j = 0; j < i; j++) {
      const s = ((gas.x[i] - gas.x[j]) ** 2 + (gas.y[i] - gas.y[j]) ** 2) / sigma2;
      if (s < 1) e += CORE * (1 - s) ** 3;
    }
  }
  return e;
}

/** How many of the 4n coordinates of `gas` equal those of `other` exactly, with its velocities reversed. */
export function restoredCoordinates(gas: ReversibleGas, other: ReversibleGas): number {
  let same = 0;
  for (let i = 0; i < gas.n; i++) {
    if (gas.x[i] === other.x[i]) same++;
    if (gas.y[i] === other.y[i]) same++;
    if (gas.vx[i] === 0 - other.vx[i]) same++;
    if (gas.vy[i] === 0 - other.vy[i]) same++;
  }
  return same;
}

export interface Snapshot {
  x: Float64Array;
  y: Float64Array;
}

export const snapshot = (gas: ReversibleGas): Snapshot => ({ x: gas.x.slice(), y: gas.y.slice() });

/** Distance of each disc from where a snapshot has it, in radii. */
export function strays(gas: ReversibleGas, at: Snapshot): Float64Array {
  const out = new Float64Array(gas.n);
  const unit = GRAIN / gas.radius;
  for (let i = 0; i < gas.n; i++) out[i] = Math.hypot(gas.x[i] - at.x[i], gas.y[i] - at.y[i]) * unit;
  return out;
}

/* --------------------------------------------------- entropy by counting cells */

const LN_FACTORIAL: number[] = [0];
/** ln k! */
function lnFactorial(k: number): number {
  for (let i = LN_FACTORIAL.length; i <= k; i++) LN_FACTORIAL.push(LN_FACTORIAL[i - 1] + Math.log(i));
  return LN_FACTORIAL[k];
}

/** ln of the number of ways to deal labelled things into cells with these counts. */
export function lnWays(counts: ArrayLike<number>): number {
  let total = 0;
  let s = 0;
  for (let c = 0; c < counts.length; c++) {
    total += counts[c];
    s -= lnFactorial(counts[c]);
  }
  return s + lnFactorial(total);
}

/** The grid of cells in which positions are counted. */
export const CELL_COLS = 6;
export const CELL_ROWS = 4;

/** Coarse-grained entropy of the positions, in units of k: each colour counted separately. */
export function positionEntropy(gas: ReversibleGas): number {
  const kinds = [new Int32Array(CELL_COLS * CELL_ROWS), new Int32Array(CELL_COLS * CELL_ROWS)];
  const toCol = (CELL_COLS * GRAIN) / gas.width;
  const toRow = (CELL_ROWS * GRAIN) / gas.height;
  for (let i = 0; i < gas.n; i++) {
    const c = Math.min(CELL_COLS - 1, Math.max(0, Math.floor(gas.x[i] * toCol)));
    const r = Math.min(CELL_ROWS - 1, Math.max(0, Math.floor(gas.y[i] * toRow)));
    kinds[gas.kind[i]][r * CELL_COLS + c]++;
  }
  return lnWays(kinds[0]) + lnWays(kinds[1]);
}

/** Average of that entropy if every disc were in a cell chosen at random: groups of the given sizes, in `cells` cells. */
export function expectedEntropy(groups: number[], cells = CELL_COLS * CELL_ROWS): number {
  let s = 0;
  for (const n of groups) {
    s += lnFactorial(n);
    for (let k = 0; k <= n; k++) {
      const ln = lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k) + (n - k) * Math.log(1 - 1 / cells) - k * Math.log(cells);
      s -= cells * Math.exp(ln) * lnFactorial(k);
    }
  }
  return s;
}

/* ------------------------------------------------------ how a nudge spreads */

/** Steps between recorded moments. */
export const RECORD = 10;

export interface DamagePoint {
  /** Time since the velocities were reversed. */
  t: number;
  /** Root-mean-square distance from the true return, in radii. */
  rms: number;
  /** Discs more than one radius from it. */
  lost: number;
}

/**
 * Let a gas spread, reverse it, spoil the return (a nudge of one disc, or
 * ordinary arithmetic), and record how far it strays from the exact return.
 */
export interface DamageRun {
  out: ReversibleGas;
  back: ReversibleGas | null;
  history: Snapshot[];
  points: DamagePoint[];
  fraction: number | 'float';
  outSteps: number;
  done: boolean;
}

export function createDamageRun(options: ReversibleGasOptions, time: number, fraction: number | 'float'): DamageRun {
  const out = createReversibleGas({ ...options, exact: fraction !== 'float' });
  return { out, back: null, history: [snapshot(out)], points: [], fraction, outSteps: RECORD * Math.round(time / out.dt / RECORD), done: false };
}

/** Advance by one recorded slice. */
export function advanceDamage(run: DamageRun): void {
  if (run.done) return;
  const { out, history } = run;
  if (!run.back) {
    stepReversible(out, RECORD);
    history.push(snapshot(out));
    if (out.steps < run.outSteps) return;
    run.back = copyGas(out);
    reverseVelocities(run.back);
    if (run.fraction !== 'float') nudge(run.back, middleDisc(run.back), run.fraction);
    run.back.steps = 0;
    return;
  }
  const { back } = run;
  stepReversible(back, RECORD);
  const at = history[history.length - 1 - back.steps / RECORD];
  const d = strays(back, at);
  let sum = 0;
  let lost = 0;
  for (const v of d) {
    sum += v * v;
    if (v > 1) lost++;
  }
  run.points.push({ t: back.steps * back.dt, rms: Math.sqrt(sum / back.n), lost });
  run.done = back.steps >= run.outSteps;
}

/** The disc nearest the middle of the box. */
export function middleDisc(gas: ReversibleGas): number {
  const distance = (i: number) => Math.hypot(gas.x[i] * GRAIN - gas.width / 2, gas.y[i] * GRAIN - gas.height / 2);
  let best = 0;
  for (let i = 1; i < gas.n; i++) if (distance(i) < distance(best)) best = i;
  return best;
}

/** Growth rate of a small stray (slope of ln rms against time) while it lies between two sizes. */
export function growthRate(points: DamagePoint[], from = 1e-7, to = 1e-2): number {
  const used = points.filter((p) => p.rms > from && p.rms < to);
  if (used.length < 5) return NaN;
  const n = used.length;
  const mt = used.reduce((s, p) => s + p.t, 0) / n;
  const ml = used.reduce((s, p) => s + Math.log(p.rms), 0) / n;
  let a = 0;
  let b = 0;
  for (const p of used) {
    a += (p.t - mt) * (Math.log(p.rms) - ml);
    b += (p.t - mt) ** 2;
  }
  return a / b;
}

/* --------------------------------------------------------- Ehrenfest's urns */

/** Exact mean count in the first urn after t ticks. */
export const urnMean = (n: number, start: number, t: number) => n / 2 + (start - n / 2) * (1 - 2 / n) ** t;

/** Exact variance of that count. */
export function urnVariance(n: number, start: number, t: number): number {
  const d = start - n / 2;
  return Math.max(0, n / 4 + (d * d - n / 4) * (1 - 4 / n) ** t - (d * (1 - 2 / n) ** t) ** 2);
}

/** Stationary probability of k balls in the first urn: the binomial. */
export const urnStationary = (n: number, k: number) =>
  Math.exp(lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k) - n * Math.LN2);

/** log₁₀ of the mean number of ticks between visits to k. */
export const log10Recurrence = (n: number, k: number) =>
  (n * Math.LN2 - lnFactorial(n) + lnFactorial(k) + lnFactorial(n - k)) / Math.LN10;

export interface Urns {
  n: number;
  /** Which urn each ball is in: 1 for the first. */
  first: Uint8Array;
  count: number;
  t: number;
  /** Visits to each count, after each tick. */
  visits: Float64Array;
  /** Gaps between visits to "all in the first urn". */
  fullAt: number | null;
  gaps: { n: number; sum: number; square: number };
  rng: Rng;
}

export function createUrns(n: number, count: number, seed: number): Urns {
  const first = new Uint8Array(n);
  first.fill(1, 0, count);
  return { n, first, count, t: 0, visits: new Float64Array(n + 1), fullAt: count === n ? 0 : null, gaps: { n: 0, sum: 0, square: 0 }, rng: makeRng(seed) };
}

export function tickUrns(urns: Urns): number {
  const i = urns.rng.int(urns.n);
  urns.first[i] ^= 1;
  urns.count += urns.first[i] ? 1 : -1;
  urns.t++;
  urns.visits[urns.count]++;
  if (urns.count === urns.n) {
    if (urns.fullAt !== null) {
      const gap = urns.t - urns.fullAt;
      urns.gaps.n++;
      urns.gaps.sum += gap;
      urns.gaps.square += gap * gap;
    }
    urns.fullAt = urns.t;
  }
  return i;
}

/**
 * The average course of the urns before and after every moment at which the
 * count is `level`. Exactly: n/2 + (level − n/2)(1 − 2/n)^|τ|, both ways.
 */
export interface Fluctuations {
  urns: Urns;
  level: number;
  /** Ticks shown each side, and ticks between recorded lags. */
  reach: number;
  stride: number;
  ring: Int32Array;
  sum: Float64Array;
  count: number;
  /** Whole-run and per-batch totals of (after − before), for an error bar. */
  batchSum: number;
  batchCount: number;
  batches: number[];
  latest: Int32Array | null;
  warm: number;
}

const BATCH = 20;

export function createFluctuations(n: number, level: number, seed: number): Fluctuations {
  const reach = 2 * n;
  const stride = Math.max(1, Math.round(reach / 50));
  const lags = Math.floor(reach / stride);
  return {
    urns: createUrns(n, Math.round(n / 2), seed),
    level,
    reach: lags * stride,
    stride,
    ring: new Int32Array(2 * lags * stride + 1),
    sum: new Float64Array(2 * lags + 1),
    count: 0,
    batchSum: 0,
    batchCount: 0,
    batches: [],
    latest: null,
    warm: 0,
  };
}

export function tickFluctuations(f: Fluctuations): void {
  tickUrns(f.urns);
  const size = f.ring.length;
  const t = f.urns.t;
  f.ring[t % size] = f.urns.count;
  if (++f.warm < 10 * size) return;
  if (f.ring[(t - f.reach) % size] !== f.level) return;
  const lags = f.reach / f.stride;
  let asymmetry = 0;
  for (let k = -lags; k <= lags; k++) {
    const v = f.ring[(t - f.reach + k * f.stride) % size];
    f.sum[k + lags] += v;
    asymmetry += k > 0 ? v : k < 0 ? -v : 0;
  }
  f.count++;
  f.batchSum += asymmetry / lags;
  // Neighbouring visits are correlated: close a batch only when there are enough of them.
  if (++f.batchCount >= BATCH * Math.max(1, Math.round(f.urns.n * urnStationary(f.urns.n, f.level)))) {
    f.batches.push(f.batchSum / f.batchCount);
    f.batchSum = 0;
    f.batchCount = 0;
  }
  const latest = new Int32Array(2 * lags + 1);
  for (let k = -lags; k <= lags; k++) latest[k + lags] = f.ring[(t - f.reach + k * f.stride) % size];
  f.latest = latest;
}

/** Mean and standard error of a list of batch means. */
export function meanAndError(values: ArrayLike<number>): [number, number] {
  const n = values.length;
  if (n < 2) return [n === 1 ? values[0] : NaN, NaN];
  let m = 0;
  for (let i = 0; i < n; i++) m += values[i] / n;
  let v = 0;
  for (let i = 0; i < n; i++) v += (values[i] - m) ** 2;
  return [m, Math.sqrt(v / (n - 1) / n)];
}

/* -------------------------------------------------------------- Kac's ring */

export interface KacRing {
  n: number;
  /** Which edges flip the ball that crosses them: edge i joins site i to site i + 1. */
  marked: Uint8Array;
  /** Colour at each site: 0 white, 1 black. */
  black: Uint8Array;
  t: number;
}

export function createKacRing(n: number, share: number, seed: number): KacRing {
  const rng = makeRng(seed);
  return { n, marked: Uint8Array.from({ length: n }, () => (rng.uniform() < share ? 1 : 0)), black: new Uint8Array(n), t: 0 };
}

/** One tick: every ball moves one site on (or back), changing colour if it crosses a marked edge. */
export function tickKac(ring: KacRing, direction: 1 | -1 = 1): void {
  const { n, marked } = ring;
  const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (direction === 1) next[(i + 1) % n] = ring.black[i] ^ marked[i];
    else next[i] = ring.black[(i + 1) % n] ^ marked[i];
  }
  ring.black = next;
  ring.t += direction;
}

/** (white − black)/n. */
export function kacBalance(ring: KacRing): number {
  let black = 0;
  for (const b of ring.black) black += b;
  return 1 - (2 * black) / ring.n;
}

/** The balance at tick t of a ring that started all white, from its marks alone. */
export function kacBalanceAt(marked: Uint8Array, t: number): number {
  const n = marked.length;
  const steps = ((t % (2 * n)) + 2 * n) % (2 * n);
  let parity = 0;
  for (let i = 0; i < steps; i++) parity ^= marked[i % n];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += parity ? -1 : 1;
    parity ^= marked[i] ^ marked[(i + steps) % n];
  }
  return sum / n;
}

/** Average of the balance over random marks: exact, and the "molecular chaos" guess that forgets a ball meets a mark twice. */
export const kacAverage = (n: number, share: number, t: number) => {
  const s = ((t % (2 * n)) + 2 * n) % (2 * n);
  return (1 - 2 * share) ** (s <= n ? s : 2 * n - s);
};
export const kacChaos = (share: number, t: number) => (1 - 2 * share) ** Math.abs(t);

/* -------------------------------------------------------------------- films */

export interface Film {
  gas: ReversibleGas;
  frames: Float32Array[];
  /** Discs in the left half in each frame. */
  left: number[];
  stepsPerFrame: number;
  length: number;
  /** Unrecorded steps still to run before the film starts. */
  waiting: number;
}

const FILM_RADIUS: Record<number, number> = { 2: 0.05, 5: 0.05, 20: 0.03, 200: 0.012 };
export const FILM_FPS = 30;
/** Length of a film, in the simulation's time units. */
export const FILM_TIME = 3;
export const FILM_FRAMES = 91;

/** A film of a gas: from a special start (all in the left half) or of a gas left alone for a long while first. */
export function createFilm(n: number, special: boolean, seed: number): Film {
  const gas = createReversibleGas({ n, radius: FILM_RADIUS[n] ?? 0.02, start: special ? 'left' : 'whole', seed });
  const stepsPerFrame = Math.round(FILM_TIME / (FILM_FRAMES - 1) / gas.dt);
  return { gas, frames: [], left: [], stepsPerFrame, length: FILM_FRAMES, waiting: special ? 0 : Math.round(1 / gas.dt) };
}

/** Shoot one more frame. Returns whether the film is finished. */
export function shootFrame(film: Film): boolean {
  if (film.frames.length >= film.length) return true;
  const { gas } = film;
  if (film.waiting > 0) {
    const steps = Math.min(film.waiting, film.stepsPerFrame);
    stepReversible(gas, steps);
    film.waiting -= steps;
    return false;
  }
  if (film.frames.length > 0) stepReversible(gas, film.stepsPerFrame);
  const frame = new Float32Array(2 * gas.n);
  let left = 0;
  for (let i = 0; i < gas.n; i++) {
    frame[2 * i] = gas.x[i] * GRAIN;
    frame[2 * i + 1] = gas.y[i] * GRAIN;
    if (frame[2 * i] < gas.width / 2) left++;
  }
  film.frames.push(frame);
  film.left.push(left);
  return film.frames.length >= film.length;
}

/** ln of the number of ways to have `left` of n discs in the left half. */
export const halfEntropy = (n: number, left: number) => lnWays([left, n - left]);

/** Entropy change from the first frame shown to the last, in units of k. */
export function filmArrow(film: Film, reversed: boolean): number {
  const n = film.gas.n;
  const change = halfEntropy(n, film.left[film.left.length - 1]) - halfEntropy(n, film.left[0]);
  return reversed ? -change : change;
}

/* -------------------------------------------------- waves on a pond */

export interface Pond {
  cols: number;
  rows: number;
  now: Float64Array;
  before: Float64Array;
  t: number;
}

/** (Wave speed × step ÷ cell)², inside the stable range below ½. */
const COURANT2 = 0.25;

export function createPond(cols: number, rows: number): Pond {
  return { cols, rows, now: new Float64Array(cols * rows), before: new Float64Array(cols * rows), t: 0 };
}

/** Drop a stone: a smooth dimple, at rest. */
export function dropStone(pond: Pond, col: number, row: number, depth = 1, size = 2.5): void {
  for (let r = 0; r < pond.rows; r++) {
    for (let c = 0; c < pond.cols; c++) {
      const d = -depth * Math.exp(-((c - col) ** 2 + (r - row) ** 2) / (2 * size * size));
      pond.now[r * pond.cols + c] += d;
      pond.before[r * pond.cols + c] += d;
    }
  }
}

/** One step of the wave equation by the leapfrog rule; waves bounce off the shore. */
export function stepPond(pond: Pond): void {
  const { cols, rows, now, before } = pond;
  for (let r = 0; r < rows; r++) {
    const up = r > 0 ? -cols : 0;
    const down = r < rows - 1 ? cols : 0;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const u = now[i];
      const sum = now[i + up] + now[i + down] + now[c > 0 ? i - 1 : i] + now[c < cols - 1 ? i + 1 : i];
      before[i] = 2 * u - before[i] + COURANT2 * (sum - 4 * u);
    }
  }
  pond.now = before;
  pond.before = now;
  pond.t++;
}

/** Turn every ripple round: exchange the last two moments. */
export function reversePond(pond: Pond): void {
  const { now } = pond;
  pond.now = pond.before;
  pond.before = now;
}

export function pondPeak(pond: Pond): number {
  let top = 0;
  for (const v of pond.now) top = Math.max(top, Math.abs(v));
  return top;
}

/* ------------------------------------------------ gravity and clumping */

/** Flat cartoon of a cloud: unit total mass, G = 1, softened inverse-square attraction, mirror walls. */
export interface Cloud {
  n: number;
  width: number;
  height: number;
  gravity: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
  t: number;
}

const SOFTENING = 0.03;
export const CLOUD_STEP = 0.002;

export function createCloud(n: number, gravity: number, seed: number, spread = 0.12): Cloud {
  const rng = makeRng(seed);
  const cloud: Cloud = {
    n,
    width: 1.5,
    height: 1,
    gravity,
    x: new Float64Array(n).map(() => rng.uniform() * 1.5),
    y: new Float64Array(n).map(() => rng.uniform()),
    vx: new Float64Array(n).map(() => spread * rng.gaussian()),
    vy: new Float64Array(n).map(() => spread * rng.gaussian()),
    ax: new Float64Array(n),
    ay: new Float64Array(n),
    t: 0,
  };
  pullCloud(cloud);
  return cloud;
}

function pullCloud(c: Cloud): void {
  c.ax.fill(0);
  c.ay.fill(0);
  if (c.gravity === 0) return;
  const g = c.gravity / c.n;
  for (let i = 0; i < c.n; i++) {
    for (let j = 0; j < i; j++) {
      const dx = c.x[j] - c.x[i];
      const dy = c.y[j] - c.y[i];
      const r2 = dx * dx + dy * dy + SOFTENING * SOFTENING;
      const f = g / (r2 * Math.sqrt(r2));
      c.ax[i] += f * dx;
      c.ay[i] += f * dy;
      c.ax[j] -= f * dx;
      c.ay[j] -= f * dy;
    }
  }
}

export function stepCloud(c: Cloud): void {
  const h = CLOUD_STEP;
  for (let i = 0; i < c.n; i++) {
    c.vx[i] += (h / 2) * c.ax[i];
    c.vy[i] += (h / 2) * c.ay[i];
    c.x[i] += h * c.vx[i];
    c.y[i] += h * c.vy[i];
    if (c.x[i] < 0 || c.x[i] > c.width) {
      c.x[i] = c.x[i] < 0 ? -c.x[i] : 2 * c.width - c.x[i];
      c.vx[i] = -c.vx[i];
    }
    if (c.y[i] < 0 || c.y[i] > c.height) {
      c.y[i] = c.y[i] < 0 ? -c.y[i] : 2 * c.height - c.y[i];
      c.vy[i] = -c.vy[i];
    }
  }
  pullCloud(c);
  for (let i = 0; i < c.n; i++) {
    c.vx[i] += (h / 2) * c.ax[i];
    c.vy[i] += (h / 2) * c.ay[i];
  }
  c.t += h;
}

/** Kinetic and potential energy of the cloud, for a total mass of 1. */
export function cloudEnergy(c: Cloud): { kinetic: number; potential: number } {
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i < c.n; i++) {
    kinetic += (c.vx[i] ** 2 + c.vy[i] ** 2) / (2 * c.n);
    for (let j = 0; j < i; j++) {
      potential -= c.gravity / (c.n * c.n * Math.sqrt((c.x[i] - c.x[j]) ** 2 + (c.y[i] - c.y[j]) ** 2 + SOFTENING ** 2));
    }
  }
  return { kinetic, potential };
}

const SPEED_CELL = 0.2;
const SPEED_CELLS = 40;

/** Coarse-grained entropies per particle (units of k) of the positions and of the velocities, counted in cells. */
export function cloudEntropy(c: Cloud): { position: number; velocity: number } {
  const places = new Int32Array(CELL_COLS * CELL_ROWS * 4);
  const speeds = new Int32Array(SPEED_CELLS * SPEED_CELLS);
  const cell = (v: number, count: number) => Math.min(count - 1, Math.max(0, Math.floor(v)));
  for (let i = 0; i < c.n; i++) {
    const col = cell((c.x[i] / c.width) * 2 * CELL_COLS, 2 * CELL_COLS);
    const row = cell((c.y[i] / c.height) * 2 * CELL_ROWS, 2 * CELL_ROWS);
    places[row * 2 * CELL_COLS + col]++;
    const u = cell(c.vx[i] / SPEED_CELL + SPEED_CELLS / 2, SPEED_CELLS);
    const v = cell(c.vy[i] / SPEED_CELL + SPEED_CELLS / 2, SPEED_CELLS);
    speeds[v * SPEED_CELLS + u]++;
  }
  return { position: lnWays(places) / c.n, velocity: lnWays(speeds) / c.n };
}

/* ------------------------------------------------ sunlight and black holes */

const STEFAN_BOLTZMANN = (2 * Math.PI ** 5 * K_B ** 4) / (15 * H_PLANCK ** 3 * C_LIGHT ** 2);
const G_NEWTON = 6.6743e-11;
export const SUN_MASS = 1.98841e30;
const EARTH_RADIUS = 6.371e6;

/** The Earth's income and expenditure: sunlight in at the Sun's temperature, the same power out as infrared. */
export function earthLedger(sunTemperature = 5800, solarConstant = 1361, albedo = 0.3) {
  const power = solarConstant * (1 - albedo) * Math.PI * EARTH_RADIUS ** 2;
  const temperature = ((solarConstant * (1 - albedo)) / (4 * STEFAN_BOLTZMANN)) ** 0.25;
  // Thermal radiation of energy E at temperature T carries entropy (4/3)E/T.
  const entropyIn = ((4 / 3) * power) / sunTemperature;
  const entropyOut = ((4 / 3) * power) / temperature;
  return { power, temperature, entropyIn, entropyOut, made: entropyOut - entropyIn, photons: sunTemperature / temperature };
}

/** Bekenstein–Hawking entropy of a black hole of mass M (kg), in units of k: 4πGM²/ħc. */
export const blackHoleEntropy = (mass: number) => (8 * Math.PI ** 2 * G_NEWTON * mass * mass) / (H_PLANCK * C_LIGHT);
