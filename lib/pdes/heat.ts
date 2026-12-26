/** Heat along a line, in an egg, and in a picture; and how fast a signal of heat can travel. */
import { fft2dInPlace } from '@/lib/fourier/fft';

/** Solves a tridiagonal system (Thomas). All arrays have length n; `low[0]` and `up[n−1]` are ignored. */
export function thomas(low: ArrayLike<number>, mid: ArrayLike<number>, up: ArrayLike<number>, rhs: ArrayLike<number>): Float64Array {
  const n = mid.length;
  const c = new Float64Array(n);
  const x = new Float64Array(n);
  c[0] = up[0] / mid[0];
  x[0] = rhs[0] / mid[0];
  for (let i = 1; i < n; i++) {
    const d = mid[i] - low[i] * c[i - 1];
    c[i] = up[i] / d;
    x[i] = (rhs[i] - low[i] * x[i - 1]) / d;
  }
  for (let i = n - 2; i >= 0; i--) x[i] -= c[i] * x[i + 1];
  return x;
}

/** One step of u_t = u_xx + q with the ends held, by the backward Euler method, which never makes a new highest or lowest value while q = 0. r = dt/h². */
export function holdEnds(u: Float64Array, r: number, left: number, right: number, heater?: (i: number) => number): Float64Array {
  const n = u.length;
  const [low, mid, up] = [new Float64Array(n).fill(-r), new Float64Array(n).fill(1 + 2 * r), new Float64Array(n).fill(-r)];
  const b = Float64Array.from(u, (v, i) => v + (heater?.(i) ?? 0));
  for (const [i, v] of [[0, left], [n - 1, right]] as const) {
    low[i] = up[i] = 0;
    mid[i] = 1;
    b[i] = v;
  }
  return thomas(low, mid, up, b);
}

/** The bell that a unit of heat has become after time t (diffusivity 1), in one dimension. */
export const bell = (x: number, t: number): number => Math.exp(-(x * x) / (4 * t)) / Math.sqrt(4 * Math.PI * t);
/** The logarithm to base ten of the same, which does not run out of small numbers. */
export const bellLog = (x: number, t: number): number => (-(x * x) / (4 * t) - 0.5 * Math.log(4 * Math.PI * t)) / Math.LN10;

/** Modified Bessel functions I₀ and I₁/x, both divided by eˣ. */
function besselI(x: number): [number, number] {
  if (x < 18) {
    let [a, b, s0, s1] = [1, 0.5, 1, 0.5];
    const q = (x * x) / 4;
    for (let k = 1; k < 60; k++) {
      a *= q / (k * k);
      b *= q / (k * (k + 1));
      s0 += a;
      s1 += b;
    }
    const e = Math.exp(-x);
    return [s0 * e, s1 * e];
  }
  const f = 1 / Math.sqrt(2 * Math.PI * x);
  const y = 1 / (8 * x);
  return [f * (1 + y * (1 + y * (4.5 + y * 37.5))), (f * (1 - y * (3 + y * (7.5 + y * 52.5)))) / x];
}
/**
 * The telegraph equation τu_tt + u_t = u_xx from a unit of heat at rest at the origin. Nothing passes x = ±t/√τ. `body` is the smooth part between the
 * two fronts and `front` the heat that each front still carries (Goldstein 1951).
 */
export function telegraph(x: number, t: number, tau: number): { body: number; front: number } {
  const c = 1 / Math.sqrt(tau);
  const front = 0.5 * Math.exp(-t / (2 * tau));
  if (Math.abs(x) >= c * t) return { body: 0, front };
  const s = Math.sqrt(t * t - (x * x) / (c * c)) / (2 * tau);
  const [i0, i1] = besselI(s);
  return { body: (Math.exp(s - t / (2 * tau)) / (4 * tau * c)) * (i0 + (t / (2 * tau)) * i1), front };
}

// ---------------------------------------------------------------- an egg

/**
 * An egg as a ball: white outside, yolk inside, heat moving by conduction only. Round numbers for a hen's egg of medium size; diffusivities in mm² per second
 * are close to that of water, as measured values are.
 */
