import type { Universe } from '@/lib/relativity/cosmology';
import { expansion2 } from '@/lib/relativity/cosmology';
import { DESI_DR2 } from '@/lib/relativity/data/desi-dr2';
import { rulerMisfit } from './ruler';
import { PLANCK } from './recombination';

/**
 * Trying to move the Hubble constant while the oldest light looks the same. Ordinary matter
 * keeps the density that Planck measured, and the expansion rate is then set by one demand: the spots must keep
 * the angle at which they are seen. Distances in Mpc.
 */
export interface Change {
  /** Largest share of an extra energy that is there only around redshift 3,500. */
  early: number;
  /** Kinds of light particles on top of the three neutrinos. */
  extra: number;
  /** Dark matter compared with what Planck finds in the standard model. */
  dark: number;
  /** Pressure against density of dark energy; −1 is a constant. */
  w: number;
}
export const NO_CHANGE: Change = { early: 0, extra: 0, dark: 1, w: -1 };
const LIGHT = 1089.9; // redshift at which the light set out
const DRAG = 1059.9; // and at which the gas stopped ringing
const PEAK = 3500;
const PHOTONS = 2.4728e-5;
/** With 0.06 eV of neutrinos. */
const matterOf = (c: Change) => PLANCK.baryons + PLANCK.dark * c.dark + 0.00064;
/** Extra early energy: level at first, then thinning out faster than light once its time is over. */
const burst = (z: number) => 2 / (1 + ((1 + PEAK) / (1 + z)) ** 6);

/** H(z)² over (100 km/s/Mpc)², before the recent universe matters. */
function early2(z: number, c: Change) {
  const light = PHOTONS * (1 + 0.22711 * (PLANCK.neutrinos + c.extra));
  const plain = (q: number) => matterOf(c) * (1 + q) ** 3 + light * (1 + q) ** 4;
  return plain(z) + (c.early / (1 - c.early)) * plain(PEAK) * burst(z);
}
/** Distance sound has travelled by redshift z. */
function ruler(z: number, c: Change): number {
  let s = 0;
  const [x0, x1, n] = [Math.log(1 + z), Math.log(1e8), 1200];
  const h = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    const q = Math.exp(x0 + i * h);
    const sound = 1 / Math.sqrt(3 * (1 + (0.75 * PLANCK.baryons) / (PHOTONS * q)));
    s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * ((sound * q) / Math.sqrt(early2(q - 1, c)));
  }
  return (2997.92458 * s * h) / 3;
}
export function lateUniverse(h: number, c: Change): Universe {
  const radiation = (PHOTONS * (1 + 0.22711 * (PLANCK.neutrinos + c.extra))) / (h * h);
  const matter = matterOf(c) / (h * h);
  return { matter, radiation, dark: 1 - matter - radiation, w0: c.w, wa: 0, h0: 100 * h };
}
function distance(h: number, c: Change): number {
  const u = lateUniverse(h, c);
  const n = 400;
  const step = Math.log(1 + LIGHT) / n;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const q = Math.exp(i * step);
    s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (q / Math.sqrt(expansion2(u, 1 / q)));
  }
  return (2997.92458 / h) * ((s * step) / 3);
}
/** The angle of the ruler in the oldest light, set so that no change gives Planck's own answer. */
const ANGLE = ruler(LIGHT, NO_CHANGE) / distance(PLANCK.h, NO_CHANGE);
export interface Outcome {
  h0: number;
  /** Length of the sound ruler, and distance to the oldest light, both as they are today. */
  ruler: number;
  distance: number;
  universe: Universe;
  /** χ² of DESI's 13 distances. */
  galaxies: number;
}
export function outcome(c: Change): Outcome {
  const goal = ruler(LIGHT, c) / ANGLE;
  let [lo, hi] = [0.35, 1.5];
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (distance(m, c) > goal) lo = m;
    else hi = m;
  }
  const h = (lo + hi) / 2;
  const length = ruler(DRAG, c);
  const universe = lateUniverse(h, c);
  return { h0: 100 * h, ruler: length, distance: goal, universe, galaxies: rulerMisfit(universe, 2997.92458 / h / length).galaxies };
}
/** DESI's measurements along the line of sight as expansion speeds ȧ (km/s/Mpc), if the ruler has this length. */
export const speedsSeen = (length: number) =>
  DESI_DR2.filter((d) => d.kind === 'DH').map((d) => {
    const v = 299792.458 / (d.value * length) / (1 + d.z);
    return { z: d.z, v, error: (v * Math.sqrt(d.variance)) / d.value };
  });
export const speedAt = (u: Universe, z: number) => (u.h0 * Math.sqrt(expansion2(u, 1 / (1 + z)))) / (1 + z);

/** One neutron-star merger heard and seen: the Hubble constant it gives, and its error. */
export interface Siren {
  distance: number;
  value: number;
  error: number;
}
/** Range of the detectors in the made-up observations, Mpc, and a galaxy's own speed, km/s. */
const FARTHEST = 200;
const OWN = 250;
export function siren(h0: number, error: number, normal: () => number, uniform: () => number): Siren {
  // Evenly spread through space, so most are far out.
  const d = FARTHEST * Math.cbrt(0.01 + 0.99 * uniform());
  const relative = Math.hypot(error, OWN / (h0 * d));
  return { distance: d, value: h0 * Math.max(0.05, 1 + relative * normal()), error: relative * h0 };
}
/** Weighted mean of several values and its error. */
export function combine(values: readonly { value: number; error: number }[]): { value: number; error: number } {
  const w = values.reduce((s, v) => s + v.error ** -2, 0);
  return { value: values.reduce((s, v) => s + v.value * v.error ** -2, 0) / w, error: w ** -0.5 };
}
