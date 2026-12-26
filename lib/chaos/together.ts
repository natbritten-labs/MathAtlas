/** Falling into step: fireflies, Kuramoto's crowd, and a ring that is half in step and half not. */
import type { Rng } from '@/lib/mechanics/numerics';

const TURN = 2 * Math.PI;

// ---------------------------------------------------------------------------
// Fireflies that hurry when they see a flash (Mirollo and Strogatz, SIAM J. Appl. Math. 50, 1645, 1990)
// ---------------------------------------------------------------------------

export interface Swarm {
  w: number;
  h: number;
  /** Where each is in its own cycle, 0 to 1; it flashes at 1. */
  phase: Float64Array;
  /** Cycles a second. */
  pace: Float64Array;
  /** Seconds since the last flash. */
  since: Float64Array;
}
export function newSwarm(w: number, h: number, spread: number, rng: Rng): Swarm {
  const n = w * h;
  return {
    w, h,
    phase: Float64Array.from({ length: n }, () => rng.uniform()),
    pace: Float64Array.from({ length: n }, () => 0.8 * Math.max(0.5, 1 + spread * rng.gaussian())),
    since: new Float64Array(n).fill(9),
  };
}
const BEND = 3;
const rise = (p: number) => Math.log(1 + (Math.exp(BEND) - 1) * p) / BEND;
const fall = (x: number) => (Math.exp(BEND * x) - 1) / (Math.exp(BEND) - 1);
/** `sight` is how many places away a flash is seen; `pull` how much it hurries each onlooker. */
export function stepSwarm(s: Swarm, dt: number, pull: number, sight: number): number {
  const { w, h, phase, pace, since } = s;
  const n = w * h;
  const queue: number[] = [];
  for (let i = 0; i < n; i++) {
    phase[i] += pace[i] * dt;
    since[i] += dt;
    if (phase[i] >= 1) queue.push(i);
  }
  const lit = new Uint8Array(n);
  let flashes = 0;
  while (queue.length) {
    const i = queue.pop()!;
    if (lit[i]) continue;
    lit[i] = 1;
    flashes++;
    phase[i] = 0;
    since[i] = 0;
    if (pull <= 0) continue;
    const [x, y] = [i % w, Math.floor(i / w)];
    const seen = Math.min(n - 1, Math.PI * sight * sight);
    const push = pull / Math.max(1, seen);
    for (let v = Math.max(0, Math.ceil(y - sight)); v <= Math.min(h - 1, y + sight); v++)
      for (let u = Math.max(0, Math.ceil(x - sight)); u <= Math.min(w - 1, x + sight); u++) {
        const j = v * w + u;
        if (lit[j] || (u - x) ** 2 + (v - y) ** 2 > sight * sight) continue;
        const up = rise(Math.min(1, phase[j])) + push;
        if (up >= 1) {
          phase[j] = 1;
          queue.push(j);
        } else phase[j] = fall(up);
      }
  }
  return flashes;
}
/** 1 when everybody is at the same point of the cycle, near 0 when they are spread evenly. */
export function agreement(phase: ArrayLike<number>, turn = 1): number {
  let [c, s] = [0, 0];
  for (let i = 0; i < phase.length; i++) {
    c += Math.cos((TURN * phase[i]) / turn);
    s += Math.sin((TURN * phase[i]) / turn);
  }
  return Math.hypot(c, s) / phase.length;
}

// ---------------------------------------------------------------------------
// Kuramoto (1975): everybody leans towards the average
// ---------------------------------------------------------------------------

