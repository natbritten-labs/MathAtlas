/** Hodgkin and Huxley's nerve (1952): the voltage along a fibre obeys a heat equation with sources that open and close. */
import { thomas } from './heat';

/** Rates per millisecond, voltage in millivolts measured from rest and positive when excited, at 6.3 °C. */
const safe = (x: number, y: number) => (Math.abs(x / y) < 1e-6 ? y * (1 - x / y / 2) : x / (Math.exp(x / y) - 1));
const rates = (v: number) => ({
  m: [0.1 * safe(25 - v, 10), 4 * Math.exp(-v / 18)],
  h: [0.07 * Math.exp(-v / 20), 1 / (Math.exp((30 - v) / 10) + 1)],
  n: [0.01 * safe(10 - v, 10), 0.125 * Math.exp(-v / 80)],
});
export interface Nerve {
  /** Voltages, and how far the gates m, h and n are open. */
  v: Float64Array;
  m: Float64Array;
  h: Float64Array;
  n: Float64Array;
  /** Millimetres from point to point. */
  dx: number;
  /** Radius of the fibre in micrometres, and temperature in °C. */
  radius: number;
  warmth: number;
  /** 1 where the gates work, 0 where they are numbed. */
  alive: Uint8Array;
  time: number;
}
/** Their fibre from a squid: radius 238 µm, resistance inside 35.4 Ω·cm, capacity 1 µF/cm². */
export const SQUID = { radius: 238, resistance: 35.4 };
export function newNerve(points: number, length: number, radius = SQUID.radius, warmth = 18.5): Nerve {
  const r = rates(0);
  const rest = ([a, b]: number[]) => new Float64Array(points).fill(a / (a + b));
  return { v: new Float64Array(points), m: rest(r.m), h: rest(r.h), n: rest(r.n), dx: length / (points - 1), radius, warmth, alive: new Uint8Array(points).fill(1), time: 0 };
}
/** Spread of voltage in mm² per millisecond: a/(2RC). */
export const spreadOf = (radius: number, resistance = SQUID.resistance): number => ((radius * 1e-4) / (2 * resistance * 1e-3)) * 100 * 1;
/** One step of dt milliseconds: the gates explicitly along their own exponentials, the voltage implicitly. `push` is a current in µA/cm² at each point. */
export function stepNerve(c: Nerve, dt: number, push?: (i: number) => number): void {
  const { v, m, h, n, alive } = c;
  const N = v.length;
  const speed = 3 ** ((c.warmth - 6.3) / 10);
  const k = (spreadOf(c.radius) * dt) / (c.dx * c.dx);
  const [low, mid, up, b] = [new Float64Array(N), new Float64Array(N), new Float64Array(N), new Float64Array(N)];
  for (let i = 0; i < N; i++) {
    const r = rates(v[i]);
    const gate = (x: number, [a, q]: number[]) => a / (a + q) + (x - a / (a + q)) * Math.exp(-(a + q) * speed * dt);
    m[i] = gate(m[i], r.m);
    h[i] = gate(h[i], r.h);
    n[i] = gate(n[i], r.n);
    const [na, kk] = alive[i] ? [120 * m[i] ** 3 * h[i], 36 * n[i] ** 4] : [0, 0];
    const g = na + kk + 0.3;
    const [l, q] = [i ? k : 0, i < N - 1 ? k : 0];
    low[i] = -l;
    up[i] = -q;
    mid[i] = 1 + l + q + dt * g;
    b[i] = v[i] + dt * (na * 115 - kk * 12 + 0.3 * 10.613 + (push?.(i) ?? 0));
  }
  c.v = thomas(low, mid, up, b);
  c.time += dt;
}
/** The speed of a lone impulse in metres per second, timed between two places of a long fibre. */
export function nerveSpeed(radius: number, warmth: number, dt = 0.01, points = 401): number | null {
  const width = Math.sqrt(radius / SQUID.radius);
  const length = 60 * width;
  const c = newNerve(points, length, radius, warmth);
  const marks = [0.45, 0.8].map((f) => Math.round(f * (points - 1)));
  const when: (number | null)[] = [null, null];
  for (let s = 0; s * dt < 14; s++) {
    const before = marks.map((q) => c.v[q]);
    stepNerve(c, dt, c.time < 0.4 ? (i) => (i * c.dx < 2 * width ? 900 : 0) : undefined);
    marks.forEach((q, j) => {
      if (when[j] === null && c.v[q] > 50 && before[j] <= 50) when[j] = c.time - (dt * (c.v[q] - 50)) / (c.v[q] - before[j]);
    });
    if (when[1] !== null) break;
  }
  return when[0] !== null && when[1] !== null && when[1] > when[0] ? ((marks[1] - marks[0]) * c.dx) / (when[1] - when[0]) : null;
}
