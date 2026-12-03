import { describe, expect, it, vi } from 'vitest';
import { cabs, cmul, complex, csub } from '@/lib/rh/complex';
import { makeRng } from '@/lib/rh/numerics';
import { EULER_GAMMA, mobius, primesUpTo } from '@/lib/rh/primes';
import { zeta, zetaReal } from '@/lib/rh/zeta';
import {
  DICTIONARY,
  MEISSEL_MERTENS,
  advancePrimeScan,
  arithmeticTable,
  closedForm,
  convolutionTerms,
  coprimeFraction,
  coprimePairCount,
  dirichletConvolve,
  dirichletSeries,
  dirichletSeriesMany,
  dirichletTailBound,
  eulerFactorProduct,
  eulerPartialProduct,
  factorise,
  gcd,
  independenceDensity,
  logDerivativeProfile,
  makePrimeScan,
  multiplyByEulerFactor,
  powerFreeCount,
  productTailBound,
  sameSequence,
  sampleCoprimeTuples,
  sievedSeriesSum,
  sumProductTrace,
  sumTailBound,
  totients,
  zetaLogDerivative,
  zetaPartialSum,
  zetaWithDerivative,
} from '@/lib/rh/dirichlet';

vi.setConfig({ testTimeout: 30_000 });

const SIX_OVER_PI_SQUARED = 6 / (Math.PI * Math.PI);

describe('the sum and the product', () => {
  it('the partial sum approaches ζ(s) from below, inside its tail bound', () => {
    for (const s of [2, 1.5]) {
      const target = zetaReal(s);
      for (const N of [10, 100, 10_000]) {
        const gap = target - zetaPartialSum(complex(s), N).re;
        expect(gap).toBeGreaterThan(0);
        expect(gap).toBeLessThanOrEqual(sumTailBound(s, N));
        // The integral bound is sharp to a factor (1 + 1/N)^(s−1).
        expect(gap).toBeGreaterThan(sumTailBound(s, N + 1));
      }
    }
    expect(zetaReal(2)).toBeCloseTo((Math.PI * Math.PI) / 6, 11);
  });

  it('the partial product approaches ζ(s) from below, inside its tail bound', () => {
    const primes = primesUpTo(10_000);
    for (const s of [2, 1.5]) {
      const target = zetaReal(s);
      for (const P of [10, 100, 10_000]) {
        const count = primes.filter((p) => p <= P).length;
        const product = eulerPartialProduct(complex(s), primes, count).re;
        const relative = target / product - 1;
        expect(relative).toBeGreaterThan(0);
        expect(relative).toBeLessThanOrEqual(productTailBound(s, P));
      }
    }
    // At s = 2 the primes up to 10⁴ give ζ(2) to better than one part in 10⁵.
    expect(eulerPartialProduct(complex(2), primes).re).toBeCloseTo(zetaReal(2), 4);
  });

  it('both agree with ζ at a complex point, inside the same bounds', () => {
    const s = complex(2, 7);
    const target = zeta(s);
    const primes = primesUpTo(5000);
    expect(cabs(csub(target, zetaPartialSum(s, 5000)))).toBeLessThanOrEqual(sumTailBound(2, 5000));
    const product = eulerPartialProduct(s, primes);
    expect(cabs(csub(target, product))).toBeLessThanOrEqual(cabs(product) * productTailBound(2, 5000));
    expect(cabs(csub(target, product))).toBeLessThan(1e-4);
  });

  it('the trace holds the same partial sums and products step by step', () => {
    const trace = sumProductTrace(1.5, 200);
    const primes = primesUpTo(200);
    expect(trace.sums[200]).toBeCloseTo(zetaPartialSum(complex(1.5), 200).re, 12);
    expect(trace.products[200]).toBeCloseTo(eulerPartialProduct(complex(1.5), primes).re, 12);
    expect(trace.products[1]).toBe(1);
    expect(trace.products[4]).toBe(trace.products[3]); // 4 is not prime: no new factor
    expect(trace.products[5]).toBeGreaterThan(trace.products[4]);
  });
});

