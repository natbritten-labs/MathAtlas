/**
 * Values of the Hubble constant as their authors gave them, km/s/Mpc, until the first precise ones.
 * Sources are in `source`; the two of the 1970s stand for long series of papers by the same groups.
 * Few early papers state an error, so none is given for them. Read 2026-12-25.
 */
export interface OldValue {
  year: number;
  who: string;
  value: number;
  source: string;
}
export const OLD_VALUES: readonly OldValue[] = [
  { year: 1927, who: 'Lemaître', value: 625, source: 'Ann. Soc. Sci. Bruxelles A47, 49' },
  { year: 1929, who: 'Hubble', value: 500, source: 'PNAS 15, 168' },
  { year: 1931, who: 'Hubble and Humason', value: 558, source: 'ApJ 74, 43' },
  { year: 1956, who: 'Humason, Mayall, Sandage', value: 180, source: 'AJ 61, 97' },
  { year: 1958, who: 'Sandage', value: 75, source: 'ApJ 127, 513' },
  { year: 1975, who: 'Sandage and Tammann', value: 55, source: 'ApJ 196, 313 and later papers' },
  { year: 1979, who: 'de Vaucouleurs', value: 100, source: 'ApJ 233, 433 and others' },
];
/** Hubble Space Telescope Key Project, W. Freedman et al., ApJ 553, 47 (2001). */
export const KEY_PROJECT = { year: 2001, who: 'Hubble telescope', value: 72, error: 8 } as const;
