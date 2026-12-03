import { describe, expect, it } from 'vitest';
import {
  CATALAN,
  addRational,
  advanceBsdRun,
  bsdGrowthExponent,
  chi4,
  completedPartialSum,
  createBsdRun,
  digitCount,
  dirichletBeta,
  eulerSeries,
  expandEulerProduct,
  fitLine,
  formatFraction,
  fraction,
  fractionToNumber,
  localFactor,
  onCurveRational,
  partialProducts,
  partialSums,
  pointCountsAtPrime,
  primePowerCoefficient,
  rationalMultiples,
  rationalPoint,
  reduceRationalPoint,
  seriesTarget,
  signChanges,
  vanishingSlope,
  zeta,
  type SeriesKind,
} from '@/lib/langlands/euler-products';
import { primesUpTo } from '@/lib/langlands/arith';
import { countPoints, getCurve, multiplyPoint } from '@/lib/langlands/elliptic';
import { completedL, criticalZeros, hardyZ, lDataFor, lValue } from '@/lib/langlands/lfunction';

const RANK_CURVES = ['11a', '37a', '389a', '5077a'];

/** Largest prime factor of n by trial division (1 for n = 1). */
function largestPrimeFactor(n: number): number {
  let largest = 1;
  for (let d = 2; d * d <= n; d++) {
    while (n % d === 0) {
      largest = d;
      n /= d;
    }
  }
  return n > 1 ? n : largest;
}

describe('exact targets', () => {
  it('reproduces ζ(2), ζ(4), L(1, χ) = π/4, Catalan and L(3, χ) = π³/32', () => {
    expect(zeta(2)).toBeCloseTo(Math.PI ** 2 / 6, 13);
    expect(zeta(4)).toBeCloseTo(Math.PI ** 4 / 90, 13);
    expect(zeta(6)).toBeCloseTo(Math.PI ** 6 / 945, 13);
    expect(dirichletBeta(1)).toBeCloseTo(Math.PI / 4, 13);
    expect(dirichletBeta(2)).toBeCloseTo(0.9159655942, 10);
    expect(dirichletBeta(2)).toBeCloseTo(CATALAN, 13);
    expect(dirichletBeta(3)).toBeCloseTo(Math.PI ** 3 / 32, 13);
  });

  it('is continuous through s = 1 for the character', () => {
    expect(Math.abs(dirichletBeta(1 + 1e-7) - dirichletBeta(1))).toBeLessThan(1e-7);
    expect(Math.abs(dirichletBeta(1 - 1e-7) - dirichletBeta(1))).toBeLessThan(1e-7);
  });

  it('has the character mod 4 right', () => {
    expect([0, 1, 2, 3, 4, 5, 7, -1].map(chi4)).toEqual([0, 1, 0, -1, 0, 1, -1, -1]);
  });
});

