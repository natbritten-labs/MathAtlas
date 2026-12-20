import { AGE_OF_UNIVERSE_YEARS, C, G, HBAR, K_B, SIGMA_SB, YEAR } from './units';

/**
 * Hawking radiation and black-hole thermodynamics in SI units, for a non-spinning, uncharged hole.
 *
 *   T = ħc³ / (8πGMk_B)                     (S. W. Hawking, Nature 248, 30, 1974)
 *   S = k_B c³ A / (4Għ),  A = 16πG²M²/c⁴    (J. D. Bekenstein, 1972–73; the 1/4 fixed by Hawking)
 *
 * The power and lifetime here treat the horizon as a perfect blackbody radiating only photons,
 * P = σT⁴A, which gives t = 5120πG²M³/(ħc⁴). Real holes also emit neutrinos, gravitons and,
 * when hot enough, heavier particles, and the curved space around them filters the spectrum
 * (the "greybody" factors), so the true lifetime is shorter by a factor of a few to tens; see
 * D. N. Page, Phys. Rev. D 13, 198 (1976).
 */

export function hawkingTemperature(massKg: number): number {
  return (HBAR * C ** 3) / (8 * Math.PI * G * massKg * K_B);
}

/** Horizon area 16πG²M²/c⁴, m². */
export function horizonAreaSI(massKg: number): number {
  return (16 * Math.PI * G * G * massKg * massKg) / C ** 4;
}

/** Bekenstein–Hawking entropy in units of k_B: A/(4 ℓ_P²). */
export function entropyInKB(massKg: number): number {
  return (C ** 3 * horizonAreaSI(massKg)) / (4 * G * HBAR);
}

/** Planck length √(ħG/c³), m. */
export const PLANCK_LENGTH = Math.sqrt((HBAR * G) / C ** 3);
/** Planck mass √(ħc/G), kg. */
export const PLANCK_MASS = Math.sqrt((HBAR * C) / G);

/** Photon-only blackbody power σT⁴A, W. */
export function hawkingPower(massKg: number): number {
  return SIGMA_SB * hawkingTemperature(massKg) ** 4 * horizonAreaSI(massKg);
}

/** Photon-only evaporation time 5120πG²M³/(ħc⁴), s. */
export function evaporationTime(massKg: number): number {
  return (5120 * Math.PI * G * G * massKg ** 3) / (HBAR * C ** 4);
}

/** The mass that evaporates in time t (s), photon-only: the inverse of evaporationTime. */
export function massEvaporatingIn(seconds: number): number {
  return Math.cbrt((seconds * HBAR * C ** 4) / (5120 * Math.PI * G * G));
}

/** Mass that would evaporate, photon-only, in the age of the universe. */
export const MASS_EVAPORATING_NOW = massEvaporatingIn(AGE_OF_UNIVERSE_YEARS * YEAR);

/** Today's cosmic microwave background temperature, K (Fixsen 2009). */
export const CMB_TEMPERATURE = 2.7255;

/** The mass whose Hawking temperature equals the CMB's: heavier holes absorb more than they emit. */
export const MASS_AT_CMB_TEMPERATURE = (HBAR * C ** 3) / (8 * Math.PI * G * CMB_TEMPERATURE * K_B);

/** Peak wavelength of the Hawking spectrum treated as a blackbody (Wien's law), m. */
export function peakWavelength(massKg: number): number {
  return 2.897771955e-3 / hawkingTemperature(massKg);
}

/**
 * Integrate the photon-only mass loss dM/dt = −P(M)/c² from M₀ with RK4 in log time, returning
 * (t, M) samples until M falls below a thousandth of M₀. Used to check the closed form.
 */
export function evaporationHistory(m0: number, samples = 400): { t: number; m: number }[] {
  const k = (SIGMA_SB * (HBAR * C ** 3 / (8 * Math.PI * G * K_B)) ** 4 * 16 * Math.PI * G * G) / C ** 4 / (C * C);
  // dM/dt = −k / M²  ⇒ exact M(t) = (M₀³ − 3kt)^(1/3); integrate numerically in steps of M³.
  const out: { t: number; m: number }[] = [{ t: 0, m: m0 }];
  const total = evaporationTime(m0);
  let m = m0;
  let t = 0;
  for (let i = 1; i <= samples; i++) {
    const target = total * (1 - (1 - i / samples) ** 3);
    const steps = 20;
    const h = (target - t) / steps;
    for (let j = 0; j < steps; j++) {
      const dm = (mm: number) => (mm > 0 ? -k / (mm * mm) : 0);
      const k1 = dm(m);
      const k2 = dm(m + (h / 2) * k1);
      const k3 = dm(m + (h / 2) * k2);
      const k4 = dm(m + h * k3);
      m = Math.max(0, m + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
      t += h;
    }
    out.push({ t, m });
    if (m < m0 * 1e-3) break;
  }
  return out;
}
