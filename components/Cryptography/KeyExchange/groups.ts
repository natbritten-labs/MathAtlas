import { primitiveRoot, safePrime, smoothPrime } from '@/lib/crypto/discrete-log';
import { seededRng } from '@/lib/crypto/random';

/**
 * The fixed, seeded groups the attack demos use, cached so server and client build the same ones.
 * Each comes with g a primitive root, so g has order n = p − 1 and the exponents run over [0, p − 1).
 */

export interface AttackGroup {
  bits: number;
  p: bigint;
  /** n = p − 1, the order of g. */
  n: bigint;
  g: bigint;
  /** The factorisation of p − 1. */
  factors: [bigint, number][];
  kind: 'safe' | 'smooth';
}

const cache = new Map<string, AttackGroup>();

/** A safe prime p = 2q + 1 of the given size with a primitive root. */
export function safeGroup(bits: number): AttackGroup {
  const key = `safe-${bits}`;
  let group = cache.get(key);
  if (!group) {
    const { p, q } = safePrime(seededRng(7000 + bits), bits);
    const factors: [bigint, number][] = [
      [BigInt(2), 1],
      [q, 1],
    ];
    group = { bits, p, n: p - BigInt(1), g: primitiveRoot(p, factors) ?? BigInt(2), factors, kind: 'safe' };
    cache.set(key, group);
  }
  return group;
}

/** A prime of the given size with p − 1 a product of primes below 250, with a primitive root. */
export function smoothGroup(bits: number): AttackGroup {
  const key = `smooth-${bits}`;
  let group = cache.get(key);
  if (!group) {
    const { p, factorisation } = smoothPrime(seededRng(9000 + bits), bits, 250);
    group = { bits, p, n: p - BigInt(1), g: primitiveRoot(p, factorisation) ?? BigInt(2), factors: factorisation, kind: 'smooth' };
    cache.set(key, group);
  }
  return group;
}
