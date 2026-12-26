/** Korteweg and de Vries' equation u_t + 6uu_x + u_xxx = 0, its solitons, and their cousins in a row of pendulums. */
import { fftInPlace } from '@/lib/fourier/fft';

export interface Canal {
  /** Heights at n = 2^k points on a ring of length `length`. */
  u: Float64Array;
  length: number;
  time: number;
}
/**
 * One step by Fourier modes: the u_xxx part is done exactly by turning each mode, the rest by a fourth-order Runge–Kutta step (an integrating factor method). The upper
 * third of the modes is kept empty so that products cannot fold back.
 */
export function kdvStepper(n: number, length: number, dt: number): (c: Canal) => void {
  const k = Float64Array.from({ length: n }, (_, i) => ((2 * Math.PI) / length) * (i > n / 2 ? i - n : i === n / 2 ? 0 : i));
  const keep = Uint8Array.from({ length: n }, (_, i) => (Math.abs(i > n / 2 ? i - n : i) < n / 3 ? 1 : 0));
  // exp(i k³ dt/2)
  const [hc, hs] = [k.map((q) => Math.cos((q ** 3 * dt) / 2)), k.map((q) => Math.sin((q ** 3 * dt) / 2))];
  const [re, im] = [new Float64Array(n), new Float64Array(n)];
  const slope = (a: Float64Array, b: Float64Array): [Float64Array, Float64Array] => {
    re.set(a);
    im.set(b);
    fftInPlace(re, im, true);
    for (let i = 0; i < n; i++) {
      re[i] = re[i] * re[i];
      im[i] = 0;
    }
    fftInPlace(re, im);
    const [p, q] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      if (!keep[i]) continue;
      p[i] = 3 * k[i] * im[i];
      q[i] = -3 * k[i] * re[i];
    }
    return [p, q];
  };
  const turn = (a: Float64Array, b: Float64Array): [Float64Array, Float64Array] => [a.map((v, i) => v * hc[i] - b[i] * hs[i]), a.map((v, i) => v * hs[i] + b[i] * hc[i])];
  const plus = (a: Float64Array, b: Float64Array, f: number) => a.map((v, i) => v + f * b[i]);
  return (c) => {
    const [a, b] = [Float64Array.from(c.u), new Float64Array(n)];
    fftInPlace(a, b);
    for (let i = 0; i < n; i++) if (!keep[i]) a[i] = b[i] = 0;
    const [ha, hb] = turn(a, b);
    const s1 = slope(a, b);
    const t1 = turn(...s1);
    const s2 = slope(plus(ha, t1[0], dt / 2), plus(hb, t1[1], dt / 2));
    const s3 = slope(plus(ha, s2[0], dt / 2), plus(hb, s2[1], dt / 2));
    const [fa, fb] = turn(ha, hb);
    const t3 = turn(...s3);
    const s4 = slope(plus(fa, t3[0], dt), plus(fb, t3[1], dt));
    const full = turn(...t1);
    const mid = turn(plus(s2[0], s3[0], 1), plus(s2[1], s3[1], 1));
    for (let i = 0; i < n; i++) {
      a[i] = fa[i] + (dt / 6) * (full[0][i] + 2 * mid[0][i] + s4[0][i]);
      b[i] = fb[i] + (dt / 6) * (full[1][i] + 2 * mid[1][i] + s4[1][i]);
    }
    fftInPlace(a, b, true);
    c.u = a;
    c.time += dt;
  };
}
/** The solitary wave of height 2κ², speed 4κ² and width 1/κ. */
export const soliton = (kappa: number, x: number): number => (2 * kappa * kappa) / Math.cosh(kappa * x) ** 2;
export const kappaOf = (height: number): number => Math.sqrt(height / 2);
/**
 * Two solitons on an endless line, exactly (Hirota 1971). Long before they meet, the first is at `a` + 4κ₁²t and the second at `b` + 4κ₂²t, with κ₁ > κ₂ and a < b.
 */
export function twoSolitons(k1: number, k2: number, a: number, b: number, x: number, t: number): number {
  const c = ((k1 - k2) / (k1 + k2)) ** 2;
  // Before the meeting the taller one, coming from behind, feels the other's factor; shifting its start by the known amount undoes that.
  const p = 2 * k1 * (x - a - 4 * k1 * k1 * t) + Math.log(c);
  const q = 2 * k2 * (x - b - 4 * k2 * k2 * t);
  // u = 2 (ln F)'' with F = 1 + e^−p' + …, evaluated through weights that cannot overflow.
  const e = [0, -p, -q, -p - q + Math.log(c)];
  const s = [0, -2 * k1, -2 * k2, -2 * k1 - 2 * k2];
  const most = Math.max(...e);
  const w = e.map((v) => Math.exp(v - most));
  const total = w.reduce((x0, y) => x0 + y, 0);
  const m1 = w.reduce((x0, y, i) => x0 + y * s[i], 0) / total;
  const m2 = w.reduce((x0, y, i) => x0 + y * s[i] * s[i], 0) / total;
  return 2 * (m2 - m1 * m1);
}
/** How far the taller one is thrown forward, and the shorter one back, by the meeting. */
export function phaseShift(k1: number, k2: number): [number, number] {
  const l = Math.log((k1 + k2) / Math.abs(k1 - k2));
  return [l / k1, -l / k2];
}
/**
 * The solitons hidden in any start: −ψ″ − uψ = −κ²ψ is Schrödinger's equation in the well −u, and every bound state is one soliton of height 2κ² (Gardner, Greene,
 * Kruskal and Miura 1967). Found by counting sign changes and halving intervals. Returns heights, tallest first.
 */
