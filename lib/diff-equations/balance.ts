/** Keeping things where they are: a broom on a cart, a shaking pivot, a drone, and a shower that answers late. */
import { solveLinear } from './solve';

// ---------------------------------------------------------------- the broom
export interface Cart {
  /** Mass of the cart, mass of the broom (kg), and its length (m). An even rod on a hinge. */
  M: number;
  m: number;
  L: number;
}
export const CART: Cart = { M: 1, m: 0.2, L: 1 };
/** Place, speed, lean from upright (radians, positive to the right), rate of lean. */
export type State4 = readonly [number, number, number, number];
/** The full equations, from Newton's laws, without friction. F pushes the cart to the right. */
export function cartLaw({ M, m, L }: Cart, [, v, th, w]: State4, F: number, g = 9.81): State4 {
  const l = L / 2;
  const [s, c] = [Math.sin(th), Math.cos(th)];
  const total = M + m;
  const p = (F + m * l * w * w * s) / total;
  const a = (g * s - c * p) / (l * (4 / 3 - (m * c * c) / total));
  return [v, p - (m * l * a * c) / total, w, a];
}
export function cartStep(c: Cart, s: State4, F: number, h: number): State4 {
  const go = (k: State4, d: number) => s.map((v, i) => v + d * k[i]) as unknown as State4;
  const a = cartLaw(c, s, F);
  const b = cartLaw(c, go(a, h / 2), F);
  const d = cartLaw(c, go(b, h / 2), F);
  const e = cartLaw(c, go(d, h), F);
  return s.map((v, i) => v + (h / 6) * (a[i] + 2 * b[i] + 2 * d[i] + e[i])) as unknown as State4;
}
/** Energy of cart and broom; constant while nothing pushes. */
export function cartEnergy({ M, m, L }: Cart, [, v, th, w]: State4, g = 9.81): number {
  const l = L / 2;
  return 0.5 * (M + m) * v * v + m * l * v * w * Math.cos(th) + (2 / 3) * m * l * l * w * w + m * g * l * Math.cos(th);
}
/** Close to upright: s′ = A s + B F. */
export function cartLinear({ M, m, L }: Cart, g = 9.81): { A: number[][]; B: number[] } {
  const l = L / 2;
  const T = M + m;
  const D = l * (4 / 3 - m / T);
  return { A: [[0, 1, 0, 0], [0, 0, (-m * l * g) / (T * D), 0], [0, 0, 0, 1], [0, 0, g / D, 0]], B: [0, 1 / T + (m * l) / (T * T * D), 0, -1 / (T * D)] };
}
/** How fast a small lean grows by itself, per second. */
export const fallRate = (c: Cart): number => Math.sqrt(cartLinear(c).A[3][2]);
/** Gains K so that A − BK has the four wanted eigenvalues, given as two pairs a ± bi (Ackermann's formula, solved as linear equations). */
export function placeRoots(c: Cart, pairs: readonly (readonly [number, number])[]): [number, number, number, number] {
  // Wanted: (s² − 2a₁s + a₁² + b₁²)(s² − 2a₂s + a₂² + b₂²)
  const q = pairs.map(([a, b]) => [-2 * a, a * a + b * b]);
  const want = [q[0][0] + q[1][0], q[0][1] + q[1][1] + q[0][0] * q[1][0], q[0][0] * q[1][1] + q[1][0] * q[0][1], q[0][1] * q[1][1]];
  const { A, B } = cartLinear(c);
  // The coefficients of det(s − A + BK) depend on K in a straight line, so four trial gains settle everything.
  const zero = characteristic(A);
  const cols = [0, 1, 2, 3].map((j) => characteristic(A.map((row, i) => row.map((v, k) => (k === j ? v - B[i] : v)))).map((v, i) => v - zero[i]));
  const M = [0, 1, 2, 3].map((i) => cols.map((col) => col[i]));
  return (solveLinear(M, want.map((v, i) => v - zero[i])) ?? [0, 0, 0, 0]) as [number, number, number, number];
}
/** s⁴ + c₀s³ + c₁s² + c₂s + c₃ = det(s − A), by Leverrier and Faddeev's recipe. */
export function characteristic(A: number[][]): number[] {
  const n = A.length;
  let M = A.map((r) => r.map(() => 0));
  const c: number[] = [];
  let last = 1;
  for (let k = 1; k <= n; k++) {
    const N = M.map((r, i) => r.map((v, j) => v + (i === j ? last : 0)));
    M = A.map((r) => r.map((_, j) => r.reduce((s, v, l) => s + v * N[l][j], 0)));
    last = -M.reduce((s, r, i) => s + r[i], 0) / k;
    c.push(last);
  }
  return c;
}
/** All roots of sⁿ + c₀sⁿ⁻¹ + …, by Durand and Kerner's method. */
export function polyRoots(c: readonly number[]): [number, number][] {
  const n = c.length;
  const size = 1 + Math.max(...c.map(Math.abs));
  const R = Math.min(size, Math.max(1e-6, ...c.map((v, i) => 2 * Math.abs(v) ** (1 / (i + 1)))));
  const z = Array.from({ length: n }, (_, k): [number, number] => [0.7 * R * Math.cos((2 * Math.PI * k) / n + 0.4), 0.7 * R * Math.sin((2 * Math.PI * k) / n + 0.4)]);
  for (let it = 0; it < 400; it++) {
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let [a, b] = [1, 0];
      for (const v of c) [a, b] = [a * z[i][0] - b * z[i][1] + v, a * z[i][1] + b * z[i][0]];
      let [p, q] = [1, 0];
      for (let j = 0; j < n; j++) if (j !== i) {
        const [x, y] = [z[i][0] - z[j][0], z[i][1] - z[j][1]];
        [p, q] = [p * x - q * y, p * y + q * x];
      }
      const m = p * p + q * q || 1e-300;
      const [dx, dy] = [(a * p + b * q) / m, (b * p - a * q) / m];
      z[i][0] -= dx;
      z[i][1] -= dy;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    }
    if (moved < 1e-13 * R) break;
  }
  return z.map(([a, b]) => [a, Math.abs(b) < 1e-9 * R ? 0 : b] as [number, number]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}
