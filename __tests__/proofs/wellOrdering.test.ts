import { describe, expect, it } from 'vitest';
import { CLAIMS, checkClaim, descentChain, searchLeast, smallestFactor } from '@/lib/proofs/minimalCounterexample';
import { bothLegsSquare, exactSqrt, generatorProblem, nearMisses, runDescent } from '@/lib/proofs/fermatDescent';
import { bitLength, collatz, euclid, subtractiveSteps } from '@/lib/proofs/euclidAlgorithm';

const B = BigInt;

describe('least counterexamples', () => {
  it('finds none for the true claims', () => {
    expect(searchLeast('prime-factor').least).toBeNull();
    expect(searchLeast('threes-and-fives').least).toBeNull();
  });

  it('finds 5777 for Goldbach’s odd-composite conjecture (OEIS A060003)', () => {
    const r = searchLeast('goldbach-odd');
    expect(r.least).toBe(5777);
    expect(r.checked.every((c) => c.holds || c.n === 5777)).toBe(true);
    expect(checkClaim('goldbach-odd', 5993).holds).toBe(false);
    // The odd numbers not of the form p + 2s² (s ≥ 1) below 6000 that are composite: A060003 lists 1, 3, 17, 137, 227, 977, 1187, 1493, 5777, 5993, of which only 5777 and 5993 are composite.
    for (const n of [17, 137, 227, 977, 1187, 1493]) expect(checkClaim('goldbach-odd', n).holds).toBe(false);
  });

  it('finds F₅ = 641 × 6700417 (Euler) and 2¹¹ − 1 = 23 × 89', () => {
    expect(searchLeast('fermat-primes').least).toBe(5);
    expect(checkClaim('fermat-primes', 5).witness).toMatch(/641 × 6700417/);
    expect(searchLeast('mersenne').least).toBe(11);
    expect(checkClaim('mersenne', 11).witness).toMatch(/23 × 89/);
  });

  it('descends to a prime factor or a base case', () => {
    expect(descentChain('prime-factor', 360)).toEqual([360, 180, 90, 45, 15, 5]);
    expect(descentChain('threes-and-fives', 20)).toEqual([20, 17, 14, 11, 8]);
    for (const claim of CLAIMS.filter((c) => c.isTrue))
      for (const n of claim.domain(300)) {
        const chain = descentChain(claim.id, n);
        for (let i = 1; i < chain.length; i++) expect(chain[i]).toBeLessThan(chain[i - 1]);
      }
  });

  it('factors small numbers', () => {
    expect(smallestFactor(B(91))).toBe(B(7));
    expect(smallestFactor(B(97))).toBe(B(97));
  });
});

describe('Fermat’s descent', () => {
  it('validates generators', () => {
    expect(generatorProblem(2, 1)).toBeNull();
    expect(generatorProblem(3, 1)).toMatch(/parity/);
    expect(generatorProblem(6, 3)).toMatch(/common factor 3/);
    expect(generatorProblem(1, 1)).toMatch(/m > n/);
  });

  it('runs the lines on (5, 4): the odd leg 9 is a square, the even leg 40 is not', () => {
    const run = runDescent(5, 4);
    expect(run.triple).toEqual([9, 40, 41]);
    expect(run.lines.map((l) => l.status)).toEqual(['holds', 'holds', 'fails', 'holds', 'holds', 'fails', 'unreached']);
    expect(run.firstFailure).toBe(2);
  });

  it('never finds both legs square, as the theorem says', () => {
    expect(bothLegsSquare(300)).toEqual([]);
    for (let m = 2; m <= 80; m++) for (let n = 1; n < m; n++) if (!generatorProblem(m, n)) expect(runDescent(m, n).firstFailure).not.toBeNull();
  });

  it('lists near misses with one square leg', () => {
    const misses = nearMisses(40);
    expect(misses[0]).toMatchObject({ m: 2, n: 1, triple: [3, 4, 5], squareLeg: 'even' });
    expect(misses.some((x) => x.m === 5 && x.n === 4)).toBe(true);
  });

  it('takes exact square roots', () => {
    expect(exactSqrt(0)).toBe(0);
    expect(exactSqrt(10 ** 14)).toBe(10 ** 7);
    expect(exactSqrt(10 ** 14 + 1)).toBeNull();
    expect(exactSqrt(-4)).toBeNull();
  });
});

describe('Euclid’s algorithm and other processes', () => {
  it('computes gcds and counts steps', () => {
    const r = euclid(B(252), B(105));
    expect(r.gcd).toBe(B(21));
    expect(r.steps.map((s) => s.r)).toEqual([B(42), B(21), B(0)]);
    for (const s of r.steps) expect(s.a).toBe(s.q * s.b + s.r);
  });

  it('remainders strictly decrease and steps respect Lamé’s bound', () => {
    let seed = 7;
    for (let i = 0; i < 200; i++) {
      seed = (seed * 48271) % 2147483647;
      const a = B(seed) * B(seed + 11) + B(i);
      const b = B(seed % 99991) + B(1);
      const r = euclid(a, b);
      for (let k = 1; k < r.steps.length; k++) expect(r.steps[k].r < r.steps[k - 1].r).toBe(true);
      expect(r.steps.length).toBeLessThanOrEqual(r.lameBound);
    }
  });

  it('consecutive Fibonacci numbers are the slowest case', () => {
    const f = [B(1), B(1)];
    while (f.length < 101) f.push(f[f.length - 1] + f[f.length - 2]);
    // F₁₀₁ and F₁₀₀ (1-based, F₁ = F₂ = 1): every quotient is 1 until the last.
    const r = euclid(f[100], f[99]);
    expect(r.gcd).toBe(B(1));
    expect(r.steps.length).toBe(99);
  });

  it('counts subtractions as the sum of quotients less one', () => {
    for (const [a, b] of [[252, 105], [17, 5], [1000, 1], [89, 55], [7, 7]]) {
      const run = euclid(B(a), B(b));
      const sub = subtractiveSteps(B(a), B(b), 10_000);
      expect(B(sub.length - 1)).toBe(run.subtractions);
    }
    expect(euclid(B(10) ** B(100), B(1)).subtractions).toBe(B(10) ** B(100) - B(1));
    expect(subtractiveSteps(B(10) ** B(100), B(1), 50).length).toBe(51);
  });

  it('runs Collatz, with 27 taking 111 steps and peaking at 9232 (OEIS A006577, A025586)', () => {
    const c = collatz(B(27));
    expect(c.reachedOne).toBe(true);
    expect(c.steps).toBe(111);
    expect(c.peak).toBe(B(9232));
    expect(collatz(B(1)).steps).toBe(0);
    const capped = collatz(B('9'.repeat(300)), 100);
    expect(capped.reachedOne).toBe(false);
    expect(capped.steps).toBe(100);
  });

  it('measures numbers in bits', () => {
    expect(bitLength(B(0))).toBe(0);
    expect(bitLength(B(255))).toBe(8);
  });
});
