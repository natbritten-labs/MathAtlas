import { gaussians } from './nbody';
import { etaAt, hubbleGyr, OURS, scaleWhen, timeAt, timeline, type Timeline } from './universe';

/** The long future of a universe like ours. Times in billions of years from now unless a name says otherwise. */

/** Size to which the table goes: about 190 billion years from now. */
const FAR = 5e4;
let made: Timeline | null = null;
export const ourTimeline = () => (made ??= timeline(OURS, FAR)!);
const GYR = hubbleGyr(OURS.h0);
export const sizeIn = (T: Timeline, later: number) => scaleWhen(T, 't', T.t[T.now] + later / GYR);
/** Distance today (billions of light years) beyond which nothing sent at this moment will ever arrive, times the size: the horizon then. */
export function horizonThen(T: Timeline, a: number): number {
  return (T.eta[T.now] + T.future - etaAt(T, a)) * a * GYR;
}
export interface Seen {
  /** Has its light arrived yet, from when it was a galaxy at all (a billion years after the bang)? */
  arrived: boolean;
  z: number;
  /** Brightness against that of the same galaxy at 100 million light years today. */
  light: number;
  /** Apparent size against the same. */
  size: number;
  /** When the light left, billions of years from now (negative: in our past). */
  left: number;
}
/** How a galaxy at `now` billion light years looks from here at a time when space is `a` times today's size. */
export function lookAt(T: Timeline, now: number, a: number): Seen {
  const chi = now / GYR;
  const then = etaAt(T, a) - chi;
  const start = etaAt(T, 0.18);
  if (then < start) return { arrived: false, z: Infinity, light: 0, size: 0, left: NaN };
  const b = scaleWhen(T, 'eta', then);
  return { arrived: true, z: a / b - 1, light: (0.1 / now) ** 2 * (b * b) / a ** 4, size: 0.1 / now / b, left: (timeAt(T, b) - T.t[T.now]) * GYR };
}

/**
 * Dark energy as a field that runs down a straight slope, V = V₀(1 − s·φ), until it is negative and
 * pulls everything together again. Units: 1/H0 and the reduced Planck mass. Steep slopes
 * (above about 1.3) never give a universe that grows as fast as ours, so keep `slope` below 1.25. Close to a crunch the
 * speed of the field is all that counts, and the time left is 1/(3|H|).
 */
export function rundown(slope: number, matter = 0.315, until = 30): { t: number[]; a: number[]; h: number[]; w: number; end: number | null } {
  const run = (v0: number, keep: boolean) => {
    let a = 0.02;
    let t = (2 / 3) * Math.sqrt(a ** 3 / matter);
    let q = 0;
    let p = 0;
    const V = (x: number) => v0 * (1 - slope * x);
    let H = Math.sqrt((3 * matter * a ** -3 + V(0)) / 3);
    const ts = [t];
    const as = [a];
    const hs = [H];
    let now = NaN;
    let atNow = { h: 0, w: -1 };
    let end: number | null = null;
    for (let i = 0; i < 60000; i++) {
      const d = 0.004 / Math.max(1, Math.abs(H), Math.abs(p));
      // Midpoint rule for ln a, H, φ and its speed.
      const f = (la: number, h: number, _x: number, v: number) => [h, -(3 * matter * Math.exp(-3 * la) + v * v) / 2, v, -3 * h * v + v0 * slope];
      const y = [Math.log(a), H, q, p];
      const k1 = f(y[0], y[1], y[2], y[3]);
      const m = y.map((v, j) => v + (d / 2) * k1[j]);
      const k2 = f(m[0], m[1], m[2], m[3]);
      const was = a;
      a = Math.exp(y[0] + d * k2[0]);
      H = y[1] + d * k2[1];
      q = y[2] + d * k2[2];
      p = y[3] + d * k2[3];
      t += d;
      if (Number.isNaN(now) && was < 1 && a >= 1) {
        now = t;
        const [kin, pot] = [(p * p) / 2, V(q)];
        atNow = { h: H, w: (kin - pot) / (kin + pot) };
        if (!keep) break;
      }
      if (keep) {
        ts.push(t);
        as.push(a);
        hs.push(H);
      }
      if (H < 0 && a < 3e-4) {
        end = t;
        break;
      }
      if (t > now + until) break;
      if (Number.isNaN(now) && H < 0) break;
    }
    return { ts, as, hs, now, end, ...atNow };
  };
  let [lo, hi] = [0.5, 9];
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2;
    const r = run(m, false);
    if (Number.isNaN(r.now) || r.h < 1) lo = m;
    else hi = m;
  }
  const r = run(hi, true);
  return { t: r.ts.map((v) => v - r.now), a: r.as, h: r.hs, w: r.w, end: r.end === null ? null : r.end - r.now };
}
/**
 * Dark energy with w < −1 grows without limit and tears everything up. Time from now until then in
 * billions of years, and how long before it a system with period `period` (any unit, same unit
 * back) comes apart: R. Caldwell, M. Kamionkowski and N. Weinberg, arXiv:astro-ph/0302506.
 */