describe('a sum is a product', () => {
  const X = 5000;
  // [kind, s, exact value, tolerance for the sum, tolerance for the product] at X = 5000.
  const cases: [SeriesKind, number, number, number, number][] = [
    ['zeta', 2, Math.PI ** 2 / 6, 3e-4, 1e-4],
    ['zeta', 4, Math.PI ** 4 / 90, 1e-10, 1e-10],
    ['chi4', 1, Math.PI / 4, 2e-4, 3e-3],
    ['chi4', 2, CATALAN, 1e-7, 1e-6],
  ];
  it.each(cases)('%s at s = %d: partial sums and products reach the exact value', (kind, s, exact, sumTol, prodTol) => {
    const series = eulerSeries(kind, X);
    expect(seriesTarget(series, s)).toBeCloseTo(exact, 12);
    const sums = partialSums(series, s, X);
    const products = partialProducts(series, s, X);
    expect(Math.abs(sums[X] - exact)).toBeLessThan(sumTol);
    expect(Math.abs(products[X] - exact)).toBeLessThan(prodTol);
  });

  it('gets closer as more terms are taken (ζ(2))', () => {
    const series = eulerSeries('zeta', X);
    const sums = partialSums(series, 2, X);
    const products = partialProducts(series, 2, X);
    const exact = Math.PI ** 2 / 6;
    for (const [a, b] of [[10, 100], [100, 1000], [1000, 5000]]) {
      expect(Math.abs(sums[b] - exact)).toBeLessThan(Math.abs(sums[a] - exact));
      expect(Math.abs(products[b] - exact)).toBeLessThan(Math.abs(products[a] - exact));
    }
  });

  it.each(['11a', '37a'])('%s: sum over n and product over p agree with lValue at s = 2 and 3', (label) => {
    const series = eulerSeries('curve', X, label);
    const data = lDataFor(label);
    for (const [s, tol] of [[2, 5e-5], [3, 1e-7]]) {
      const target = lValue(data, s);
      expect(seriesTarget(series, s)).toBe(target);
      expect(Math.abs(partialSums(series, s, X)[X] - target)).toBeLessThan(tol);
      expect(Math.abs(partialProducts(series, s, X)[X] - target)).toBeLessThan(tol);
    }
  });

  it('uses the right local factor at good and bad primes', () => {
    const e = eulerSeries('curve', 100, '11a');
    expect(e.badPrimes).toEqual([11]);
    const s = 2;
    // a_2 = −2 at the good prime 2: 1 + 2·2^(−s) + 2^(1−2s).
    const two = localFactor(e, 2, s);
    expect(two.coefficient).toBe(-2);
    expect(two.bad).toBe(false);
    expect(two.denominator).toBeCloseTo(1 + 2 / 4 + 2 / 16, 14);
    // a_11 = 1 at the bad prime: 1 − 11^(−s), no quadratic term.
    const eleven = localFactor(e, 11, s);
    expect(eleven.coefficient).toBe(1);
    expect(eleven.bad).toBe(true);
    expect(eleven.denominator).toBeCloseTo(1 - 1 / 121, 14);
    const chi = eulerSeries('chi4', 100);
    expect(localFactor(chi, 2, s).value).toBe(1);
    expect(localFactor(chi, 3, s).denominator).toBeCloseTo(1 + 1 / 9, 14);
    expect(localFactor(chi, 5, s).denominator).toBeCloseTo(1 - 1 / 25, 14);
    // the running product is the product of the factors
    let product = 1;
    for (const p of primesUpTo(100)) product *= localFactor(e, p, s).value;
    expect(partialProducts(e, s, 100)[100]).toBeCloseTo(product, 14);
  });
});

describe('expanding the product', () => {
  it('produces exactly the P-smooth numbers, each once', () => {
    const bound = 3000;
    const series = eulerSeries('zeta', bound);
    for (const P of [2, 3, 5, 7, 13]) {
      const { ways, coefficient } = expandEulerProduct(series, primesUpTo(P), bound);
      for (let n = 1; n <= bound; n++) {
        const smooth = largestPrimeFactor(n) <= P;
        expect(ways[n]).toBe(smooth ? 1 : 0);
        expect(coefficient[n]).toBe(smooth ? 1 : 0);
      }
    }
  });

  it('gives back the Dirichlet coefficients χ(n) and a(n) at smooth n', () => {
    const bound = 2000;
    for (const series of [eulerSeries('chi4', bound), eulerSeries('curve', bound, '11a'), eulerSeries('curve', bound, '37a')]) {
      const primes = primesUpTo(13);
      const { ways, coefficient } = expandEulerProduct(series, primes, bound);
      for (let n = 1; n <= bound; n++) {
        if (largestPrimeFactor(n) <= 13) {
          expect(ways[n]).toBe(1);
          // adding 0 turns −0 into +0
          expect(coefficient[n] + 0).toBe(series.coefficients[n] + 0);
        } else {
          expect(ways[n]).toBe(0);
        }
      }
    }
  });

  it('expands a local factor into the prime-power coefficients', () => {
    const e = eulerSeries('curve', 2000, '11a');
    for (const p of [2, 3, 5, 11]) {
      for (let k = 0, q = 1; q <= 2000; k++, q *= p) expect(primePowerCoefficient(e, p, k)).toBe(q === 1 ? 1 : e.coefficients[q]);
    }
  });
});

