/**
 * Core types for the General Relativity & Spacetime module
 */

/** A point in 2+1 or 3+1 spacetime */
export interface SpacetimeEvent {
  t: number;
  x: number;
  y: number;
  z?: number;
}

/** A point on an orbit trail */
export interface OrbitPoint {
  x: number;
  y: number;
  r: number;
  phi: number;
  properTime: number;
}

/** Effective potential data point */
export interface PotentialPoint {
  r: number;
  V_newton: number;
  V_gr: number;
}

/** Gravitational wave strain data */
export interface WaveformPoint {
  t: number;
  hPlus: number;
  hCross: number;
  frequency: number;
}

/** Cosmological model parameters */
export interface CosmologyParams {
  omegaMatter: number;
  omegaRadiation: number;
  omegaLambda: number;
  omegaCurvature: number;
  H0: number; // Hubble constant in km/s/Mpc
}

/** Scale factor data point */
export interface ScaleFactorPoint {
  t: number; // time in Gyr
  a: number; // scale factor (normalized to 1 at present)
}

/** Lorentz boost result */
export interface LorentzBoostResult {
  tPrime: number;
  xPrime: number;
  gamma: number;
}

