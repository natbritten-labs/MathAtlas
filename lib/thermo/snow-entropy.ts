/**
 * Why a snow crystal may put itself in order: what the water and the air gain
 * and lose, in entropy, for each molecule that joins.
 */

import { N_A, R_GAS, ZERO_C } from './constants';

/**
 * Pressure of water vapour in balance with ice, Pa, and the latent heat of going
 * straight from vapour to ice, J/mol. Fits to measurements by D. M. Murphy and
 * T. Koop (Q. J. R. Meteorol. Soc. 131, 2005), good from 110 K to the melting point.
 */
export function icePressure(T: number): number {
  return Math.exp(9.550426 - 5723.265 / T + 3.53068 * Math.log(T) - 0.00728332 * T);
}
export function depositionHeat(T: number): number {
  return 46782.5 + 35.8925 * T - 0.07414 * T * T + 541.5 * Math.exp(-((T / 123.75) ** 2));
}

/**
 * The entropy account of one molecule joining the ice, in units of k. The air takes in the heat, at its
 * own temperature. The water loses exactly as much when it is in balance with the ice, and less when the
 * vapour is denser than that, because the molecules had less room to begin with.
 */
export function joining(celsius: number, excess: number): { heat: number; water: number; air: number; total: number } {
  const T = celsius + ZERO_C;
  const heat = depositionHeat(T) / N_A;
  const air = depositionHeat(T) / (R_GAS * T);
  const total = Math.log(1 + excess);
  return { heat, water: total - air, air, total };
}
