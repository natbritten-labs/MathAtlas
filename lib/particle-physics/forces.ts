/**
 * Force & Coupling Utilities
 * Running coupling constants and potential functions
 */

import { ForceInfo } from './types';
import { ALPHA_EM, ALPHA_S_MZ, MASSES, PARTICLE_COLORS } from './constants';

/**
 * The four fundamental forces
 */
export const FOUR_FORCES: ForceInfo[] = [
  {
    name: 'Strong Nuclear Force',
    carrier: 'Gluon',
    carrierSymbol: 'g',
    relativeStrength: 1,
    range: 1e-15,
    affectedParticles: ['quark'],
    color: PARTICLE_COLORS.strong,
    description: 'Binds quarks into hadrons. Carried by 8 gluons. Exhibits confinement and asymptotic freedom.',
  },
  {
    name: 'Electromagnetic Force',
    carrier: 'Photon',
    carrierSymbol: '\u03B3',
    relativeStrength: 1 / 137,
    range: Infinity,
    affectedParticles: ['quark', 'lepton'],
    color: PARTICLE_COLORS.electromagnetic,
    description: 'Acts on all charged particles. Infinite range. Responsible for chemistry, light, and electronics.',
  },
  {
    name: 'Weak Nuclear Force',
    carrier: 'W^{\u00B1}, Z\u2070',
    carrierSymbol: 'W/Z',
    relativeStrength: 1e-6,
    range: 1e-18,
    affectedParticles: ['quark', 'lepton'],
    color: PARTICLE_COLORS.weak,
    description: 'Responsible for radioactive beta decay and flavor changing. Mediated by massive W and Z bosons.',
  },
  {
    name: 'Gravity',
    carrier: 'Graviton (?)',
    carrierSymbol: 'G',
    relativeStrength: 6e-39,
    range: Infinity,
    affectedParticles: ['quark', 'lepton', 'gauge_boson', 'scalar_boson'],
    color: PARTICLE_COLORS.gravity,
    description: 'Weakest force but infinite range. Not part of Standard Model. Hypothetical carrier: graviton.',
  },
];

/**
 * Running electromagnetic coupling constant alpha(Q)
 * One-loop approximation: alpha(Q) = alpha(0) / (1 - (alpha(0)/(3*pi)) * ln(Q^2/m_e^2))
 */
export function alphaEM(Q: number): number {
  if (Q <= 0) return ALPHA_EM;
  const me = MASSES.electron;
  const logTerm = Math.log(Q * Q / (me * me));
  const denom = 1 - (ALPHA_EM / (3 * Math.PI)) * logTerm;
  if (denom <= 0) return 1; // Landau pole
  return ALPHA_EM / denom;
}

/**
 * Running strong coupling constant alpha_s(Q)
 * One-loop: alpha_s(Q) = alpha_s(M_Z) / (1 + (alpha_s(M_Z) * b0 / (4*pi)) * ln(Q^2/M_Z^2))
 * where b0 = (33 - 2*N_f) / 3 for N_f active flavors
 */
export function alphaS(Q: number, nf: number = 6): number {
  if (Q <= 0.2) return 1; // Confinement regime
  const MZ = MASSES.zBoson;
  const b0 = (33 - 2 * nf) / 3;
  const logTerm = Math.log(Q * Q / (MZ * MZ));
  const denom = 1 + (ALPHA_S_MZ * b0 / (4 * Math.PI)) * logTerm;
  if (denom <= 0) return 1;
  return ALPHA_S_MZ / denom;
}

/**
 * Weak coupling (SU(2)) running — approximate
 */
export function alphaWeak(Q: number): number {
  const alphaW0 = ALPHA_EM / 0.23122; // alpha_W = alpha_EM / sin^2(theta_W) at M_Z
  if (Q <= 0) return alphaW0;
  const MZ = MASSES.zBoson;
  const b0 = 19 / 6; // SU(2) beta function coefficient
  const logTerm = Math.log(Q * Q / (MZ * MZ));
  const denom = 1 + (alphaW0 * b0 / (4 * Math.PI)) * logTerm;
  if (denom <= 0) return 1;
  return alphaW0 / denom;
}

/**
 * Coulomb potential: V(r) = -alpha / r
 */
export function coulombPotential(r: number, alpha: number = ALPHA_EM): number {
  if (r <= 0) return -Infinity;
  return -alpha / r;
}

/**
 * Yukawa potential: V(r) = -(alpha * e^(-m*r)) / r
 * Models short-range forces (weak, nuclear)
 */
export function yukawaPotential(r: number, mass: number, alpha: number = 1): number {
  if (r <= 0) return -Infinity;
  return -(alpha * Math.exp(-mass * r)) / r;
}

/**
 * Generate running coupling data points for plotting
 */
export function generateCouplingData(
  minQ: number,
  maxQ: number,
  points: number = 200,
): { energy: number; em: number; strong: number; weak: number }[] {
  const data = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const Q = minQ * Math.pow(maxQ / minQ, t);
    data.push({
      energy: Q,
      em: alphaEM(Q),
      strong: alphaS(Q),
      weak: alphaWeak(Q),
    });
  }
  return data;
}
