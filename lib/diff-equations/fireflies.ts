/**
 * A river bank of fireflies that heed one another, by Kuramoto's equation of 1975:
 *   θᵢ′ = ωᵢ + (K/N) Σⱼ sin(θⱼ − θᵢ)
 * θ is where an insect is in its cycle, and it flashes when θ is a whole number of turns. Everybody sees everybody.
 * The rhythms ω follow a bell curve, the normal one. For it, as for any bell with one peak, an endless crowd begins
 * to agree at K = 2 / (π × the height of the bell at its middle).
 */
import { normalQuantile } from '@/lib/statistics/distributions';

const TURN = 2 * Math.PI;

/** The usual rhythm, in radians a second: a flash every 1.8 s. Pteroptyx malaccae is about three times as quick. */
export const PACE = TURN / 1.8;
/** The strength at which agreement begins, and the spread of the rhythms that puts it there. Both are in radians a second. */
export const CRITICAL = 0.4;
export const SPREAD = (CRITICAL * Math.sqrt(Math.PI / 2)) / 2;

export interface Bank {
  /** Where each is in its cycle, in radians */
  phase: Float64Array;
  /** The rhythm each would keep alone, in radians a second */
  own: Float64Array;
}

/** Evenly spaced quantiles of the normal bell, slowest first: no lucky draws. */
export const rhythms = (n: number): Float64Array => Float64Array.from({ length: n }, (_, i) => normalQuantile((i + 0.5) / n, PACE, SPREAD));

/** One step of the equation (Runge–Kutta, fourth order). The sum over all others is the average of all, so thousands are cheap. */
export function createStepper(n: number) {
  const slopes = Array.from({ length: 4 }, () => new Float64Array(n));
  const [c, s] = [new Float64Array(n), new Float64Array(n)];
  return ({ phase, own }: Bank, heed: number, dt: number) => {
    for (let stage = 0; stage < 4; stage++) {
      const on = stage === 0 ? 0 : stage === 3 ? dt : dt / 2;
      const before = slopes[Math.max(0, stage - 1)];
      const slope = slopes[stage];
      let [x, y] = [0, 0];
      for (let i = 0; i < n; i++) {
        const a = phase[i] + on * before[i];
        x += c[i] = Math.cos(a);
        y += s[i] = Math.sin(a);
      }
      x *= heed / n;
      y *= heed / n;
      for (let i = 0; i < n; i++) slope[i] = own[i] + y * c[i] - x * s[i];
    }
    const [a, b, d, e] = slopes;
    for (let i = 0; i < n; i++) phase[i] += (dt / 6) * (a[i] + 2 * b[i] + 2 * d[i] + e[i]);
  };
}

/** The agreement that an endless crowd settles at: the r above 0 with 1 = K ∫ cos²a · bell(K r sin a) da, or 0 if there is none. */
export function settledAgreement(heed: number): number {
  if (heed <= CRITICAL) return 0;
  const held = (r: number) => {
    const N = 400;
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + (Math.PI * (i + 0.5)) / N;
      const z = (heed * r * Math.sin(a)) / SPREAD;
      sum += Math.cos(a) ** 2 * Math.exp((-z * z) / 2);
    }
    return (heed * sum * Math.PI) / N / (SPREAD * Math.sqrt(TURN));
  };
  let [low, high] = [0, 1];
  for (let i = 0; i < 40; i++) {
    const r = (low + high) / 2;
    if (held(r) > 1) low = r; else high = r;
  }
  return low;
}

/** Where the middle of the crowd is in its cycle, in radians */
export function middle(phase: ArrayLike<number>): number {
  let [x, y] = [0, 0];
  for (let i = 0; i < phase.length; i++) { x += Math.cos(phase[i]); y += Math.sin(phase[i]); }
  return Math.atan2(y, x);
}

/** How bright a firefly is at this point of its cycle, 0 to 1. The shape is a choice of the drawing: a smooth rise over a fifth of the cycle and a slower fall. */
export function flash(phase: number): number {
  const u = phase / TURN - Math.floor(phase / TURN);
  if (u > 0.8) { const t = (u - 0.8) / 0.2; return t * t * (3 - 2 * t); }
  const v = u / 0.17;
  return (1 + v) * Math.exp(-v) * (1 - u / 0.8);
}
