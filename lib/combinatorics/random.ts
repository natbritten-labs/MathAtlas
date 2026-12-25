/** A small seeded generator (mulberry32), so that random demos start the same way every time. */
export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const below = (n: number, rng: Rng): number => Math.floor(rng() * n);

/** A whole number from 0 to n − 1, every one equally likely up to a bias below one in 2⁶⁴. */
export function bigBelow(n: bigint, rng: Rng): bigint {
  let r = BigInt(0);
  let size = BigInt(1);
  while (size < n << BigInt(64)) {
    r = (r << BigInt(32)) | BigInt(Math.floor(rng() * 4294967296));
    size <<= BigInt(32);
  }
  return (r * n) / size;
}

/** The numbers 0 to n − 1 in a random order, all orders equally likely. */
export function shuffled(n: number, rng: Rng): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = below(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
