import { describe, expect, it, vi } from 'vitest';
import { getDiffieHellman } from 'node:crypto';
import { factorSmall, isProbablePrime, modPow } from '@/lib/crypto/bigint';
import { seededRng, randomBelow } from '@/lib/crypto/random';
import {
  babyStepGiantStep,
  bruteForceLog,
  bsgsCost,
  bsgsSearch,
  diffieHellman,
  elementOrder,
  generatorOfSafePrimeGroup,
  log2Big,
  pohligHellman,
  pohligHellmanCost,
  primitiveRoot,
  randomExponent,
  safePrime,
  smoothPrime,
} from '@/lib/crypto/discrete-log';

vi.setConfig({ testTimeout: 30_000 });

const B = (n: number | string) => BigInt(n);

describe('Diffie–Hellman', () => {
  it('both sides agree, and the public values are in range, for many random parameters', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = seededRng(seed);
      const bits = 8 + (seed % 5) * 12;
      const { p, q } = safePrime(rng, bits);
      const g = generatorOfSafePrimeGroup(p);
      const a = randomExponent(rng, q);
      const b = randomExponent(rng, q);
      const run = diffieHellman(p, g, a, b);
      expect(run.sharedAlice).toBe(run.sharedBob);
      expect(run.sharedAlice).toBe(modPow(g, a * b, p));
      for (const v of [run.A, run.B]) {
        expect(v > B(1)).toBe(true);
        expect(v < p).toBe(true);
      }
    }
  });

  it('matches node:crypto on the 2048-bit RFC 3526 group 14 with its own private keys', () => {
    // OpenSSL refuses toy primes, so compare on the standard MODP group (RFC 3526, group 14, g = 2).
    const alice = getDiffieHellman('modp14');
    const bob = getDiffieHellman('modp14');
    alice.generateKeys();
    bob.generateKeys();
    const hex = (buf: Buffer) => BigInt('0x' + buf.toString('hex'));
    const p = hex(alice.getPrime());
    const g = hex(alice.getGenerator());
    expect(g).toBe(B(2));
    expect(p.toString(2).length).toBe(2048);
    const ours = diffieHellman(p, g, hex(alice.getPrivateKey()), hex(bob.getPrivateKey()));
    expect(ours.A).toBe(hex(alice.getPublicKey()));
    expect(ours.B).toBe(hex(bob.getPublicKey()));
    expect(ours.sharedAlice).toBe(hex(alice.computeSecret(bob.getPublicKey())));
    expect(ours.sharedBob).toBe(ours.sharedAlice);
    // RFC 3526 publishes p with (p − 1)/2 prime as well: a safe prime.
    expect(isProbablePrime((p - B(1)) / B(2), seededRng(1), 4)).toBe(true);
  });

  it('the textbook example: p = 23, g = 5, a = 6, b = 15 gives A = 8, B = 19 and key 2', () => {
    const run = diffieHellman(B(23), B(5), B(6), B(15));
    expect([run.A, run.B, run.sharedAlice, run.sharedBob]).toEqual([B(8), B(19), B(2), B(2)]);
  });
});

describe('safe primes and generators', () => {
  it('p and (p − 1)/2 are prime with exactly the requested bits', () => {
    for (const bits of [3, 4, 5, 10, 17, 24, 32, 40, 64]) {
      for (let seed = 1; seed <= 4; seed++) {
        const { p, q } = safePrime(seededRng(seed * 31 + bits), bits);
        expect(p.toString(2).length).toBe(bits);
        expect(p).toBe(B(2) * q + B(1));
        expect(isProbablePrime(p)).toBe(true);
        expect(isProbablePrime(q)).toBe(true);
      }
    }
  });

  it('the generator has order q, and a primitive root has order p − 1', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { p, q } = safePrime(seededRng(seed), 20 + seed);
      const g = generatorOfSafePrimeGroup(p);
      const factors: [bigint, number][] = [
        [B(2), 1],
        [q, 1],
      ];
      expect(elementOrder(g, p, factors)).toBe(q);
      const r = primitiveRoot(p, factors)!;
      expect(elementOrder(r, p, factors)).toBe(p - B(1));
    }
    expect(generatorOfSafePrimeGroup(B(23))).toBe(B(2));
  });

  it('primitive roots of small primes, and null for non-primes', () => {
    expect(primitiveRoot(B(7))).toBe(B(3));
    expect(primitiveRoot(B(23))).toBe(B(5));
    expect(primitiveRoot(B(2))).toBe(B(1));
    expect(primitiveRoot(B(15))).toBeNull();
    expect(primitiveRoot(B(1))).toBeNull();
  });

  it('elementOrder is null for 0 and 1 for 1', () => {
    const f = factorSmall(B(22));
    expect(elementOrder(B(0), B(23), f)).toBeNull();
    expect(elementOrder(B(46), B(23), f)).toBeNull();
    expect(elementOrder(B(1), B(23), f)).toBe(B(1));
    expect(elementOrder(B(22), B(23), f)).toBe(B(2));
  });
});

