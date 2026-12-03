import { describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '@/lib/complexity/cnf';
import { probablyPrime } from '@/lib/pnp/randomized';
import {
  CAPABILITIES,
  CONSENSUS_WORLD,
  MAX_PRIME_DIGITS,
  MIN_PRIME_DIGITS,
  RHO_CONSTANT,
  THREE_SAT_THRESHOLD,
  WORLDS,
  WORLD_QUESTIONS,
  advanceDiscreteLog,
  advancePollardRho,
  advanceTrialDivision,
  blockBytes,
  createDiscreteLog,
  createPollardRho,
  createTrialDivision,
  decodeMessage,
  digitsForBits,
  discreteLog,
  encodeMessage,
  extendedEuclid,
  factorByPollardRho,
  factorByTrialDivision,
  gcd,
  generateRsaKey,
  isPrime,
  isqrt,
  longMultiplication,
  makeFactorOracle,
  modInverse,
  modPow,
  multiplyLog10Ops,
  numberFieldSieveLog10Ops,
  pollardRhoLog10Ops,
  primeFactors,
  primitiveRootOfSafePrime,
  privateExponent,
  randomBelow,
  randomPrime,
  randomSafePrime,
  randomSemiprime,
  rsaDecrypt,
  rsaEncrypt,
  satEffort,
  smallestFactorByOracle,
  squaringChain,
  trialDivisionLog10Ops,
  type CapabilityId,
} from '@/lib/pnp/crypto';

const B = (value: number | string) => BigInt(value);
const ZERO = B(0);
const ONE = B(1);

/** Primality by dividing by everything up to the square root: slow and obviously right. */
function naiveIsPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

/** Least-squares slope of y against x. */
function slope(x: number[], y: number[]): number {
  const mx = x.reduce((a, b) => a + b, 0) / x.length;
  const my = y.reduce((a, b) => a + b, 0) / y.length;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  return sxy / sxx;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

// Exhaustive checks here take about a second locally and several on CI runners.
vi.setConfig({ testTimeout: 30_000 });

describe('BigInt arithmetic', () => {
  it('modular exponentiation agrees with multiplying out', () => {
    const rng = mulberry32(1);
    for (let trial = 0; trial < 300; trial++) {
      const base = randomBelow(B(10) ** B(12), rng);
      const exp = Number(randomBelow(B(60), rng));
      const m = randomBelow(B(10) ** B(9), rng) + ONE;
      expect(modPow(base, B(exp), m)).toBe(base ** B(exp) % m);
    }
    expect(modPow(B(5), ZERO, ONE)).toBe(ZERO);
  });

  it('the squaring chain ends at the same value and counts its multiplications', () => {
    const rng = mulberry32(2);
    for (let trial = 0; trial < 200; trial++) {
      const m = randomBelow(B(10) ** B(15), rng) + B(2);
      const base = randomBelow(m, rng);
      const exp = randomBelow(B(10) ** B(12), rng) + ONE;
      const chain = squaringChain(base, exp, m);
      expect(chain.result).toBe(modPow(base, exp, m));
      const bits = exp.toString(2);
      expect(chain.steps).toHaveLength(bits.length);
      expect(chain.multiplications).toBe(bits.length - 1 + bits.split('1').length - 2);
      for (const step of chain.steps) expect(step.multiplied ?? step.squared).toBe(modPow(base, step.exponent, m));
      expect(chain.steps[chain.steps.length - 1].exponent).toBe(exp);
    }
    expect(squaringChain(B(7), ZERO, B(10)).result).toBe(ONE);
  });

  it('gcd agrees with a search for the largest common divisor', () => {
    const rng = mulberry32(3);
    for (let trial = 0; trial < 200; trial++) {
      const a = Math.floor(rng() * 400) + 1;
      const b = Math.floor(rng() * 400) + 1;
      let naive = 1;
      for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) naive = d;
      expect(gcd(B(a), B(b))).toBe(B(naive));
    }
    expect(gcd(B(-12), B(18))).toBe(B(6));
    expect(gcd(ZERO, B(5))).toBe(B(5));
  });

  it('extended Euclid writes the gcd as a combination, at every step', () => {
    const rng = mulberry32(4);
    for (let trial = 0; trial < 200; trial++) {
      const a = randomBelow(B(10) ** B(18), rng) + ONE;
      const b = randomBelow(B(10) ** B(18), rng) + ONE;
      const { g, s, t, steps } = extendedEuclid(a, b);
      expect(g).toBe(gcd(a, b));
      expect(s * a + t * b).toBe(g);
      for (const step of steps) {
        expect(step.a).toBe(step.quotient * step.b + step.remainder);
        expect(step.s * a + step.t * b).toBe(step.remainder);
      }
    }
  });

  it('modular inverses multiply to 1, and exist exactly for coprime pairs', () => {
    for (let m = 2; m <= 60; m++) {
      for (let a = 0; a < m; a++) {
        const inverse = modInverse(B(a), B(m));
        let naive: number | null = null;
        for (let x = 0; x < m; x++) if ((a * x) % m === 1) naive = x;
        expect(inverse).toBe(naive === null ? null : B(naive));
      }
    }
    const rng = mulberry32(5);
    const p = randomPrime(18, rng);
    for (let trial = 0; trial < 50; trial++) {
      const a = randomBelow(p - ONE, rng) + ONE;
      expect((a * modInverse(a, p)!) % p).toBe(ONE);
    }
  });

  it('isqrt is the floor of the square root', () => {
    const rng = mulberry32(6);
    for (let trial = 0; trial < 300; trial++) {
      const n = randomBelow(B(10) ** B(1 + (trial % 40)), rng);
      const r = isqrt(n);
      expect(r * r <= n && (r + ONE) * (r + ONE) > n).toBe(true);
    }
  });
});

describe('primes', () => {
  it('isPrime agrees with division up to the square root', () => {
    for (let n = 0; n < 20000; n++) expect(isPrime(B(n))).toBe(naiveIsPrime(n));
    // Carmichael numbers and strong pseudoprimes to small bases.
    for (const n of [561, 1105, 1729, 2047, 3215031751, 341550071728321]) expect(isPrime(B(n))).toBe(false);
  });

  it('generated primes have the requested length and pass an independent test', () => {
    const rng = mulberry32(7);
    const checker = mulberry32(8);
    for (let digits = MIN_PRIME_DIGITS; digits <= MAX_PRIME_DIGITS; digits++) {
      for (let trial = 0; trial < 6; trial++) {
        const p = randomPrime(digits, rng);
        expect(p.toString()).toHaveLength(digits);
        if (digits <= 9) expect(naiveIsPrime(Number(p))).toBe(true);
        expect(probablyPrime(p, 20, checker)).toBe(true);
      }
    }
  });

  it('semiprimes are products of two different primes, smaller first', () => {
    const rng = mulberry32(9);
    for (let digits = 3; digits <= 20; digits++) {
      const { p, q, n } = randomSemiprime(digits, rng);
      expect(p < q).toBe(true);
      expect(p * q).toBe(n);
      expect(isPrime(p) && isPrime(q)).toBe(true);
    }
  });

  it('safe primes are safe, and the root found generates everything', () => {
    const rng = mulberry32(10);
    for (let digits = 3; digits <= 12; digits++) {
      const p = randomSafePrime(digits, rng);
      expect(p.toString()).toHaveLength(digits);
      expect(isPrime(p) && isPrime((p - ONE) / B(2))).toBe(true);
      const g = primitiveRootOfSafePrime(p);
      // The order of g divides p − 1 = 2q and is neither 1, 2 nor q, so it is 2q.
      expect(modPow(g, p - ONE, p)).toBe(ONE);
      expect(modPow(g, B(2), p)).not.toBe(ONE);
      expect(modPow(g, (p - ONE) / B(2), p)).toBe(p - ONE);
    }
    // A full check on a small one: the powers of g are all different.
    const small = randomSafePrime(3, rng);
    const g = primitiveRootOfSafePrime(small);
    const seen = new Set<bigint>();
    for (let x = ZERO; x < small - ONE; x += ONE) seen.add(modPow(g, x, small));
    expect(seen.size).toBe(Number(small) - 1);
  });
});

describe('multiplying', () => {
  it('long multiplication gives the product, row by row', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 100; trial++) {
      const a = randomBelow(B(10) ** B(12), rng) + ONE;
      const b = randomBelow(B(10) ** B(12), rng) + ONE;
      const work = longMultiplication(a, b);
      expect(work.product).toBe(a * b);
      expect(work.digitProducts).toBe(a.toString().length * b.toString().length);
      expect(work.rows).toHaveLength(b.toString().length);
      for (const row of work.rows) expect(row.partial).toBe(a * B(row.digit));
    }
  });
});

