/** Tipping points: a planet that can freeze over, a lake that can turn murky, and a nerve cell that can start to fire. */
import { makeRng } from '@/lib/mechanics/numerics';

// ---------------------------------------------------------------------------
// The planet: Gerald North's energy balance by latitude (Rev. Geophys. 19, 91, 1981), after Budyko and Sellers (1969)
// ---------------------------------------------------------------------------

/** Outgoing heat A + BT (W/m², T in °C), with A set so that today's Sun gives today's ice line, and heat carried from band to band. */
const A = 215;
const B = 2.09;
const CARRY = 0.649;
/** A quarter of the sunlight that reaches the Earth, W/m². */
const SUN = 340;
export const BANDS = 45;
/** Ground colder than this counts as covered with ice, °C. */
export const ICE_AT = -10;
const DX = 1 / BANDS;
/** Sine of the latitude in the middle of each band, equator to pole. */
export const SINES = Float64Array.from({ length: BANDS }, (_, i) => (i + 0.5) * DX);
const P2 = SINES.map((x) => (3 * x * x - 1) / 2);
const LIGHT = P2.map((p) => 1 - 0.477 * p);
/** Years the sea's top layer needs to feel a change; sets the clock of the animation. */
const MEMORY = 4;

export function absorbed(T: ArrayLike<number>, i: number): number {
  // Bare land and sea are darker towards the equator; ice throws most of the light back.
  const open = 1 - (0.303 + 0.0779 * P2[i]);
  // Half covered at the threshold, over a degree or so.
  const ice = 1 / (1 + Math.exp((T[i] - ICE_AT) / 0.4));
  return open * (1 - ice) + 0.38 * ice;
}
/** Moves the temperatures on by `years` under a Sun `bright` times as bright as ours. Heat transport is solved implicitly. */
export function stepPlanetHeat(T: Float64Array, bright: number, years: number): void {
  const n = BANDS;
  const h = years / MEMORY;
  const low = new Float64Array(n);
  const mid = new Float64Array(n);
  const up = new Float64Array(n);
  const rhs = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const left = i ? (CARRY / B) * (1 - (i * DX) ** 2) / (DX * DX) : 0;
    const right = i < n - 1 ? (CARRY / B) * (1 - ((i + 1) * DX) ** 2) / (DX * DX) : 0;
    low[i] = -h * left;
    up[i] = -h * right;
    mid[i] = 1 + h * (1 + left + right);
    rhs[i] = T[i] + (h * (SUN * bright * LIGHT[i] * absorbed(T, i) - A)) / B;
  }
  for (let i = 1; i < n; i++) {
    const f = low[i] / mid[i - 1];
    mid[i] -= f * up[i - 1];
    rhs[i] -= f * rhs[i - 1];
  }
  for (let i = n - 1; i >= 0; i--) T[i] = (rhs[i] - (i < n - 1 ? up[i] * T[i + 1] : 0)) / mid[i];
}
export const meanTemperature = (T: ArrayLike<number>): number => Array.from(T).reduce((s, v) => s + v, 0) / T.length;
/** Latitude where the ice begins, degrees: 90 with none, 0 when it reaches the equator. */
export function iceLatitude(T: ArrayLike<number>): number {
  for (let i = 0; i < T.length; i++) {
    if (T[i] < ICE_AT) {
      const x = i === 0 ? 0 : SINES[i - 1] + ((T[i - 1] - ICE_AT) / (T[i - 1] - T[i])) * DX;
      return (180 / Math.PI) * Math.asin(Math.min(1, x));
    }
  }
  return 90;
}
export function restingPlanet(bright: number, start: number): Float64Array {
  const T = new Float64Array(BANDS).fill(start);
  for (let i = 0; i < 1500; i++) stepPlanetHeat(T, bright, 1);
  return T;
}
/** Every resting state met by dimming the Sun step by step and then brightening it again. */
export function sunLoop(lo: number, hi: number, steps: number): { down: [number, number][]; up: [number, number][] } {
  const T = restingPlanet(hi, 25);
  const at = (i: number) => lo + ((hi - lo) * i) / steps;
  const settle = (b: number): [number, number] => {
    for (let i = 0; i < 160; i++) stepPlanetHeat(T, b, 2);
    return [b, meanTemperature(T)];
  };
  const down = Array.from({ length: steps + 1 }, (_, i) => settle(at(steps - i)));
  const up = Array.from({ length: steps + 1 }, (_, i) => settle(at(i)));
  return { down, up };
}

// ---------------------------------------------------------------------------
// The lake: nutrients come in at rate a, sink away at rate b, and stir up more once the water is rich
// (S. R. Carpenter, D. Ludwig and W. A. Brock, Ecological Applications 9, 751, 1999)
// ---------------------------------------------------------------------------