describe('Euler’s proof as a sieve', () => {
  it('each step leaves exactly the terms coprime to the primes used', () => {
    const N = 5000;
    let coefficients = arithmeticTable('one', N);
    let modulus = 1;
    for (const p of [2, 3, 5, 7, 11]) {
      coefficients = multiplyByEulerFactor(coefficients, p);
      modulus *= p;
      for (let n = 1; n <= N; n++) expect(coefficients[n]).toBe(gcd(n, modulus) === 1 ? 1 : 0);
    }
  });

  it('after every prime up to N only the term 1 is left', () => {
    const N = 120;
    let coefficients = arithmeticTable('one', N);
    for (const p of primesUpTo(N)) coefficients = multiplyByEulerFactor(coefficients, p);
    expect(Array.from(coefficients).slice(1)).toEqual([1, ...new Array(N - 1).fill(0)]);
  });

  it('the sum of what is left equals ζ(s)·Π(1 − p^(−s)) to 1e-10', () => {
    const used = [2, 3, 5, 7];
    const N = 210 * 1000; // a multiple of every prime used
    let coefficients = arithmeticTable('one', N);
    for (const p of used) coefficients = multiplyByEulerFactor(coefficients, p);
    for (const s of [2, 1.5]) {
      const left = sievedSeriesSum(s, coefficients, used);
      expect(left.survivors).toBe((N * 48) / 210); // φ(210) = 48 residues in each block of 210
      expect(Math.abs(left.total - zetaReal(s) * eulerFactorProduct(s, used))).toBeLessThan(1e-10);
    }
  });

  it('multiplying by an Euler factor is Dirichlet convolution with (1, …, −1 at p, …)', () => {
    const N = 300;
    const d = arithmeticTable('d', N);
    const factor = new Float64Array(N + 1);
    factor[1] = 1;
    factor[3] = -1;
    expect(sameSequence(multiplyByEulerFactor(d, 3), dirichletConvolve(d, factor, N), N)).toBe(true);
  });

  it('factorises, and the factors multiply back', () => {
    expect(factorise(360)).toEqual([[2, 3], [3, 2], [5, 1]]);
    expect(factorise(1)).toEqual([]);
    expect(factorise(97)).toEqual([[97, 1]]);
    for (let n = 2; n <= 2000; n++) {
      expect(factorise(n).reduce((m, [p, e]) => m * p ** e, 1)).toBe(n);
    }
  });
});

describe('Mertens’ theorems', () => {
  const scan = makePrimeScan(1_000_000);
  while (advancePrimeScan(scan, 50));
  const last = scan.samples[scan.samples.length - 1];

  it('the segmented sieve counts π(x) correctly', () => {
    expect(last.x).toBe(1_000_000);
    expect(last.primeCount).toBe(78_498);
    const at = (x: number) => scan.samples.find((sample) => sample.x === x)?.primeCount;
    expect(at(10)).toBe(4);
    expect(at(100)).toBe(25);
    expect(at(1000)).toBe(168);
    expect(at(100_000)).toBe(9592);
  });

  it('agrees with a direct sum over a plain sieve', () => {
    const primes = primesUpTo(1_000_000);
    let reciprocal = 0;
    let product = 1;
    for (const p of primes) {
      reciprocal += 1 / p;
      product *= 1 - 1 / p;
    }
    expect(last.reciprocalSum).toBeCloseTo(reciprocal, 12);
    expect(last.product).toBeCloseTo(product, 12);
  });

  it('second theorem: Σ 1/p = ln ln x + M to 1e-3 at 10⁶', () => {
    expect(Math.abs(last.reciprocalSum - (Math.log(Math.log(1e6)) + MEISSEL_MERTENS))).toBeLessThan(1e-3);
    expect(MEISSEL_MERTENS).toBeCloseTo(0.2614972128, 10);
  });

  it('third theorem: Π(1 − 1/p) = e^(−γ)/ln x to 1% at 10⁶', () => {
    const predicted = Math.exp(-EULER_GAMMA) / Math.log(1e6);
    expect(Math.abs(last.product / predicted - 1)).toBeLessThan(0.01);
  });

  it('first theorem: Σ ln p / p stays within 2 of ln x', () => {
    for (const sample of scan.samples) {
      expect(Math.abs(sample.logSum - Math.log(sample.x))).toBeLessThan(2);
    }
  });

  it('the independence heuristic overcounts primes by 2e^(−γ)', () => {
    const primes = primesUpTo(1100);
    const x = 1e6;
    const ratio = independenceDensity(x, primes) * Math.log(x);
    expect(Math.abs(ratio - 2 * Math.exp(-EULER_GAMMA))).toBeLessThan(0.02);
    expect(ratio).toBeGreaterThan(1.1);
  });
});

