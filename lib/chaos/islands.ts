/** Order inside chaos: the kicked rotor as a picture, its most stubborn curves, and clouds that leak. */
import { findRoot } from '@/lib/mechanics/numerics';

const TURN = 2 * Math.PI;

// ---------------------------------------------------------------------------
// The picture: every pixel is a start, coloured by whether its neighbours fly apart
// ---------------------------------------------------------------------------

export interface Window {
  /** Middle, in turns: angle and momentum both run from 0 to 1. */
  x: number;
  y: number;
  /** Width in turns; the height is the same. */
  span: number;
}
export const WHOLE: Window = { x: 0.5, y: 0.5, span: 1 };
/** Below this width, 32-bit arithmetic on a graphics card can no longer tell neighbouring pixels apart. */
export const SPAN_LIMIT = 2e-4;

/** Shared by the shader and the fallback: average log growth over the first `steps` kicks, and the average momentum gained. */
export const ISLAND_SHADER = `#version 300 es
precision highp float;
precision highp int;
in vec2 v_uv;
out vec4 outColor;
uniform vec2 u_mid;
uniform float u_span;
uniform float u_k;
uniform int u_steps;
const float TAU = 6.283185307179586;
vec3 calm(float w) {
  // Curves are coloured by how far they turn per kick, and by where they spend their time.
  float t = fract(w);
  vec3 a = vec3(0.10, 0.23, 0.42);
  vec3 b = vec3(0.13, 0.62, 0.72);
  vec3 c = vec3(0.86, 0.93, 0.98);
  float s = 0.5 - 0.5 * cos(TAU * t * 5.0);
  return s < 0.5 ? mix(a, b, 2.0 * s) : mix(b, c, 2.0 * s - 1.0);
}
void main() {
  float x = u_mid.x + (v_uv.x - 0.5) * u_span;
  float y = u_mid.y + (0.5 - v_uv.y) * u_span;
  float dx = 1.0, dy = 0.618, grow = 0.0, gain = 0.0, side = 0.0;
  x = fract(x); y = fract(y);
  for (int i = 0; i < 2000; i++) {
    if (i >= u_steps) break;
    float s = u_k / TAU * sin(TAU * x);
    float ds = u_k * cos(TAU * x) * dx;
    dy += ds;
    dx += dy;
    y += s;
    gain += y;
    side += cos(TAU * x);
    x = fract(x + y);
    float far = abs(dx) + abs(dy);
    if (far > 1e6) { dx /= far; dy /= far; grow += log(far); }
  }
  grow += log(abs(dx) + abs(dy));
  float n = float(u_steps);
  float rate = grow / n;
  float edge = 2.2 * log(n) / n;
  float wild = smoothstep(edge * 0.75, edge * 1.35, rate);
  float heat = clamp(rate / 0.9, 0.0, 1.0);
  vec3 storm = mix(vec3(0.30, 0.03, 0.25), vec3(0.98, 0.45, 0.75), pow(heat, 0.6));
  outColor = vec4(mix(calm(gain / n + 0.7 * side / n), storm, wild), 1.0);
}`;
export interface Fate {
  /** Average log growth per kick. */
  rate: number;
  /** Average turn per kick, in turns. */
  turn: number;
  /** Average cosine of the angle, which differs from ring to ring of an island. */
  side: number;
  wild: boolean;
}
/** Growth over n kicks is about log(n)/n on a smooth curve; this is the line drawn between the two. */
const calmLimit = (n: number): number => (2.2 * Math.log(n)) / n;
export function fateOf(x: number, y: number, K: number, steps: number): Fate {
  let [dx, dy, grow, gain, side] = [1, 0.618, 0, 0, 0];
  x -= Math.floor(x);
  for (let i = 0; i < steps; i++) {
    const a = TURN * x;
    dy += K * Math.cos(a) * dx;
    dx += dy;
    y += (K / TURN) * Math.sin(a);
    gain += y;
    side += Math.cos(a);
    x += y;
    x -= Math.floor(x);
    const far = Math.abs(dx) + Math.abs(dy);
    if (far > 1e6) {
      dx /= far;
      dy /= far;
      grow += Math.log(far);
    }
  }
  grow += Math.log(Math.abs(dx) + Math.abs(dy));
  const rate = grow / steps;
  return { rate, turn: gain / steps, side: side / steps, wild: rate > calmLimit(steps) };
}
/** Colours for the fallback picture, matching the shader. */
function fateColour({ rate, turn, side }: Fate, steps: number): [number, number, number] {
  const w = turn + 0.7 * side;
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  const s = 0.5 - 0.5 * Math.cos(TURN * (w - Math.floor(w)) * 5);
  const [a, b, c] = [[26, 59, 107], [33, 158, 184], [219, 237, 250]];
  const calm = s < 0.5 ? mix(a, b, 2 * s) : mix(b, c, 2 * s - 1);
  const t = Math.max(0, Math.min(1, (rate / calmLimit(steps) - 0.75) / 0.6));
  const storm = mix([77, 8, 64], [250, 115, 191], Math.max(0, Math.min(1, rate / 0.9)) ** 0.6);
  return mix(calm, storm, t * t * (3 - 2 * t)) as [number, number, number];
}
/** Share of starts on a grid that behave chaotically. */
export function wildShare(K: number, side = 60, steps = 400): number {
  let n = 0;
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) if (fateOf((i + 0.5) / side, (j + 0.5) / side, K, steps).wild) n++;
  return n / (side * side);
}
export function orbitFrom(x: number, y: number, K: number, count: number): Float32Array {
  const out = new Float32Array(2 * count);
  for (let i = 0; i < count; i++) {
    out[2 * i] = x;
    out[2 * i + 1] = y;
    y += (K / TURN) * Math.sin(TURN * x);
    x += y;
    x -= Math.floor(x);
    y -= Math.floor(y);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Which curve is the last to break? (John Greene, J. Math. Phys. 20, 1183, 1979)
// ---------------------------------------------------------------------------

export interface Ratio {
  p: number;
  q: number;
}
/** Fractions that close in on the continued fraction [0; a1, a2, …], with the last digit repeated for ever. */
export function approaches(digits: readonly number[], largest: number): Ratio[] {
  const out: Ratio[] = [];
  let [p0, q0, p1, q1] = [1, 0, 0, 1];
  for (let i = 0; i < 60; i++) {
    const a = digits[Math.min(i, digits.length - 1)];
    [p0, q0, p1, q1] = [p1, q1, a * p1 + p0, a * q1 + q0];
    if (q1 > largest) break;
    out.push({ p: p1, q: q1 });
  }
  return out;
}
export function valueOf(digits: readonly number[]): number {
  let v = (Math.sqrt(digits[digits.length - 1] ** 2 + 4) - digits[digits.length - 1]) / 2;
  for (let i = digits.length - 2; i >= 0; i--) v = 1 / (digits[i] + v);
  return v;
}
/**
 * The closed orbit that turns p times in q kicks and has a point on the line x = 0 where the kick pushes
 * outwards (the "dominant" symmetry line). Returns its momentum there, or null if none is found.
 * The kick is written here with its sign turned round, which moves the pattern by half a turn.
 */
function dominant({ p, q }: Ratio, K: number): number | null {
  const run = (y: number, n: number): [number, number] => {
    let x = 0;
    let w = y;
    for (let i = 0; i < n; i++) {
      w -= (K / TURN) * Math.sin(TURN * x);
      x += w;
    }
    return [x, w];
  };
  // The orbit is symmetric, so it is enough to land on a symmetry line after half the kicks.
  const half = (y: number): number => {
    const [x, w] = run(y, q % 2 ? (q + 1) / 2 : q / 2);
    return q % 2 ? 2 * x - w - p : 2 * x - p;
  };
  // At K = 0 it starts at y = p/q; stay as close to that as possible.
  const centre = p / q;
  let best: number | null = null;
  const width = 0.22;
  const n = 700;
  let a = centre - width;
  let fa = half(a);
  for (let i = 1; i <= n; i++) {
    const b = centre - width + (2 * width * i) / n;
    const fb = half(b);
    if (fa * fb <= 0) {
      const root = findRoot(half, a, b, 1e-15, 200);
      if (Math.abs(run(root, q)[0] - p) < 1e-5 && (best === null || Math.abs(root - centre) < Math.abs(best - centre))) best = root;
    }
    [a, fa] = [b, fb];
  }
  return best;
}
/** Greene's residue of that orbit. Below 1/4 the curve it hugs should be whole. */
export function residue(r: Ratio, K: number): number | null {
  const y = dominant(r, K);
  if (y === null) return null;
  let [a, b, d, e] = [1, 0, 0, 1];
  let [x, w] = [0, y];
  for (let i = 0; i < r.q; i++) {
    const c = -K * Math.cos(TURN * x);
    [d, e] = [d + c * a, e + c * b];
    [a, b] = [a + d, b + e];
    w -= (K / TURN) * Math.sin(TURN * x);
    x += w;
  }
  return (2 - a - e) / 4;
}
/** The points of that orbit in the coordinates of the picture, or null. */
export function closedOrbit(r: Ratio, K: number): [number, number][] | null {
  const y = dominant(r, K);
  if (y === null) return null;
  const pts = orbitFrom(0.5, y, K, r.q);
  return Array.from({ length: r.q }, (_, i) => [pts[2 * i], pts[2 * i + 1]]);
}
/** The push at which the residue passes 1/4: an estimate of where the curve breaks. Null outside 0.05–1.2. */
export function breaking(r: Ratio): number | null {
  let [lo, hi] = [0.05, 1.2];
  const over = (K: number) => {
    const R = residue(r, K);
    return R === null || R > 0.25;
  };
  if (over(lo) || !over(hi)) return null;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (over(m)) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

// ---------------------------------------------------------------------------
// A cloud let go
// ---------------------------------------------------------------------------

export interface Cloud {
  x: Float64Array;
  /** Momentum in turns, not wrapped, and where it started. */
  y: Float64Array;
  from: number;
  kicks: number;
  /** Mean of the squared change of momentum, in turns², after 0, 1, 2, … kicks. */
  spread: number[];
}
export function newCloud(count: number, y: number, coin: () => number, width = 0): Cloud {
  return { x: Float64Array.from({ length: count }, () => coin()), y: Float64Array.from({ length: count }, () => y + width * (coin() - 0.5)), from: y, kicks: 0, spread: [0] };
}
export function kickCloud(c: Cloud, K: number): void {
  const { x, y } = c;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    y[i] += (K / TURN) * Math.sin(TURN * x[i]);
    x[i] += y[i];
    x[i] -= Math.floor(x[i]);
    sum += (y[i] - c.from) ** 2;
  }
  c.kicks++;
  c.spread.push(sum / x.length);
}
/** Spread per kick if every kick were independent of the last: K²/2 in radians, given here in turns². */
export const blindSpread = (K: number): number => (K * K) / 2 / TURN ** 2;
/** Bessel J₂, by its integral. */
function j2(v: number): number {
  const n = 200;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) * Math.PI) / n;
    s += Math.cos(2 * t - v * Math.sin(t));
  }
  return s / n;
}
/** With the memory between kicks put back in (Rechester and White, Phys. Rev. Lett. 44, 1586, 1980), leading terms. */
export const betterSpread = (K: number): number => blindSpread(K) * (1 - 2 * j2(K) + 2 * j2(K) ** 2);
/** The same picture without a graphics card, coarse first and then finer, a few rows at a time. Rows still to come show the coarser picture. */
export function* coarseFates(v: Window, K: number, steps: number, sides: readonly number[]): Generator<{ side: number; pixels: Uint8ClampedArray }, void, unknown> {
  let last: { side: number; pixels: Uint8ClampedArray } | null = null;
  for (const side of sides) {
    const pixels = new Uint8ClampedArray(4 * side * side);
    if (last)
      for (let j = 0; j < side; j++)
        for (let i = 0; i < side; i++) {
          const from = 4 * (Math.floor((j * last.side) / side) * last.side + Math.floor((i * last.side) / side));
          pixels.set(last.pixels.subarray(from, from + 4), 4 * (j * side + i));
        }
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const f = fateOf(v.x + ((i + 0.5) / side - 0.5) * v.span, v.y + (0.5 - (j + 0.5) / side) * v.span, K, steps);
        pixels.set([...fateColour(f, steps), 255], 4 * (j * side + i));
      }
      // The first picture comes whole.
      if ((last && j % 10 === 9) || j === side - 1) yield { side, pixels: pixels.slice() };
    }
    last = { side, pixels };
  }
}
