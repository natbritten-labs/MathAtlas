/**
 * Double pendulums by the thousand (on the graphics card or the processor), a real one with friction,
 * and one pendulum worked out at several precisions.
 */
import { doublePendulumDerivative, EQUAL_PENDULUM, FLIP_STEP, pendulumEnergy, rk8Stepper, stateSeparation } from '@/lib/mechanics/chaos';
import { REAL_PENDULUM_FIT, REAL_PENDULUM_RATE, REAL_PENDULUM_RUNS } from './data/real-pendulum';
import { unpack } from './unpack';

// ---------------------------------------------------------------------------
// A plane of pendulums: x is the upper angle at release, y the lower one
// ---------------------------------------------------------------------------

export interface PlaneView {
  /** Middle of the view, radians. */
  x: number;
  y: number;
  /** Width of the view, radians. */
  span: number;
}
export const WHOLE_PLANE: PlaneView = { x: 0, y: 0, span: 2 * Math.PI };
/** Longest a crowd is followed, s. */
export const CROWD_LIMIT = 60;
export const CROWD_STEP = FLIP_STEP;
const G = EQUAL_PENDULUM.g;

/** The equations of motion for two equal arms of 1 m, once, for both languages. */
const ACCELERATE = `
vec4 rate(vec4 s) {
  float d = s.x - s.y, sn = sin(d), c = cos(d);
  float r1 = -s.w * s.w * sn - ${(2 * G).toFixed(5)} * sin(s.x);
  float r2 = s.z * s.z * sn - ${G.toFixed(5)} * sin(s.y);
  float det = 1.0 + sn * sn;
  return vec4(s.z, s.w, (r1 - c * r2) / det, (2.0 * r2 - c * r1) / det);
}`;
/** Moves every pendulum on by u_n steps. The state is (upper angle, lower angle, upper speed, lower speed). */
export const CROWD_STEP_SHADER = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D u_s; uniform int u_n; out vec4 o;
${ACCELERATE}
void main() {
  vec4 s = texelFetch(u_s, ivec2(gl_FragCoord.xy), 0);
  const float h = ${CROWD_STEP.toFixed(4)};
  for (int i = 0; i < u_n; i++) {
    vec4 a = rate(s), b = rate(s + 0.5 * h * a), c = rate(s + 0.5 * h * b), d = rate(s + h * c);
    s += h / 6.0 * (a + 2.0 * b + 2.0 * c + d);
    s.xy -= 6.283185307179586 * floor((s.xy + 3.141592653589793) / 6.283185307179586);
  }
  o = s;
}`;
/** Releases every pendulum from rest. Row 0 is the bottom of the picture. */
export const CROWD_START_SHADER = `#version 300 es
precision highp float;
uniform vec4 u_view; uniform vec2 u_size; out vec4 o;
void main() {
  vec2 p = (gl_FragCoord.xy / u_size - 0.5) * u_view.zw + u_view.xy;
  o = vec4(p, 0.0, 0.0);
}`;
/** Hue from the lower angle, light from the upper one. The same formula as \`shade\` below. */
export const CROWD_PAINT_SHADER = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D u_s; uniform vec2 u_size; uniform vec2 u_out; out vec4 o;
vec3 shade(vec2 a) {
  vec3 h = 0.5 + 0.5 * cos(a.y - vec3(0.35, 2.3, 4.4));
  float l = 0.62 + 0.38 * cos(a.x);
  return pow(h, vec3(0.9)) * l + 0.05;
}
void main() {
  vec2 g = u_size / u_out;
  vec3 c = vec3(0.0);
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
    vec2 q = (gl_FragCoord.xy + 0.5 * vec2(float(i) - 0.5, float(j) - 0.5)) * g;
    c += shade(texelFetch(u_s, ivec2(clamp(q, vec2(0.0), u_size - 1.0)), 0).xy);
  }
  o = vec4(c / 4.0, 1.0);
}`;
export function shade(upper: number, lower: number): [number, number, number] {
  const l = 0.62 + 0.38 * Math.cos(upper);
  const f = (p: number) => Math.round(255 * Math.min(1, (0.5 + 0.5 * Math.cos(lower - p)) ** 0.9 * l + 0.05));
  return [f(0.35), f(2.3), f(4.4)];
}