describe('sharing no factor', () => {
  const mu = mobius(1000);

  it('counts coprime pairs in a 1000 × 1000 box exactly, within 0.002 of 6/π²', () => {
    let brute = 0;
    for (let a = 1; a <= 1000; a++) for (let b = 1; b <= 1000; b++) if (gcd(a, b) === 1) brute++;
    expect(coprimePairCount(1000, mu)).toBe(brute);
    expect(brute).toBe(608_383);
    // The same count from Euler's φ: 2·Σ φ(n) − 1.
    const phi = totients(1000);
    let sum = 0;
    for (let n = 1; n <= 1000; n++) sum += phi[n];
    expect(2 * sum - 1).toBe(brute);
    expect(coprimeFraction(1000, 2, mu)).toBeCloseTo(brute / 1e6, 12);
    expect(Math.abs(brute / 1e6 - SIX_OVER_PI_SQUARED)).toBeLessThan(0.002);
  });

  it('k numbers at once share no factor with probability 1/ζ(k)', () => {
    let brute = 0;
    for (let a = 1; a <= 40; a++) for (let b = 1; b <= 40; b++) for (let c = 1; c <= 40; c++) if (gcd(gcd(a, b), c) === 1) brute++;
    expect(coprimeFraction(40, 3, mu) * 40 ** 3).toBeCloseTo(brute, 6);
    for (const k of [2, 3, 4, 5]) {
      expect(Math.abs(coprimeFraction(1000, k, mu) - 1 / zetaReal(k))).toBeLessThan(0.002);
    }
  });

  it('a seeded sample lands within 4 standard errors', () => {
    for (const k of [2, 3]) {
      const samples = 40_000;
      const p = 1 / zetaReal(k);
      const hits = sampleCoprimeTuples(makeRng(7 + k), k, 1_000_000, samples);
      const standardError = Math.sqrt((p * (1 - p)) / samples);
      expect(Math.abs(hits / samples - p)).toBeLessThan(4 * standardError);
    }
  });

  it('squarefree and k-th-power-free numbers have the same densities', () => {
    const absMu = arithmeticTable('absMu', 100_000);
    let direct = 0;
    for (let n = 1; n <= 100_000; n++) direct += absMu[n];
    expect(powerFreeCount(100_000, 2, mu)).toBe(direct);
    expect(direct).toBe(60_794);
    expect(Math.abs(direct / 1e5 - SIX_OVER_PI_SQUARED)).toBeLessThan(1e-3);
    let cubeFree = 0;
    for (let n = 1; n <= 10_000; n++) {
      if (factorise(n).every(([, e]) => e < 3)) cubeFree++;
    }
    expect(powerFreeCount(10_000, 3, mu)).toBe(cubeFree);
    expect(Math.abs(cubeFree / 1e4 - 1 / zetaReal(3))).toBeLessThan(1e-3);
  });
});

describe('arithmetic functions and convolution', () => {
  const N = 500;
  const table = (id: Parameters<typeof arithmeticTable>[0]) => arithmeticTable(id, N);

  it('known values', () => {
    expect(Array.from(table('d')).slice(1, 13)).toEqual([1, 2, 2, 3, 2, 4, 2, 4, 3, 4, 2, 6]);
    expect(Array.from(table('sigma')).slice(1, 13)).toEqual([1, 3, 4, 7, 6, 12, 8, 15, 13, 18, 12, 28]);
    expect(Array.from(table('phi')).slice(1, 13)).toEqual([1, 1, 2, 2, 4, 2, 6, 4, 6, 4, 10, 4]);
    expect(Array.from(table('mu')).slice(1, 13)).toEqual([1, -1, -1, 0, -1, 1, -1, 0, 0, 1, -1, 0]);
    expect(Array.from(table('liouville')).slice(1, 13)).toEqual([1, -1, -1, 1, -1, 1, -1, -1, 1, 1, -1, -1]);
    expect(table('lambda')[8]).toBeCloseTo(Math.log(2), 14);
    expect(table('lambda')[12]).toBe(0);
  });

  it('μ ∗ 1 is the identity, φ ∗ 1 = n and d = 1 ∗ 1, for n ≤ 500', () => {
    expect(sameSequence(dirichletConvolve(table('mu'), table('one'), N), table('unit'), N)).toBe(true);
    expect(sameSequence(dirichletConvolve(table('phi'), table('one'), N), table('n'), N)).toBe(true);
    expect(sameSequence(dirichletConvolve(table('one'), table('one'), N), table('d'), N)).toBe(true);
  });

  it('further identities: Λ ∗ 1 = ln n, σ = n ∗ 1, λ ∗ |μ| is the identity', () => {
    expect(sameSequence(dirichletConvolve(table('lambda'), table('one'), N), table('log'), N)).toBe(true);
    expect(sameSequence(dirichletConvolve(table('n'), table('one'), N), table('sigma'), N)).toBe(true);
    expect(sameSequence(dirichletConvolve(table('liouville'), table('absMu'), N), table('unit'), N)).toBe(true);
    expect(sameSequence(table('d'), table('sigma'), N)).toBe(false);
  });

  it('lists the terms of a convolution divisor by divisor', () => {
    const terms = convolutionTerms(table('mu'), table('n'), 12);
    expect(terms.map((t) => t.d)).toEqual([1, 2, 3, 4, 6, 12]);
    expect(terms.reduce((sum, t) => sum + t.a * t.b, 0)).toBe(table('phi')[12]); // μ ∗ n = φ
  });
});