export function hiddenSolitons(u: ArrayLike<number>, h: number): number[] {
  const n = u.length;
  // How many eigenvalues of −d²/dx² − u lie below −e.
  const below = (e: number) => {
    let c = 0;
    let d = 1;
    for (let i = 0; i < n; i++) {
      d = 2 / (h * h) - u[i] + e - (i ? 1 / (h ** 4 * d) : 0);
      if (d === 0) d = 1e-300;
      if (d < 0) c++;
    }
    return c;
  };
  const top = Math.max(1e-6, ...Array.from(u));
  const least = 0.02;
  const count = below(least);
  return Array.from({ length: count }, (_, j) => {
    let [lo, hi] = [least, top];
    for (let k = 0; k < 44; k++) {
      const mid = (lo + hi) / 2;
      if (below(mid) > j) lo = mid;
      else hi = mid;
    }
    return lo + hi;
  });
}
/** The three oldest of its endlessly many conserved sums: ∫u, ∫u², ∫(u³ − u_x²/2). */
export function conserved(c: Canal): [number, number, number] {
  const n = c.u.length;
  const h = c.length / n;
  let [a, b, d] = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = (8 * (c.u[(i + 1) % n] - c.u[(i - 1 + n) % n]) - (c.u[(i + 2) % n] - c.u[(i - 2 + n) % n])) / (12 * h);
    a += h * c.u[i];
    b += h * c.u[i] ** 2;
    d += h * (c.u[i] ** 3 - s * s / 2);
  }
  return [a, b, d];
}

// ---------------------------------------------------------------- pendulums on a rubber band

/** φ_tt = φ_xx − sin φ − drag·φ_t with free ends (or an end held by hand), in leapfrog steps. */
export interface Chain {
  now: Float64Array;
  before: Float64Array;
  h: number;
  time: number;
}
/** A full twist moving at speed v, |v| < 1. `sign` −1 turns the other way. */
export const kink = (x: number, v: number, sign = 1): number => 4 * Math.atan(Math.exp((sign * x) / Math.sqrt(1 - v * v)));
export function newChain(n: number, h: number, start: (x: number, t: number) => number, dt: number): Chain {
  const at = (t: number) => Float64Array.from({ length: n }, (_, i) => start((i - (n - 1) / 2) * h, t));
  return { now: at(0), before: at(-dt), h, time: 0 };
}
export function stepChain(c: Chain, dt: number, drag = 0, hand?: number): void {
  const { now, before, h } = c;
  const n = now.length;
  const r = (dt * dt) / (h * h);
  const g = (drag * dt) / 2;
  for (let i = 0; i < n; i++) {
    const [l, q] = [now[i ? i - 1 : 0], now[i < n - 1 ? i + 1 : n - 1]];
    before[i] = (2 * now[i] - (1 - g) * before[i] + r * (l + q - 2 * now[i]) - dt * dt * Math.sin(now[i])) / (1 + g);
  }
  if (hand !== undefined) before[0] = hand;
  c.now = before;
  c.before = now;
  c.time += dt;
}
/** Energy between the last two steps. A kink at speed v has 8/√(1 − v²). */
export function chainEnergy(c: Chain, dt: number): number {
  let s = 0;
  const n = c.now.length;
  for (let i = 0; i < n; i++) {
    const v = (c.now[i] - c.before[i]) / dt;
    s += c.h * (v * v / 2 + 1 - (Math.cos(c.now[i]) + Math.cos(c.before[i])) / 2);
    if (i < n - 1) s += ((c.now[i + 1] - c.now[i]) * (c.before[i + 1] - c.before[i])) / (2 * c.h);
  }
  return s;
}
/** Two kinks that meet, or a pair that swing round each other for ever, exactly. */
export const PAIRS: Record<'cross' | 'bounce' | 'breathe', (x: number, t: number) => number> = {
  // Kink and antikink, speed 0.5: they pass through each other.
  cross: (x, t) => 4 * Math.atan(Math.sinh((0.5 * (t - 24)) / Math.sqrt(0.75)) / (0.5 * Math.cosh(x / Math.sqrt(0.75)))),
  bounce: (x, t) => 4 * Math.atan((0.5 * Math.sinh(x / Math.sqrt(0.75))) / Math.cosh((0.5 * (t - 24)) / Math.sqrt(0.75))),
  breathe: (x, t) => 4 * Math.atan((Math.sqrt(1 - 0.36) / 0.6) * (Math.sin(0.6 * t) / Math.cosh(Math.sqrt(1 - 0.36) * x))),
};
