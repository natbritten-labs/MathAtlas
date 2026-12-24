/**
 * The (32, 6, 16) code of the Mariner spacecraft: 64 words made of the 32 rows of a Hadamard matrix and
 * their negatives. Row a, column j is the parity of a AND j. Message bit 5 chooses the sign.
 */
import { fromDb, hard, noisyVoltages, qFunction } from './channel';
import { parity } from './linear';
import { gaussian, type Rng } from './random';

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

export type Reception = 'plain' | 'hard' | 'soft';

/**
 * Send six-bit pixels through Gaussian noise. `plain` sends the six bits as they are; the others send the
 * 32-bit codeword and decode with the fast transform, from bits already rounded to 0 or 1 (`hard`) or from
 * the voltages themselves (`soft`). Bit 5 is the most significant bit of the grey level in both cases.
 */
export function receivePicture(pixels: readonly number[], sigma: number, how: Reception, rng: Rng): number[] {
  if (how === 'plain') return pixels.map((v) => noisyVoltages([0, 1, 2, 3, 4, 5].map((i) => (v >> i) & 1), sigma, rng).reduce((s, x, i) => s | (hard(x) << i), 0));
  const words = Array.from({ length: 64 }, (_, v) => encodePixel(v));
  const a = new Float64Array(32);
  return pixels.map((v) => {
    const word = words[v];
    for (let j = 0; j < 32; j++) {
      const x = 1 - 2 * word[j] + sigma * gaussian(rng);
      a[j] = how === 'hard' ? (x < 0 ? -1 : 1) : x;
    }
    for (let half = 1; half < 32; half *= 2) for (let i = 0; i < 32; i++) if (!(i & half)) {
      const x = a[i];
      const y = a[i + half];
      a[i] = x + y;
      a[i + half] = x - y;
    }
    let best = 0;
    for (let i = 1; i < 32; i++) if (Math.abs(a[i]) > Math.abs(a[best])) best = i;
    return best + (a[best] < 0 ? 32 : 0);
  });
}

/**
 * Exact chance that the best-match decoder picks the wrong one of 64 words on the Gaussian channel, by
 * integrating over the voltage of the right correlation: every other one must be smaller in size.
 */
export function pixelErrorRate(ebN0Db: number): number {
  const snr = Math.sqrt(2 * 6 * fromDb(ebN0Db));
  let wrong = 0;
  const step = 0.01;
  for (let z = -9; z < 9; z += step) {
    const x = snr + z;
    const others = x <= 0 ? 0 : (1 - 2 * qFunction(x)) ** 31;
    wrong += (1 - others) * Math.exp((-z * z) / 2);
  }
  return (wrong * step) / Math.sqrt(2 * Math.PI);
}
