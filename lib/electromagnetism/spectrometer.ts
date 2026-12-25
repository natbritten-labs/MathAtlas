/**
 * A magnetic mass spectrometer: ions fall through a voltage, then bend through half a circle.
 * Isotope masses (u) and natural abundances (%): NIST, "Atomic Weights and Isotopic Compositions
 * with Relative Atomic Masses", rounded.
 */
import { E_CHARGE } from './constants';

export const U = 1.66053906892e-27;

export const ELEMENTS = {
  lithium: [{ m: 6.0151, p: 7.59 }, { m: 7.016, p: 92.41 }],
  neon: [{ m: 19.9924, p: 90.48 }, { m: 20.9938, p: 0.27 }, { m: 21.9914, p: 9.25 }],
  magnesium: [{ m: 23.985, p: 78.99 }, { m: 24.9858, p: 10 }, { m: 25.9826, p: 11.01 }],
  chlorine: [{ m: 34.9689, p: 75.76 }, { m: 36.9659, p: 24.24 }],
  krypton: [{ m: 77.9204, p: 0.355 }, { m: 79.9164, p: 2.286 }, { m: 81.9135, p: 11.593 }, { m: 82.9141, p: 11.5 }, { m: 83.9115, p: 56.987 }, { m: 85.9106, p: 17.279 }],
} as const;
export type Element = keyof typeof ELEMENTS;

/** Speed after falling through `volts`, m/s, for an ion of mass m (u) that has lost one electron. */
export const ionSpeed = (m: number, volts: number) => Math.sqrt((2 * E_CHARGE * volts) / (m * U));
/** Radius of its circle in a field B, m. */
export const ionRadius = (m: number, volts: number, B: number) => (m * U * ionSpeed(m, volts)) / (E_CHARGE * B);
/** The mass (u) whose ions land exactly `diameter` from where they entered. */
export const massAt = (diameter: number, volts: number, B: number) => (E_CHARGE * B * B * diameter * diameter) / (8 * volts * U);

/** Fraction of the beam that enters a slit of the given width at the given diameter, with a Gaussian spot of size `blur`. */
export function throughSlit(element: Element, volts: number, B: number, diameter: number, slit: number, blur: number): number {
  const erf = (x: number) => {
    const t = 1 / (1 + 0.3275911 * Math.abs(x));
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return x < 0 ? -y : y;
  };
  return ELEMENTS[element].reduce((s, { m, p }) => {
    const d = 2 * ionRadius(m, volts, B) - diameter;
    const w = blur * Math.SQRT2;
    return s + ((p / 100) * (erf((d + slit / 2) / w) - erf((d - slit / 2) / w))) / 2;
  }, 0);
}