describe('factoring', () => {
  const rng = mulberry32(12);
  const samples = Array.from({ length: 200 }, (_, i) => randomSemiprime(3 + (i % 5), rng));
  const digits = samples.map(({ n }) => Math.log10(Number(n)));
  const trial = samples.map(({ n }) => factorByTrialDivision(n));
  const rho = samples.map(({ n }) => factorByPollardRho(n));

  it('the samples are semiprimes of at most 14 digits, nearly all with 6 or more', () => {
    for (const { n } of samples) {
      expect(n.toString().length).toBeGreaterThanOrEqual(5);
      expect(n.toString().length).toBeLessThanOrEqual(14);
    }
    expect(samples.filter(({ n }) => n.toString().length >= 6).length).toBeGreaterThan(190);
  });

  it('trial division finds the smaller prime with one division per candidate', () => {
    samples.forEach(({ p }, i) => {
      expect(trial[i].factor).toBe(p);
      // 2, then the odd numbers up to p.
      expect(trial[i].ops).toBe((Number(p) - 1) / 2 + 1);
    });
  });

  it('Pollard’s rho finds one of the two primes', () => {
    samples.forEach(({ p, q }, i) => {
      expect(rho[i].factor === p || rho[i].factor === q).toBe(true);
    });
  });

  it('the work scales as stated: √N for trial division, N^(1/4) for rho', () => {
    const perDigit = Math.log2(10);
    const trialSlope = slope(digits, trial.map((r) => Math.log2(r.ops)));
    const rhoSlope = slope(digits, rho.map((r) => Math.log2(r.ops)));
    // Measured: about 1.67 and 0.81 bits per digit.
    expect(Math.abs(trialSlope - perDigit / 2)).toBeLessThan(0.12);
    expect(Math.abs(rhoSlope - perDigit / 4)).toBeLessThan(0.15);
  });

  it('the models used for the chart match the measurements', () => {
    // Trial division never needs more than √N / 2 + 1 divisions.
    samples.forEach((_, i) => expect(Math.log10(trial[i].ops)).toBeLessThanOrEqual(trialDivisionLog10Ops(digits[i]) + 0.01));
    const trialGap = median(trial.map((r, i) => trialDivisionLog10Ops(digits[i]) - Math.log10(r.ops)));
    expect(trialGap).toBeLessThan(0.3);
    const rhoRatio = median(rho.map((r, i) => r.ops / 10 ** (digits[i] / 4)));
    expect(rhoRatio).toBeGreaterThan(RHO_CONSTANT / 2);
    expect(rhoRatio).toBeLessThan(RHO_CONSTANT * 2);
    expect(pollardRhoLog10Ops(40)).toBeCloseTo(10 + Math.log10(RHO_CONSTANT), 9);
    expect(multiplyLog10Ops(40)).toBeCloseTo(Math.log10(400), 9);
    // RSA-2048: the number field sieve's heuristic cost is about 2^117.
    expect(digitsForBits(2048)).toBe(617);
    expect(numberFieldSieveLog10Ops(617) / Math.log10(2)).toBeGreaterThan(112);
    expect(numberFieldSieveLog10Ops(617) / Math.log10(2)).toBeLessThan(122);
    // Sub-exponential: between the polynomial and the two exponential curves, far out.
    expect(numberFieldSieveLog10Ops(617)).toBeGreaterThan(multiplyLog10Ops(617));
    expect(numberFieldSieveLog10Ops(617)).toBeLessThan(pollardRhoLog10Ops(617));
  });

  it('the searches can be advanced in slices and agree with a single run', () => {
    for (const { n } of samples.slice(0, 30)) {
      const a = createTrialDivision(n);
      while (advanceTrialDivision(a, 97));
      expect(a).toMatchObject(factorByTrialDivision(n));
      const b = createPollardRho(n);
      while (advancePollardRho(b, 40));
      expect(b.factor).toBe(factorByPollardRho(n).factor);
      expect(b.ops).toBe(factorByPollardRho(n).ops);
    }
  });

  it('both work above 2^53, where the batched gcd is used', () => {
    const big = mulberry32(13);
    for (let i = 0; i < 6; i++) {
      const { p, q, n } = randomSemiprime(9 + (i % 2), big);
      const found = factorByPollardRho(n).factor;
      expect(found === p || found === q).toBe(true);
    }
    const { p, n } = randomSemiprime(9, big);
    const partial = createTrialDivision(n);
    advanceTrialDivision(partial, 1000);
    expect(partial).toMatchObject({ done: false, ops: 1000, next: B(2001) });
    expect(n % p).toBe(ZERO);
  });

  it('primes, even numbers and squares are handled', () => {
    expect(factorByTrialDivision(B(1000003))).toMatchObject({ factor: null });
    expect(factorByPollardRho(B(1000003))).toMatchObject({ factor: null, ops: 0 });
    expect(factorByPollardRho(B(2) * B(1000003)).factor).toBe(B(2));
    expect(factorByPollardRho(B(1009) * B(1009)).factor).toBe(B(1009));
    expect(factorByTrialDivision(B(49)).factor).toBe(B(7));
    expect(primeFactors(B(2 * 2 * 3 * 101 * 103 * 1009))).toEqual([2, 2, 3, 101, 103, 1009].map(B));
    expect(primeFactors(B(97))).toEqual([B(97)]);
  });
});