/** The same crowd on the processor. Rows run from the bottom up, four numbers each, as on the card. */
export function newCrowdPlane(view: PlaneView, w: number, h: number): Float32Array {
  const s = new Float32Array(4 * w * h);
  const tall = (view.span * h) / w;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const o = 4 * (j * w + i);
      s[o] = view.x + ((i + 0.5) / w - 0.5) * view.span;
      s[o + 1] = view.y + ((j + 0.5) / h - 0.5) * tall;
    }
  return s;
}
export function stepCrowdPlane(s: Float32Array, steps: number, h = CROWD_STEP): void {
  const k = new Float64Array(4);
  const rate = (a: number, b: number, u: number, w: number) => {
    const sn = Math.sin(a - b);
    const c = Math.cos(a - b);
    const r1 = -w * w * sn - 2 * G * Math.sin(a);
    const r2 = u * u * sn - G * Math.sin(b);
    const det = 1 + sn * sn;
    k[0] = u;
    k[1] = w;
    k[2] = (r1 - c * r2) / det;
    k[3] = (2 * r2 - c * r1) / det;
  };
  const y = new Float64Array(4);
  const sum = new Float64Array(4);
  for (let o = 0; o < s.length; o += 4) {
    for (let q = 0; q < 4; q++) y[q] = s[o + q];
    for (let i = 0; i < steps; i++) {
      rate(y[0], y[1], y[2], y[3]);
      for (let q = 0; q < 4; q++) sum[q] = k[q];
      for (const [f, w] of [[h / 2, 2], [h / 2, 2], [h, 1]] as const) {
        rate(y[0] + f * k[0], y[1] + f * k[1], y[2] + f * k[2], y[3] + f * k[3]);
        for (let q = 0; q < 4; q++) sum[q] += w * k[q];
      }
      for (let q = 0; q < 4; q++) y[q] += (h / 6) * sum[q];
      for (let q = 0; q < 2; q++) y[q] -= 2 * Math.PI * Math.floor((y[q] + Math.PI) / (2 * Math.PI));
    }
    for (let q = 0; q < 4; q++) s[o + q] = y[q];
  }
}
export function paintCrowd(s: Float32Array, w: number, h: number, out: Uint8ClampedArray): void {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const o = 4 * (j * w + i);
      const q = 4 * ((h - 1 - j) * w + i);
      const c = shade(s[o], s[o + 1]);
      out[q] = c[0];
      out[q + 1] = c[1];
      out[q + 2] = c[2];
      out[q + 3] = 255;
    }
}

/**
 * How finely the picture is folded round one point: the angle between the lower arms of two pendulums
 * let go `gap` apart, after `time` seconds.
 */
export function partedBy(x: number, y: number, gap: number, time: number): number {
  const s = new Float32Array([x, y, 0, 0, x + gap, y, 0, 0]);
  stepCrowdPlane(s, Math.round(time / CROWD_STEP));
  const d = Math.abs(s[1] - s[5]);
  return Math.min(d, 2 * Math.PI - d);
}

// ---------------------------------------------------------------------------
// The real one
// ---------------------------------------------------------------------------

export interface RealRun {
  /** Rows of angle 1, angle 2, speed 1, speed 2. */
  rows: Float64Array;
  count: number;
}
let runs: RealRun[] | null = null;
export function realRuns(): RealRun[] {
  runs ??= REAL_PENDULUM_RUNS.map((r) => {
    const rows = unpack(r, 500);
    return { rows, count: rows.length / 4 };
  });
  return runs;
}
export const realState = (r: RealRun, i: number): number[] => Array.from(r.rows.subarray(4 * i, 4 * i + 4));

