/** Integrating flows in three dimensions and measuring how chaotic they are. */
import type { Flow } from './attractors';

export type Vec3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => readonly [number, number, number];

export const fieldOf = (flow: Flow, params: Record<string, number> = flow.params): Field => (x, y, z) => flow.derivative(x, y, z, params);

/** One classical fourth-order Runge–Kutta step. */
export function rk4(f: Field, [x, y, z]: Vec3, h: number): Vec3 {
  const a = f(x, y, z);
  const b = f(x + (h / 2) * a[0], y + (h / 2) * a[1], z + (h / 2) * a[2]);
  const c = f(x + (h / 2) * b[0], y + (h / 2) * b[1], z + (h / 2) * b[2]);
  const d = f(x + h * c[0], y + h * c[1], z + h * c[2]);
  return [x + (h / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), y + (h / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]), z + (h / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2])];
}

const A = [
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40];

/** Dormand and Prince's adaptive fifth-order method, carried from p for a time t. `steps` counts the steps taken; `ok` is false if it gave up. */
export function dormandPrince(f: Field, p: Vec3, t: number, tolerance = 1e-9, maxSteps = 200000): { p: Vec3; steps: number; ok: boolean } {
  let y = p;
  let at = 0;
  let h = Math.min(0.01, t);
  let steps = 0;
  while (at < t && steps < maxSteps) {
    h = Math.min(h, t - at);
    const k: (readonly [number, number, number])[] = [f(...y)];
    let next = y;
    for (const row of A) {
      next = [0, 1, 2].map((i) => y[i] + h * row.reduce((s, a, j) => s + a * k[j][i], 0)) as Vec3;
      k.push(f(...next));
    }
    const err = Math.max(...[0, 1, 2].map((i) => Math.abs(h * E.reduce((s, e, j) => s + e * k[j][i], 0)) / (1 + Math.abs(y[i]))));
    steps++;
    if (!Number.isFinite(err)) return { p: y, steps, ok: false };
    if (err <= tolerance) {
      at += h;
      y = next;
    }
    h *= Math.min(4, Math.max(0.2, 0.9 * (tolerance / Math.max(err, 1e-300)) ** 0.2));
  }
  return { p: y, steps, ok: at >= t * (1 - 1e-12) };
}

/** Matrix of partial derivatives, by central differences. */
function jacobian(f: Field, p: Vec3): number[][] {
  const columns = [0, 1, 2].map((j) => {
    const h = 1e-5 * (1 + Math.abs(p[j]));
    const up = [...p] as Vec3;
    const down = [...p] as Vec3;
    up[j] += h;
    down[j] -= h;
    const [a, b] = [f(...up), f(...down)];
    return [0, 1, 2].map((i) => (a[i] - b[i]) / (2 * h));
  });
  return [0, 1, 2].map((i) => columns.map((c) => c[i]));
}

/**
 * The three Lyapunov exponents (per unit of time), largest first: three small arrows are carried
 * along the flow and straightened at every step (Benettin and others 1980). Null if the orbit runs away.
 */
export function lyapunovSpectrum(f: Field, start: Vec3, time: number, h = 0.005, settle = 50): Vec3 | null {
  let p = start;
  for (let k = 0; k < settle / h; k++) p = rk4(f, p, h);
  let q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const sum = [0, 0, 0];
  const n = Math.round(time / h);
  for (let k = 0; k < n; k++) {
    const mid = rk4(f, p, h / 2);
    if (!mid.every(Number.isFinite) || Math.hypot(...mid) > 1e6) return null;
    const J0 = jacobian(f, p);
    const J1 = jacobian(f, mid);
    p = rk4(f, p, h);
    const J2 = jacobian(f, p);
    const act = (J: number[][], v: number[]) => J.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
    q = q.map((v) => {
      const a = act(J0, v);
      const b = act(J1, v.map((x, i) => x + (h / 2) * a[i]));
      const c = act(J1, v.map((x, i) => x + (h / 2) * b[i]));
      const d = act(J2, v.map((x, i) => x + h * c[i]));
      return v.map((x, i) => x + (h / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    });
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < i; j++) {
        const dot = q[i][0] * q[j][0] + q[i][1] * q[j][1] + q[i][2] * q[j][2];
        q[i] = q[i].map((x, m) => x - dot * q[j][m]);
      }
      const size = Math.hypot(...q[i]);
      sum[i] += Math.log(size);
      q[i] = q[i].map((x) => x / size);
    }
  }
  const out = sum.map((s) => s / (n * h));
  return out.every(Number.isFinite) ? (out as Vec3) : null;
}