describe('discrete logarithms', () => {
  it('baby-step giant-step recovers the exponent', () => {
    const rng = mulberry32(14);
    for (let trial = 0; trial < 60; trial++) {
      const p = randomSafePrime(3 + (trial % 7), rng);
      const g = primitiveRootOfSafePrime(p);
      const x = randomBelow(p - ONE, rng);
      const result = discreteLog(g, modPow(g, x, p), p);
      expect(result.x).toBe(x);
      // At most √p baby steps and √p giant steps.
      expect(result.ops).toBeLessThanOrEqual(2 * Math.ceil(Math.sqrt(Number(p))));
    }
  });

  it('runs in slices, and reports failure when there is no exponent', () => {
    const state = createDiscreteLog(B(5), B(40), B(263));
    let slices = 0;
    while (advanceDiscreteLog(state, 3)) slices++;
    expect(slices).toBeGreaterThan(2);
    expect(modPow(B(5), state.x!, B(263))).toBe(B(40));
    // 4 is a square modulo 23, so its powers are squares; 5 is not a square.
    expect(discreteLog(B(4), B(5), B(23)).x).toBe(null);
  });
});

describe('textbook RSA', () => {
  it('decrypts what it encrypts, for 200 random keys and messages', () => {
    const rng = mulberry32(15);
    for (let trial = 0; trial < 200; trial++) {
      const e = B([3, 17, 65537][trial % 3]);
      const digits = 3 + (trial % 8);
      const key = generateRsaKey(digits === 3 && trial % 3 === 2 ? 4 : digits, rng, e);
      expect(key.n).toBe(key.p * key.q);
      expect(key.phi).toBe((key.p - ONE) * (key.q - ONE));
      expect((key.e * key.d) % key.phi).toBe(ONE);
      expect(key.e < key.phi).toBe(true);
      const m = randomBelow(key.n, rng);
      const c = rsaEncrypt(m, key);
      expect(rsaDecrypt(c, key)).toBe(m);
    }
  });

  it('the private exponent comes with its Euclid working', () => {
    const secret = privateExponent(B(17), B(61), B(53))!;
    expect(secret.phi).toBe(B(3120));
    expect(secret.d).toBe(B(2753));
    expect(secret.steps[0]).toMatchObject({ a: B(3120), b: B(17), quotient: B(183), remainder: B(9) });
    expect(privateExponent(B(3), B(7), B(11))).toBe(null);
  });

  it('messages survive encoding, encryption, decryption and decoding', () => {
    const rng = mulberry32(16);
    const text = 'Meet me at noon, by the P = NP sign.';
    for (let digits = 3; digits <= 10; digits++) {
      const key = generateRsaKey(digits, rng);
      const blocks = encodeMessage(text, key.n);
      expect(blocks).toHaveLength(Math.ceil(text.length / blockBytes(key.n)));
      for (const block of blocks) expect(block < key.n).toBe(true);
      const sent = blocks.map((m) => rsaEncrypt(m, key));
      expect(decodeMessage(sent.map((c) => rsaDecrypt(c, key)))).toBe(text);
    }
    expect(blockBytes(B(255))).toBe(0);
    expect(blockBytes(B(256))).toBe(1);
    expect(blockBytes(B(65536))).toBe(2);
    expect(decodeMessage(encodeMessage('né', B(70000)))).toBe('n?');
  });
});