describe('the mirror and the zeros', () => {
  it('Λ(s) = w·Λ(2 − s) at random complex points', () => {
    let seed = 12345;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (const label of RANK_CURVES) {
      const data = lDataFor(label);
      for (let i = 0; i < 12; i++) {
        const sigma = -1 + 4 * random();
        const t = -10 + 20 * random();
        const a = completedL(data, sigma, t);
        const b = completedL(data, 2 - sigma, -t);
        const scale = Math.hypot(a.re, a.im) + 1e-12;
        expect(Math.abs(a.re - data.rootNumber * b.re) / scale).toBeLessThan(1e-9);
        expect(Math.abs(a.im - data.rootNumber * b.im) / scale).toBeLessThan(1e-9);
      }
    }
  });

  it('Z(t) changes sign at each reported zero, and a sampled grid finds the same zeros', () => {
    for (const label of RANK_CURVES) {
      const data = lDataFor(label);
      const zeros = criticalZeros(data, 0.05, 18);
      expect(zeros.length).toBeGreaterThan(5);
      for (const z of zeros) expect(hardyZ(data, z - 0.01) * hardyZ(data, z + 0.01)).toBeLessThan(0);
      const samples: number[] = [];
      for (let i = 0; i <= 359; i++) samples.push(hardyZ(data, 0.05 + i * 0.05));
      const brackets = signChanges(samples);
      expect(brackets.length).toBe(zeros.length);
      brackets.forEach((i, k) => {
        expect(zeros[k]).toBeGreaterThanOrEqual(0.05 + i * 0.05 - 1e-9);
        expect(zeros[k]).toBeLessThanOrEqual(0.05 + (i + 1) * 0.05 + 1e-9);
      });
    }
    expect(criticalZeros(lDataFor('11a'), 0.05, 18)[0]).toBeCloseTo(6.3626, 3);
    expect(criticalZeros(lDataFor('37a'), 0.05, 18)[0]).toBeCloseTo(5.0032, 3);
  });

  it('the dressed Dirichlet sum matches Λ to the right of 3/2 and not at the left', () => {
    for (const label of RANK_CURVES) {
      const data = lDataFor(label);
      const coefficients = eulerSeries('curve', 1000, label).coefficients;
      const at = (s: number, m: number) => completedPartialSum(data.conductor, coefficients, s, m);
      const exact = completedL(data, 2.5).re;
      expect(Math.abs(at(2.5, 1000) - exact) / Math.abs(exact)).toBeLessThan(1e-3);
      expect(Math.abs(at(2.5, 1000) - exact)).toBeLessThan(Math.abs(at(2.5, 10) - exact));
      // At s = 0.25 the three truncations disagree with each other by far more than Λ is large.
      const left = [10, 100, 1000].map((m) => at(0.25, m));
      const spread = Math.max(...left) - Math.min(...left);
      expect(spread).toBeGreaterThan(5 * Math.abs(completedL(data, 0.25).re));
    }
  });
});

describe('vanishing at the centre', () => {
  it('|L(E, 1 + h)| shrinks like h to the power of the rank', () => {
    RANK_CURVES.forEach((label, rank) => {
      expect(getCurve(label).rank).toBe(rank);
      expect(Math.abs(vanishingSlope(lDataFor(label)) - rank)).toBeLessThan(0.05);
    });
  });

  it('fits a line', () => {
    const { slope, intercept } = fitLine([0, 1, 2, 3], [1, 3, 5, 7]);
    expect(slope).toBeCloseTo(2, 12);
    expect(intercept).toBeCloseTo(1, 12);
  });

  it('counts points for several curves at once, as countPoints does', () => {
    const curves = RANK_CURVES.map((l) => getCurve(l).curve);
    for (const p of primesUpTo(300)) {
      expect(pointCountsAtPrime(curves, p)).toEqual(curves.map((E) => countPoints(E, p)));
    }
  });

  it('the product of N_p / p grows faster the higher the rank', () => {
    const run = createBsdRun(RANK_CURVES, 30000);
    // in slices, as the demo does
    let more = true;
    let slices = 0;
    while (more) {
      more = advanceBsdRun(run, 20);
      slices++;
    }
    expect(slices).toBeGreaterThan(1);
    expect(run.done).toBe(run.primes.length);
    // direct check of the product at X = 100 for 37a
    const E = getCurve('37a').curve;
    let direct = 1;
    for (const p of primesUpTo(100)) if (p !== 37) direct *= countPoints(E, p) / p;
    const i100 = run.primes.indexOf(97);
    expect(Math.exp(run.logProducts[1][i100])).toBeCloseTo(direct, 10);

    const slopes = RANK_CURVES.map((_, c) => bsdGrowthExponent(run, c, 1000, 30000).slope);
    // Measured: about 0.12, 1.10, 2.05, 3.67. The fit wobbles, so the bounds are loose.
    for (let c = 1; c < slopes.length; c++) expect(slopes[c]).toBeGreaterThan(slopes[c - 1] + 0.5);
    slopes.forEach((slope, rank) => expect(Math.abs(slope - rank)).toBeLessThan(0.75));
  });
});

