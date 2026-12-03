import { describe, expect, it } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import { getCurve, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { extensionField } from '@/lib/langlands/finite-fields';
import { polyMul, reducePoly } from '@/lib/langlands/polymod';
import { factorMod } from '@/lib/langlands/reciprocity';
import {
  IDENTITY2,
  MONODROMY,
  RIEMANN_ZEROS,
  circleDeviation,
  codeOfPoly,
  completedSquareCubic,
  countIrreducibles,
  countPointsBase,
  countPointsCubic,
  countPointsQuadratic,
  createQuadraticCounter,
  crossingLetters,
  divisors,
  factorPolynomial,
  frobeniusPowerSums,
  irreducibleErrorBound,
  irreducibleMainTerm,
  isGoodPrime,
  jacobianOrder,
  logIntegral,
  matDet,
  matEquals,
  matInverse,
  matMul,
  mobius,
  monodromyOf,
  normToBase,
  padicDigits,
  polyFromCode,
  polynomialZeta,
  polynomialZetaEulerProduct,
  polynomialZetaPartialSum,
  powerSeriesMod,
  predictedCounts,
  primePi,
  reduceWord,
  rightHandSide,
  riemannEulerProduct,
  riemannPartialSum,
  riemannZeta,
  satisfiesFunctionalEquation,
  sieveCount,
  sieveIrreducibles,
  sieveList,
  zerosInSPlane,
  zetaPolynomial,
  zetaRoots,
  type PuncturePosition,
} from '@/lib/langlands/function-fields';

const QUINTICS: number[][] = [
  [1, -1, 0, 0, 0, 1], // x⁵ − x + 1
  [2, 1, 0, 0, 0, 1], // x⁵ + x + 2
  [-1, 2, 0, -3, 1, 1], // x⁵ + x⁴ − 3x³ + 2x − 1
  [3, 0, 1, 0, 0, 2], // 2x⁵ + x² + 3
];

describe('irreducible polynomials over a finite field', () => {
  it('has the right Möbius function', () => {
    expect([1, 2, 3, 4, 5, 6, 12, 30].map(mobius)).toEqual([1, -1, -1, 0, -1, 1, 0, -1]);
  });

  it('matches Gauss’s formula against the sieve for q = 2, 3, 5 up to degree 6', () => {
    for (const q of [2, 3, 5]) {
      const sieve = sieveIrreducibles(q, 6);
      for (let n = 1; n <= 6; n++) expect(sieveCount(sieve, n)).toBe(countIrreducibles(q, n));
    }
    expect([1, 2, 3, 4, 5, 6].map((n) => countIrreducibles(2, n))).toEqual([2, 1, 2, 3, 6, 9]);
  });

  it('agrees with an independent irreducibility test (factorMod)', () => {
    for (const q of [2, 3, 5]) {
      const sieve = sieveIrreducibles(q, 4);
      for (let n = 2; n <= 4; n++) {
        for (let code = 0; code < q ** n; code++) {
          const f = polyFromCode(q, n, code);
          expect(codeOfPoly(f, q)).toBe(code);
          const factors = factorMod(f, q);
          const irreducible = factors !== null && factors.length === 1;
          expect(sieve.flags[n][code] === 1).toBe(irreducible);
        }
      }
    }
  });

  it('accounts for every element: Σ d·N_d over d | n equals qⁿ', () => {
    for (const q of [2, 3, 4, 5, 7, 9]) {
      for (let n = 1; n <= 12; n++) {
        const total = divisors(n).reduce((sum, d) => sum + d * countIrreducibles(q, d), 0);
        expect(total).toBe(q ** n);
      }
    }
  });

  it('stays within 2q^(n/2)/n of the main term for n ≤ 12', () => {
    for (const q of [2, 3, 5, 7]) {
      for (let n = 1; n <= 12; n++) {
        const count = countIrreducibles(q, n);
        expect(Number.isInteger(count)).toBe(true);
        expect(Math.abs(count - irreducibleMainTerm(q, n))).toBeLessThanOrEqual(irreducibleErrorBound(q, n));
      }
    }
  });

  it('factorises by trial division, with multiplicity', () => {
    // (t + 1)³(t² + t + 1) over F_2.
    let f = [1];
    for (const g of [[1, 1], [1, 1], [1, 1], [1, 1, 1]]) f = polyMul(f, g, 2);
    expect(factorPolynomial(f, 2)).toEqual({
      unit: 1,
      factors: [
        { factor: [1, 1], exponent: 3 },
        { factor: [1, 1, 1], exponent: 1 },
      ],
    });
    // t⁴ = t·t·t·t, and a constant multiple.
    expect(factorPolynomial([0, 0, 0, 0, 3], 5)).toEqual({ unit: 3, factors: [{ factor: [0, 1], exponent: 4 }] });
    // (t² + 1)² over F_3: a repeated irreducible quadratic.
    expect(factorPolynomial(polyMul([1, 0, 1], [1, 0, 1], 3), 3).factors).toEqual([{ factor: [1, 0, 1], exponent: 2 }]);
  });

  it('multiplies back, and agrees with factorMod when there are no repeats', () => {
    for (const p of [2, 3, 5]) {
      for (let code = 0; code < p ** 5; code += 3) {
        const f = polyFromCode(p, 5, code);
        const { factors } = factorPolynomial(f, p);
        let product = [1];
        for (const { factor, exponent } of factors) for (let i = 0; i < exponent; i++) product = polyMul(product, factor, p);
        expect(product).toEqual(reducePoly(f, p));
        const reference = factorMod(f, p);
        if (reference !== null) {
          expect(factors.every((x) => x.exponent === 1)).toBe(true);
          expect(factors.map((x) => x.factor).sort()).toEqual(reference.slice().sort());
        }
      }
    }
  });

  it('lists the irreducibles the sieve found', () => {
    const sieve = sieveIrreducibles(2, 3);
    expect(sieveList(sieve, 2)).toEqual([[1, 1, 1]]);
    expect(sieveList(sieve, 3)).toEqual([
      [1, 1, 0, 1],
      [1, 0, 1, 1],
    ]);
  });
});

describe('the integers, for comparison', () => {
  it('reproduces published values of li(x) and π(x)', () => {
    expect(logIntegral(2)).toBeCloseTo(1.045163780117, 9);
    expect(logIntegral(1000)).toBeCloseTo(177.6096579, 5);
    expect(logIntegral(1e6)).toBeCloseTo(78627.549, 2);
    const primes = primesUpTo(1e6);
    expect(primePi(primes, 1000)).toBe(168);
    expect(primePi(primes, 1e6)).toBe(78498);
    expect(primePi(primes, 1)).toBe(0);
    expect(primePi(primes, 7)).toBe(4);
  });

  it('computes ζ(2) and ζ(4), and its sum and product converge to it', () => {
    expect(riemannZeta(2)).toBeCloseTo(Math.PI ** 2 / 6, 10);
    expect(riemannZeta(4)).toBeCloseTo(Math.PI ** 4 / 90, 10);
    const primes = primesUpTo(100000);
    expect(riemannPartialSum(2, 100000)).toBeCloseTo(riemannZeta(2), 4);
    expect(riemannEulerProduct(2, primes, 100000)).toBeCloseTo(riemannZeta(2), 5);
    expect(riemannEulerProduct(1.5, primes, 1)).toBe(1);
  });

  it('lists genuine zeros of the Riemann zeta function', () => {
    // ζ(½ + it) from the alternating series, accelerated by Borwein's method.
    const n = 80;
    const d: number[] = [];
    let term = 1 / n; // (n + i − 1)! 4^i / ((n − i)! (2i)!) at i = 0, without the factor n
    let running = 0;
    for (let i = 0; i <= n; i++) {
      running += term;
      d.push(n * running);
      term *= (4 * (n + i) * (n - i)) / ((2 * i + 1) * (2 * i + 2));
    }
    const absZeta = (t: number) => {
      let re = 0;
      let im = 0;
      for (let k = 0; k < n; k++) {
        const weight = ((k % 2 === 0 ? 1 : -1) * (d[k] - d[n])) / d[n] / Math.sqrt(k + 1);
        re += weight * Math.cos(t * Math.log(k + 1));
        im -= weight * Math.sin(t * Math.log(k + 1));
      }
      // η(s) = −(sum); ζ(s) = η(s)/(1 − 2^(1−s)) with s = ½ + it.
      const dr = 1 - Math.SQRT2 * Math.cos(t * Math.LN2);
      const di = Math.SQRT2 * Math.sin(t * Math.LN2);
      return Math.hypot(re, im) / Math.hypot(dr, di);
    };
    expect(absZeta(0)).toBeCloseTo(1.4603545, 6); // |ζ(½)|
    for (const t of RIEMANN_ZEROS) expect(absZeta(t)).toBeLessThan(1e-5);
    for (let i = 0; i + 1 < RIEMANN_ZEROS.length; i++) {
      expect(absZeta((RIEMANN_ZEROS[i] + RIEMANN_ZEROS[i + 1]) / 2)).toBeGreaterThan(0.1);
    }
  });
});

describe('the zeta function of F_q[t]', () => {
  it('is a geometric series, and its Euler product over irreducibles converges to the same value', () => {
    for (const q of [2, 3, 5, 7]) {
      for (const s of [1.5, 2, 3]) {
        const exact = polynomialZeta(q, s);
        expect(exact).toBeGreaterThan(1);
        expect(polynomialZetaPartialSum(q, s, 200)).toBeCloseTo(exact, 9);
        expect(polynomialZetaEulerProduct(q, s, 30)).toBeCloseTo(exact, 3);
      }
    }
    expect(polynomialZeta(2, 2)).toBe(2);
    expect(polynomialZetaPartialSum(3, 2, 0)).toBe(1);
    expect(polynomialZetaEulerProduct(3, 2, 0)).toBe(1);
  });

  it('has an Euler product that matches a product over the sieved irreducibles', () => {
    const sieve = sieveIrreducibles(3, 5);
    let product = 1;
    for (let d = 1; d <= 5; d++) for (let i = 0; i < sieveCount(sieve, d); i++) product /= 1 - 3 ** (-d * 2);
    expect(polynomialZetaEulerProduct(3, 2, 5)).toBeCloseTo(product, 10);
  });
});

describe('zeta functions of curves over F_p', () => {
  const primes = primesUpTo(47).filter((p) => p > 2);

  it('recovers the trace of Frobenius in genus 1', () => {
    for (const label of ['11a', '14a', '32a', '36a', '37a']) {
      const E = getCurve(label).curve;
      const f = completedSquareCubic(E);
      for (const p of primes) {
        if (!isGoodPrime(f, p)) continue;
        expect(isGoodPrime(rightHandSide(E), p)).toBe(true);
        expect(countPointsBase(rightHandSide(E), p)).toBe(countPointsBase(f, p));
        const P = zetaPolynomial(p, countPointsBase(f, p));
        expect(P).toEqual([1, 0 - traceOfFrobenius(E, p), p]);
        const roots = zetaRoots(P, p);
        expect(roots).toHaveLength(2);
        expect(circleDeviation(roots, p)).toBeLessThan(1e-9);
      }
    }
  });

  it('flags exactly the odd bad primes of the catalogue curves', () => {
    const bad = (label: string) => primesUpTo(101).filter((p) => p > 2 && !isGoodPrime(completedSquareCubic(getCurve(label).curve), p));
    expect(bad('11a')).toEqual([11]);
    expect(bad('37a')).toEqual([37]);
    expect(bad('36a')).toEqual([3]);
    expect(bad('14a')).toEqual([7]);
    expect(rightHandSide(getCurve('32a').curve)).toEqual([0, 4, 0, 1]);
    expect(rightHandSide(getCurve('11a').curve)).toEqual([1, 0, -4, 4]);
  });

  it('predicts the count over F_(p²) in genus 1', () => {
    const f = completedSquareCubic(getCurve('37a').curve);
    for (const p of [3, 5, 7, 11, 13]) {
      const P = zetaPolynomial(p, countPointsBase(f, p));
      expect(BigInt(countPointsQuadratic(f, p))).toBe(predictedCounts(P, p, 2)[2]);
    }
  });

  it('computes the quadratic character of F_(p²) through the norm', () => {
    for (const p of [3, 7, 13]) {
      const field = extensionField(p, 2);
      let squares = 0;
      for (let a = 1; a < field.q; a++) {
        expect(normToBase(field, a)).toBe(field.pow(a, p + 1));
        if (field.pow(a, (field.q - 1) / 2) === 1) squares++;
      }
      expect(squares).toBe((field.q - 1) / 2);
    }
  });

  it('satisfies the Riemann hypothesis for genus 2 curves at every good prime up to 47', () => {
    let checked = 0;
    for (const f of QUINTICS) {
      for (const p of primes) {
        if (!isGoodPrime(f, p)) continue;
        const n1 = countPointsBase(f, p);
        const n2 = countPointsQuadratic(f, p);
        const P = zetaPolynomial(p, n1, n2);
        expect(Number.isInteger(P[2])).toBe(true);
        expect(satisfiesFunctionalEquation(P, p)).toBe(true);
        const roots = zetaRoots(P, p);
        expect(roots).toHaveLength(4);
        expect(circleDeviation(roots, p)).toBeLessThan(1e-9);
        // Each root really is a root of P.
        for (const z of roots) {
          let re = 0;
          let im = 0;
          for (let i = 4; i >= 0; i--) [re, im] = [re * z.re - im * z.im + P[i], re * z.im + im * z.re];
          expect(Math.hypot(re, im)).toBeLessThan(1e-9);
        }
        // The functional equation, evaluated: p²T⁴P(1/(pT)) = P(T).
        const evalP = (T: number) => P.reduceRight((acc, c) => acc * T + c, 0);
        for (const T of [0.3, -0.7, 1.9]) expect(p * p * T ** 4 * evalP(1 / (p * T))).toBeCloseTo(evalP(T), 6);
        const order = jacobianOrder(P);
        expect(Number.isInteger(order)).toBe(true);
        expect(order).toBeGreaterThan(0);
        // Weil's bounds for the Jacobian: (√p − 1)⁴ ≤ #J ≤ (√p + 1)⁴.
        expect(order).toBeGreaterThanOrEqual((Math.sqrt(p) - 1) ** 4 - 1e-9);
        expect(order).toBeLessThanOrEqual((Math.sqrt(p) + 1) ** 4 + 1e-9);
        // Zeros in the s-plane sit on Re s = ½, four per period.
        const period = (2 * Math.PI) / Math.log(p);
        const zeros = zerosInSPlane(roots, p, 0, 3 * period - 1e-9);
        expect(zeros).toHaveLength(12);
        for (const z of zeros) expect(z.re).toBeCloseTo(0.5, 9);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(40);
  });

  it('predicts the count over F_(p³) from the counts over F_p and F_(p²)', () => {
    for (const f of QUINTICS) {
      for (const p of [3, 5, 7]) {
        if (!isGoodPrime(f, p)) continue;
        const P = zetaPolynomial(p, countPointsBase(f, p), countPointsQuadratic(f, p));
        const predicted = predictedCounts(P, p, 3);
        expect(predicted[1]).toBe(BigInt(countPointsBase(f, p)));
        expect(predicted[2]).toBe(BigInt(countPointsQuadratic(f, p)));
        expect(predicted[3]).toBe(BigInt(countPointsCubic(f, p)));
      }
    }
  });

  it('has power sums that match the roots numerically', () => {
    const f = QUINTICS[0];
    const p = 13;
    const P = zetaPolynomial(p, countPointsBase(f, p), countPointsQuadratic(f, p));
    const sums = frobeniusPowerSums(P, 6);
    const roots = zetaRoots(P, p);
    for (let k = 0; k <= 6; k++) {
      // α = 1/T, so α^k has modulus |T|^(−k) and argument −k·arg T.
      const total = roots.reduce((sum, z) => sum + Math.hypot(z.re, z.im) ** -k * Math.cos(-k * Math.atan2(z.im, z.re)), 0);
      expect(total).toBeCloseTo(Number(sums[k]), 5);
    }
  });

  it('can report roots off the circle for a polynomial that is not a zeta function', () => {
    // 1 + 10T² + 9T⁴ = (1 + T²)(1 + 9T²) has the right shape for p = 3 but roots of size 1 and 1/3.
    const roots = zetaRoots([1, 0, 10, 0, 9], 3);
    const sizes = roots.map((z) => Math.hypot(z.re, z.im)).sort();
    expect(sizes[0]).toBeCloseTo(1 / 3, 9);
    expect(sizes[3]).toBeCloseTo(1, 9);
    expect(circleDeviation(roots, 3)).toBeGreaterThan(0.4);
    expect(() => zetaRoots([1, 2, 3, 4, 5], 3)).toThrow();
  });

  it('counts in resumable slices', () => {
    const f = QUINTICS[1];
    const counter = createQuadraticCounter(f, 11);
    let guard = 0;
    while (counter.step(0) && guard++ < 1000);
    expect(counter.xDone).toBe(121);
    expect(counter.count).toBe(countPointsQuadratic(f, 11));
  });

  it('detects singular reductions', () => {
    // x⁵ − x + 1 has discriminant 2869 = 19 · 151.
    const bad = primesUpTo(160).filter((p) => p > 2 && !isGoodPrime(QUINTICS[0], p));
    expect(bad).toEqual([19, 151]);
    expect(isGoodPrime(QUINTICS[3], 2)).toBe(false);
    expect(isGoodPrime([1, 0, 0, 0, 0, 5], 5)).toBe(false); // the degree drops
  });
});

describe('local expansions', () => {
  it('expands fractions p-adically', () => {
    expect(padicDigits(-1, 1, 5, 6)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(padicDigits(1, 3, 5, 6)).toEqual([2, 3, 1, 3, 1, 3]);
    expect(padicDigits(42, 1, 5, 4)).toEqual([2, 3, 1, 0]);
    for (const [num, den, p] of [[1, 3, 5], [-7, 4, 3], [22, 7, 5], [5, 9, 2]]) {
      const digits = padicDigits(num, den, p, 12);
      const value = digits.reduce((sum, d, i) => sum + d * p ** i, 0);
      expect((value * den - num) % p ** 12 === 0).toBe(true);
    }
    expect(() => padicDigits(1, 5, 5, 3)).toThrow();
  });

  it('expands rational functions over F_p as power series', () => {
    expect(powerSeriesMod([1], [1, -1], 3, 6)).toEqual([1, 1, 1, 1, 1, 1]);
    const num = [1, 2];
    const den = [1, 1, 1];
    const series = powerSeriesMod(num, den, 5, 10);
    const back = polyMul(series, reducePoly(den, 5), 5).slice(0, 10);
    expect(back).toEqual([1, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('monodromy on the sphere with three punctures', () => {
  it('has three matrices of determinant 1 whose product is the identity', () => {
    for (const m of Object.values(MONODROMY)) expect(matDet(m)).toBe(1);
    expect(matMul(matMul(MONODROMY.A, MONODROMY.B), MONODROMY.C)).toEqual(IDENTITY2);
    expect(monodromyOf('ABC')).toEqual(IDENTITY2);
    expect(monodromyOf('BCA')).toEqual(IDENTITY2);
    expect(MONODROMY.C).toEqual([1, -2, 2, -3]);
    // All three are congruent to the identity modulo 2.
    for (const m of Object.values(MONODROMY)) expect(m.map((x) => Math.abs(x) % 2)).toEqual([1, 0, 0, 1]);
  });

  it('multiplies and inverts loops', () => {
    expect(matEquals(matMul(MONODROMY.A, matInverse(MONODROMY.A)), IDENTITY2)).toBe(true);
    expect(monodromyOf('Aa')).toEqual(IDENTITY2);
    expect(monodromyOf('AA')).toEqual([1, 4, 0, 1]);
    expect(monodromyOf('AB')).toEqual(matInverse(MONODROMY.C));
    expect(monodromyOf('AB')).not.toEqual(monodromyOf('BA'));
    expect(reduceWord('ABbaC')).toBe('C');
    expect(reduceWord('AAB')).toBe('AAB');
    expect(monodromyOf(reduceWord('AcCBbA'))).toEqual(monodromyOf('AcCBbA'));
    expect(() => monodromyOf('X')).toThrow();
  });

  it('reads loops off the cuts crossed', () => {
    const punctures: PuncturePosition[] = [
      { id: 'A', x: 100, y: 100 },
      { id: 'B', x: 200, y: 100 },
      { id: 'C', x: 300, y: 100 },
    ];
    // Passing below A from left to right: one anticlockwise loop as seen from above.
    expect(crossingLetters([50, 150], [150, 150], punctures)).toBe('A');
    expect(crossingLetters([150, 150], [50, 150], punctures)).toBe('a');
    // Passing above A crosses nothing.
    expect(crossingLetters([50, 50], [150, 50], punctures)).toBe('');
    // A long sweep under all three, in order.
    expect(crossingLetters([50, 150], [350, 150], punctures)).toBe('ABC');
    expect(crossingLetters([350, 150], [50, 150], punctures)).toBe('cba');
    expect(monodromyOf(crossingLetters([50, 150], [350, 150], punctures))).toEqual(IDENTITY2);
  });
});