/** The eigenvalues of the broom under feedback F = −K·s. */
export function feedbackRoots(c: Cart, K: readonly number[]): [number, number][] {
  const { A, B } = cartLinear(c);
  return polyRoots(characteristic(A.map((row, i) => row.map((v, j) => v - B[i] * K[j]))));
}

// ---------------------------------------------------------------- the shaking pivot
export interface Pivot {
  /** Length to the weight (m), height of the shaking (m, up and down from the middle), beats per second, friction per second. */
  l: number;
  a: number;
  hertz: number;
  loss: number;
}
/** Lean from upright under θ″ = (g − aω² cos ωt) sin θ / l − loss·θ′. */
export function pivotStep(p: Pivot, th: number, w: number, t: number, h: number, g = 9.81): [number, number] {
  const W = 2 * Math.PI * p.hertz;
  const f = (x: number, v: number, s: number) => ((g - p.a * W * W * Math.cos(W * s)) / p.l) * Math.sin(x) - p.loss * v;
  const [a, b] = [w, f(th, w, t)];
  const [c, d] = [w + (h / 2) * b, f(th + (h / 2) * a, w + (h / 2) * b, t + h / 2)];
  const [e, i] = [w + (h / 2) * d, f(th + (h / 2) * c, w + (h / 2) * d, t + h / 2)];
  const [j, k] = [w + h * i, f(th + h * e, w + h * i, t + h)];
  return [th + (h / 6) * (a + 2 * c + 2 * e + j), w + (h / 6) * (b + 2 * d + 2 * i + k)];
}
/** Does a small lean from upright die away? Decided from one beat of the linear equation (Floquet 1883): both multipliers must lie inside the unit circle. */
export function pivotHolds(p: Pivot, g = 9.81): { holds: boolean; size: number } {
  if (!(p.hertz > 0)) return { holds: false, size: Infinity };
  const W = 2 * Math.PI * p.hertz;
  const T = 1 / p.hertz;
  // Fast enough for every setting on the page: stiffness never exceeds about 40 000/s².
  const n = Math.max(80, Math.ceil(T * Math.sqrt((g + p.a * W * W) / p.l) * 24));
  const h = T / n;
  const run = (x: number, v: number): [number, number] => {
    const f = (y: number, u: number, s: number) => ((g - p.a * W * W * Math.cos(W * s)) / p.l) * y - p.loss * u;
    for (let i = 0; i < n; i++) {
      const s = i * h;
      const [a, b] = [v, f(x, v, s)];
      const [c, d] = [v + (h / 2) * b, f(x + (h / 2) * a, v + (h / 2) * b, s + h / 2)];
      const [e, q] = [v + (h / 2) * d, f(x + (h / 2) * c, v + (h / 2) * d, s + h / 2)];
      const [j, k] = [v + h * q, f(x + h * e, v + h * q, s + h)];
      x += (h / 6) * (a + 2 * c + 2 * e + j);
      v += (h / 6) * (b + 2 * d + 2 * q + k);
    }
    return [x, v];
  };
  const [[a, c], [b, d]] = [run(1, 0), run(0, 1)];
  const [tr, det] = [a + d, a * d - b * c];
  const disc = tr * tr - 4 * det;
  const size = disc < 0 ? Math.sqrt(det) : (Math.abs(tr) + Math.sqrt(disc)) / 2;
  return { holds: size < 1, size };
}
/** The averaged condition for a fast pivot: aω > √(2gl) (Stephenson 1908, Kapitza 1951). Gives the least number of beats per second. */
export const kapitzaHertz = (l: number, a: number, g = 9.81): number => Math.sqrt(2 * g * l) / a / (2 * Math.PI);

