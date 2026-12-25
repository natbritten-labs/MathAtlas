/** CODATA 2022 recommended values, SI units. The speed of light and the elementary charge are exact by definition. */
export const C = 299_792_458;
export const E_CHARGE = 1.602176634e-19;
/** Electric constant ε₀, F/m. */
export const EPS0 = 8.8541878188e-12;
/** Magnetic constant μ₀, N/A². */
export const MU0 = 1.25663706127e-6;
export const M_ELECTRON = 9.1093837139e-31;
export const M_PROTON = 1.67262192595e-27;
/** Coulomb's constant 1/4πε₀, N·m²/C². */
export const K_E = 1 / (4 * Math.PI * EPS0);

/** Resistivity at 20 °C in Ω·m. Rounded handbook values (CRC Handbook of Chemistry and Physics). */
export const RESISTIVITY = { silver: 1.59e-8, copper: 1.68e-8, gold: 2.21e-8, aluminium: 2.65e-8, brass: 6.4e-8, iron: 9.7e-8, stainless: 7.2e-7 } as const;
