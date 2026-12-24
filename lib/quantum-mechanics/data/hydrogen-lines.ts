/**
 * Observed wavelengths of atomic hydrogen.
 *
 * Source: A. Kramida, Yu. Ralchenko, J. Reader and the NIST ASD Team, NIST Atomic Spectra Database
 * (version 5), physics.nist.gov/asd, DOI 10.18434/T4W30F, retrieved 23 December 2026. Each value is
 * the database's figure for the whole n → n′ group of close lines.
 * NIST Standard Reference Database 78. NIST claims copyright in its Standard Reference Data compilations; the few measured
 * values quoted here are facts, given with their citation.
 */
export interface HydrogenLine {
  name: string;
  upper: number;
  lower: number;
  /** Wavelength, nm: in vacuum below 200 nm, in air above, as NIST lists them. */
  nm: number;
  medium: 'air' | 'vacuum';
}

export const HYDROGEN_LINES: HydrogenLine[] = [
  { name: 'Lyman α', upper: 2, lower: 1, nm: 121.56701, medium: 'vacuum' },
  { name: 'Lyman β', upper: 3, lower: 1, nm: 102.5728, medium: 'vacuum' },
  { name: 'Balmer α', upper: 3, lower: 2, nm: 656.279, medium: 'air' },
  { name: 'Balmer β', upper: 4, lower: 2, nm: 486.135, medium: 'air' },
  { name: 'Balmer γ', upper: 5, lower: 2, nm: 434.0472, medium: 'air' },
  { name: 'Balmer δ', upper: 6, lower: 2, nm: 410.1734, medium: 'air' },
  { name: 'Balmer ε', upper: 7, lower: 2, nm: 397.0075, medium: 'air' },
  { name: 'Paschen α', upper: 4, lower: 3, nm: 1875.13, medium: 'air' },
  { name: 'Paschen β', upper: 5, lower: 3, nm: 1281.8072, medium: 'air' },
  { name: 'Paschen γ', upper: 6, lower: 3, nm: 1093.817, medium: 'air' },
];
