import { boost, positionAt, properTime, type Event2 } from './minkowski';

/** Every place where two world lines cross, in order of time. */
export function meetings(a: readonly Event2[], b: readonly Event2[]): Event2[] {
  if (a.length < 2 || b.length < 2) return [];
  const lo = Math.max(a[0].t, b[0].t);
  const hi = Math.min(a[a.length - 1].t, b[b.length - 1].t);
  if (!(hi > lo)) return [];
  const times = [lo, hi, ...a.map((e) => e.t), ...b.map((e) => e.t)].filter((t) => t >= lo && t <= hi).sort((p, q) => p - q);
  const gap = (t: number) => positionAt(a, t)! - positionAt(b, t)!;
  const out: Event2[] = [];
  const add = (t: number) => {
    if (out.length && t - out[out.length - 1].t < 1e-6) return;
    out.push({ x: positionAt(a, t)!, t });
  };
  let last = times[0];
  let g0 = gap(last);
  if (Math.abs(g0) < 1e-9) add(last);
  for (const t of times.slice(1)) {
    if (t - last < 1e-12) continue;
    const g1 = gap(t);
    if (Math.abs(g1) < 1e-9) add(t);
    else if (g0 * g1 < 0) add(last + ((t - last) * g0) / (g0 - g1));
    last = t;
    g0 = g1;
  }
  return out;
}

/** The part of a world line between two times. */
export function between(line: readonly Event2[], t0: number, t1: number): Event2[] {
  const at = (t: number) => ({ x: positionAt(line, t) ?? 0, t });
  return [at(t0), ...line.filter((e) => e.t > t0 && e.t < t1), at(t1)];
}
export const ageBetween = (line: readonly Event2[], t0: number, t1: number) => properTime(between(line, t0, t1));

/** An event in 2 + 1 dimensions. */
export interface Event3 {
  x: number;
  y: number;
  t: number;
}
/** Time of an event for someone passing the origin at velocity (bx, by). */
export function timeFor(e: Event3, bx: number, by: number): number {
  return (e.t - bx * e.x - by * e.y) / Math.sqrt(1 - bx * bx - by * by);
}
export function relation(e: Event3): 'future' | 'past' | 'elsewhere' {
  const r = Math.hypot(e.x, e.y);
  return Math.abs(e.t) >= r ? (e.t > 0 ? 'future' : 'past') : 'elsewhere';
}

/** All of flat spacetime squeezed into a diamond: light still runs at 45°. |X| + |T| ≤ π/2. */
export function squeeze({ x, t }: Event2): Event2 {
  const u = Math.atan(t - x);
  const v = Math.atan(t + x);
  return { x: (v - u) / 2, t: (v + u) / 2 };
}
export function unsqueeze({ x, t }: Event2): Event2 {
  const lim = Math.PI / 2 - 1e-6;
  const clip = (a: number) => Math.max(-lim, Math.min(lim, a));
  const u = Math.tan(clip(t - x));
  const v = Math.tan(clip(t + x));
  return { x: (v - u) / 2, t: (v + u) / 2 };
}

/** The whole world line of someone who speeds up for ever, turning at x = 1/a: x² − t² = 1/a². */
export function foreverAccelerating(a: number, steps = 160, reach = 9): Event2[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const w = -reach + (2 * reach * i) / steps;
    return { x: Math.cosh(w) / a, t: Math.sinh(w) / a };
  });
}
/** Extend a drawn world line to the far past and future at the speeds it has at its ends. */
export function extend(line: readonly Event2[], far = 4000): Event2[] {
  if (line.length < 2) return [...line];
  const a = line[0];
  const b = line[Math.min(line.length - 1, 2)];
  const y = line[Math.max(0, line.length - 3)];
  const z = line[line.length - 1];
  const vin = (b.x - a.x) / (b.t - a.t);
  const vout = (z.x - y.x) / (z.t - y.t);
  const far2 = (e: Event2, v: number, s: number) => Array.from({ length: 60 }, (_, i) => far * ((i + 1) / 60) ** 4 * s).map((d) => ({ x: e.x + v * d, t: e.t + d }));
  return [...far2(a, vin, -1).reverse(), ...line, ...far2(z, vout, 1)];
}

/** Shift a set of world lines into a frame moving at beta. */
export const boostLine = (line: readonly Event2[], beta: number) => line.map((e) => boost(e, beta));
