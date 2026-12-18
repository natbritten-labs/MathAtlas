import { describe, expect, it } from 'vitest';
import { doublingMultiply, euclidStepCount, euclidSteps, fibonacciUpTo, gcdBrute, lameBound, parseWhole, subtractiveEuclid } from '@/lib/algorithms/core/euclid';
import { fitGrowth, GROWTH_MODELS, growthModel, largestSizeWithin, log10Factorial, logLogSlope, PROGRAMS } from '@/lib/algorithms/core/growth';
import { auditVariant, binarySearch, interpolationSearch, linearSearch, sortedKeys } from '@/lib/algorithms/core/search';
import { seededRng } from '@/lib/algorithms/core/random';

describe('Euclid', () => {
  it('agrees with brute force and keeps gcd invariant at every step', () => {
    for (let a = 0; a <= 60; a++)
      for (let b = 0; b <= 60; b++) {
        const { steps, gcd } = euclidSteps(a, b);
        expect(gcd).toBe(gcdBrute(a, b));
        for (const s of steps) {
          expect(gcdBrute(s.a, s.b)).toBe(gcd);
          expect(s.a).toBe(s.quotient * s.b + s.remainder);
          expect(s.remainder).toBeLessThan(s.b);
        }
        expect(subtractiveEuclid(a, b).gcd).toBe(gcd);
        expect(euclidStepCount(a, b)).toBe(steps.length);
      }
  });

  it('meets Lamé’s bound, with consecutive Fibonacci numbers as the worst case', () => {
    for (let b = 1; b <= 400; b++) for (let a = b; a <= 400; a++) expect(euclidStepCount(a, b)).toBeLessThanOrEqual(lameBound(b));
    const f = fibonacciUpTo(1e15);
    for (let k = 2; k + 1 < f.length; k++) expect(euclidStepCount(f[k + 1], f[k])).toBe(lameBound(f[k]));
    expect(lameBound(1)).toBe(1);
    expect(lameBound(2)).toBe(2);
    expect(lameBound(10 ** 15)).toBeLessThan(5 * 16);
  });

  it('subtractive Euclid counts a + b-ish steps and gives up at the cap', () => {
    expect(subtractiveEuclid(1000, 1).subtractions).toBe(999);
    expect(subtractiveEuclid(10 ** 9, 1, 1000).finished).toBe(false);
  });

  it('multiplies by doubling and halving with the invariant acc + x·y = a·b', () => {
    for (const [a, b] of [
      [0, 5],
      [13, 11],
      [123456, 789012],
      [2 ** 26, 2 ** 26 - 1],
    ]) {
      const { steps, product } = doublingMultiply(a, b);
      expect(product).toBe(BigInt(a) * BigInt(b));
      for (const s of steps) expect(BigInt(s.acc) + BigInt(s.x) * BigInt(s.y)).toBe(BigInt(a) * BigInt(b));
      expect(steps.length).toBe(b === 0 ? 0 : Math.floor(Math.log2(b)) + 1);
    }
  });

  it('parses whole numbers and rejects everything else', () => {
    expect(parseWhole(' 1,234 ')).toEqual({ value: 1234 });
    for (const bad of ['', '-1', '3.5', 'abc', '1e9', '99999999999999999999']) expect('error' in parseWhole(bad)).toBe(true);
  });
});