const LOSS = 0.58;
const POWER = 4;
export const lakeRate = (x: number, load: number): number => load - LOSS * x + x ** POWER / (1 + x ** POWER);
export const lakePull = (x: number): number => LOSS - (POWER * x ** (POWER - 1)) / (1 + x ** POWER) ** 2;
/** Resting levels at a load, lowest first. */
export function lakeRests(load: number, top = 3.5): number[] {
  const out: number[] = [];
  const n = 2000;
  for (let i = 0; i < n; i++) {
    let [a, b] = [(top * i) / n, (top * (i + 1)) / n];
    if (lakeRate(a, load) * lakeRate(b, load) > 0) continue;
    for (let k = 0; k < 50; k++) {
      const m = (a + b) / 2;
      if (lakeRate(a, load) * lakeRate(m, load) <= 0) b = m;
      else a = m;
    }
    if (!out.length || (a + b) / 2 - out[out.length - 1] > 1e-6) out.push((a + b) / 2);
  }
  return out;
}
/** The loads at which the clear state ends (tipping) and the murky one ends (recovery). */
export function lakeFolds(): { tip: number; recover: number } {
  const loadAt = (x: number) => LOSS * x - x ** POWER / (1 + x ** POWER);
  let [tip, recover] = [-Infinity, Infinity];
  let last = lakePull(0.001);
  for (let x = 0.002; x < 3; x += 0.0005) {
    const now = lakePull(x);
    if (last > 0 && now <= 0) tip = loadAt(x);
    if (last < 0 && now >= 0) recover = loadAt(x);
    last = now;
  }
  return { tip, recover };
}
export interface Lake {
  x: number;
  t: number;
  /** One value for each unit of time. */
  record: number[];
}
export const LAKE_NOISE = 0.016;
export function makeLakeNoise(seed: number) {
  return makeRng(seed).gaussian;
}
/** One unit of time, with random weather. */
export function stepLake(lake: Lake, load: number, noise: () => number, strength = LAKE_NOISE): void {
  const n = 10;
  const h = 1 / n;
  for (let i = 0; i < n; i++) lake.x = Math.max(0, lake.x + h * lakeRate(lake.x, load) + strength * Math.sqrt(h) * noise());
  lake.t++;
  lake.record.push(lake.x);
}
/** Size of the wobble, and how alike one moment is to the next, over the last `window` values once a straight trend is taken out. */
export function wobble(record: readonly number[], end = record.length, window = 80): { size: number; memory: number } | null {
  if (end < window) return null;
  const v = record.slice(end - window, end);
  const m = v.reduce((s, x) => s + x, 0) / window;
  const mid = (window - 1) / 2;
  let [sxy, sxx] = [0, 0];
  v.forEach((x, i) => {
    sxy += (i - mid) * (x - m);
    sxx += (i - mid) ** 2;
  });
  const r = v.map((x, i) => x - m - (sxy / sxx) * (i - mid));
  let [s0, s1] = [0, 0];
  for (let i = 0; i < window; i++) {
    s0 += r[i] ** 2;
    if (i) s1 += r[i] * r[i - 1];
  }
  return { size: Math.sqrt(s0 / window), memory: s0 ? s1 / s0 : 0 };
}

// ---------------------------------------------------------------------------
// The nerve cell: FitzHugh (1961) and Nagumo (1962)
// ---------------------------------------------------------------------------

export const CELL = { a: 0.7, b: 0.8, slow: 0.08 };
export interface Nerve {
  v: number;
  w: number;
}
export function stepNerve(c: Nerve, current: number, h: number): void {
  const f = (v: number, w: number): [number, number] => [v - v ** 3 / 3 - w + current, CELL.slow * (v + CELL.a - CELL.b * w)];
  const [a, b] = f(c.v, c.w);
  const [p, q] = f(c.v + (h / 2) * a, c.w + (h / 2) * b);
  c.v += h * p;
  c.w += h * q;
}
/** The cell's resting point for a current: the only place where nothing changes. */
export function nerveRest(current: number): Nerve {
  let [lo, hi] = [-4, 4];
  const g = (v: number) => v - v ** 3 / 3 - (v + CELL.a) / CELL.b + current;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (g(m) > 0) lo = m;
    else hi = m;
  }
  const v = (lo + hi) / 2;
  return { v, w: (v + CELL.a) / CELL.b };
}
/** Positive when small disturbances of the resting point grow. */
export const nerveGrowth = (current: number): number => (1 - nerveRest(current).v ** 2 - CELL.slow * CELL.b) / 2;
/** The two currents between which the resting point is unstable. */
export function nerveThresholds(): [number, number] {
  const v = Math.sqrt(1 - CELL.slow * CELL.b);
  const at = (u: number) => (u + CELL.a) / CELL.b - u + u ** 3 / 3;
  return [at(-v), at(v)];
}