/** Kaplan and Yorke's dimension from exponents in falling order: how many add up to nothing lost, plus the fraction of the next. */
export function kaplanYorke(exponents: readonly number[]): number {
  let sum = 0;
  for (let k = 0; k < exponents.length; k++) {
    if (sum + exponents[k] < 0) return k === 0 ? 0 : k + sum / Math.abs(exponents[k]);
    sum += exponents[k];
  }
  return exponents.length;
}

/**
 * Two starts a distance `gap` apart, followed together: log₁₀ of the distance at every sample, until
 * `time`. Both use the same method, so the growth is the system's and not the arithmetic's.
 */
export function separation(f: Field, start: Vec3, gap: number, time: number, h = 0.005, every = 10): { t: number; log: number }[] {
  let p = start;
  let q: Vec3 = [start[0] + gap, start[1], start[2]];
  const out = [{ t: 0, log: Math.log10(gap) }];
  const n = Math.round(time / h);
  for (let k = 1; k <= n; k++) {
    p = rk4(f, p, h);
    q = rk4(f, q, h);
    if (k % every === 0) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      if (!Number.isFinite(d)) break;
      out.push({ t: k * h, log: Math.log10(Math.max(d, 1e-17)) });
    }
  }
  return out;
}

/** Successive greatest heights z along the orbit, each refined by a parabola through three samples. */
export function peaks(f: Field, start: Vec3, count: number, h = 0.005, settle = 20, maxTime = 5000): number[] {
  let p = start;
  for (let k = 0; k < settle / h; k++) p = rk4(f, p, h);
  let [a, b] = [p[2], p[2]];
  const out: number[] = [];
  for (let k = 0; k < maxTime / h && out.length < count; k++) {
    p = rk4(f, p, h);
    if (!Number.isFinite(p[2])) break;
    if (b > a && b >= p[2] && k > 1) {
      const curve = a - 2 * b + p[2];
      out.push(curve < 0 ? b - (p[2] - a) ** 2 / (8 * curve) : b);
    }
    a = b;
    b = p[2];
  }
  return out;
}

/** `n` points of an orbit, x, y, z in turn, after `settle` steps thrown away. Shorter if the orbit runs away. */
export function trajectory(f: Field, start: Vec3, h: number, n: number, settle = 0): Float32Array {
  let p = start;
  for (let k = 0; k < settle; k++) p = rk4(f, p, h);
  const out = new Float32Array(3 * n);
  for (let k = 0; k < n; k++) {
    if (!(Math.hypot(...p) < 1e6)) return out.slice(0, 3 * k);
    out.set(p, 3 * k);
    p = rk4(f, p, h);
  }
  return out;
}

/** The two Lyapunov exponents, per step, of a map of the plane. Null if the orbit runs away. */
export function planeExponents(map: (x: number, y: number) => readonly [number, number], start: readonly [number, number] = [0.1, 0.1], steps = 20000): [number, number] | null {
  let [x, y] = start;
  let [ux, uy, vx, vy] = [1, 0, 0, 1];
  let [s, t] = [0, 0];
  for (let k = -500; k < steps; k++) {
    const h = 1e-6;
    const [a, b] = [map(x + h, y), map(x - h, y)];
    const [c, d] = [map(x, y + h), map(x, y - h)];
    const J = [(a[0] - b[0]) / (2 * h), (c[0] - d[0]) / (2 * h), (a[1] - b[1]) / (2 * h), (c[1] - d[1]) / (2 * h)];
    [ux, uy, vx, vy] = [J[0] * ux + J[1] * uy, J[2] * ux + J[3] * uy, J[0] * vx + J[1] * vy, J[2] * vx + J[3] * vy];
    const p = Math.hypot(ux, uy);
    [ux, uy] = [ux / p, uy / p];
    const dot = ux * vx + uy * vy;
    [vx, vy] = [vx - dot * ux, vy - dot * uy];
    const q = Math.hypot(vx, vy);
    [vx, vy] = [vx / q, vy / q];
    if (k >= 0) {
      s += Math.log(p);
      t += Math.log(q);
    }
    [x, y] = map(x, y);
    if (!(Math.hypot(x, y) < 1e6)) return null;
  }
  return Number.isFinite(s + t) ? [s / steps, t / steps] : null;
}
