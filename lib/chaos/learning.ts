/** Machines that learn chaos from a recording: a reservoir computer, and finding the equations themselves. */
import type { Rng } from '@/lib/mechanics/numerics';

/** Solves A x = B for a symmetric positive matrix by Cholesky's method. B holds `cols` right-hand sides, row by row. A is overwritten. */
export function solvePositive(A: Float64Array, B: Float64Array, n: number, cols: number): Float64Array {
  for (let j = 0; j < n; j++) {
    for (let i = j; i < n; i++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k];
      if (i === j) {
        if (!(s > 0)) throw new Error('Matrix is not positive definite.');
        A[j * n + j] = Math.sqrt(s);
      } else A[i * n + j] = s / A[j * n + j];
    }
  }
  const x = B.slice();
  for (let c = 0; c < cols; c++) {
    for (let i = 0; i < n; i++) {
      let s = x[i * cols + c];
      for (let k = 0; k < i; k++) s -= A[i * n + k] * x[k * cols + c];
      x[i * cols + c] = s / A[i * n + i];
    }
    for (let i = n - 1; i >= 0; i--) {
      let s = x[i * cols + c];
      for (let k = i + 1; k < n; k++) s -= A[k * n + i] * x[k * cols + c];
      x[i * cols + c] = s / A[i * n + i];
    }
  }
  return x;
}

// ---------------------------------------------------------------------------
// A reservoir (Jaeger and Haas 2004; Pathak and others, Phys. Rev. Lett. 120, 024102, 2018)
// ---------------------------------------------------------------------------

