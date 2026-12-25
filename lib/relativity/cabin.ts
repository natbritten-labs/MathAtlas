import { C } from './constants';
import { fallShift, IRON_HALF_WIDTH, absorption } from './experiments';

/** Things let go in a closed box, in units of the box's width with g = 1 on its floor. */
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/**
 * Pull on a ball at (x, y) in the box (origin mid-floor). `radius` is the distance from the floor to the planet's
 * centre; Infinity stands for a rocket. If the box itself is falling, only what differs from the pull at its middle is left.
 */
export function boxPull(x: number, y: number, radius: number, falling: boolean, middle = 0.5): [number, number] {
  if (!Number.isFinite(radius)) return falling ? [0, 0] : [0, -1];
  const at = (a: number, b: number): [number, number] => {
    const r = Math.hypot(a, b + radius);
    const k = (radius * radius) / (r * r * r);
    return [-k * a, -k * (b + radius)];
  };
  const p = at(x, y);
  if (!falling) return p;
  const c = at(0, middle);
  return [p[0] - c[0], p[1] - c[1]];
}
/** Where a ball is after time t; it stays where it first touches the floor, a wall or the roof. */
export function flyBall(b: Ball, t: number, radius: number, falling: boolean, height = 1.2): { x: number; y: number; path: [number, number][] } {
  const n = Math.max(1, Math.ceil(t / 0.02));
  const dt = t / n;
  let { x, y, vx, vy } = b;
  const path: [number, number][] = [[x, y]];
  for (let i = 0; i < n; i++) {
    const [ax, ay] = boxPull(x, y, radius, falling);
    const hx = vx + (ax * dt) / 2;
    const hy = vy + (ay * dt) / 2;
    const nx = x + hx * dt;
    const ny = y + hy * dt;
    const [bx, by] = boxPull(nx, ny, radius, falling);
    vx = hx + (bx * dt) / 2;
    vy = hy + (by * dt) / 2;
    x = Math.max(-0.5, Math.min(0.5, nx));
    y = Math.max(0, Math.min(height, ny));
    path.push([x, y]);
    if (x !== nx || y !== ny) break;
  }
  return { x, y, path };
}

/**
 * Light fired across a cabin that is pushed upwards with acceleration a (c = 1), starting at height y0 and at an
 * angle above the level. Heights are measured from the floor by the cabin's own rulers. In its coordinates light runs on a circle.
 */
export function cabinLight(y0: number, angle: number, a: number, width: number, steps = 60): { x: number; y: number; eta: number }[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = (width * i) / steps;
    const s = x / Math.cos(angle);
    if (a < 1e-6) return { x, y: y0 + s * Math.sin(angle), eta: s };
    const start = 1 / a + y0;
    const X = start + s * Math.sin(angle);
    const rho2 = X * X - s * s;
    return { x, y: rho2 > 0 ? Math.sqrt(rho2) - 1 / a : -1 / a, eta: rho2 > 0 ? Math.atanh(s / X) / a : Infinity };
  });
}
/** How far light drops in crossing `width` metres where weight is g. */
export const lightDrop = (g: number, width: number) => (g * width * width) / (2 * C * C);

/** Shift of iron's absorption line per degree by which the source is colder than the absorber. */
export const SHIFT_PER_DEGREE = 2.2e-15;
/** The source is driven back and forth at the speed where the edge of the line is steepest. */
export const DRIVE = IRON_HALF_WIDTH / Math.sqrt(3);
/** Chances that a gamma ray gets through, with the source moving towards and away. */
export function passes(shift: number): [number, number] {
  return [1 - absorption(shift + DRIVE), 1 - absorption(shift - DRIVE)];
}
/** Shift worked out from the two counts, with its counting error. */
export function shiftFromCounts(plus: number, minus: number): { shift: number; error: number } {
  const total = plus + minus;
  if (!(total > 0)) return { shift: 0, error: Infinity };
  // Slope of the asymmetry against the shift, by symmetric difference.
  const h = IRON_HALF_WIDTH * 1e-3;
  const asym = (s: number) => {
    const [p, m] = passes(s);
    return (p - m) / (p + m);
  };
  const slope = (asym(h) - asym(-h)) / (2 * h);
  return { shift: (plus - minus) / total / slope, error: 1 / Math.sqrt(total) / Math.abs(slope) };
}
export const TOWER = 22.5;
export const towerShift = (height: number) => fallShift(height, 9.8);
