/** How much of the plane one color can cover. */
import { spindlePoints } from './constructions';

/** Croft's tortoises: a disc of diameter 1 cut by a hexagon of height x, repeated on a triangular lattice of spacing 1 + x. */
export function tortoiseArea(x: number): number {
  const a = x / 2;
  // Below this height the hexagon lies inside the disc.
  if (a <= Math.sqrt(3) / 4) return (Math.sqrt(3) / 2) * x * x;
  if (a >= 0.5) return Math.PI / 4;
  return Math.PI / 4 - 6 * (0.25 * Math.acos(2 * a) - a * Math.sqrt(0.25 - a * a));
}
export const tortoiseDensity = (x: number): number => tortoiseArea(x) / ((Math.sqrt(3) / 2) * (1 + x) ** 2);

export const inTortoise = (dx: number, dy: number, x: number): boolean => {
  if (dx * dx + dy * dy >= 0.25) return false;
  for (let i = 0; i < 3; i++) if (Math.abs(dx * Math.cos((i * Math.PI) / 3) + dy * Math.sin((i * Math.PI) / 3)) >= x / 2) return false;
  return true;
};

/** Is the point in the one-color set? Lattice steps point along the directions the hexagon's faces look. */
export function inCroft(px: number, py: number, x: number): boolean {
  const s = 1 + x;
  const j0 = Math.round(py / ((Math.sqrt(3) / 2) * s));
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const i = Math.round(px / s - j / 2);
    if (inTortoise(px - (i + j / 2) * s, py - (j * Math.sqrt(3) * s) / 2, x)) return true;
  }
  return false;
}

/** The height that covers most. */
export function bestTortoise(): number {
  let lo = 0.87;
  let hi = 1;
  for (let i = 0; i < 80; i++) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (tortoiseDensity(a) < tortoiseDensity(b)) lo = a;
    else hi = b;
  }
  return (lo + hi) / 2;
}

const SPINDLE: readonly (readonly [number, number])[] = spindlePoints().map((p) => [p.x.value, p.y.value] as const);
/** The spindle's corners after a turn by `angle` and a move by (dx, dy). */
export const placeSpindle = (dx: number, dy: number, angle: number): [number, number][] => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return SPINDLE.map(([x, y]) => [dx + c * x - s * y, dy + s * x + c * y]);
};