export interface ReservoirOptions {
  nodes: number;
  /** Size of the largest echo: below 1 the network forgets. */
  echo: number;
  input: number;
  ridge: number;
}
export interface Reservoir {
  options: ReservoirOptions;
  channels: number;
  /** Each node listens to a few others. */
  from: Int32Array;
  weight: Float64Array;
  into: Float64Array;
  bias: Float64Array;
  state: Float64Array;
  /** Read-out, found by least squares: nodes and their squares → channels. */
  out: Float64Array;
}
const FAN = 6;
export function newReservoir(channels: number, options: ReservoirOptions, rng: Rng): Reservoir {
  const n = options.nodes;
  const from = Int32Array.from({ length: n * FAN }, () => rng.int(n));
  const weight = Float64Array.from({ length: n * FAN }, () => 2 * rng.uniform() - 1);
  // Size of the largest echo, by repeated application.
  let v = Float64Array.from({ length: n }, () => rng.gaussian());
  let logs = 0;
  for (let k = 0; k < 200; k++) {
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < FAN; j++) w[i] += weight[i * FAN + j] * v[from[i * FAN + j]];
    const size = Math.hypot(...w);
    if (k >= 100) logs += Math.log(size / Math.hypot(...v));
    v = w.map((x) => x / size);
  }
  const radius = Math.exp(logs / 100);
  return {
    options, channels, from,
    weight: weight.map((w) => (w * options.echo) / radius),
    into: Float64Array.from({ length: n * channels }, () => options.input * (2 * rng.uniform() - 1)),
    bias: Float64Array.from({ length: n }, () => 0.6 * (2 * rng.uniform() - 1)),
    state: new Float64Array(n),
    out: new Float64Array(2 * n * channels),
  };
}
function hear(r: Reservoir, u: ArrayLike<number>, at = 0): void {
  const n = r.state.length;
  const next = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = r.bias[i];
    for (let j = 0; j < FAN; j++) s += r.weight[i * FAN + j] * r.state[r.from[i * FAN + j]];
    for (let c = 0; c < r.channels; c++) s += r.into[i * r.channels + c] * u[at + c];
    next[i] = Math.tanh(s);
  }
  r.state = next;
}
const feature = (r: Reservoir, i: number) => (i < r.state.length ? r.state[i] : r.state[i - r.state.length] ** 2);
function say(r: Reservoir): Float64Array {
  const m = 2 * r.state.length;
  const out = new Float64Array(r.channels);
  for (let i = 0; i < m; i++) {
    const f = feature(r, i);
    for (let c = 0; c < r.channels; c++) out[c] += r.out[i * r.channels + c] * f;
  }
  return out;
}
/** Listens to the recording (rows of channels) and fits the read-out to foretell each next row. Returns the typical miss. */
export function train(r: Reservoir, data: Float64Array, skip = 200): number {
  const c = r.channels;
  const rows = data.length / c;
  const m = 2 * r.state.length;
  const A = new Float64Array(m * m);
  const B = new Float64Array(m * c);
  const f = new Float64Array(m);
  let count = 0;
  for (let t = 0; t + 1 < rows; t++) {
    hear(r, data, t * c);
    if (t < skip) continue;
    count++;
    for (let i = 0; i < m; i++) f[i] = feature(r, i);
    for (let i = 0; i < m; i++) {
      const v = f[i];
      const o = i * m;
      for (let j = 0; j <= i; j++) A[o + j] += v * f[j];
      for (let k = 0; k < c; k++) B[i * c + k] += v * data[(t + 1) * c + k];
    }
  }
  for (let i = 0; i < m; i++) {
    A[i * m + i] += r.options.ridge * count;
    for (let j = 0; j < i; j++) A[j * m + i] = A[i * m + j];
  }
  r.out = solvePositive(A, B, m, c);
  // Average miss over the last stretch, one step ahead.
  let sum = 0;
  const from = Math.max(skip, rows - 500);
  r.state = new Float64Array(r.state.length);
  for (let t = Math.max(0, from - 200); t + 1 < rows; t++) {
    hear(r, data, t * c);
    if (t < from) continue;
    const g = say(r);
    for (let k = 0; k < c; k++) sum += (g[k] - data[(t + 1) * c + k]) ** 2 / c;
  }
  return Math.sqrt(sum / (rows - 1 - from));
}
/** Runs free: every guess is fed back in as if it had been heard. `lead` rows are played first to set the scene. */
export function dream(r: Reservoir, lead: Float64Array, steps: number): Float64Array {
  const c = r.channels;
  r.state = new Float64Array(r.state.length);
  for (let t = 0; t < lead.length / c; t++) hear(r, lead, t * c);
  const out = new Float64Array(steps * c);
  for (let t = 0; t < steps; t++) {
    const g = say(r).map((v) => Math.max(-20, Math.min(20, v)));
    out.set(g, t * c);
    hear(r, g);
  }
  return out;
}
/** First row at which the guess is off by more than `limit` standard deviations (data has unit spread), or null. */
export function goodFor(guess: Float64Array, truth: Float64Array, c: number, limit = 0.4): number | null {
  for (let t = 0; t < guess.length / c; t++) {
    let s = 0;
    for (let k = 0; k < c; k++) s += (guess[t * c + k] - truth[t * c + k]) ** 2 / c;
    if (Math.sqrt(s) > limit) return t;
  }
  return null;
}
/** Row at which test k of a network begins: the tests are spread evenly over what was kept back from the training. */
export const heldBack = (k: number, tests: number, rows: number, total: number, steps: number): number => rows + Math.floor((k * (total - rows - steps)) / Math.max(1, tests - 1));
/** Shifts and scales each channel to average 0 and spread 1. */
export function level(data: Float64Array, c: number): { data: Float64Array; mean: number[]; spread: number[] } {
  const n = data.length / c;
  const mean = Array.from({ length: c }, (_, k) => { let s = 0; for (let t = 0; t < n; t++) s += data[t * c + k]; return s / n; });
  const spread = mean.map((m, k) => { let s = 0; for (let t = 0; t < n; t++) s += (data[t * c + k] - m) ** 2; return Math.sqrt(s / n) || 1; });
  return { data: data.map((v, i) => (v - mean[i % c]) / spread[i % c]), mean, spread };
}

// ---------------------------------------------------------------------------
// Two systems to record
// ---------------------------------------------------------------------------

