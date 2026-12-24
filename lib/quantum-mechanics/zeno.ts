/**
 * Watching a jump. An atom driven steadily from level 1 to level 2 is there for certain after one
 * full pulse. Looking n times during the pulse leaves it in level 2 with probability
 * ½[1 − cosⁿ(π/n)], which falls to nothing as n grows.
 *
 * Measured values: W. M. Itano, D. J. Heinzen, J. J. Bollinger and D. J. Wineland, "Quantum Zeno
 * effect", Phys. Rev. A 41, 2295 (1990), Table I, for about 5,000 beryllium ions and a pulse of 256 ms.
 */
import type { Wave } from './line';

/** Chance of ending in level 2 after n looks spread evenly through a pulse of the given angle (π is a full transfer). */
export const zenoChance = (n: number, angle = Math.PI) => 0.5 * (1 - Math.cos(angle / n) ** n);

/** The same by following the chances through each look, with no closed form. */
export function zenoSteps(n: number, angle = Math.PI): number[] {
  const flip = Math.sin(angle / (2 * n)) ** 2;
  let p = 0;
  return Array.from({ length: n }, () => (p = p * (1 - flip) + (1 - p) * flip));
}

/** `predicted` is the authors' own calculation with their pulse shapes; both are ±0.02 or better. */
export const ZENO_1990: { n: number; predicted: number; observed: number }[] = [
  { n: 1, predicted: 0.995, observed: 0.995 },
  { n: 2, predicted: 0.497, observed: 0.5 },
  { n: 4, predicted: 0.351, observed: 0.335 },
  { n: 8, predicted: 0.201, observed: 0.194 },
  { n: 16, predicted: 0.095, observed: 0.103 },
  { n: 32, predicted: 0.034, observed: 0.013 },
  { n: 64, predicted: 0.006, observed: -0.006 },
];

/**
 * A position measurement that can tell places apart only to within `resolution` (nm, one standard
 * deviation) and has just read `reading`: ψ is multiplied by a Gaussian window centred there. The
 * caller renormalises.
 */
export function look(x: Float64Array, w: Wave, reading: number, resolution: number): void {
  for (let i = 0; i < x.length; i++) {
    const f = Math.exp(-((x[i] - reading) ** 2) / (4 * resolution * resolution));
    w.re[i] *= f;
    w.im[i] *= f;
  }
}
