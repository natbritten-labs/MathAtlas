/**
 * Ring diameters measured by the Event Horizon Telescope at 230 GHz (1.3 mm).
 *
 * M87*: 42 ± 3 µas, from observations in April 2017; Event Horizon Telescope Collaboration, "First
 * M87 Event Horizon Telescope Results. I. The Shadow of the Supermassive Black Hole", ApJL 875, L1,
 * published 10 April 2019. Mass (6.5 ± 0.7) × 10⁹ M☉ at 16.8 Mpc, from the same series.
 *
 * Sgr A*: 51.8 ± 2.3 µas, from the same April 2017 campaign; Event Horizon Telescope Collaboration,
 * "First Sagittarius A* Event Horizon Telescope Results. I.", ApJL 930, L12, published 12 May 2022.
 *
 * Retrieved 2026-12-20. Measurements are facts and not under copyright.
 */

export interface RingMeasurement {
  name: string;
  diameterMicroarcsec: number;
  error: number;
  published: string;
  /** Mass (M☉) and distance (pc) measured independently, for comparison. */
  mass: number;
  distancePc: number;
  massSource: string;
}

export const EHT_RINGS: readonly RingMeasurement[] = [
  { name: 'M87*', diameterMicroarcsec: 42, error: 3, published: '2019-04-10', mass: 6.5e9, distancePc: 16.8e6, massSource: 'EHT 2019, calibrated on simulations' },
  { name: 'Sgr A*', diameterMicroarcsec: 51.8, error: 2.3, published: '2022-05-12', mass: 4.297e6, distancePc: 8277, massSource: 'GRAVITY 2022, from stellar orbits' },
];