/** Half the width of the bell of natural speeds, at half its height, in radians a second. */
export const WIDTH = 0.5;
/** For this bell (Lorentz's), agreement begins at twice that width. */
export const CRITICAL = 2 * WIDTH;
export const agreementFor = (pull: number): number => (pull <= CRITICAL ? 0 : Math.sqrt(1 - CRITICAL / pull));
export interface Crowd {
  angle: Float64Array;
  own: Float64Array;
  /** Average speed over the recent past. */
  seen: Float64Array;
}
export function newOscillators(n: number, rng: Rng): Crowd {
  // Evenly spaced quantiles of the bell: no lucky draws.
  return { angle: Float64Array.from({ length: n }, () => TURN * rng.uniform()), own: Float64Array.from({ length: n }, (_, i) => WIDTH * Math.tan(Math.PI * ((i + 0.5) / n - 0.5))), seen: new Float64Array(n) };
}
export function stepOscillators(c: Crowd, pull: number, dt: number): number {
  const n = c.angle.length;
  let [x, y] = [0, 0];
  for (let i = 0; i < n; i++) {
    x += Math.cos(c.angle[i]);
    y += Math.sin(c.angle[i]);
  }
  x /= n;
  y /= n;
  for (let i = 0; i < n; i++) {
    // Midpoint step in the frozen average; the fastest are followed exactly enough because only their mean matters.
    const lean = (a: number) => c.own[i] + pull * (y * Math.cos(a) - x * Math.sin(a));
    const v = lean(c.angle[i] + (dt / 2) * lean(c.angle[i]));
    c.angle[i] += dt * v;
    c.seen[i] += (v - c.seen[i]) * Math.min(1, dt / 4);
  }
  return Math.hypot(x, y);
}

// ---------------------------------------------------------------------------
// A chimera on a ring (Kuramoto and Battogtokh 2002; Abrams and Strogatz, Phys. Rev. Lett. 93, 174102, 2004)
// ---------------------------------------------------------------------------

/** How much more strongly near ones pull than far ones, as in the 2004 paper. */
const LEAN = 0.995;
export function newRing(n: number, rng: Rng): Float64Array {
  return Float64Array.from({ length: n }, (_, i) => {
    const x = -Math.PI + (TURN * i) / n;
    return 6 * (rng.uniform() - 0.5) * Math.exp(-0.76 * x * x);
  });
}
/** All alike, all joined alike. `lag` is the angle β by which the pull falls short of a quarter turn. */
export function stepRing(a: Float64Array, lag: number, dt: number): void {
  const n = a.length;
  const slope = (p: Float64Array): Float64Array => {
    const m = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = -Math.PI + (TURN * i) / n;
      const [c, s, cx, sx] = [Math.cos(p[i]), Math.sin(p[i]), Math.cos(x), Math.sin(x)];
      m[0] += c;
      m[1] += s;
      m[2] += c * cx;
      m[3] += s * cx;
      m[4] += c * sx;
      m[5] += s * sx;
    }
    const alpha = Math.PI / 2 - lag;
    return p.map((v, i) => {
      const x = -Math.PI + (TURN * i) / n;
      const [cx, sx] = [Math.cos(x), Math.sin(x)];
      const re = (m[0] + LEAN * (m[2] * cx + m[4] * sx)) / n;
      const im = (m[1] + LEAN * (m[3] * cx + m[5] * sx)) / n;
      return -(Math.sin(v + alpha) * re - Math.cos(v + alpha) * im);
    });
  };
  const k1 = slope(a);
  const k2 = slope(a.map((v, i) => v + (dt / 2) * k1[i]));
  const k3 = slope(a.map((v, i) => v + (dt / 2) * k2[i]));
  const k4 = slope(a.map((v, i) => v + dt * k3[i]));
  for (let i = 0; i < n; i++) a[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
}
/** Agreement within a small neighbourhood of each place on the ring. */
export function localAgreement(a: ArrayLike<number>, reach = 6): Float64Array {
  const n = a.length;
  return Float64Array.from({ length: n }, (_, i) => {
    let [c, s] = [0, 0];
    for (let k = -reach; k <= reach; k++) {
      const v = a[(i + k + n) % n];
      c += Math.cos(v);
      s += Math.sin(v);
    }
    return Math.hypot(c, s) / (2 * reach + 1);
  });
}
