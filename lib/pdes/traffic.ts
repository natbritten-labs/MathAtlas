/**
 * Traffic as a conservation law (Lighthill and Whitham 1955, Richards 1956): ρ_t + (ρ(1 − ρ))_x = 0. Density ρ runs from 0, an empty road, to 1, bumper to
 * bumper; cars drive at speed 1 − ρ. One unit of length is a kilometre and one of speed is 100 km/h in the demos.
 */
export const flow = (r: number): number => r * (1 - r);
export const drive = (r: number): number => 1 - r;
/** The speed of a signal, which is not the speed of a car. */
export const signal = (r: number): number => 1 - 2 * r;
/** Rankine and Hugoniot: a jump must move at the speed at which cars are neither lost nor made. */
export const shockSpeed = (l: number, r: number): number => (l === r ? signal(l) : (flow(l) - flow(r)) / (l - r));
/** Godunov's flux between two cells: the flow at the border in the exact answer to that jump. */
export function border(l: number, r: number): number {
  if (l <= r) return Math.min(flow(l), flow(r));
  return l > 0.5 && r < 0.5 ? 0.25 : Math.max(flow(l), flow(r));
}
export interface Road {
  density: Float64Array;
  /** Cells are joined in a ring, or cars leave at the end and enter at `inflow`. */
  ring: boolean;
  inflow: number;
  /** Cells whose far border is closed by a red light. */
  red: Set<number>;
  passed: number;
}
export const newRoad = (density: ArrayLike<number>, ring = true, inflow = 0): Road => ({ density: Float64Array.from(density), ring, inflow, red: new Set(), passed: 0 });
/** One step; `ratio` = dt/h must be at most 1. */
export function stepRoad(r: Road, ratio: number): void {
  const d = r.density;
  const n = d.length;
  const f = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const left = i > 0 ? d[i - 1] : r.ring ? d[n - 1] : r.inflow;
    const right = i < n ? d[i] : r.ring ? d[0] : 0;
    f[i] = r.red.has(i - 1) || (i === 0 && r.ring && r.red.has(n - 1)) ? 0 : border(left, right);
  }
  if (r.ring) f[n] = f[0];
  for (let i = 0; i < n; i++) d[i] += ratio * (f[i] - f[i + 1]);
  r.passed += ratio * f[n];
}
/**
 * The exact density at (x, t) on a ring, without steps in time: with N(y) the number of cars up to y, the count at (x, t) is the greatest of N(y) − t·(1 − (x − y)/t)²/4
 * over all y (Lax 1957, Oleinik 1957), and the density is (1 − (x − y)/t)/2 at the best y.
 */
export function exactRoad(start: ArrayLike<number>, x: number, t: number): number {
  const n = start.length;
  const at = (i: number) => start[((i % n) + n) % n];
  if (t <= 0) return at(Math.floor(x * n));
  const lo = Math.floor((x - t) * n) - 1;
  const hi = Math.ceil((x + t) * n) + 1;
  let count = 0;
  let best = -Infinity;
  let where = x;
  for (let i = lo; i <= hi; i++) {
    const cost = (y: number, c: number) => {
      const v = (x - y) / t;
      if (Math.abs(v) > 1) return;
      const s = c - (t * (1 - v) ** 2) / 4;
      if (s > best) [best, where] = [s, y];
    };
    const [a, r] = [i / n, at(i)];
    cost(a, count);
    // Within a cell the best place, if there is one, is where the signal of that density reaches x.
    const y = x - t * signal(r);
    if (y > a && y < a + 1 / n) cost(y, count + r * (y - a));
    count += r / n;
  }
  return (1 - (x - where) / t) / 2;
}
/** When neighbouring signals first meet, from the steepest rise of the density: the moment the first jam edge forms. */
export function firstShock(start: ArrayLike<number>): number {
  const n = start.length;
  let steep = 0;
  for (let i = 0; i < n; i++) steep = Math.max(steep, (start[(i + 1) % n] - start[i]) * n);
  return steep > 1e-9 ? 1 / (2 * steep) : Infinity;
}
/** A staircase from l down to r in `steps` equal jumps, each moving at its own lawful speed. All are weak solutions; only the limit of ever more steps is what drivers do. */
export function staircase(l: number, r: number, steps: number, x: number, t: number): number {
  if (t <= 0) return x < 0 ? l : r;
  const level = (k: number) => l + ((r - l) * k) / steps;
  for (let k = 0; k < steps; k++) if (x < t * shockSpeed(level(k), level(k + 1))) return level(k);
  return r;
}
/** The fan: density falls evenly between the first signal and the last. */
export const fan = (l: number, r: number, x: number, t: number): number => (t <= 0 ? (x < 0 ? l : r) : Math.max(Math.min(l, r), Math.min(Math.max(l, r), (1 - x / t) / 2)));
/** How fast a jump destroys "entropy" ρ² (minus the change that the flow of it explains). A real jam gives a positive number; a forbidden jump a negative one. */
export function entropyLoss(l: number, r: number): number {
  const q = (p: number) => p * p - (4 * p ** 3) / 3;
  return q(l) - q(r) - shockSpeed(l, r) * (l * l - r * r);
}