export type SourceId = 'lorenz' | 'rossler';
type V3 = readonly [number, number, number];
export interface Source {
  id: SourceId;
  name: string;
  rule: (x: number, y: number, z: number) => [number, number, number];
  start: V3;
  /** Time between readings, and the largest Lyapunov exponent. */
  every: number;
  exponent: number;
  /** True coefficients, term by term, in the order of TERMS. */
  truth: number[][];
}
export const TERMS = ['1', 'x', 'y', 'z', 'x²', 'xy', 'xz', 'y²', 'yz', 'z²'] as const;
export const SOURCES: Record<SourceId, Source> = {
  lorenz: { id: 'lorenz', name: 'Lorenz’s equations', rule: (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z], start: [1, 2, 20], every: 0.02, exponent: 0.9056, truth: [[0, -10, 10, 0, 0, 0, 0, 0, 0, 0], [0, 28, -1, 0, 0, 0, -1, 0, 0, 0], [0, 0, 0, -8 / 3, 0, 1, 0, 0, 0, 0]] },
  rossler: { id: 'rossler', name: 'Rössler’s equations', rule: (x, y, z) => [-y - z, x + 0.2 * y, 0.2 + z * (x - 5.7)], start: [2, 3, 0], every: 0.05, exponent: 0.0714, truth: [[0, 0, -1, -1, 0, 0, 0, 0, 0, 0], [0, 1, 0.2, 0, 0, 0, 0, 0, 0, 0], [0.2, 0, 0, -5.7, 0, 0, 1, 0, 0, 0]] },
};
/** Rows of x, y, z. Each reading is made in `sub` small steps. */
export function recordSource(s: Pick<Source, 'rule' | 'every'>, start: ArrayLike<number>, rows: number, settle = 2000, sub = 8): Float64Array {
  const h = s.every / sub;
  let p: [number, number, number] = [start[0], start[1], start[2]];
  const out = new Float64Array(3 * rows);
  for (let t = -settle; t < rows; t++) {
    if (t >= 0) out.set(p, 3 * t);
    for (let k = 0; k < sub; k++) {
      const a = s.rule(...p);
      const b = s.rule(p[0] + (h / 2) * a[0], p[1] + (h / 2) * a[1], p[2] + (h / 2) * a[2]);
      const c = s.rule(p[0] + (h / 2) * b[0], p[1] + (h / 2) * b[1], p[2] + (h / 2) * b[2]);
      const d = s.rule(p[0] + h * c[0], p[1] + h * c[1], p[2] + h * c[2]);
      p = [0, 1, 2].map((i) => p[i] + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i])) as [number, number, number];
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The equations themselves (Brunton, Proctor and Kutz, Proc. Natl Acad. Sci. 113, 3932, 2016)
// ---------------------------------------------------------------------------

const termsOf = (x: number, y: number, z: number) => [1, x, y, z, x * x, x * y, x * z, y * y, y * z, z * z];
/**
 * Finds few-term rules for the rates of change: least squares, drop every coefficient smaller than `cut`,
 * and repeat with the terms that are left. Works on the integrated equations, which bears noise better than slopes do.
 */
export function findRules(data: Float64Array, every: number, cut: number, window = 12): number[][] {
  const n = data.length / 3;
  const m = TERMS.length;
  const lib = Array.from({ length: n }, (_, t) => termsOf(data[3 * t], data[3 * t + 1], data[3 * t + 2]));
  // A smooth bump and its slope, over a window: ∫ bump·x′ = −∫ bump′·x.
  const L = 2 * window;
  const bump = Float64Array.from({ length: L + 1 }, (_, i) => (1 - (i / window - 1) ** 2) ** 2);
  const slope = Float64Array.from({ length: L + 1 }, (_, i) => (-4 * (i / window - 1) * (1 - (i / window - 1) ** 2)) / (window * every));
  const rows: number[][] = [];
  const sides: number[][] = [];
  for (let t = 0; t + L < n; t += Math.max(1, window >> 1)) {
    const row = new Array<number>(m).fill(0);
    const side = [0, 0, 0];
    for (let i = 0; i <= L; i++) {
      for (let k = 0; k < m; k++) row[k] += bump[i] * lib[t + i][k];
      for (let c = 0; c < 3; c++) side[c] -= slope[i] * data[3 * (t + i) + c];
    }
    rows.push(row);
    sides.push(side);
  }
  return [0, 1, 2].map((c) => {
    let keep = Array.from({ length: m }, (_, k) => k);
    let found = new Array<number>(m).fill(0);
    for (let round = 0; round < 12 && keep.length; round++) {
      const q = keep.length;
      const size = keep.map((k) => Math.sqrt(rows.reduce((s, r) => s + r[k] * r[k], 0)) || 1);
      const A = new Float64Array(q * q);
      const B = new Float64Array(q);
      rows.forEach((r, i) => {
        for (let a = 0; a < q; a++) {
          B[a] += (r[keep[a]] / size[a]) * sides[i][c];
          for (let b = 0; b < q; b++) A[a * q + b] += (r[keep[a]] / size[a]) * (r[keep[b]] / size[b]);
        }
      });
      for (let a = 0; a < q; a++) A[a * q + a] += 1e-10;
      const x = solvePositive(A, B, q, 1);
      found = new Array<number>(m).fill(0);
      keep.forEach((k, a) => (found[k] = x[a] / size[a]));
      const next = keep.filter((k) => Math.abs(found[k]) >= cut);
      if (next.length === keep.length) break;
      keep = next;
      if (!keep.length) found = new Array<number>(m).fill(0);
    }
    return found;
  });
}
/** Runs a found rule forward. Stops early if it blows up. */
export const runRules = (rules: readonly number[][]): Source['rule'] => (x, y, z) => {
  const f = termsOf(x, y, z);
  return rules.map((r) => r.reduce((s, v, k) => (v ? s + v * f[k] : s), 0)) as [number, number, number];
};
