import { ECLIPSE_STARS } from './data/eclipse1919';

/** One plate unit in arcminutes, and the Sun's radius that day in plate units. */
export const PLATE_UNIT = 50;
export const SUN_RADIUS = 15.8 / PLATE_UNIT;

/** The Sun's place on the plate, recovered from the displacements the paper calculated for all thirteen stars. */
export function sunCentre(): [number, number] {
  let x = 0.4;
  let y = -0.17;
  const cost = (a: number, b: number) =>
    ECLIPSE_STARS.reduce((s, q) => {
      const dx = q.x - a;
      const dy = q.y - b;
      const k = (1.75 * SUN_RADIUS) / (dx * dx + dy * dy);
      return s + (k * dx - q.calc[0]) ** 2 + (k * dy - q.calc[1]) ** 2;
    }, 0);
  for (let h = 0.05; h > 1e-6; h /= 2) {
    for (let moved = true; moved; ) {
      moved = false;
      for (const [a, b] of [[h, 0], [-h, 0], [0, h], [0, -h]]) {
        if (cost(x + a, y + b) < cost(x, y)) {
          x += a;
          y += b;
          moved = true;
        }
      }
    }
  }
  return [x, y];
}
/** Displacement of a star at (x, y) if light at the Sun's edge is bent by `limb` arcseconds. */
export function displaced(x: number, y: number, limb: number, sun: readonly [number, number]): [number, number] {
  const dx = x - sun[0];
  const dy = y - sun[1];
  const k = (limb * SUN_RADIUS) / (dx * dx + dy * dy);
  return [k * dx, k * dy];
}

/** Root-mean-square miss (arcseconds) between the seven measured stars and a deflection `limb` at the edge. */
export function plateMiss(limb: number, sun: readonly [number, number], use: readonly number[]): number {
  let s = 0;
  let n = 0;
  for (const q of ECLIPSE_STARS) {
    if (!q.seen || !use.includes(q.no)) continue;
    const [a, b] = displaced(q.x, q.y, limb, sun);
    s += (a - q.seen[0]) ** 2 + (b - q.seen[1]) ** 2;
    n += 2;
  }
  return n ? Math.sqrt(s / n) : NaN;
}
/** The deflection at the edge that fits the chosen stars best. */
export function bestLimb(sun: readonly [number, number], use: readonly number[]): number {
  let top = 0;
  let bottom = 0;
  for (const q of ECLIPSE_STARS) {
    if (!q.seen || !use.includes(q.no)) continue;
    const [a, b] = displaced(q.x, q.y, 1, sun);
    top += a * q.seen[0] + b * q.seen[1];
    bottom += a * a + b * b;
  }
  return bottom ? top / bottom : NaN;
}