// ---------------------------------------------------------------- a drone that holds its height
export interface Gains {
  p: number;
  i: number;
  d: number;
}
export interface Drone {
  y: number;
  v: number;
  /** Lift per kilogram now; the rotors follow orders with a delay of `lag` seconds. */
  lift: number;
  /** The error added up over time. */
  sum: number;
}
export const DRONE = { lag: 0.15, most: 25, drag: 0.25 };
/** `gust` is the downward push of the wind and of any extra load, in m/s². The drone knows its own weight, g. */
export function droneStep(s: Drone, goal: number, k: Gains, gust: number, h: number, g = 9.81): Drone {
  const e = goal - s.y;
  const want = g + k.p * e + k.i * s.sum - k.d * s.v;
  const order = Math.max(0, Math.min(DRONE.most, want));
  // Stop adding up while the rotors are at a limit, or the sum would run away.
  const sum = order === want ? s.sum + e * h : s.sum;
  const lift = s.lift + ((order - s.lift) * h) / DRONE.lag;
  const v = s.v + h * (lift - g - gust - DRONE.drag * s.v);
  return { y: s.y + h * v, v, lift, sum };
}
/** The roots that decide whether it settles, while the rotors are not at a limit. */
export const droneRoots = (k: Gains): [number, number][] => {
  const { lag: L, drag: c } = DRONE;
  // (Ls + 1)(s² + cs)s + (k_d s + k_p)s + k_i = 0
  const all = [(1 + L * c) / L, (c + k.d) / L, k.p / L, k.i / L];
  return polyRoots(k.i ? all : all.slice(0, 3));
};

// ---------------------------------------------------------------- a shower that answers late
/** Error under e′(t) = −k e(t − τ): Runge and Kutta's steps with the past looked up. `past` holds samples h apart up to now. */
export function lateStep(past: number[], k: number, delay: number, h: number): number {
  const at = (back: number) => {
    const s = past.length - 1 - back / h;
    if (s <= 0) return past[0];
    const i = Math.min(past.length - 2, Math.floor(s));
    return i < 0 ? past[0] : past[i] + (s - i) * (past[i + 1] - past[i]);
  };
  const now = past[past.length - 1];
  if (delay < h) {
    const next = now * Math.exp(-k * h);
    past.push(next);
    return next;
  }
  const next = now - (k * h * (at(delay) + 4 * at(delay - h / 2) + at(delay - h))) / 6;
  past.push(next);
  return next;
}
/** The rightmost root of s = −k e^{−sτ}: how fast the error fades, and its beat. Newton's method on Lambert's equation. */
export function lateRoot(k: number, delay: number): [number, number] {
  if (delay <= 0) return [-k, 0];
  const c = -k * delay;
  if (c >= -1 / Math.E) {
    let w = c > -0.3 ? c : -1 + Math.sqrt(2 * (Math.E * c + 1));
    for (let i = 0; i < 60; i++) {
      const e = Math.exp(w);
      const d = (w * e - c) / (e * (w + 1) || 1e-300);
      w -= d;
      if (Math.abs(d) < 1e-14) break;
    }
    return [w / delay, 0];
  }
  // w e^w = c with w = x + iy: x = −y cot y and −y e^{x}/sin y = c, for 0 < y < π.
  let [lo, hi] = [1e-9, Math.PI - 1e-9];
  for (let i = 0; i < 80; i++) {
    const y = (lo + hi) / 2;
    if ((y * Math.exp(-y / Math.tan(y))) / Math.sin(y) < -c) lo = y;
    else hi = y;
  }
  return [-lo / Math.tan(lo) / delay, lo / delay];
}
