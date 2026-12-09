import { describe, expect, it } from 'vitest';
import { makeRecurrence, negativeZeros, terms, zerosOf } from '@/lib/skolem/recurrence';
import { PADIC_PRIMES, skolemCertificate } from '@/lib/skolem/padic';
import { exampleById } from '@/lib/skolem/data';
import {
  CertificateSearch,
  LOCAL_EXAMPLES,
  findWitness,
  leafCounts,
  leafInterval,
  moduliTo,
  strassmannSummary,
  tryModulus,
} from '@/lib/skolem/certificate';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};
const local = (id: string) => LOCAL_EXAMPLES.find((e) => e.id === id)!.rec;
const strip = (l: { r: number; D: number; status: string; zeros: number[]; bound: number | null; q: number | null }) => ({
  r: l.r,
  D: l.D,
  status: l.status,
  zeros: l.zeros,
  bound: l.bound,
  q: l.q,
});

describe('the resumable certificate search', () => {
  it('produces exactly the leaves of skolemCertificate', () => {
    for (const [id, p, depth] of [
      ['berstel', 3, 4],
      ['berstel', 5, 4],
      ['berstel', 5, 0],
      ['tribonacci', 3, 4],
      ['fibonacci', 11, 4],
      ['interleaved', 3, 4],
      ['order-five-wall', 3, 4],
      ['bavencoffe-4', 3, 3],
    ] as const) {
      const one = skolemCertificate(rec(id), p, { maxDepth: depth })!;
      const search = new CertificateSearch(rec(id), p, { maxDepth: depth });
      // Tiny budgets force many resumptions.
      let guard = 0;
      while (search.step(0.01) && guard++ < 1e6);
      expect(search.state, id).toBe('done');
      expect(search.certified, `${id} p=${p}`).toBe(one.certified);
      expect(search.sortedLeaves().map(strip), `${id} p=${p}`).toEqual(one.leaves.map(strip));
      expect(search.zerosFound).toEqual(one.zerosFound);
    }
  });

  it('certifies Berstel’s six zeros with p = 3 and not with p = 5', () => {
    const s3 = new CertificateSearch(rec('berstel'), 3).runToEnd();
    expect(s3.certified).toBe(true);
    expect(s3.zerosFound).toEqual([0, 1, 4, 6, 13, 52]);
    const sum3 = strassmannSummary(s3)!;
    expect(sum3).toMatchObject({ total: 6, found: 6, excess: 0 });
    const s5 = new CertificateSearch(rec('berstel'), 5).runToEnd();
    expect(s5.certified).toBe(false);
    expect(strassmannSummary(s5)!.excess).toBeGreaterThan(0);
  });

  it('closes Fibonacci with p = 3 by ruling out the classes that hold a stray p-adic zero', () => {
    const s = new CertificateSearch(rec('fibonacci'), 3).runToEnd();
    expect(s.T).toBe(8);
    expect(strassmannSummary(s)).toMatchObject({ total: 2, found: 1, excess: 1 });
    expect(s.certified).toBe(true);
    const counts = leafCounts(s.leaves);
    expect(counts.open).toBe(0);
    expect(counts.excluded).toBeGreaterThan(0);
  });

  it('marks the vanishing progression of the interleaved example', () => {
    const s = new CertificateSearch(rec('interleaved'), 3).runToEnd();
    expect(s.certified).toBe(true);
    expect(s.leaves.some((l) => l.status === 'vanishing')).toBe(true);
  });

  it('refuses a prime dividing a_k and reports periods that are too long', () => {
    expect(new CertificateSearch(rec('berstel'), 2).state).toBe('unusable');
    const tooLong = new CertificateSearch(rec('bavencoffe-5'), 13, { maxD: 20000 });
    expect(tooLong.state).toBe('too-long');
    expect(tooLong.step()).toBe(false);
  });

  it('stays bounded with the leaf cap at the extremes', () => {
    const s = new CertificateSearch(rec('bavencoffe-5'), 3, { maxDepth: 6, moduliUpTo: 2, maxLeaves: 50, maxD: 30000 }).runToEnd();
    expect(s.state).toBe('done');
    expect(s.leaves.length).toBeLessThan(400);
  });

  it('lays leaves out as disjoint intervals covering [0, 1)', () => {
    const s = new CertificateSearch(rec('tribonacci'), 5).runToEnd();
    const ivs = s.leaves.map((l) => leafInterval(l, s.T!, 5)).sort((a, b) => a.x0 - b.x0);
    let x = 0;
    for (const iv of ivs) {
      expect(iv.x0).toBeCloseTo(x, 9);
      x = iv.x1;
    }
    expect(x).toBeCloseTo(1, 9);
    s.leaves.forEach((l, i) => expect(leafInterval(l, s.T!, 5).depth).toBe(s.leaves[i].depth));
  });

  it('works for every demo prime on every example without throwing', () => {
    for (const id of ['fibonacci', 'berstel', 'tribonacci', 'lucas', 'order-five-wall']) {
      for (const p of PADIC_PRIMES) {
        const s = new CertificateSearch(rec(id), p, { maxD: 20000 }).runToEnd();
        expect(['done', 'unusable', 'too-long']).toContain(s.state);
      }
    }
  });
});

