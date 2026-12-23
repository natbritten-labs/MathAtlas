/**
 * The atom of classical physics: an electron circling a proton must radiate, by Larmor's formula,
 * and spirals in. Starting from Bohr's radius, dr/dt = −4c r₀²/3r² with r₀ the classical electron
 * radius, so r³ falls steadily and the end comes at t = a³/(4c r₀²).
 */
import { ALPHA, BOHR, COULOMB, H2M, HBAR, LIGHT } from './units';

/** Classical electron radius e²/4πε₀mc², nm. */
export const ELECTRON_RADIUS = ALPHA * ALPHA * BOHR;

/** Time (fs) for a circular orbit of radius r (nm) to shrink to nothing. */
export const collapseTime = (r: number) => r ** 3 / (4 * LIGHT * ELECTRON_RADIUS ** 2);

/** Radius (nm) after time t (fs), starting from r₀. */
export const collapsingRadius = (r0: number, t: number) => r0 * Math.cbrt(Math.max(0, 1 - t / collapseTime(r0)));

/** Turns per femtosecond on a circular orbit of radius r: f = √(e²/4πε₀ m r³)/2π. */
export const orbitFrequency = (r: number) => Math.sqrt((COULOMB * 2 * H2M) / HBAR ** 2 / r ** 3) / (2 * Math.PI);

/** Wavelength (nm) of the light it gives out, at the frequency of the orbit. */
export const orbitWavelength = (r: number) => LIGHT / orbitFrequency(r);

/** Speed on the orbit as a fraction of light's. */
export const orbitSpeed = (r: number) => (2 * Math.PI * r * orbitFrequency(r)) / LIGHT;

/** Number of turns made on the way from r₀ to r: ∫ f dt. */
export function turnsMade(r0: number, r: number): number {
  // f = K r^(−3/2) and dt = −r² dr/(collapse rate), so the integral is elementary.
  const K = orbitFrequency(1);
  const rate = 1 / (3 * collapseTime(1)); // −dr/dt · r²
  return (K / rate / 1.5) * (r0 ** 1.5 - r ** 1.5);
}

/** The same fall by stepping dr/dt numerically, as a check on the closed form. */
export function integrateCollapse(r0: number, rEnd: number, steps = 20_000): number {
  // Step in r, which is what stays well behaved: dt = 3 T(1) r² dr.
  const f = (r: number) => 3 * collapseTime(1) * r * r;
  const h = (r0 - rEnd) / steps;
  let t = 0;
  for (let i = 0; i < steps; i++) t += h * f(rEnd + (i + 0.5) * h);
  return t;
}

/**
 * Mean energy of one vibration of quantum size hf at temperature T, in units of kT:
 * u/(eᵘ − 1) with u = hf/kT. Classical physics says 1 for every vibration, however fast.
 */
export const meanEnergy = (u: number) => (u < 1e-9 ? 1 : u / Math.expm1(u));

/** Bohr's radii and energies come out of the lengths in units.ts; the ground-state energy at confinement radius r (eV). */
export const confinedEnergy = (r: number) => ({ kinetic: H2M / (r * r), potential: -COULOMB / r, total: H2M / (r * r) - COULOMB / r });