describe('rational points', () => {
  it('multiples of (0, 0) on 37a lie on the curve exactly and reduce to multiplyPoint', () => {
    const E = getCurve('37a').curve;
    const P = rationalPoint(0, 0);
    const multiples = rationalMultiples(E, P, 30);
    expect(multiples[0]).toEqual(P);
    for (const Q of multiples) expect(onCurveRational(E, Q)).toBe(true);
    // published x-coordinates of P … 8P
    expect(multiples.slice(0, 8).map((Q) => (Q ? formatFraction(Q.x) : '∞'))).toEqual(['0', '1', '−1', '2', '1/4', '6', '−5/9', '21/25']);
    for (const p of [2, 3, 5, 7, 11, 13, 23, 29, 101, 1009]) {
      multiples.forEach((Q, i) => {
        expect(reduceRationalPoint(Q, p)).toEqual(multiplyPoint(E, i + 1, { x: 0, y: 0 }, p));
      });
    }
  });

  it('(0, 0) has infinite order on 37a: thirteen distinct multiples, none the identity', () => {
    const E = getCurve('37a').curve;
    const multiples = rationalMultiples(E, rationalPoint(0, 0), 13);
    const seen = new Set(multiples.map((Q) => (Q ? `${Q.x.num}/${Q.x.den},${Q.y.num}/${Q.y.den}` : 'O')));
    expect(seen.has('O')).toBe(false);
    expect(seen.size).toBe(13);
    // denominators grow
    const last = multiples[12];
    expect(last && digitCount(last.x.den)).toBeGreaterThan(3);
  });

  it('(0, 0) has order 5 on 11a', () => {
    const E = getCurve('11a').curve;
    const multiples = rationalMultiples(E, rationalPoint(0, 0), 6);
    expect(multiples[4]).toBeNull();
    expect(multiples[5]).toEqual(rationalPoint(0, 0));
    expect(multiples.slice(0, 4).map((Q) => Q && [Number(Q.x.num), Number(Q.y.num)])).toEqual([[0, 0], [1, -1], [1, 0], [0, -1]]);
    for (const Q of multiples) expect(onCurveRational(E, Q)).toBe(true);
  });

  it('adds points on 389a and 5077a exactly', () => {
    const cases: [string, [number, number], [number, number]][] = [
      ['389a', [0, 0], [-1, 1]],
      ['5077a', [0, 2], [1, 0]],
    ];
    for (const [label, p, q] of cases) {
      const E = getCurve(label).curve;
      const P = rationalPoint(p[0], p[1]);
      const Q = rationalPoint(q[0], q[1]);
      expect(onCurveRational(E, P)).toBe(true);
      expect(onCurveRational(E, Q)).toBe(true);
      const sum = addRational(E, P, Q);
      expect(onCurveRational(E, sum)).toBe(true);
      expect(addRational(E, Q, P)).toEqual(sum);
      const multiples = rationalMultiples(E, P, 13);
      expect(multiples.every((R) => R !== null && onCurveRational(E, R))).toBe(true);
      expect(new Set(multiples.map((R) => R && `${R.x.num}/${R.x.den},${R.y.num}`)).size).toBe(13);
    }
  });

  it('handles fractions', () => {
    expect(fraction(6, -4)).toEqual({ num: BigInt(-3), den: BigInt(2) });
    expect(formatFraction(fraction(-5, 9))).toBe('−5/9');
    expect(formatFraction(fraction(BigInt('123456789012345678901234567890'), 1), 10)).toBe('1234…7890');
    expect(fractionToNumber(fraction(BigInt('100000000000000000000000000001'), BigInt('300000000000000000000000000000')))).toBeCloseTo(1 / 3, 12);
    expect(digitCount(BigInt(-1234))).toBe(4);
  });
});
