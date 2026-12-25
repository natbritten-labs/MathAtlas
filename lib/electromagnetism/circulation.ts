/** Walking round long straight wires that cross the page: ∮ B·dl, added up exactly piece by piece. */
import { MU0 } from './constants';
import type { Vec } from './charges';

export interface Wire {
  x: number;
  y: number;
  /** Amperes towards the reader. */
  I: number;
}

export function wiresField(wires: readonly Wire[], x: number, y: number, core = 1e-3): Vec {
  let bx = 0;
  let by = 0;
  for (const w of wires) {
    const dx = x - w.x;
    const dy = y - w.y;
    const r2 = Math.max(core * core, dx * dx + dy * dy);
    const s = (MU0 * w.I) / (2 * Math.PI * r2);
    bx -= s * dy;
    by += s * dx;
  }
  return [bx, by];
}

/** Angle turned through, seen from (x, y), in going from a to b by the straight line. */
export function turned(a: Vec, b: Vec, x: number, y: number): number {
  const ax = a[0] - x;
  const ay = a[1] - y;
  const bx = b[0] - x;
  const by = b[1] - y;
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
}

/** ∫ B·dl along the path so far, at every point (T·m). Each wire gives μ₀I/2π times the angle turned about it. */
export function runningCirculation(path: readonly Vec[], wires: readonly Wire[]): number[] {
  const out = [0];
  for (let i = 1; i < path.length; i++) out.push(out[i - 1] + wires.reduce((s, w) => s + ((MU0 * w.I) / (2 * Math.PI)) * turned(path[i - 1], path[i], w.x, w.y), 0));
  return out;
}

/** How many times a closed path goes round the point, counter-clockwise. */
export function winding(path: readonly Vec[], x: number, y: number): number {
  let s = 0;
  for (let i = 0; i < path.length; i++) s += turned(path[i], path[(i + 1) % path.length], x, y);
  return Math.round(s / (2 * Math.PI));
}
