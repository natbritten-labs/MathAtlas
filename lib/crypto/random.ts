/**
 * Seeded randomness for the demos.
 *
 * Real cryptography needs unpredictable randomness (`crypto.getRandomValues`); the demos need the
 * opposite as well: the same "random" key on the server and the client, so a page hydrates without a
 * mismatch, and the same example every time a test runs. A seeded generator gives both. It is
 * statistically good (mulberry32) but not cryptographically secure, and the demos say so where it
 * matters. Use `freshSeed()` in an effect when the reader asks for a new random key.
 */

export type Rng = () => number;

/** mulberry32: a 32-bit seeded generator returning floats in [0, 1). */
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

/** A random 32-bit seed from the browser's secure generator (call only in effects or handlers). */
export function freshSeed(): number {
  const g = globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } };
  if (g.crypto?.getRandomValues) return g.crypto.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 4294967296);
}

/** A whole number in [0, n). */
export function randomInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

/** `n` random bytes. */
export function randomBytes(rng: Rng, n: number): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.floor(rng() * 256);
  return out;
}

/** A random BigInt with exactly `bits` bits (top bit set), bits ≥ 1. */
export function randomBits(rng: Rng, bits: number): bigint {
  let r = BigInt(0);
  for (let i = 0; i < bits; i++) r = (r << BigInt(1)) | BigInt(rng() < 0.5 ? 0 : 1);
  return r | (BigInt(1) << BigInt(bits - 1));
}

/** A uniformly random BigInt in [0, n), n ≥ 1 (rejection sampling). */
export function randomBelow(rng: Rng, n: bigint): bigint {
  if (n <= BigInt(1)) return BigInt(0);
  const bits = (n - BigInt(1)).toString(2).length;
  for (;;) {
    let r = BigInt(0);
    for (let i = 0; i < bits; i++) r = (r << BigInt(1)) | BigInt(rng() < 0.5 ? 0 : 1);
    if (r < n) return r;
  }
}

/** Fisher–Yates shuffle of a copy. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