describe('brute force and baby-step giant-step', () => {
  it('both recover a planted x for random small primes', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const rng = seededRng(seed);
      const { p } = safePrime(rng, 8 + (seed % 9));
      const g = primitiveRoot(p)!;
      const n = p - B(1);
      const x = randomBelow(rng, n);
      const h = modPow(g, x, p);
      const brute = bruteForceLog(g, h, p, 1e6);
      while (brute.step(97));
      expect(brute.found).toBe(x);
      expect(brute.tries).toBe(Number(x) + 1);
      const bsgs = babyStepGiantStep(g, h, p, n)!;
      expect(bsgs.x).toBe(x);
      expect(bsgs.tableSize).toBe(bsgs.m);
      expect(bsgs.m).toBe(Number(bsgsCost(n)));
      expect(bsgs.giantSteps).toBeLessThanOrEqual(bsgs.m);
      expect(bsgs.operations).toBe(bsgs.tableSize + bsgs.giantSteps);
    }
  });

  it('BSGS works at a 40-bit prime in about 2√n operations', () => {
    const rng = seededRng(2026);
    const { p, q } = safePrime(rng, 40);
    const g = generatorOfSafePrimeGroup(p);
    const x = randomBelow(rng, q);
    const result = babyStepGiantStep(g, modPow(g, x, p), p, q)!;
    expect(result.x).toBe(x);
    expect(result.operations).toBeLessThanOrEqual(2 * Number(bsgsCost(q)));
  });

  it('BSGS returns null when h is not a power of g, and brute force gives up at its limit', () => {
    // 2 has order 11 modulo 23; 5 is a primitive root, so 5 is not a power of 2.
    expect(babyStepGiantStep(B(2), B(5), B(23), B(11))!.x).toBeNull();
    const brute = bruteForceLog(B(2), B(5), B(23), 30);
    while (brute.step(4));
    expect(brute.found).toBeNull();
    expect(brute.done).toBe(true);
    expect(brute.tries).toBe(30);
  });

  it('the step-wise search reports the hit and its first table entries', () => {
    const p = B(1019);
    const g = primitiveRoot(p)!;
    const s = bsgsSearch(g, modPow(g, B(500), p), p, p - B(1), 8)!;
    expect(s.m).toBe(32);
    s.step(10);
    expect(s.phase).toBe('baby');
    expect(s.firstEntries.length).toBe(8);
    expect(s.firstEntries[1]).toBe(g);
    while (s.step(5));
    expect(s.phase).toBe('found');
    expect(s.found).toBe(B(500));
    expect(s.hit).toEqual({ i: 15, j: 20 });
    expect(s.step(5)).toBe(false);
  });

  it('degenerate inputs: g = 0 gives null, h = 1 gives 0, order 1 works', () => {
    expect(bsgsSearch(B(0), B(1), B(23), B(22))).toBeNull();
    expect(babyStepGiantStep(B(5), B(1), B(23), B(22))!.x).toBe(B(0));
    expect(babyStepGiantStep(B(1), B(1), B(23), B(1))!.x).toBe(B(0));
    expect(babyStepGiantStep(B(5), B(0), B(23), B(22))!.x).toBeNull();
  });
});

