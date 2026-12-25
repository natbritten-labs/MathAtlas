/** Physical constants (SI). c, h-independent; G and the masses are the IAU/CODATA nominal products GM where those are better known. */
export const C = 299_792_458;
export const G = 6.6743e-11;
/** GM of the Sun and of the Earth, m³/s² (IAU 2015 nominal values). */
export const GM_SUN = 1.3271244e20;
export const GM_EARTH = 3.986004e14;
export const R_SUN = 6.957e8;
export const R_EARTH = 6.371e6;
export const AU = 1.495978707e11;
export const YEAR = 365.25 * 86400;
export const LIGHT_YEAR = C * YEAR;
/** GM_sun/c³: the Sun's mass as a time, seconds. */
export const SUN_SECONDS = GM_SUN / C ** 3;
export const ARCSEC = Math.PI / (180 * 3600);
