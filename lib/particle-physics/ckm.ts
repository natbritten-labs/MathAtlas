/**
 * CKM Matrix Parameterization
 * Cabibbo-Kobayashi-Maskawa quark mixing matrix
 */

import { WOLFENSTEIN } from './constants';

/**
 * CKM matrix labels
 */
export const CKM_LABELS = [
  ['V_ud', 'V_us', 'V_ub'],
  ['V_cd', 'V_cs', 'V_cb'],
  ['V_td', 'V_ts', 'V_tb'],
];

export const CKM_QUARK_LABELS = {
  rows: ['u', 'c', 't'],
  cols: ['d', 's', 'b'],
};

/**
 * Wolfenstein parameterization of CKM matrix (to order lambda^3)
 */
export function wolfensteinCKM(
  lambda: number = WOLFENSTEIN.lambda,
  A: number = WOLFENSTEIN.A,
  rhoBar: number = WOLFENSTEIN.rhoBar,
  etaBar: number = WOLFENSTEIN.etaBar,
): number[][] {
  const l2 = lambda * lambda;
  const l3 = l2 * lambda;
  const rho = rhoBar;
  const eta = etaBar;

  return [
    [1 - l2 / 2, lambda, A * l3 * Math.sqrt(rho * rho + eta * eta)],
    [lambda, 1 - l2 / 2, A * l2],
    [A * l3 * Math.sqrt((1 - rho) * (1 - rho) + eta * eta), A * l2, 1],
  ];
}

/**
 * Neutrino oscillation probability
 * P(nu_a -> nu_b) = sin^2(2*theta) * sin^2(1.27 * deltaM^2 * L / E)
 * deltaM^2 in eV^2, L in km, E in GeV
 */
export function neutrinoOscillationProbability(
  theta: number,
  deltaM2: number,
  L: number,
  E: number,
): number {
  if (E <= 0) return 0;
  const sin2theta = Math.sin(2 * theta);
  const arg = 1.27 * deltaM2 * L / E;
  return sin2theta * sin2theta * Math.sin(arg) * Math.sin(arg);
}

/**
 * Known neutrino mixing parameters
 */
export const NEUTRINO_MIXING = {
  theta12: 0.5903,    // ~33.8° (solar angle)
  theta23: 0.8587,    // ~49.2° (atmospheric angle)
  theta13: 0.1496,    // ~8.6° (reactor angle)
  deltaM21sq: 7.53e-5,  // eV² (solar)
  deltaM32sq: 2.453e-3, // eV² (atmospheric)
};
