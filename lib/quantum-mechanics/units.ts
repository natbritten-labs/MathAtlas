/**
 * The units of the Quantum Mechanics module, in one place: energies in electronvolts, lengths in
 * nanometres, times in femtoseconds, masses in electron masses. Constants are the CODATA 2022
 * values (physics.nist.gov/cuu/Constants, retrieved 23 December 2026).
 */

/** Planck's constant divided by 2π, eV·fs. */
/** The longest wavelength drawn in its own colour, nm. Beyond it `wavelengthColour` dims red towards brown. */
export const RED_END = 660;

export const HBAR = 0.6582119569;
/** Planck's constant, eV·fs. */
export const PLANCK = 4.135667696;
/** Speed of light, nm/fs. */
export const LIGHT = 299.792458;
/** hc, eV·nm: the energy of a photon is this over its wavelength. */
export const HC = PLANCK * LIGHT;
/** Rest energy of the electron, eV. */
export const ELECTRON_REST = 510_998.95069;
/** ħ²/2mₑ, eV·nm². */
export const H2M = (HBAR * LIGHT) ** 2 / (2 * ELECTRON_REST);
/** ħ/mₑ, nm²/fs. */
export const HBAR_M = (2 * H2M) / HBAR;
/** Fine-structure constant. */
export const ALPHA = 7.2973525643e-3;
/** e²/4πε₀, eV·nm. */
export const COULOMB = ALPHA * HBAR * LIGHT;
/** Bohr radius, nm. */
export const BOHR = 0.0529177210544;
/** Hartree energy, eV. */
export const HARTREE = 27.211386245981;
/** Rydberg energy, eV: the binding energy of hydrogen if its nucleus were infinitely heavy. */
export const RYDBERG = HARTREE / 2;
/** Boltzmann's constant, eV/K. */
export const BOLTZMANN = 8.617333262e-5;
/** Bohr magneton, eV/T. */
export const BOHR_MAGNETON = 5.7883817982e-5;
/** Masses in electron masses. */
export const PROTON = 1836.152673426;
export const DALTON = 1 / 5.485799090441e-4;
export const NEUTRON_DALTON = 1.00866491606;
/** One electronvolt as a wavenumber, cm⁻¹. */
export const WAVENUMBERS = 1e7 / HC;

/** The energy of a photon of this vacuum wavelength (nm), in eV; and the other way round. */
export const photonEnergy = (nm: number) => HC / nm;
export const photonWavelength = (eV: number) => HC / eV;

/** Wave number k (1/nm) of a particle of mass m with kinetic energy E, not relativistic. */
export const waveNumber = (E: number, m = 1) => Math.sqrt(Math.max(0, E) * m / H2M);
export const kineticEnergy = (k: number, m = 1) => (H2M / m) * k * k;
/** Speed in nm/fs of a particle of mass m with wave number k. */
export const speedOf = (k: number, m = 1) => (HBAR_M * k) / m;

/** De Broglie wavelength (nm) at kinetic energy E (eV), with relativity: λ = hc/√(E² + 2Emc²). */
export const deBroglie = (E: number, m = 1) => HC / Math.sqrt(E * E + 2 * E * m * ELECTRON_REST);

/**
 * Refractive index of standard air at a vacuum wavelength in nm: E. R. Peck and K. Reeder, J. Opt.
 * Soc. Am. 62, 958 (1972), the formula the NIST Atomic Spectra Database uses for its air wavelengths.
 */
function airIndex(vacuumNm: number): number {
  const s2 = (1000 / vacuumNm) ** 2;
  return 1 + 1e-8 * (8060.51 + 2_480_990 / (132.274 - s2) + 17_455.7 / (39.32957 - s2));
}
export const airWavelength = (vacuumNm: number) => vacuumNm / airIndex(vacuumNm);