describe('ζ′ from the Euler–Maclaurin formula', () => {
  it('−ζ′/ζ at s = 2 equals 0.5699609930945… to 1e-8', () => {
    expect(Math.abs(-zetaLogDerivative(complex(2)).re - 0.5699609930945)).toBeLessThan(1e-8);
    expect(zetaWithDerivative(complex(2)).derivative.re).toBeCloseTo(-0.9375482543158438, 9);
  });

  it('returns the same ζ as the core and matches a centred difference', () => {
    for (const s of [complex(2), complex(1.2, 30), complex(3, -14), complex(0.5, 20), complex(1.5, 60)]) {
      const { value, derivative } = zetaWithDerivative(s);
      expect(cabs(csub(value, zeta(s)))).toBeLessThan(1e-10);
      const h = 1e-4;
      const difference = csub(zeta(complex(s.re + h, s.im)), zeta(complex(s.re - h, s.im)));
      expect(cabs(csub(derivative, complex(difference.re / (2 * h), difference.im / (2 * h))))).toBeLessThan(1e-6);
    }
  });

  it('|ζ′/ζ| along σ = 1.2 has bumps at the first zeros', () => {
    const points = 601;
    const profile = logDerivativeProfile(1.2, 60, points);
    const at = (t: number) => profile[Math.round((t / 60) * (points - 1))];
    for (const zero of [14.134725, 21.02204, 25.010858]) {
      expect(at(zero)).toBeGreaterThan(at(zero - 2.5));
      expect(at(zero)).toBeGreaterThan(at(zero + 2));
    }
    expect(profile[0]).toBeCloseTo(-zetaLogDerivative(complex(1.2)).re, 12);
  });
});

describe('the dictionary', () => {
  // Truncation: 10⁵ terms. At Re s ≥ 4 the worst tail bound (σ(n), growth n(1 + ln n)) is below 1e-8.
  const TERMS = 100_000;
  const points = [complex(4, 1), complex(4.5, -3), complex(6, 10)];

  it('every row agrees with its closed form at three complex points to 1e-6', () => {
    for (const row of DICTIONARY) {
      const a = arithmeticTable(row.id, TERMS);
      for (const s of points) {
        const bound = dirichletTailBound(row.growth, s.re, TERMS);
        expect(bound).toBeLessThan(1e-6);
        const gap = cabs(csub(dirichletSeries(a, s), closedForm(row.id, s)));
        expect(gap).toBeLessThan(1e-6);
        expect(gap).toBeLessThanOrEqual(bound + 1e-11);
      }
    }
  });

  it('the growth bounds hold term by term', () => {
    for (const row of DICTIONARY) {
      const a = arithmeticTable(row.id, 20_000);
      let violations = 0;
      for (let n = 1; n <= 20_000; n++) {
        const cap = row.growth.constant * Math.pow(n, row.growth.power) * (row.growth.log ? 1 + Math.log(n) : 1);
        if (Math.abs(a[n]) > cap * (1 + 1e-12)) violations++;
      }
      expect(violations).toBe(0);
    }
  });

  it('evaluating several series together gives the same values as one at a time', () => {
    const s = complex(2.5, -6);
    const tables = DICTIONARY.map((row) => arithmeticTable(row.id, 3000));
    const together = dirichletSeriesMany(tables, s, 3000);
    tables.forEach((table, j) => {
      expect(cabs(csub(together[j], dirichletSeries(table, s)))).toBeLessThan(1e-12);
    });
  });

  it('near the edge of convergence the error stays inside the stated tail bound', () => {
    const terms = 20_000;
    for (const row of DICTIONARY) {
      const a = arithmeticTable(row.id, terms);
      for (const s of [complex(row.abscissa + 0.5, 2), complex(row.abscissa + 0.2, -9)]) {
        const gap = cabs(csub(dirichletSeries(a, s), closedForm(row.id, s)));
        expect(gap).toBeLessThanOrEqual(dirichletTailBound(row.growth, s.re, terms));
      }
      expect(dirichletTailBound(row.growth, row.abscissa, terms)).toBe(Infinity);
    }
  });

  it('the series of a convolution is the product of the series', () => {
    const terms = 50_000;
    const s = complex(4, 2);
    const mu = arithmeticTable('mu', terms);
    const sigma = arithmeticTable('sigma', terms);
    const product = dirichletSeries(dirichletConvolve(mu, sigma, terms), s);
    expect(cabs(csub(product, cmul(closedForm('mu', s), closedForm('sigma', s))))).toBeLessThan(1e-8);
    expect(cabs(csub(product, closedForm('n', s)))).toBeLessThan(1e-8); // μ ∗ σ = n ↔ ζ(s − 1)
    const log = arithmeticTable('log', terms);
    expect(cabs(csub(dirichletSeries(log, s), closedForm('log', s)))).toBeLessThan(1e-8); // ln n ↔ −ζ′(s)
    expect(closedForm('unit', s)).toEqual(complex(1));
  });
});
