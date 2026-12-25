import { describe, expect, it } from 'vitest';
import { FIRST_PRIMES, PROVEN_LIMIT, egcdB, factorB, inverseB, isPrimeB, isqrtB, jacobiB, millerRound, parseBig, powModB, showBig, sigmaB, sqrtModB } from '@/lib/number-theory/big';
import { combinations, relationsWanted, rhoPath, rhoRun, sieveMore, startSieve } from '@/lib/number-theory/factoring';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { legendre } from '@/lib/number-theory/reciprocity';

const b = BigInt;

describe('exact arithmetic', () => {
  it('takes square roots, also of numbers past 2^53', () => {
    for (let n = 0; n < 2000; n++) expect(isqrtB(b(n))).toBe(b(Math.floor(Math.sqrt(n))));
    const big = b('123456789012345678901234567890');
    expect(isqrtB(big * big)).toBe(big);
    expect(isqrtB(big * big - b(1))).toBe(big - b(1));
  });

  it('finds Bézout pairs and inverses', () => {
    for (let a = 1; a < 60; a++) for (let c = 1; c < 60; c++) {
      const { g, x, y } = egcdB(b(a), b(c));
      expect(b(a) * x + b(c) * y).toBe(g);
      const inv = inverseB(b(a), b(c));
      if (g === b(1)) expect((b(a) * inv! - b(1)) % b(c)).toBe(b(0));
      else expect(inv).toBeNull();
    }
  });

  it('reads what people type, or says why not', () => {
    expect(parseBig('1,234 567')).toEqual({ value: b(1234567) });
    expect(parseBig('2^61 − 1')).toEqual({ value: b('2305843009213693951') });
    for (const bad of ['', ' ', '-1', '3.5', 'abc', '1e9', '2^99999999999', '√2', '()', '1/0', '3-9']) expect(parseBig(bad), bad).toHaveProperty('error');
    expect(showBig(b(1234567))).toBe('1,234,567');
    expect(showBig(b(10) ** b(60))).toBe('100000000000…000000000000 (61 digits)');
  });
});

describe('primality', () => {
  it('agrees with trial division', () => {
    for (let n = 0; n < 5000; n++) expect(isPrimeB(b(n)), String(n)).toBe(isPrime(n));
  });

  it('is not fooled by Carmichael numbers or by the numbers that fool the first few bases', () => {
    for (const n of [561, 1105, 1729, 2465, 2821, 6601, 8911, 2047, 1373653, 25326001]) expect(isPrimeB(b(n))).toBe(false);
    // The least number that passes the bases 2 to 37, which is why 41 is needed.
    const psi12 = b('318665857834031151167461');
    expect(FIRST_PRIMES.slice(0, 12).every((p) => !millerRound(psi12, b(p)).composite)).toBe(true);
    expect(isPrimeB(psi12)).toBe(false);
    // The proven limit is itself the least number that passes all thirteen.
    expect(FIRST_PRIMES.every((p) => !millerRound(PROVEN_LIMIT, b(p)).composite)).toBe(true);
    expect(isPrimeB(b(2) ** b(127) - b(1))).toBe(true);
    expect(isPrimeB(b(2) ** b(67) - b(1))).toBe(false);
  });

  it('never has more than a quarter of its bases lying', () => {
    for (let n = 9; n < 700; n += 2) {
      if (isPrime(n)) continue;
      let liars = 0;
      for (let a = 1; a < n; a++) if (!millerRound(b(n), b(a)).composite) liars++;
      expect(liars, String(n)).toBeLessThanOrEqual((n - 1) / 4);
    }
  });

  it('a strange root of 1 splits the number', () => {
    const round = millerRound(b(561), b(2));
    expect(round.composite).toBe(true);
    expect((round.strangeRoot! ** b(2)) % b(561)).toBe(b(1));
  });
});

