/**
 * A small seeded generator (mulberry32), so every simulated channel can be replayed exactly.
 * Statistical quality is ample for error-rate estimates; it is not for cryptography.
 */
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

/** A standard normal sample (Box–Muller; the second value is discarded to keep the stream simple). */
export function gaussian(rng: Rng): number {
  const u = 1 - rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

export function randomBits(n: number, rng: Rng): number[] {
  return Array.from({ length: n }, () => (rng() < 0.5 ? 1 : 0));
}

/** `count` different integers from 0 to n − 1, in random order. */
export function sample(n: number, count: number, rng: Rng): number[] {
  const all = Array.from({ length: n }, (_, i) => i);
  const k = Math.min(n, Math.max(0, count));
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rng() * (n - i));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, k);
}

export function shuffle(n: number, rng: Rng): number[] {
  return sample(n, n, rng);
}