export const EGG = { radius: 22, yolk: 15.5, white: 0.14, yolkRate: 0.13, start: 20 };
export interface Egg {
  /** Temperatures at the middle of shells of equal thickness, from the centre outwards. */
  u: Float64Array;
  /** The hottest that each shell has been. */
  most: Float64Array;
  seconds: number;
}
const SHELLS = 60;
export const newEgg = (): Egg => ({ u: new Float64Array(SHELLS).fill(EGG.start), most: new Float64Array(SHELLS).fill(EGG.start), seconds: 0 });
export const shellRadius = (i: number): number => ((i + 0.5) * EGG.radius) / SHELLS;
/** One step in water of a given temperature. The outside takes the temperature of the water at once, as in boiling or running water. */
export function cook(e: Egg, water: number, dt: number): void {
  const h = EGG.radius / SHELLS;
  const [low, mid, up] = [new Float64Array(SHELLS), new Float64Array(SHELLS), new Float64Array(SHELLS)];
  const b = Float64Array.from(e.u);
  for (let i = 0; i < SHELLS; i++) {
    const rate = shellRadius(i) < EGG.yolk ? EGG.yolkRate : EGG.white;
    const volume = ((i + 1) ** 3 - i ** 3) / 3;
    const k = (rate * dt) / (h * h * volume);
    low[i] = -k * i * i;
    // The outer face is half a shell away from the last middle.
    const out = i === SHELLS - 1 ? 2 * k * (i + 1) ** 2 : k * (i + 1) ** 2;
    up[i] = i === SHELLS - 1 ? 0 : -out;
    mid[i] = 1 - low[i] + out;
    if (i === SHELLS - 1) b[i] += out * water;
  }
  e.u = thomas(low, mid, up, b);
  e.seconds += dt;
  for (let i = 0; i < SHELLS; i++) e.most[i] = Math.max(e.most[i], e.u[i]);
}
/** Averages over the white and over the yolk, by volume. */
export function eggMeans(values: ArrayLike<number>): { white: number; yolk: number } {
  const s = [0, 0, 0, 0];
  for (let i = 0; i < SHELLS; i++) {
    const v = (i + 1) ** 3 - i ** 3;
    const k = shellRadius(i) < EGG.yolk ? 2 : 0;
    s[k] += v * values[i];
    s[k + 1] += v;
  }
  return { white: s[0] / s[1], yolk: s[2] / s[3] };
}

// ---------------------------------------------------------------- blurring a picture, and trying to take it back

/** Runs the heat equation for a time t on a picture with edges that wrap round, exactly, mode by mode. A negative time runs it backwards; modes beyond `keep` waves across are dropped. */
export function blur(picture: ArrayLike<number>, n: number, t: number, keep = Infinity): Float64Array {
  const re = Float64Array.from(picture);
  const im = new Float64Array(n * n);
  fft2dInPlace(re, im, n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b] = [x > n / 2 ? x - n : x, y > n / 2 ? y - n : y];
      const k2 = a * a + b * b;
      const f = k2 > keep * keep ? 0 : Math.exp(Math.min(600, -4 * Math.PI * Math.PI * k2 * t));
      re[y * n + x] *= f;
      im[y * n + x] *= f;
    }
  fft2dInPlace(re, im, n, n, true);
  return re;
}
/** Rounds a picture to so many decimals, as any instrument does. */
export const rounded = (p: ArrayLike<number>, digits: number): Float64Array => Float64Array.from(p, (v) => Math.round(v * 10 ** digits) / 10 ** digits);
/** The factor by which the mode with k waves across grows when time runs back by t. */
export const growthBack = (k: number, t: number): number => Math.exp(Math.min(690, 4 * Math.PI * Math.PI * k * k * t));
/** How many waves across can be brought back before rounding at this many decimals swamps them. */
export const waysBack = (digits: number, t: number): number => Math.sqrt((digits * Math.LN10) / (4 * Math.PI * Math.PI * t));