describe('factoring with an oracle', () => {
  const log2Ceil = (n: bigint) => (n - ONE).toString(2).length;

  it('finds the smallest prime factor in at most ⌈log₂ N⌉ + 1 questions', () => {
    const rng = mulberry32(17);
    for (let trial = 0; trial < 60; trial++) {
      const { p, n } = randomSemiprime(3 + (trial % 6), rng);
      const oracle = makeFactorOracle(n);
      const { factor, questions } = smallestFactorByOracle(n, oracle);
      expect(factor).toBe(p);
      expect(oracle.calls()).toBe(questions.length);
      expect(questions.length).toBeLessThanOrEqual(log2Ceil(n) + 1);
      for (const question of questions) {
        expect(question.answer).toBe(p < question.k);
        expect(question.low <= p && p <= question.high).toBe(true);
      }
    }
  });

  it('works on every small number, with any number of factors', () => {
    for (let n = 4; n < 3000; n++) {
      const { factor, questions } = smallestFactorByOracle(B(n), makeFactorOracle(B(n)));
      let smallest: number | null = null;
      for (let d = 2; d < n && smallest === null; d++) if (n % d === 0) smallest = d;
      expect(factor).toBe(smallest === null ? null : B(smallest));
      expect(questions.length).toBeLessThanOrEqual(log2Ceil(B(n)) + 1);
      if (smallest === null) expect(questions).toHaveLength(1);
    }
  });
});

