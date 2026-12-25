import type { Galaxy } from './data/sparc';

/** Dark matter halos and what they do to a galaxy's rotation. Radii in kpc, speeds in km/s, masses in suns. */
/** Newton's constant, kpc (km/s)² per solar mass. */
export const G = 4.30091e-6;
export interface Halo {
  kind: 'none' | 'cusp' | 'core' | 'mond';
  /** Speed at the halo's own peak (cusp) or far out (core), and the radius that sets its size. */
  speed: number;
  radius: number;
}
/** Squared speed that the halo alone would give. The cusp is Navarro, Frenk and White's profile; the core is flat in the middle. */
export function haloSpeed2(h: Halo, r: number): number {
  if (h.kind === 'cusp') {
    const f = (x: number) => (Math.log(1 + x) - x / (1 + x)) / x;
    // The rotation speed of this profile peaks at 2.1626 scale radii.
    const x = Math.max(1e-6, r / h.radius);
    return (h.speed ** 2 * f(x)) / f(2.16258);
  }
  if (h.kind === 'core') {
    const x = Math.max(1e-6, r / h.radius);
    return h.speed ** 2 * (1 - Math.atan(x) / x);
  }
  return 0;
}
/** Halo mass inside radius r. */
export const haloMass = (h: Halo, r: number) => (haloSpeed2(h, r) * r) / G;
/** Squared speed from gas and stars, `ratio` solar masses for each solar luminosity of the disc, 1.4 times that for the bulge. */
export function visible2(row: readonly number[], ratio: number): number {
  const [, , , gas, disc, bulge] = row;
  return Math.sign(gas) * gas * gas + ratio * (Math.sign(disc) * disc * disc + 1.4 * bulge * bulge);
}
/** Milgrom's acceleration, 1.2 × 10⁻¹⁰ m/s², in (km/s)² per kpc. */
export const A0 = 3702;
/** Total speed. With 'mond' the pull itself changes when it is weak (the fit of McGaugh, Lelli and Schombert, 2016). */
export function speed(row: readonly number[], ratio: number, h: Halo): number {
  const seen = visible2(row, ratio);
  if (h.kind === 'mond') {
    const g = Math.max(0, seen) / row[0];
    if (g <= 0) return 0;
    return Math.sqrt((g / (1 - Math.exp(-Math.sqrt(g / A0)))) * row[0]);
  }
  return Math.sqrt(Math.max(0, seen + haloSpeed2(h, row[0])));
}
/** Mean squared misfit, in errors, with a floor of 3 km/s for swirls in the gas. */
export function misfitOf(g: Galaxy, ratio: number, h: Halo): number {
  let s = 0;
  for (const row of g.curve) s += (row[1] - speed(row, ratio, h)) ** 2 / (row[2] ** 2 + 9);
  return s / g.curve.length;
}
/** Best halo of a kind for a given weight of the stars, by a search that narrows down. */
export function bestHalo(g: Galaxy, ratio: number, kind: 'cusp' | 'core'): Halo {
  let c = [Math.log(120), Math.log(10)];
  let best = Infinity;
  let w = [1.6, 2.6];
  for (let round = 0; round < 9; round++) {
    const mid = [...c];
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) {
        const p = [mid[0] + (w[0] * i) / 5, mid[1] + (w[1] * j) / 5];
        if (p[0] > Math.log(600) || p[1] > Math.log(300) || p[1] < Math.log(0.3)) continue;
        const m = misfitOf(g, ratio, { kind, speed: Math.exp(p[0]), radius: Math.exp(p[1]) });
        if (m < best) {
          best = m;
          c = p;
        }
      }
    w = w.map((v) => v * 0.42);
  }
  return { kind, speed: Math.exp(c[0]), radius: Math.exp(c[1]) };
}
/** Mass of the visible matter: gas (with helium) and stars, in suns. */
export const visibleMass = (g: Galaxy, ratio: number) => 1e9 * (1.33 * g.hydrogen + ratio * g.light);
