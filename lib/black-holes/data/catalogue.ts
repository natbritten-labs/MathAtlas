/**
 * Measured black-hole masses used as examples across the module, each with its source.
 * Retrieved and checked 2026-12-20. Masses in solar masses; uncertainties are the published
 * 1σ or 90% intervals as stated by the source, given here only roughly.
 */

export interface KnownBlackHole {
  id: string;
  name: string;
  mass: number;
  /** Distance in parsecs, where it matters. */
  distancePc?: number;
  note: string;
  source: string;
}

export const KNOWN_BLACK_HOLES: readonly KnownBlackHole[] = [
  {
    id: 'gaia-bh1',
    name: 'Gaia BH1',
    mass: 9.62,
    distancePc: 478,
    note: 'A dormant black hole orbited by a Sun-like star every 186 days, about 1,560 light years away.',
    source: 'K. El-Badry et al., MNRAS 518, 1057 (2023): 9.62 ± 0.18 M☉',
  },
  {
    id: 'gaia-bh2',
    name: 'Gaia BH2',
    mass: 8.9,
    distancePc: 1165,
    note: 'A red giant orbits it every 1,277 days, about 3,800 light years away.',
    source: 'K. El-Badry et al., MNRAS 521, 4323 (2023): 8.9 ± 0.3 M☉',
  },
  {
    id: 'gaia-bh3',
    name: 'Gaia BH3',
    mass: 32.7,
    distancePc: 590,
    note: 'The most massive stellar black hole known in the Milky Way, found in 2024 from the wobble of its companion star.',
    source: 'Gaia Collaboration (P. Panuzzo et al.), A&A 686, L2 (2024): 32.70 ± 0.82 M☉',
  },
  {
    id: 'cyg-x1',
    name: 'Cygnus X-1',
    mass: 21.2,
    distancePc: 2220,
    note: 'The first black hole widely accepted as one (1970s): an X-ray source feeding on a blue supergiant.',
    source: 'J. C. A. Miller-Jones et al., Science 371, 1046 (2021): 21.2 ± 2.2 M☉ at 2.22 kpc',
  },
  {
    id: 'gw150914',
    name: 'GW150914 remnant',
    mass: 62,
    note: 'Formed when black holes of 36 and 29 solar masses merged, 1.3 billion years ago; the first gravitational waves detected.',
    source: 'B. P. Abbott et al., Phys. Rev. Lett. 116, 061102 (2016)',
  },
  {
    id: 'gw231123',
    name: 'GW231123 remnant',
    mass: 225,
    note: 'The most massive merger detected by gravitational waves as of its announcement in July 2025, from parents of about 137 and 103 solar masses.',
    source: 'LIGO–Virgo–KAGRA, arXiv:2507.08219 (2025)',
  },
  {
    id: 'sgr-a',
    name: 'Sagittarius A*',
    mass: 4.297e6,
    distancePc: 8277,
    note: 'The black hole at the centre of the Milky Way, weighed by the stars that orbit it.',
    source: 'GRAVITY Collaboration, A&A 657, L12 (2022): 4.297 × 10⁶ M☉ at 8.277 kpc',
  },
  {
    id: 'm87',
    name: 'M87*',
    mass: 6.5e9,
    distancePc: 16.8e6,
    note: 'The giant black hole in the galaxy M87, the first ever imaged (2019).',
    source: 'Event Horizon Telescope Collaboration, ApJL 875, L6 (2019): (6.5 ± 0.7) × 10⁹ M☉ at 16.8 Mpc',
  },
];

export function knownBlackHole(id: string): KnownBlackHole {
  const b = KNOWN_BLACK_HOLES.find((x) => x.id === id);
  if (!b) throw new Error(`Unknown black hole ${id}`);
  return b;
}

/**
 * The growing catalogue of gravitational-wave detections (candidates with probability of
 * astrophysical origin at least 0.5), by catalogue release:
 *   GWTC-1 (O1 and O2, 2015–2017): 11 events, arXiv:1811.12907;
 *   GWTC-2 (adds O3a, 2019): 50 in total, arXiv:2010.14527;
 *   GWTC-3 (adds O3b, to March 2020): 90 in total, arXiv:2111.03606;
 *   GWTC-4.0 (adds O4a, to 31 January 2024): 218 in total, arXiv:2508.18082 (2025);
 *   GWTC-5.0 (adds O4b, April 2024 to January 2025, and 11 more O4a events): 390 in total,
 *   arXiv:2605.27225, released 26 May 2026 (https://ligo.org/detections/o4b-catalog/, checked
 *   2026-12-20). Later O4 candidates have been issued as public alerts but are not yet catalogued.
 */
export const GW_CATALOGUES: readonly { name: string; end: string; total: number }[] = [
  { name: 'GWTC-1', end: 'Aug 2017', total: 11 },
  { name: 'GWTC-2', end: 'Oct 2019', total: 50 },
  { name: 'GWTC-3', end: 'Mar 2020', total: 90 },
  { name: 'GWTC-4.0', end: 'Jan 2024', total: 218 },
  { name: 'GWTC-5.0', end: 'Jan 2025', total: 390 },
];