describe('the local side: moduli that never see a zero', () => {
  it('finds the smallest witnessing modulus for the zero-free examples', () => {
    expect(findWitness(local('lucas'), 100).witness).toMatchObject({ m: 5, period: 4 });
    expect(findWitness(local('two-three'), 100).witness).toMatchObject({ m: 19, period: 18 });
    expect(findWitness(local('fib-plus-two'), 100).witness).toMatchObject({ m: 8, period: 12 });
  });

  it('the examples are what they say', () => {
    const F = [0, 1];
    for (let i = 2; i < 40; i++) F.push(F[i - 1] + F[i - 2]);
    expect(terms(local('fib-plus-two'), 30).values.map(Number)).toEqual(F.slice(0, 30).map((f) => f + 2));
    expect(terms(local('fib-shifted'), 30).values.map(Number)).toEqual(F.slice(3, 33));
    expect(terms(local('two-three'), 20).values.map(Number)).toEqual(Array.from({ length: 20 }, (_, n) => 2 ** n + 3 ** n));
    expect(terms(local('repeated-root'), 20).values.map(Number)).toEqual(Array.from({ length: 20 }, (_, n) => (2 * n + 1) * 2 ** n));
    // F(n + 3) has its zero at n = −3, and no zero for n ≥ 0.
    expect(negativeZeros(local('fib-shifted'), 50)).toEqual([-3]);
    expect(zerosOf(terms(local('fib-shifted'), 200).values)).toEqual([]);
  });

  it('no modulus works for F(n + 3) or (2n + 1)·2ⁿ', () => {
    expect(findWitness(local('fib-shifted'), 120).witness).toBeNull();
    const rr = findWitness(local('repeated-root'), 120);
    expect(rr.witness).toBeNull();
    // Even moduli share a factor with a_k = −4, and every odd modulus o sees 2n + 1 ≡ 0.
    expect(rr.trials.filter((t) => t.m % 2 === 0).every((t) => t.verdict === 'not-coprime')).toBe(true);
    expect(rr.trials.filter((t) => t.m % 2 === 1).every((t) => t.verdict === 'zero')).toBe(true);
  });

  it('a sequence with a zero is zero modulo every m', () => {
    expect(findWitness(rec('berstel'), 80).witness).toBeNull();
    expect(tryModulus(rec('berstel'), 7).verdict).toBe('zero');
  });

  it('moduli lists are well formed at the extremes', () => {
    expect(moduliTo(1)).toEqual([]);
    expect(moduliTo(2)).toEqual([2]);
    expect(moduliTo(60)).toHaveLength(59);
  });
});

describe('a period beyond the cap', () => {
  it('is reported as too long, not as p dividing a_k', () => {
    const search = new CertificateSearch(makeRecurrence([0, 2, 10, -7, 3], [0, 1, 0, 0, 1]), 23, { maxD: 60000 });
    expect(search.state).toBe('too-long');
    const usable = new CertificateSearch(makeRecurrence([1, 1], [0, 1]), 5, { maxD: 60000 });
    expect(usable.state).toBe('running');
    const divides = new CertificateSearch(makeRecurrence([1, 3], [0, 1]), 3, { maxD: 60000 });
    expect(divides.state).toBe('unusable');
  });
});