export function ripTime(w: number, matter = 0.315): number {
  if (w >= -1) return Infinity;
  // ∫ da/(aH) from today; in x = ln a the integrand dies off exponentially.
  let s = 0;
  const span = 30 / (1.5 * Math.abs(1 + w));
  const n = 6000;
  for (let i = 0; i <= n; i++) {
    const x = (span * i) / n;
    s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) / Math.sqrt(matter * Math.exp(-3 * x) + (1 - matter) * Math.exp(-3 * (1 + w) * x));
  }
  return ((s * span) / n / 3) * GYR;
}
export const apartBefore = (period: number, w: number) => (period * Math.sqrt(2 * Math.abs(1 + 3 * w))) / (6 * Math.PI * Math.abs(1 + w));

/** A star of a galaxy, from birth to whatever is left of it. Times are log₁₀ of years after the bang. */
export interface Star {
  mass: number;
  born: number;
  dies: number;
  left: 'dwarf' | 'neutron' | 'hole';
  /** When a chance meeting throws it out of the galaxy, or drops it into the hole in the middle. */
  leaves: number;
  falls: boolean;
  /** Place in the disc, radius 0 to 1. */
  r: number;
  angle: number;
}
/** Years a star shines, by the usual rough rule. */
export const shines = (mass: number) => 1e10 * mass ** -2.5;
/** Years until a black hole of this many suns has evaporated, alone in a cold sky. */
export const evaporates = (mass: number) => 2.1e67 * mass ** 3;
export function makeStars(n: number, seed: number): Star[] {
  const g = gaussians(seed);
  const even = () => Math.exp(-(g() ** 2 + g() ** 2) / 2);
  return Array.from({ length: n }, () => {
    // Kroupa's law: many small stars, few large ones. Drawn by turning the sum of two power laws around.
    const [a, b] = [(0.08 ** -0.3 - 0.5 ** -0.3) / 0.3, (0.5 * (0.5 ** -1.3 - 60 ** -1.3)) / 1.3];
    const u = even() * (a + b);
    const mass = u < a ? (0.08 ** -0.3 - 0.3 * u) ** (-1 / 0.3) : (0.5 ** -1.3 - (1.3 * (u - a)) / 0.5) ** (-1 / 1.3);
    // Most stars have been born already; the gas lasts for the rest some trillions of years.
    const disc = -0.25 * Math.log(even() * even() + 1e-9);
    const born = even() < 0.8 ? Math.log10(1e9 + 12.8e9 * even()) : 10.14 + 3 * even() ** 1.5;
    return {
      mass, born,
      dies: Math.log10(10 ** born + shines(mass)),
      left: mass < 8 ? 'dwarf' : mass < 22 ? 'neutron' : 'hole',
      leaves: 18.6 + 1.2 * even(),
      falls: even() < 0.06,
      r: disc < 1 ? disc : Math.sqrt(even()),
      angle: 2 * Math.PI * even(),
    };
  });
}
