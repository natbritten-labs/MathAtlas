/** A molecule tumbling end over end: levels BJ(J + 1), and the radio lines between them. */
import { BOLTZMANN, DALTON, H2M, PLANCK, WAVENUMBERS } from './units';

/** Rotation constant in GHz for a bond length in nm and a reduced mass in daltons: B = ħ²/2μr². */
export const rotationConstant = (r: number, mu: number) => (H2M / (mu * DALTON * r * r) / PLANCK) * 1e6;

/**
 * Stretching as it spins faster: A. Kratzer's relation D = 4B³/ω², from the stiffness of the bond
 * (ω in cm⁻¹). GHz.
 */
export const stretching = (B: number, omega: number) => (4 * B ** 3) / ((omega / WAVENUMBERS / PLANCK) * 1e6) ** 2;

/** Frequency of the line J → J − 1, GHz. */
export const rotationLine = (J: number, B: number, D = 0) => 2 * B * J - 4 * D * J ** 3;

/** Share of the molecules in each level 0 … count−1 at a temperature. */
export function tumbling(B: number, kelvin: number, count: number): number[] {
  const e = (B * 1e-6 * PLANCK) / (BOLTZMANN * kelvin);
  const all = Array.from({ length: 400 }, (_, J) => (2 * J + 1) * Math.exp(-e * J * (J + 1)));
  const sum = all.reduce((a, b) => a + b, 0);
  return all.slice(0, count).map((v) => v / sum);
}