describe('Pohlig–Hellman', () => {
  it('smooth primes: p prime, p − 1 = 2 × primes ≤ maxFactor, exact size', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const bits = 24 + (seed % 5) * 10;
      const maxFactor = [50, 200, 999][seed % 3];
      const { p, factorisation } = smoothPrime(seededRng(seed), bits, maxFactor);
      expect(p.toString(2).length).toBe(bits);
      expect(isProbablePrime(p)).toBe(true);
      expect(factorisation.reduce((acc, [q, e]) => acc * q ** BigInt(e), B(1))).toBe(p - B(1));
      for (const [q] of factorisation) {
        expect(isProbablePrime(q)).toBe(true);
        expect(q <= B(maxFactor) || q === B(2)).toBe(true);
      }
    }
  });

  it('recovers a planted x for smooth 64-bit primes over many seeds', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const rng = seededRng(1000 + seed);
      const { p, factorisation } = smoothPrime(rng, 64, 999);
      const g = primitiveRoot(p, factorisation)!;
      const x = randomBelow(rng, p - B(1));
      const result = pohligHellman(g, modPow(g, x, p), p, factorisation)!;
      expect(result.x).toBe(x);
      expect(result.order).toBe(p - B(1));
      for (const part of result.parts) expect(part.residue).toBe(x % part.modulus);
      // Each piece costs at most 2⌈√q⌉ per digit.
      expect(result.work).toBeLessThanOrEqual(2 * Number(pohligHellmanCost(factorisation)));
    }
  });

  it('agrees with BSGS on small primes, including generators of subgroups', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = seededRng(seed);
      const p = [B(1009), B(7919), B(65537), B(104729)][seed % 4];
      const g = B(2) + randomBelow(rng, p - B(3));
      const f = factorSmall(p - B(1));
      const n = elementOrder(g, p, f)!;
      const x = randomBelow(rng, n);
      const h = modPow(g, x, p);
      expect(pohligHellman(g, h, p)!.x).toBe(babyStepGiantStep(g, h, p, n)!.x);
      expect(pohligHellman(g, h, p)!.x).toBe(x);
    }
  });

  it('a prime power 2¹⁶ is solved digit by digit (p = 65537)', () => {
    const p = B(65537);
    const g = B(3);
    const result = pohligHellman(g, modPow(g, B(40000), p), p)!;
    expect(result.x).toBe(B(40000));
    expect(result.parts).toHaveLength(1);
    expect(result.parts[0].e).toBe(16);
  });

  it('for a safe prime the work is dominated by the large factor q', () => {
    const rng = seededRng(5);
    const { p, q } = safePrime(rng, 32);
    const factors: [bigint, number][] = [
      [B(2), 1],
      [q, 1],
    ];
    const g = primitiveRoot(p, factors)!;
    const x = randomBelow(rng, p - B(1));
    const result = pohligHellman(g, modPow(g, x, p), p, factors)!;
    expect(result.x).toBe(x);
    const big = result.parts.find((part) => part.q === q)!;
    expect(big.work / result.work).toBeGreaterThan(0.99);
    expect(big.work).toBeGreaterThanOrEqual(Number(bsgsCost(q)));
  });

  it('x is null when h is not a power of g, and null for g = 0', () => {
    expect(pohligHellman(B(2), B(5), B(23))!.x).toBeNull();
    expect(pohligHellman(B(0), B(5), B(23))).toBeNull();
    expect(pohligHellman(B(1), B(1), B(23))!.x).toBe(B(0));
  });
});

describe('cost model', () => {
  it('bsgsCost is ⌈√n⌉ and Pohlig–Hellman adds eᵢ⌈√qᵢ⌉', () => {
    expect(bsgsCost(B(100))).toBe(B(10));
    expect(bsgsCost(B(101))).toBe(B(11));
    expect(bsgsCost(B(0))).toBe(B(0));
    expect(
      pohligHellmanCost([
        [B(2), 3],
        [B(101), 1],
      ]),
    ).toBe(B(3 * 2 + 11));
  });

  it('log₂ of huge numbers: a 2048-bit group needs about 2¹⁰²⁴ BSGS operations', () => {
    expect(log2Big(B(1024))).toBe(10);
    expect(log2Big(B(0))).toBe(-Infinity);
    const n = B(1) << B(2048);
    expect(log2Big(n)).toBeCloseTo(2048, 9);
    expect(log2Big(bsgsCost(n))).toBeCloseTo(1024, 9);
    expect(Number.isFinite(log2Big(bsgsCost(n)))).toBe(true);
  });
});
