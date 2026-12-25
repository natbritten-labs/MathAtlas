/** A point charge near a grounded or isolated conductor, by the method of images (SI). */
import { K_E } from './constants';
import type { Charge } from './charges';

/** Charge q a height d above a grounded plane: density on the plane at distance s from the foot, C/m². */
export const planeDensity = (q: number, d: number, s: number) => (-q * d) / (2 * Math.PI * (d * d + s * s) ** 1.5);
/** Pull towards the plane, N. */
export const planeForce = (q: number, d: number) => (K_E * q * q) / (4 * d * d);

/** Images inside a ball of radius R centred at the origin, for a charge outside at (x, y). */
export function ballImages(q: number, x: number, y: number, R: number, grounded: boolean): Charge[] {
  const d = Math.hypot(x, y);
  const s = (R * R) / (d * d);
  const image = { x: x * s, y: y * s, q: (-q * R) / d };
  return grounded ? [image] : [image, { x: 0, y: 0, q: (q * R) / d }];
}

/** Density on the ball at angle θ from the direction of the charge, C/m². */
export function ballDensity(q: number, d: number, R: number, theta: number, grounded: boolean): number {
  const s2 = R * R + d * d - 2 * R * d * Math.cos(theta);
  const induced = (-q * (d * d - R * R)) / (4 * Math.PI * R * s2 ** 1.5);
  return grounded ? induced : induced + q / (4 * Math.PI * R * d);
}

/** Attraction between the charge and the ball, N (positive pulls them together). */
export function ballForce(q: number, d: number, R: number, grounded: boolean): number {
  const a = (R * R) / d;
  const qi = (q * R) / d;
  const pull = (K_E * q * qi) / (d - a) ** 2;
  return grounded ? pull : pull - (K_E * q * qi) / (d * d);
}