/** Friction, inertia and all: the equations its builders use, with their fitted numbers. */
export function realDerivative(_t: number, y: ArrayLike<number>, out: number[]): void {
  const { m1, m2, a1, a2, l1, i1, i2, k1, k2, g } = REAL_PENDULUM_FIT;
  const c = m2 * l1 * a2 * Math.cos(y[0] - y[1]);
  const s = m2 * l1 * a2 * Math.sin(y[0] - y[1]);
  const A = i1 + m1 * a1 * a1 + m2 * l1 * l1;
  const D = i2 + m2 * a2 * a2;
  const r1 = -s * y[3] * y[3] - (m1 * a1 + m2 * l1) * g * Math.sin(y[0]) - k1 * y[2] - k2 * (y[2] - y[3]);
  const r2 = s * y[2] * y[2] - m2 * a2 * g * Math.sin(y[1]) - k2 * (y[3] - y[2]);
  const det = A * D - c * c;
  out[0] = y[2];
  out[1] = y[3];
  out[2] = (D * r1 - c * r2) / det;
  out[3] = (A * r2 - c * r1) / det;
}
export function realEnergy(y: ArrayLike<number>): number {
  const { m1, m2, a1, a2, l1, i1, i2, g } = REAL_PENDULUM_FIT;
  return (
    0.5 * (i1 + m1 * a1 * a1 + m2 * l1 * l1) * y[2] ** 2 +
    0.5 * (i2 + m2 * a2 * a2) * y[3] ** 2 +
    m2 * l1 * a2 * y[2] * y[3] * Math.cos(y[0] - y[1]) +
    (m1 * a1 + m2 * l1) * g * (1 - Math.cos(y[0])) +
    m2 * a2 * g * (1 - Math.cos(y[1]))
  );
}
/** What the model says will happen from a state: a row for each reading. */
export function foretell(start: readonly number[], readings: number): Float64Array {
  const step = rk8Stepper(realDerivative, 4);
  const y = start.slice();
  const out = new Float64Array(4 * readings);
  const per = 4;
  for (let i = 0; i < readings; i++) {
    out.set(y, 4 * i);
    for (let k = 0; k < per; k++) step(y, 1 / (REAL_PENDULUM_RATE * per));
  }
  return out;
}
/** Readings until either forecast angle is wrong by `tolerance`, or null if it never is. */
export function holdsFor(run: RealRun, from: number, forecast: Float64Array, tolerance: number): number | null {
  const n = Math.min(forecast.length / 4, run.count - from);
  for (let i = 0; i < n; i++) for (const q of [0, 1]) if (Math.abs(forecast[4 * i + q] - run.rows[4 * (from + i) + q]) > tolerance) return i;
  return null;
}

// ---------------------------------------------------------------------------
// One start, several computers
// ---------------------------------------------------------------------------

export type Precision = 'half' | 'single' | 'double';
/** Rounds to so many binary digits: 11 is half precision, 24 is single. */
function rounder(bits: number): (v: number) => number {
  if (bits === 24) return Math.fround;
  return (v) => {
    if (!v || !Number.isFinite(v)) return v;
    const e = 2 ** (bits - 1 - Math.floor(Math.log2(Math.abs(v))));
    return Math.round(v * e) / e;
  };
}
/**
 * The angles and speeds of one pendulum, `perSecond` rows a second, with the state rounded after
 * every step as a machine of that precision would keep it.
 */
export function precisionRun(start: readonly number[], seconds: number, precision: Precision, h = 1 / 200, perSecond = 20): Float64Array {
  const step = rk8Stepper(doublePendulumDerivative(EQUAL_PENDULUM), 4);
  const cut = precision === 'half' ? rounder(11) : precision === 'single' ? rounder(24) : (v: number) => v;
  const y = start.map(cut);
  const per = Math.round(1 / (h * perSecond));
  const rows = Math.round(seconds * perSecond) + 1;
  const out = new Float64Array(4 * rows);
  for (let i = 0; i < rows; i++) {
    out.set(y, 4 * i);
    for (let k = 0; k < per; k++) {
      step(y, h);
      for (let q = 0; q < 4; q++) y[q] = cut(y[q]);
    }
  }
  return out;
}
/** Seconds until two runs differ by `tolerance` radians, or null if they stay together. */
export function partsAt(a: Float64Array, b: Float64Array, tolerance: number, perSecond = 20): number | null {
  for (let i = 0; 4 * i < Math.min(a.length, b.length); i++) if (stateSeparation(EQUAL_PENDULUM, a.subarray(4 * i, 4 * i + 4), b.subarray(4 * i, 4 * i + 4)) > tolerance) return i / perSecond;
  return null;
}
export const energyDrift = (run: Float64Array): number => {
  const e0 = pendulumEnergy(EQUAL_PENDULUM, run.subarray(0, 4)).total;
  let worst = 0;
  for (let o = 0; o < run.length; o += 4) worst = Math.max(worst, Math.abs(pendulumEnergy(EQUAL_PENDULUM, run.subarray(o, o + 4)).total - e0));
  return worst / Math.max(1e-9, e0);
};
