/**
 * The colour of a quantum dot from its size. L. E. Brus's estimate (J. Chem. Phys. 80, 4403, 1984): an
 * electron and a hole, each with its effective mass in the crystal, shut in a ball of radius R with
 * hard walls, attracting one another across the crystal:
 *     E = E_gap + ħ²π²/2μR² − 1.786 e²/4πε₀εR.
 */
import { COULOMB, H2M } from './units';

export interface Crystal {
  name: string;
  /** Gap of the bulk crystal at room temperature, eV. */
  gap: number;
  /** Effective masses, in electron masses. */
  electron: number;
  hole: number;
  /** Relative permittivity. */
  epsilon: number;
}

/** Cadmium selenide, the crystal of the first well-controlled dots. */
export const CDSE: Crystal = { name: 'CdSe', gap: 1.74, electron: 0.13, hole: 0.45, epsilon: 10 };

export function brusEnergy(diameter: number, c: Crystal = CDSE): { total: number; confinement: number; attraction: number } {
  const R = diameter / 2;
  const confinement = H2M * (1 / c.electron + 1 / c.hole) * (Math.PI / R) ** 2;
  const attraction = (-1.786 * COULOMB) / (c.epsilon * R);
  return { total: c.gap + confinement + attraction, confinement, attraction };
}

/**
 * Diameter (nm) of a CdSe dot from the wavelength (nm) of its first absorption peak: the fit to
 * electron-microscope sizes by W. W. Yu, L. Qu, W. Guo and X. Peng, Chem. Mater. 15, 2854 (2003),
 * for dots of about 1.5 to 8 nm.
 */
export const measuredDiameter = (nm: number) => 1.6122e-9 * nm ** 4 - 2.6575e-6 * nm ** 3 + 1.6242e-3 * nm ** 2 - 0.4277 * nm + 41.57;

/** The same fit read the other way: absorption wavelength (nm) for a diameter within its range. */
export function measuredWavelength(diameter: number): number {
  let lo = 420;
  let hi = 670;
  for (let i = 0; i < 60; i++) {
    const mid = 0.5 * (lo + hi);
    if (measuredDiameter(mid) < diameter) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}
export const DOT_RANGE: [number, number] = [measuredDiameter(420), measuredDiameter(670)];
