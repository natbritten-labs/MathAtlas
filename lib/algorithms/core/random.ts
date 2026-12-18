/**
 * Seeded randomness for the Algorithms demos. Every random array, graph and set of points is drawn
 * from a seed, so the server and the browser render the same thing and a reader can return to an
 * instance by its seed.
 */

export type Rng = () => number;

/** mulberry32: a small 32-bit generator returning floats in [0, 1). Not for cryptography. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [lo, hi], both inclusive. */
export function randomInt(rng: Rng, lo: number, hi: number): number {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/** Fisher–Yates shuffle of a copy. */
export function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The input shapes the sorting demos offer. */
export type InputShape = 'random' | 'sorted' | 'reversed' | 'nearly-sorted' | 'few-unique' | 'organ-pipe';

export const INPUT_SHAPES: readonly { value: InputShape; label: string }[] = [
  { value: 'random', label: 'Random' },
  { value: 'sorted', label: 'Sorted' },
  { value: 'reversed', label: 'Reversed' },
  { value: 'nearly-sorted', label: 'Nearly sorted' },
  { value: 'few-unique', label: 'Few distinct' },
  { value: 'organ-pipe', label: 'Up then down' },
];

/**
 * An array of n values in 1..n with the given shape. "Nearly sorted" swaps about n/20 random
 * neighbours (at least one); "few distinct" draws from four values.
 */
export function makeArray(n: number, shape: InputShape, seed: number): number[] {
  const size = Math.max(0, Math.floor(n));
  const rng = seededRng(seed);
  const ascending = Array.from({ length: size }, (_, i) => i + 1);
  switch (shape) {
    case 'sorted':
      return ascending;
    case 'reversed':
      return ascending.reverse();
    case 'random':
      return shuffled(ascending, rng);
    case 'nearly-sorted': {
      const a = ascending;
      const swaps = Math.max(1, Math.round(size / 20));
      for (let s = 0; s < swaps && size > 1; s++) {
        const i = randomInt(rng, 0, size - 2);
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
      }
      return a;
    }
    case 'few-unique': {
      const levels = [0.25, 0.5, 0.75, 1].map((f) => Math.max(1, Math.round(f * size)));
      return Array.from({ length: size }, () => levels[randomInt(rng, 0, 3)]);
    }
    case 'organ-pipe': {
      const half = Math.ceil(size / 2);
      return Array.from({ length: size }, (_, i) => (i < half ? 2 * i + 1 : 2 * (size - i)));
    }
  }
}

/** Number of pairs i < j with a[i] > a[j], by merge counting in O(n log n). */
export function countInversions(values: readonly number[]): number {
  const a = values.slice();
  const tmp = new Array<number>(a.length);
  let count = 0;
  for (let width = 1; width < a.length; width *= 2) {
    for (let lo = 0; lo < a.length; lo += 2 * width) {
      const mid = Math.min(lo + width, a.length);
      const hi = Math.min(lo + 2 * width, a.length);
      let i = lo;
      let j = mid;
      let k = lo;
      while (i < mid && j < hi) {
        if (a[j] < a[i]) {
          count += mid - i;
          tmp[k++] = a[j++];
        } else tmp[k++] = a[i++];
      }
      while (i < mid) tmp[k++] = a[i++];
      while (j < hi) tmp[k++] = a[j++];
      for (let t = lo; t < hi; t++) a[t] = tmp[t];
    }
  }
  return count;
}