describe('factoring', () => {
  const product = (f: ReturnType<typeof factorB>) => f.factors.reduce((v, { p, e }) => v * p ** b(e), f.left);

  it('gives primes that multiply back', () => {
    for (let n = 1; n < 3000; n++) {
      const f = factorB(b(n));
      expect(product(f)).toBe(b(n));
      expect(f.left).toBe(b(1));
    }
    for (const n of [b(2) ** b(64) + b(1), b(2) ** b(67) - b(1), b('1000003') ** b(3) * b(9)]) {
      const f = factorB(n);
      expect(product(f)).toBe(n);
      expect(f.factors.every(({ p }) => isPrimeB(p))).toBe(true);
    }
    expect(sigmaB(factorB(b(28)))).toBe(b(56));
  });

  it('says so when it gives up', () => {
    const n = b('1000000000000000000000007') * b('1000000000000000000000049');
    const f = factorB(n, 500);
    expect(f.left).toBeGreaterThan(b(1));
    expect(product(f)).toBe(n);
  });

  it('draws the rho the factoring run falls into', () => {
    const { points, tail, loop } = rhoPath(101, 1);
    expect(points.length).toBe(tail + loop);
    expect((points[points.length - 1] ** 2 + 1) % 101).toBe(points[tail]);
    const run = rhoRun(b(8051), 1);
    expect(run.factor).toBe(b(97));
    // Floyd meets at the first multiple of the loop length at or past the tail, mod the prime found.
    const p = rhoPath(97, 1);
    const meet = Math.max(1, Math.ceil(p.tail / p.loop)) * p.loop;
    expect(run.steps.length).toBe(meet);
  });

  it('the quadratic sieve splits numbers of up to twenty digits', () => {
    for (const [p, q] of [['1009', '2003'], ['104729', '1299709'], ['1000003', '15485863'], ['2147483647', '2147483629'], ['9999999967', '9999999943']]) {
      const n = b(p) * b(q);
      let s = startSieve(n);
      let result = combinations(s);
      for (let i = 0; i < 400 && !result.found; i++) {
        if (s.relations.length < relationsWanted(s)) s = sieveMore(s);
        else break;
        if (s.relations.length >= relationsWanted(s)) result = combinations(s);
      }
      for (const r of s.relations) {
        expect(r.x * r.x - n).toBe(r.value);
        const back = s.base.reduce((v, prime, k) => v * b(prime) ** b(r.exponents[k + 1]), r.exponents[0] ? b(-1) : b(1));
        expect(back).toBe(r.value);
      }
      expect(result.found, `${n} ${s.relations.length}/${relationsWanted(s)} base ${s.base.length}`).not.toBeNull();
      expect([b(p), b(q)]).toContain(result.found!.factor);
      expect((result.found!.x ** b(2) - result.found!.y ** b(2)) % n).toBe(b(0));
    }
  });

  it('spots numbers the sieve does not need', () => {
    expect(startSieve(b(1009 * 1009)).easy).toBe(b(1009));
    expect(startSieve(b(3 * 1000003)).easy).toBe(b(3));
  });
});

describe('squares modulo n', () => {
  it('the Jacobi symbol agrees with Euler and multiplies over factors', () => {
    for (const p of sieveOfEratosthenes(80).slice(1)) for (let a = -5; a < p; a++) {
      const euler = powModB(b(a), b((p - 1) / 2), b(p));
      const expected = euler === b(1) ? 1 : euler === b(0) ? 0 : -1;
      expect(jacobiB(b(a), b(p)).value, `${a}/${p}`).toBe(expected);
      expect(legendre(a, p)).toBe(expected);
    }
    for (let a = 0; a < 45; a++) expect(jacobiB(b(a), b(45)).value).toBe(legendre(a, 3) ** 2 * legendre(a, 5) || 0);
  });

  it('finds square roots or proves there are none', () => {
    for (const p of sieveOfEratosthenes(200)) for (let a = 0; a < p; a++) {
      const r = sqrtModB(b(a), b(p));
      if (r === null) expect(legendre(a, p)).toBe(-1);
      else expect((r * r) % b(p)).toBe(b(a));
    }
  });
});
