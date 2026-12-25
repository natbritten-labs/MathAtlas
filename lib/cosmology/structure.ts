import type { Universe } from '@/lib/relativity/cosmology';
import { growth } from './universe';

/**
 * How lumpy the matter is on each scale: the transfer function of D. J. Eisenstein and W. Hu,
 * ApJ 496, 605 (1998), without its baryon wiggles (their equations 26 to 31), and the power it gives
 * to the first ripples that Planck measured. k in h/Mpc. Good while at most a third of the matter is
 * ordinary.
 */
export interface Mix {
  matter: number;
  /** Share of the critical density in ordinary matter. */
  baryons: number;
  h: number;
  /** Distance, in Mpc/h, below which fast dark matter particles smoothed out the ripples. 0 for cold dark matter. */
  streaming: number;
}
export function transfer(k: number, m: Mix): number {
  const om = m.matter * m.h * m.h;
  const ob = Math.min(m.baryons, m.matter) * m.h * m.h;
  const fb = ob / om;
  const theta = 2.7255 / 2.7;
  const s = (44.5 * Math.log(9.83 / om)) / Math.sqrt(1 + 10 * ob ** 0.75);
  const alpha = 1 - 0.328 * Math.log(431 * om) * fb + 0.38 * Math.log(22.3 * om) * fb * fb;
  const gamma = m.matter * m.h * (alpha + (1 - alpha) / (1 + (0.43 * k * m.h * s) ** 4));
  const q = (k * theta * theta) / gamma;
  const L = Math.log(2 * Math.E + 1.8 * q);
  const C = 14.2 + 731 / (1 + 62.5 * q);
  const cold = L / (L + C * q * q);
  return m.streaming > 0 ? cold * (1 + (0.35 * k * m.streaming) ** 2.24) ** -4.46 : cold;
}
/** Variance of the density per unit of ln k, as gentle ripples would be today. */
export function ripple(k: number, m: Mix, grown: number, tilt = 0.9649, strength = 2.1e-9): number {
  const amp = ((2 / 5) * (k * 2997.92458) ** 2 * transfer(k, m) * grown) / m.matter;
  return strength * ((k * m.h) / 0.05) ** (tilt - 1) * amp * amp;
}
/** Growth from the matter era to today, with D = a early on. */
export const grownToday = (u: Universe) => growth(u, [1])[0].d;
/** Typical density contrast in balls of 8 Mpc/h, or of another radius, by the linear theory. */
export function sigma8(variance: (k: number) => number, radius = 8): number {
  let s = 0;
  const h = 0.03;
  for (let x = Math.log(1e-4); x < Math.log(20); x += h) {
    const k = Math.exp(x);
    const y = radius * k;
    const w = (3 * (Math.sin(y) - y * Math.cos(y))) / y ** 3;
    s += variance(k) * w * w * h;
  }
  return Math.sqrt(s);
}
