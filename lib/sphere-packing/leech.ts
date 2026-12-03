/**
 * The Leech lattice Λ24 and its 196,560 minimal vectors.
 *
 * The densest packing in 24 dimensions, proven optimal in 2016. Every one of
 * its minimal vectors touches the sphere at the origin, so the kissing number
 * in dimension 24 is exactly 196,560 — a number Odlyzko and Sloane proved
 * cannot be beaten back in 1979, long before the packing itself was settled.
 *
 * The construction is built directly on the Golay code, which is the point:
 * the best error-correcting code known and the best sphere packing known in
 * this dimension are the same object wearing different clothes.
 *
 * Coordinates are integers scaled by 1/√8, so every minimal vector has squared
 * length 4 and the minimum distance between lattice points is 2.
 */

import { golayCodewords, golayOctads, popcount } from './golay';

export const LEECH_DIMENSION = 24;

/** Total number of minimal vectors — the kissing number in dimension 24. */
export const LEECH_KISSING_NUMBER = 196560;

/** The three shapes of minimal vector, and how many there are of each. */
export const LEECH_SHAPES = [
  {
    name: '(±4², 0²²)',
    count: 1104,
    description: 'Two coordinates ±4, the rest zero',
  },
  {
    name: '(±2⁸, 0¹⁶)',
    count: 97152,
    description: 'Eight coordinates ±2 on a Golay octad, evenly many minus signs',
  },
  {
    name: '(∓3, ±1²³)',
    count: 98304,
    description: 'One coordinate ±3 and the rest ±1, signs given by a Golay codeword',
  },
] as const;

/** The scale factor that normalises the integer coordinates. */
export const LEECH_SCALE = 1 / Math.sqrt(8);

/**
 * Generate all 196,560 minimal vectors as integer coordinates, packed into a
 * single flat Int8Array of length 196560 × 24.
 *
 * Int8 is enough — every coordinate is in {0, ±1, ±2, ±3, ±4} — and keeps the
 * whole set to 4.7 MB, small enough to hand straight to a GPU buffer.
 *
 * Multiply by LEECH_SCALE to get the unit-normalised vectors.
 */
export function leechMinimalVectors(): Int8Array {
  const out = new Int8Array(LEECH_KISSING_NUMBER * LEECH_DIMENSION);
  let index = 0;

  const write = (v: Int8Array | number[]) => {
    out.set(v, index * LEECH_DIMENSION);
    index++;
  };

  const buffer = new Int8Array(LEECH_DIMENSION);

  // Shape 1: (±4², 0²²). Two positions, four sign combinations. 276 × 4 = 1104.
  for (let i = 0; i < 24; i++) {
    for (let j = i + 1; j < 24; j++) {
      for (const si of [4, -4]) {
        for (const sj of [4, -4]) {
          buffer.fill(0);
          buffer[i] = si;
          buffer[j] = sj;
          write(buffer);
        }
      }
    }
  }

  // Shape 2: (±2⁸, 0¹⁶) supported on an octad, with an even number of minus
  // signs. 759 octads × 2⁷ = 97,152.
  const octads = golayOctads();
  for (const octad of octads) {
    const positions: number[] = [];
    for (let i = 0; i < 24; i++) {
      if (octad & (1 << i)) positions.push(i);
    }
    for (let signMask = 0; signMask < 256; signMask++) {
      if (popcount(signMask) % 2 !== 0) continue;
      buffer.fill(0);
      for (let k = 0; k < 8; k++) {
        buffer[positions[k]] = signMask & (1 << k) ? -2 : 2;
      }
      write(buffer);
    }
  }

  // Shape 3: (∓3, ±1²³). The set of negative coordinates is a Golay codeword;
  // one chosen position is scaled to ±3 with its sign flipped, which is what
  // makes the coordinate sum land in the right class mod 8.
  // 4096 codewords × 24 positions = 98,304.
  const codewords = golayCodewords();
  for (const c of codewords) {
    for (let j = 0; j < 24; j++) {
      for (let i = 0; i < 24; i++) {
        buffer[i] = c & (1 << i) ? -1 : 1;
      }
      buffer[j] = -3 * buffer[j];
      write(buffer);
    }
  }

  return out;
}

/**
 * Squared length of vector `index`, in the integer coordinates.
 * Every minimal vector returns 32, which is 4 after the 1/√8 scaling.
 */
export function leechNorm2At(vectors: Int8Array, index: number): number {
  let sum = 0;
  const base = index * LEECH_DIMENSION;
  for (let i = 0; i < LEECH_DIMENSION; i++) {
    const x = vectors[base + i];
    sum += x * x;
  }
  return sum;
}
