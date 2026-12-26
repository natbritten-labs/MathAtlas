/** Where theory has edges: sources that win, corners that hurt, and an equation without a solution. */

/** u_t = Δu + u^p for a round heap in 1, 2 or 3 dimensions, with u = 0 far out at R. */
export interface Heap {
  u: Float64Array;
  h: number;
  time: number;
  blown: boolean;
}
export const REACH = 8;
export const newHeap = (height: number, width: number, points = 161): Heap => {
  const h = REACH / (points - 1);
  return { u: Float64Array.from({ length: points }, (_, i) => (i === points - 1 ? 0 : height * Math.exp(-((i * h) ** 2) / (width * width)))), h, time: 0, blown: false };
};
/** One step, shorter as the heap grows. Blown means above 10⁶ of height. */
export function stepHeap(s: Heap, dimensions: number, p: number, most = Infinity): void {
  if (s.blown) return;
  const { u, h } = s;
  const n = u.length;
  let top = 0;
  for (const v of u) top = Math.max(top, v);
  const dt = Math.min(most, (0.4 * h * h) / Math.max(1, dimensions / 2), 0.05 / Math.max(1e-9, top ** (p - 1)));
  const next = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) {
    const lap = i === 0 ? (2 * dimensions * (u[1] - u[0])) / (h * h) : (u[i + 1] - 2 * u[i] + u[i - 1]) / (h * h) + ((dimensions - 1) / (i * h)) * ((u[i + 1] - u[i - 1]) / (2 * h));
    next[i] = Math.max(0, u[i] + dt * (lap + u[i] ** p));
  }
  s.u = next;
  s.time += dt;
  if (top > 1e6) s.blown = true;
}
/** Runs until the heap blows up or has sunk to a twentieth of a harmless height, or time runs out. */
export function fateOfHeap(height: number, width: number, dimensions: number, p: number, until = 40): 'blows up' | 'dies out' | 'undecided' {
  const s = newHeap(height, width, 81);
  for (let k = 0; k < 40000 && s.time < until; k++) {
    stepHeap(s, dimensions, p);
    if (s.blown) return 'blows up';
    if (k % 50 === 0 && Math.max(...s.u) < 0.02) return 'dies out';
  }
  return 'undecided';
}
/** Fujita (1966): on all of space with p ≤ 1 + 2/n every positive start blows up. */
export const fujita = (dimensions: number): number => 1 + 2 / dimensions;

// ---------------------------------------------------------------- a corner

/** In a wedge of angle w, with u = 0 on both sides and `rim[i]` on the arc of radius 1: Σ aₙ r^{nπ/w} sin(nπθ/w). */
export interface Wedge {
  angle: number;
  amounts: number[];
}
export function wedge(angle: number, rim: ArrayLike<number>, terms = 24): Wedge {
  const n = rim.length - 1;
  return { angle, amounts: Array.from({ length: terms }, (_, k) => (2 / n) * Array.from(rim).reduce((s, v, i) => s + v * Math.sin((Math.PI * (k + 1) * i) / n), 0)) };
}
export const wedgeHeight = (w: Wedge, r: number, a: number): number => w.amounts.reduce((s, c, k) => s + c * r ** (((k + 1) * Math.PI) / w.angle) * Math.sin(((k + 1) * Math.PI * a) / w.angle), 0);
/** The size of the slope. Near the tip it behaves as r^{π/w − 1}: endless when the angle is more than a half turn. */
export function wedgeSlope(w: Wedge, r: number, a: number): number {
  let [x, y] = [0, 0];
  w.amounts.forEach((c, k) => {
    const q = ((k + 1) * Math.PI) / w.angle;
    const f = c * q * Math.max(1e-12, r) ** (q - 1);
    x += f * Math.sin(q * a);
    y += f * Math.cos(q * a);
  });
  return Math.hypot(x, y);
}
export const tipPower = (angle: number): number => Math.PI / angle - 1;

// ---------------------------------------------------------------- no solution at all

/**
 * u_x + i·b(x)·u_y = f on the strip −1 ≤ x ≤ 1, one ripple e^{iηy} at a time: û′ = η·b(x)·û + f̂. With b = 1 or b = x² some choice of û stays within reach of f̂ for every η. With
 * b = x (Mizohata's equation, a cousin of Lewy's) it need not. Returns the logarithm to base ten of the smallest possible greatest size of û, found by solving forward from a free
 * constant and choosing the best one.
 */
export type Bend = 'steady' | 'touching' | 'crossing';
const primitive: Record<Bend, (x: number) => number> = { steady: (x) => x, touching: (x) => x ** 3 / 3, crossing: (x) => (x * x) / 2 };
export function smallestAnswer(f: ArrayLike<number>, eta: number, bend: Bend): number {
  const n = f.length - 1;
  const B = primitive[bend];
  const x = (i: number) => -1 + (2 * i) / n;
  const h = 2 / n;
  // û(x) = e^{ηB(x)} (c + ∫ e^{−ηB} f̂). Where ηB is least the exponential is of no help, so c is fixed there; sums run outwards from the place `m`, scaled so that nothing overflows.
  const from = (m: number): Float64Array => {
    const u = new Float64Array(n + 1);
    for (let i = m + 1; i <= n; i++) {
      const g = eta * (B(x(i)) - B(x(i - 1)));
      u[i] = u[i - 1] * Math.exp(g) + (h / 2) * (f[i - 1] * Math.exp(g) + f[i]);
    }
    for (let i = m - 1; i >= 0; i--) {
      const g = eta * (B(x(i)) - B(x(i + 1)));
      u[i] = u[i + 1] * Math.exp(g) - (h / 2) * (f[i + 1] * Math.exp(g) + f[i]);
    }
    return u;
  };
  // The free part is e^{ηB}, greatest where ηB is greatest; u is fixed to zero there and grows as little as it can.
  let peak = 0;
  for (let i = 0; i <= n; i++) if (eta * B(x(i)) > eta * B(x(peak)) + 1e-12) peak = i;
  const u = from(peak);
  const free = Float64Array.from({ length: n + 1 }, (_, i) => Math.exp(eta * (B(x(i)) - B(x(peak)))));
  // Best constant for the largest value: halve an interval on a convex function.
  const size = (c: number) => u.reduce((s, v, i) => Math.max(s, Math.abs(v + c * free[i])), 0);
  let [lo, hi] = [-size(0) - 1e-12, size(0) + 1e-12];
  for (let k = 0; k < 80; k++) {
    const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    if (size(a) < size(b)) hi = b;
    else lo = a;
  }
  return Math.log10(Math.max(1e-300, size((lo + hi) / 2)));
}
