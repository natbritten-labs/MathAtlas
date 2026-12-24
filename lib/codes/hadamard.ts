/**
 * The (32, 6, 16) code of the Mariner spacecraft: 64 words made of the 32 rows of a Hadamard matrix and
 * their negatives. Row a, column j is the parity of a AND j. Message bit 5 chooses the sign.
 */
import { parity } from './linear';

export const encodePixel = (v: number): number[] => Array.from({ length: 32 }, (_, j) => parity(v & 31 & j) ^ ((v >> 5) & 1));

/** One stage of the fast Hadamard transform: butterflies between entries `half` apart. */
export function butterfly(v: readonly number[], half: number): number[] {
  return v.map((x, i) => (i & half ? v[i - half] - x : x + v[i + half]));
}

/** All the stages from the received voltages to the 32 correlations. */
export function hadamardStages(v: readonly number[]): number[][] {
  const out = [[...v]];
  for (let half = 1; half < v.length; half *= 2) out.push(butterfly(out[out.length - 1], half));
  return out;
}

/** Best match among all 64 words: the largest correlation in size gives the row, its sign the sixth bit. */
export function decodePixel(voltages: readonly number[]): { value: number; correlations: number[] } {
  const stages = hadamardStages(voltages);
  const correlations = stages[stages.length - 1];
  let best = 0;
  correlations.forEach((c, i) => Math.abs(c) > Math.abs(correlations[best]) && (best = i));
  return { value: best + (correlations[best] < 0 ? 32 : 0), correlations };
}