describe('growth', () => {
  it('counts lines the way the closed forms say', () => {
    const get = (id: string) => PROGRAMS.find((p) => p.id === id)!;
    expect(get('sum').run(1000)[2]).toBe(1000);
    expect(get('pairs').run(100)[3]).toBe(4950);
    expect(get('triples').run(30)[4]).toBe((30 * 29 * 28) / 6);
    expect(get('subsets').run(10)[0]).toBe(1024);
    for (const n of [1, 2, 7, 1000, 1024]) expect(get('search').run(n)[2]).toBe(Math.floor(Math.log2(n)) + 1);
  });

  it('identifies the growth rate of every program from its measured counts', () => {
    const expected: Record<string, string> = { sum: 'n', search: 'log', pairs: 'n2', merge: 'nlogn', triples: 'n3', subsets: '2n' };
    for (const p of PROGRAMS) {
      const ns = p.id === 'subsets' ? [6, 8, 10, 12, 14, 16] : [8, 16, 32, 64, 128, 256].map((n) => Math.min(n * (p.id === 'triples' ? 1 : 4), p.maxN));
      const points = ns.map((n) => ({ n, count: p.run(n)[p.basic] }));
      expect(fitGrowth(points)[0].model.id).toBe(expected[p.id]);
    }
  });

  it('finds the slope of a power law', () => {
    const pts = [10, 20, 40, 80].map((n) => ({ n, count: 3 * n ** 2.5 }));
    expect(logLogSlope(pts)).toBeCloseTo(2.5, 10);
    expect(Number.isNaN(logLogSlope([]))).toBe(true);
  });

  it('computes the largest problem size within a budget', () => {
    expect(largestSizeWithin(growthModel('n'), 1e9)).toBe(1e9);
    expect(largestSizeWithin(growthModel('n2'), 1e9)).toBe(31622);
    expect(largestSizeWithin(growthModel('2n'), 1e9)).toBe(29);
    expect(largestSizeWithin(growthModel('nfact'), 1e9)).toBe(12);
    expect(largestSizeWithin(growthModel('1'), 1e9)).toBe(Infinity);
    expect(log10Factorial(10)).toBeCloseTo(Math.log10(3628800), 10);
    for (const m of GROWTH_MODELS) expect(Number.isFinite(m.log10(1e6))).toBe(true);
  });
});

describe('searching', () => {
  const a = Array.from({ length: 37 }, (_, i) => 3 * i + 1);

  it('binary search finds every present value and rejects every gap, in ⌊log₂ n⌋ + 1 probes', () => {
    for (let t = -2; t <= 115; t++) {
      const r = binarySearch(a, t);
      const truth = a.indexOf(t);
      expect(r.index).toBe(truth);
      expect(linearSearch(a, t).index).toBe(truth);
      expect(r.probes.length).toBeLessThanOrEqual(Math.floor(Math.log2(a.length)) + 1);
    }
  });

  it('each classic bug fails the way it should', () => {
    expect(auditVariant(a, 'correct')).toMatchObject({ missed: [], looped: [], wrong: [] });
    expect(auditVariant(a, 'hi-equals-mid').looped.length).toBeGreaterThan(0);
    expect(auditVariant(a, 'lo-equals-mid').looped.length).toBeGreaterThan(0);
    const strict = auditVariant(a, 'strict-loop');
    expect(strict.looped).toEqual([]);
    expect(strict.missed.length).toBeGreaterThan(0);
    expect(auditVariant([], 'correct').tried).toBe(0);
    expect(binarySearch([], 5).outcome).toBe('absent');
  });

  it('interpolation search agrees with binary search and probes far less on uniform keys', () => {
    const rng = seededRng(1);
    const keys = [...new Set(sortedKeys(100000, 'uniform', rng))];
    let probes = 0;
    for (let k = 0; k < 500; k++) {
      const t = keys[Math.floor(rng() * keys.length)];
      const r = interpolationSearch(keys, t);
      expect(keys[r.index]).toBe(t);
      probes += r.probes.length;
    }
    expect(probes / 500).toBeLessThan(6);
    const exp = [...new Set(sortedKeys(2000, 'exponential', rng))];
    for (const t of exp.slice(0, 200)) expect(exp[interpolationSearch(exp, t).index]).toBe(t);
    expect(interpolationSearch(exp, -5).outcome).toBe('absent');
    expect(interpolationSearch([4, 4, 4], 4).outcome).toBe('found');
  });
});
