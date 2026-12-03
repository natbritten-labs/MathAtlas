/**
 * What a granular spacetime could do that anyone could see.
 *
 * The honest situation: loop quantum gravity does not currently make a clean,
 * unambiguous prediction for a laboratory experiment. What it does is populate a
 * short list of places where Planck-scale structure could leave a mark, and the
 * data have already closed several of them. These helpers compute the standard
 * observables so a page can show the constraints rather than assert them.
 */

/** Hubble time 1/H0 in seconds, for H0 = 67.7 km/s/Mpc. */
export const HUBBLE_TIME_SECONDS = 4.55e17;

const OMEGA_MATTER = 0.315;
const OMEGA_LAMBDA = 0.685;

/** Dimensionless expansion rate E(z) of a flat LambdaCDM universe. */
function expansionRate(z: number, omegaM = OMEGA_MATTER, omegaL = OMEGA_LAMBDA): number {
  return Math.sqrt(omegaM * (1 + z) ** 3 + omegaL);
}

/**
 * The Jacob-Piran distance integral that controls an energy-dependent photon
 * arrival delay of order n in the energy:
 *
 *     kappa_n(z) = int_0^z (1 + z')^n dz' / E(z').
 *
 * The (1+z')^n factor is the point: the delay accumulates where the photon was
 * blueshifted, so it grows faster than the plain light-travel distance.
 */
export function dispersionDistanceIntegral(z: number, n = 1, steps = 2000): number {
  let total = 0;
  const dz = z / steps;
  for (let i = 0; i < steps; i++) {
    const a = i * dz;
    const b = (i + 1) * dz;
    const m = (a + b) / 2;
    const f = (x: number) => (1 + x) ** n / expansionRate(x);
    total += (dz / 6) * (f(a) + 4 * f(m) + f(b));
  }
  return total;
}

/**
 * Arrival-time delay, in seconds, of a photon of energy E relative to a
 * zero-energy photon, if the vacuum dispersion relation picks up a correction at
 * the scale E_QG:
 *
 *     v(E) = c [1 - (n+1)/2 * (E / E_QG)^n],   Delta t = (n+1)/2 * (E/E_QG)^n * kappa_n / H0.
 *
 * Positive means the high-energy photon arrives late.
 */
export function dispersionDelaySeconds(
  energyGeV: number,
  z: number,
  eQGGeV: number,
  n = 1
): number {
  const factor = ((n + 1) / 2) * (energyGeV / eQGGeV) ** n;
  return factor * dispersionDistanceIntegral(z, n) * HUBBLE_TIME_SECONDS;
}

/**
 * The lower bound on E_QG implied by seeing a photon of energy E from redshift z
 * arrive within `toleranceSeconds` of the rest of the burst.
 */
export function energyScaleBound(
  energyGeV: number,
  z: number,
  toleranceSeconds: number,
  n = 1
): number {
  const kappa = dispersionDistanceIntegral(z, n) * HUBBLE_TIME_SECONDS;
  return energyGeV * (((n + 1) / 2) * (kappa / toleranceSeconds)) ** (1 / n);
}

export interface GammaRayBurst {
  name: string;
  z: number;
  /** Energy of the highest-energy photon attributed to the burst, in GeV. */
  photonEnergyGeV: number;
  /** How closely that photon tracked the low-energy emission, in seconds. */
  toleranceSeconds: number;
  note: string;
}

/**
 * The bursts that do the constraining. Fermi's observation of a 31 GeV photon
 * from GRB 090510 arriving within a fraction of a second of the trigger is the
 * one that pushed the linear-order scale past the Planck energy.
 */
export const GAMMA_RAY_BURSTS: GammaRayBurst[] = [
  {
    name: 'GRB 090510',
    z: 0.903,
    photonEnergyGeV: 31,
    toleranceSeconds: 0.86,
    note: 'Short burst seen by Fermi; the benchmark linear-order constraint.',
  },
  {
    name: 'GRB 080916C',
    z: 4.35,
    photonEnergyGeV: 13.2,
    toleranceSeconds: 16.5,
    note: 'Very distant long burst, so a long lever arm but a looser arrival window.',
  },
  {
    name: 'GRB 090926A',
    z: 2.11,
    photonEnergyGeV: 19.6,
    toleranceSeconds: 21,
    note: 'Bright long burst with high-energy emission well after the trigger.',
  },
  {
    name: 'GRB 190114C',
    z: 0.4245,
    photonEnergyGeV: 1000,
    toleranceSeconds: 60,
    note: 'First burst detected at TeV energies, by MAGIC.',
  },
];
