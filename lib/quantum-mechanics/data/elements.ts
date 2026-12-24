/**
 * Measured first ionisation energies of neutral atoms, hydrogen to krypton.
 *
 * Source: NIST Atomic Spectra Database, Ionization Energies Data (physics.nist.gov/asd, DOI
 * 10.18434/T4W30F), NIST Standard Reference Database 78,
 * retrieved 23 December 2026. NIST claims copyright in its Standard Reference Data compilations; the few measured
 * values quoted here are facts, given with their citation.
 */
export interface Element {
  symbol: string;
  name: string;
  /** Energy to remove one electron, eV. */
  ionisation: number;
}

/** Index 0 is hydrogen, Z = 1. */
export const ELEMENTS: Element[] = [
  { symbol: 'H', name: 'Hydrogen', ionisation: 13.598 },
  { symbol: 'He', name: 'Helium', ionisation: 24.587 },
  { symbol: 'Li', name: 'Lithium', ionisation: 5.3917 },
  { symbol: 'Be', name: 'Beryllium', ionisation: 9.3227 },
  { symbol: 'B', name: 'Boron', ionisation: 8.298 },
  { symbol: 'C', name: 'Carbon', ionisation: 11.26 },
  { symbol: 'N', name: 'Nitrogen', ionisation: 14.534 },
  { symbol: 'O', name: 'Oxygen', ionisation: 13.618 },
  { symbol: 'F', name: 'Fluorine', ionisation: 17.423 },
  { symbol: 'Ne', name: 'Neon', ionisation: 21.565 },
  { symbol: 'Na', name: 'Sodium', ionisation: 5.1391 },
  { symbol: 'Mg', name: 'Magnesium', ionisation: 7.6462 },
  { symbol: 'Al', name: 'Aluminum', ionisation: 5.9858 },
  { symbol: 'Si', name: 'Silicon', ionisation: 8.1517 },
  { symbol: 'P', name: 'Phosphorus', ionisation: 10.487 },
  { symbol: 'S', name: 'Sulfur', ionisation: 10.36 },
  { symbol: 'Cl', name: 'Chlorine', ionisation: 12.968 },
  { symbol: 'Ar', name: 'Argon', ionisation: 15.76 },
  { symbol: 'K', name: 'Potassium', ionisation: 4.3407 },
  { symbol: 'Ca', name: 'Calcium', ionisation: 6.1132 },
  { symbol: 'Sc', name: 'Scandium', ionisation: 6.5615 },
  { symbol: 'Ti', name: 'Titanium', ionisation: 6.8281 },
  { symbol: 'V', name: 'Vanadium', ionisation: 6.7462 },
  { symbol: 'Cr', name: 'Chromium', ionisation: 6.7665 },
  { symbol: 'Mn', name: 'Manganese', ionisation: 7.434 },
  { symbol: 'Fe', name: 'Iron', ionisation: 7.9025 },
  { symbol: 'Co', name: 'Cobalt', ionisation: 7.881 },
  { symbol: 'Ni', name: 'Nickel', ionisation: 7.6399 },
  { symbol: 'Cu', name: 'Copper', ionisation: 7.7264 },
  { symbol: 'Zn', name: 'Zinc', ionisation: 9.3942 },
  { symbol: 'Ga', name: 'Gallium', ionisation: 5.9993 },
  { symbol: 'Ge', name: 'Germanium', ionisation: 7.8994 },
  { symbol: 'As', name: 'Arsenic', ionisation: 9.7886 },
  { symbol: 'Se', name: 'Selenium', ionisation: 9.7524 },
  { symbol: 'Br', name: 'Bromine', ionisation: 11.814 },
  { symbol: 'Kr', name: 'Krypton', ionisation: 14 },
];
