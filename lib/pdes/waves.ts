/** Waves on a string, waves in any number of dimensions, and a mirror that turns time round. */

/** Reads evenly spaced samples on [0, 1] as a continuous line, going on beyond the ends as a string with fixed ends does: upside down and turned round. */
function odd(f: ArrayLike<number>, x: number, free: boolean): number {
  const n = f.length - 1;
  let q = x - 2 * Math.floor(x / 2);
  let sign = 1;
  if (q > 1) {
    q = 2 - q;
    sign = free ? 1 : -1;
  }
  const i = Math.min(n - 1, Math.floor(q * n));
  const t = q * n - i;
  return sign * ((1 - t) * f[i] + t * f[i + 1]);
}
/** d'Alembert's two halves at time t on a string of length 1 with speed 1, let go from rest: one moves up the string and one down. The string is their sum. */
export function halves(f: ArrayLike<number>, x: number, t: number, free = false): [number, number] {
  return [0.5 * odd(f, x - t, free), 0.5 * odd(f, x + t, free)];
}

/** A string in steps (leapfrog). `ratio` is c·dt/h, at most 1; at exactly 1 the scheme is exact. Weight per length may differ from point to point. */
export interface Rope {
  now: Float64Array;
  before: Float64Array;
  /** Weight per length, 1 for the plain string. */
  weight: Float64Array;
  steps: number;
}
export function newRope(start: ArrayLike<number>, weight?: ArrayLike<number>, ratio = 1): Rope {
  const n = start.length;
  const now = Float64Array.from(start);
  const w = weight ? Float64Array.from(weight) : new Float64Array(n).fill(1);
  const before = now.slice();
  // Let go from rest: the step before is the mirror image of the step after.
  for (let i = 1; i < n - 1; i++) before[i] = now[i] + ((ratio * ratio) / (2 * w[i])) * (now[i + 1] + now[i - 1] - 2 * now[i]);
  return { now, before, weight: w, steps: 0 };
}
export function stepRope(r: Rope, ratio = 1): void {
  const { now, before, weight } = r;
  const n = now.length;
  for (let i = 1; i < n - 1; i++) before[i] = 2 * now[i] - before[i] + ((ratio * ratio) / weight[i]) * (now[i + 1] + now[i - 1] - 2 * now[i]);
  // Ends that let waves out without an echo.
  const absorb = (at: number, next: number) => {
    const c = ratio / Math.sqrt(weight[at]);
    before[at] = now[next] + ((c - 1) / (c + 1)) * (before[next] - now[at]);
  };
  absorb(0, 1);
  absorb(n - 1, n - 2);
  r.now = before;
  r.before = now;
  r.steps++;
}
/** The part of a wave that is thrown back by a heavier stretch between two light ones, as energy. `k` is the wavenumber in the light string, `d` the length of the heavy stretch. */
export function layerEcho(k: number, d: number, weight: number, beyond: number): number {
  const [z1, z2, z3] = [1, Math.sqrt(weight), Math.sqrt(beyond)];
  const [a, b] = [(z1 - z2) / (z1 + z2), (z2 - z3) / (z2 + z3)];
  const phase = 2 * k * z2 * d;
  const [c, s] = [Math.cos(phase), Math.sin(phase)];
  const top = (a + b * c) ** 2 + (b * s) ** 2;
  const bottom = (1 + a * b * c) ** 2 + (a * b * s) ** 2;
  return top / bottom;
}

// ---------------------------------------------------------------- a clap in 1, 2, 3 … dimensions

/**
 * What is heard at distance r after a short clap of width w (a pulse in time shaped like a bell), in 1, 2 or 3 dimensions. In three the clap arrives once and is
 * over. In two the plane is a slice through a row of claps in three, which arrive later and later. In one the level simply stays raised.
 */