describe('the five worlds', () => {
  const ids = WORLDS.map((world) => world.id);
  const lit = (i: number, capability: CapabilityId) => WORLDS[i].has[capability];

  it('are the five, in order, with a reason for every cell', () => {
    expect(ids).toEqual(['algorithmica', 'heuristica', 'pessiland', 'minicrypt', 'cryptomania']);
    expect(WORLD_QUESTIONS).toHaveLength(WORLDS.length - 1);
    expect(CAPABILITIES).toHaveLength(8);
    for (const world of WORLDS) {
      for (const capability of CAPABILITIES) {
        expect(typeof world.has[capability.id]).toBe('boolean');
        expect(world.reasons[capability.id].length).toBeGreaterThan(10);
      }
      expect(world.ruledInBy.length).toBeGreaterThan(10);
      expect(world.ruledOutBy.length).toBeGreaterThan(10);
    }
    expect(CONSENSUS_WORLD).toBe('cryptomania');
  });

  it('Algorithmica has every algorithm and no cryptography', () => {
    for (const capability of CAPABILITIES) expect(lit(0, capability.id)).toBe(capability.kind === 'algorithmic');
  });

  it('cryptography only grows along the chain, and algorithms only shrink', () => {
    for (let i = 1; i < WORLDS.length; i++) {
      for (const capability of CAPABILITIES) {
        if (capability.kind === 'cryptographic') expect(!lit(i - 1, capability.id) || lit(i, capability.id)).toBe(true);
        else expect(!lit(i, capability.id) || lit(i - 1, capability.id)).toBe(true);
      }
    }
    // Each step along the chain changes something.
    for (let i = 1; i < WORLDS.length; i++) expect(CAPABILITIES.some((c) => lit(i, c.id) !== lit(i - 1, c.id))).toBe(true);
  });

  it('the capabilities match the definitions', () => {
    const worldsWith = (capability: CapabilityId) => ids.filter((_, i) => lit(i, capability));
    expect(worldsWith('fast-every')).toEqual(['algorithmica']);
    expect(worldsWith('fast-typical')).toEqual(['algorithmica', 'heuristica']);
    expect(worldsWith('hard-puzzles')).toEqual(['pessiland', 'minicrypt', 'cryptomania']);
    expect(worldsWith('puzzles-with-answers')).toEqual(['minicrypt', 'cryptomania']);
    expect(worldsWith('private-key')).toEqual(['minicrypt', 'cryptomania']);
    expect(worldsWith('signatures')).toEqual(['minicrypt', 'cryptomania']);
    expect(worldsWith('key-exchange')).toEqual(['cryptomania']);
    expect(worldsWith('commerce')).toEqual(['cryptomania']);
  });

  it('random 3-SAT is easy far from the threshold and harder near it', () => {
    const efforts = (ratio: number) => Array.from({ length: 12 }, (_, seed) => satEffort(80, ratio, 500 + seed));
    const sparse = efforts(2);
    const critical = efforts(THREE_SAT_THRESHOLD);
    const dense = efforts(8);
    expect(sparse.every((e) => e.satisfiable && !e.aborted)).toBe(true);
    expect(dense.every((e) => !e.satisfiable && !e.aborted)).toBe(true);
    const worst = Math.max(...critical.map((e) => e.nodes));
    expect(worst).toBeGreaterThan(4 * Math.max(...sparse.map((e) => e.nodes)));
    expect(worst).toBeGreaterThan(4 * Math.max(...dense.map((e) => e.nodes)));
    // Deterministic for a given seed.
    expect(satEffort(80, 4.26, 501)).toEqual(critical[1]);
  });
});