export function clapHeard(dimensions: 1 | 2 | 3, r: number, t: number, w: number): number {
  const g = (s: number) => Math.exp((-s * s) / (2 * w * w)) / (w * Math.sqrt(2 * Math.PI));
  if (dimensions === 3) return g(t - r) / (4 * Math.PI * r);
  if (dimensions === 1) return 0.5 * (0.5 + 0.5 * erf((t - r) / (w * Math.SQRT2)));
  // ∫ g(t − √(r² + z²)) / (4π√(r² + z²)) dz over the line of claps, with z = r·sinh(q): the integrand is then smooth.
  // Only claps heard within 8 widths of now count.
  if (t + 8 * w <= r) return 0;
  let s = 0;
  const from = Math.acosh(Math.max(1, (t - 8 * w) / r));
  const top = Math.acosh((t + 8 * w) / r) - from;
  const n = 160;
  for (let i = 0; i <= n; i++) {
    const q = from + (top * i) / n;
    s += (i === 0 || i === n ? 0.5 : 1) * g(t - r * Math.cosh(q));
  }
  return (2 * s * top) / n / (4 * Math.PI);
}
export function erf(x: number): number {
  const z = Math.abs(x);
  if (z > 6) return Math.sign(x);
  let [term, sum] = [z, z];
  for (let k = 1; k < 200 && Math.abs(term) > 1e-17 * Math.abs(sum); k++) {
    term *= (-z * z) / k;
    sum += term / (2 * k + 1);
  }
  return (Math.sign(x) * 2 * sum) / Math.sqrt(Math.PI);
}
/** The tail of the clap in the plane long after it has passed: 1/(2π√(t² − r²)). */
export const planeTail = (r: number, t: number): number => (t > r ? 1 / (2 * Math.PI * Math.sqrt(t * t - r * r)) : 0);

/** Waves on a grid with walls that swallow them, a maze of posts, and a ring of microphones that can play back what they heard. */
export interface Cavity {
  n: number;
  now: Float32Array;
  before: Float32Array;
  /** 0 at a post. */
  open: Uint8Array;
  damp: Float32Array;
  mics: Int32Array;
  tape: Float32Array[];
}
const R2 = 0.45;
export function newCavity(n: number, posts: readonly (readonly [number, number, number])[], mics: number): Cavity {
  const open = new Uint8Array(n * n).fill(1);
  const damp = new Float32Array(n * n);
  const rim = Math.round(n * 0.09);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const near = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (near < rim) damp[y * n + x] = 0.35 * ((rim - near) / rim) ** 2;
      if (posts.some(([px, py, r]) => Math.hypot(x - px, y - py) <= r)) open[y * n + x] = 0;
    }
  const places = Array.from({ length: mics }, (_, k) => {
    const a = (2 * Math.PI * (k + 0.5)) / mics;
    const r = n / 2 - rim - 2;
    return Math.round(n / 2 + r * Math.sin(a)) * n + Math.round(n / 2 + r * Math.cos(a));
  });
  return { n, now: new Float32Array(n * n), before: new Float32Array(n * n), open, damp, mics: Int32Array.from(new Set(places)), tape: [] };
}
export function pebble(c: Cavity, x: number, y: number, width = 1.6, height = 1): void {
  for (let j = 0; j < c.n; j++)
    for (let i = 0; i < c.n; i++) {
      const v = height * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (2 * width * width)) * c.open[j * c.n + i];
      if (v < 1e-6) continue;
      c.now[j * c.n + i] += v;
      c.before[j * c.n + i] += v;
    }
}
/** One step, recording at the microphones or, with `play`, holding the water there at the height that was recorded at that step. */
export function stepCavity(c: Cavity, play?: number): void {
  const { n, now, before, open, damp } = c;
  for (let y = 1; y < n - 1; y++)
    for (let x = 1, i = y * n + 1; x < n - 1; x++, i++) {
      if (!open[i]) continue;
      const v = now[i];
      const pull = (open[i - 1] ? now[i - 1] - v : 0) + (open[i + 1] ? now[i + 1] - v : 0) + (open[i - n] ? now[i - n] - v : 0) + (open[i + n] ? now[i + n] - v : 0);
      before[i] = (2 * v - (1 - damp[i]) * before[i] + R2 * pull) / (1 + damp[i]);
    }
  c.now = before;
  c.before = now;
  if (play === undefined) c.tape.push(Float32Array.from(c.mics, (m) => c.now[m]));
  else if (play >= 0 && play < c.tape.length) c.mics.forEach((m, k) => (c.now[m] = c.tape[play][k]));
}
