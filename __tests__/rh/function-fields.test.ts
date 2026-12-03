import { describe, expect, it, vi } from 'vitest';
import { cabs } from '@/lib/rh/complex';
import { integrate, makeRng } from '@/lib/rh/numerics';
import {
  Poly,
  affinePoints,
  countPoints,
  eulerProductSeries,
  familyMember,
  familySize,
  fieldAdd,
  fieldElementPoly,
  fieldInv,
  fieldIsSquare,
  fieldMul,
  fieldNeg,
  fieldPow,
  finiteField,
  frobeniusAngles,
  frobeniusEigenvalues,
  frobeniusPairSums,
  genusOfDegree,
  hasseWeilBound,
  indexOfMonic,
  irreducibleCount,
  isIrreducible,
  isSquarefree,
  ksDistance,
  makeCurveSurvey,
  makePolySieve,
  monicFromIndex,
  pointsAtInfinity,
  polyAdd,
  polyDerivative,
  polyDivMod,
  polyEval,
  polyGcd,
  polyMul,
  polyNormalise,
  polySub,
  polynomialEulerProduct,
  polynomialRoots,
  polynomialZeta,
  polynomialZetaPartial,
  predictedCount,
  sampleUspAngles,
  smallestFactor,
  stepCurveSurvey,
  stepPolySieve,
  uspAngleCdf,
  uspAngleDensity,
  weylDensity,
  zeroInSPlane,
  zetaNumerator,
  zetaRoots,
} from '@/lib/rh/function-fields';

vi.setConfig({ testTimeout: 30_000 });

/** Irreducibles of each degree up to n, counted by Rabin's test on every monic polynomial. */
function bruteCounts(p: number, n: number): number[] {
  const counts = [0];
  for (let d = 1; d <= n; d++) {
    let count = 0;
    for (let i = 0; i < p ** d; i++) if (isIrreducible(monicFromIndex(i, d, p), p)) count++;
    counts.push(count);
  }
  return counts;
}

function runSieve(p: number, n: number) {
  const sieve = makePolySieve(p, n);
  // Odd-sized steps, so that stopping and resuming in the middle of a row is exercised.
  while (!stepPolySieve(sieve, 997)) continue;
  return sieve;
}

/** A random squarefree polynomial of the given degree over F_p. */
function randomCurve(p: number, degree: number, rng: ReturnType<typeof makeRng>): Poly {
  for (;;) {
    const f = familyMember('general', rng.int(familySize('general', p, degree)), p, degree);
    if (isSquarefree(f, p)) return f;
  }
}

/** Points of y² = f(x) over F counted the slow way: every pair (x, y), with field arithmetic and no logarithms of f. */
function directCount(f: Poly, p: number, k: number): number {
  const F = finiteField(p, k);
  const squares = new Int32Array(F.q);
  for (let y = 0; y < F.q; y++) squares[fieldMul(F, y, y)]++;
  let total = pointsAtInfinity(f, F);
  for (let x = 0; x < F.q; x++) {
    let value = 0;
    for (let i = f.length - 1; i >= 0; i--) value = fieldAdd(F, fieldMul(F, value, x), f[i]);
    total += squares[value];
  }
  return total;
}

describe('polynomials over F_p', () => {
  it('adds, multiplies and divides consistently', () => {
    const rng = makeRng(11);
    for (const p of [2, 3, 5, 7, 13]) {
      for (let trial = 0; trial < 60; trial++) {
        const random = (degree: number) => polyNormalise(Array.from({ length: degree + 1 }, () => rng.int(p)), p);
        const a = random(6);
        const b = random(3);
        const c = random(4);
        expect(polySub(polyAdd(a, b, p), b, p)).toEqual(a);
        expect(polyMul(a, polyAdd(b, c, p), p)).toEqual(polyAdd(polyMul(a, b, p), polyMul(a, c, p), p));
        if (!b.length) continue;
        const [quotient, remainder] = polyDivMod(a, b, p);
        expect(remainder.length).toBeLessThan(b.length);
        expect(polyAdd(polyMul(quotient, b, p), remainder, p)).toEqual(a);
        // The gcd divides both, and a common factor shows up in it.
        const g = polyGcd(polyMul(a, c, p), polyMul(b, c, p), p);
        if (c.length) expect(polyDivMod(g, c, p)[1]).toEqual([]);
        for (let x = 0; x < p; x++) {
          expect(polyEval(polyMul(a, b, p), x, p)).toBe((polyEval(a, x, p) * polyEval(b, x, p)) % p);
        }
      }
    }
  });

  it('differentiates, and recognises repeated roots', () => {
    expect(polyDerivative([1, 2, 3, 4], 5)).toEqual([2, 1, 2]);
    // (x − 1)²(x + 2) over F_7 is singular; x³ + x + 1 is not.
    const square = polyMul(polyMul([6, 1], [6, 1], 7), [2, 1], 7);
    expect(isSquarefree(square, 7)).toBe(false);
    expect(isSquarefree([1, 1, 0, 1], 7)).toBe(true);
    // x³ over F_3 has derivative zero.
    expect(isSquarefree([0, 0, 0, 1], 3)).toBe(false);
    expect(isSquarefree([2], 3)).toBe(true);
    expect(isSquarefree([], 3)).toBe(false);
  });

  it('numbers the monic polynomials', () => {
    for (let i = 0; i < 125; i++) expect(indexOfMonic(monicFromIndex(i, 3, 5), 5)).toBe(i);
    expect(monicFromIndex(0, 4, 3)).toEqual([0, 0, 0, 0, 1]);
    expect(monicFromIndex(5, 2, 3)).toEqual([2, 1, 1]);
  });

  it('counts irreducibles by brute force as Gauss’s formula says', () => {
    for (const [p, n] of [[2, 6], [3, 6], [5, 6], [7, 4]]) {
      const brute = bruteCounts(p, n);
      for (let d = 1; d <= n; d++) expect(brute[d]).toBe(irreducibleCount(p, d));
    }
    // Known values: 2, 1, 2, 3, 6, 9, 18, 30 over F_2.
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => irreducibleCount(2, n))).toEqual([2, 1, 2, 3, 6, 9, 18, 30]);
    expect(irreducibleCount(3, 6)).toBe(116);
    expect(irreducibleCount(7, 8)).toBe(720300);
  });

  it('sieves to the same irreducibles as Rabin’s test', () => {
    for (const [p, n] of [[2, 8], [3, 6], [5, 5], [7, 4]]) {
      const sieve = runSieve(p, n);
      expect(sieve.done).toBe(true);
      expect(sieve.strikes).toBe(sieve.totalStrikes);
      for (let d = 1; d <= n; d++) {
        expect(sieve.standing[d]).toBe(irreducibleCount(p, d));
        for (let i = 0; i < p ** d; i++) {
          const f = monicFromIndex(i, d, p);
          expect(sieve.struckBy[d][i] === 0).toBe(isIrreducible(f, p));
          // A struck polynomial records the degree of its least factor.
          if (sieve.struckBy[d][i] !== 0) expect(smallestFactor(f, p).length - 1).toBe(sieve.struckBy[d][i]);
        }
      }
    }
    // The largest sieves the demo runs.
    expect(runSieve(5, 8).standing[8]).toBe(irreducibleCount(5, 8));
    expect(runSieve(7, 7).standing[7]).toBe(irreducibleCount(7, 7));
    expect(makePolySieve(3, 1).done).toBe(true);
  });

  it('finds the least factor of a polynomial', () => {
    expect(smallestFactor([1, 0, 1], 2)).toEqual([1, 1]);
    expect(smallestFactor([1, 1, 1], 2)).toEqual([1, 1, 1]);
    const product = polyMul([1, 1, 1], [1, 1, 0, 1], 2);
    expect(smallestFactor(product, 2)).toEqual([1, 1, 1]);
  });

  it('has a count of primes with a square-root error: |π(n) − pⁿ/n| ≤ 2p^(n/2)/n', () => {
    for (const p of [2, 3, 5, 7]) {
      for (let n = 1; n <= 24; n++) {
        const error = irreducibleCount(p, n) - p ** n / n;
        expect(error).toBeLessThanOrEqual(0);
        expect(Math.abs(error)).toBeLessThanOrEqual((2 * p ** (n / 2)) / n);
        // And the error really is of that size when n is even.
        if (n % 2 === 0) expect(Math.abs(error)).toBeGreaterThanOrEqual(0.5 * (p ** (n / 2) / n));
      }
    }
  });
});

describe('the zeta function of F_p[T]', () => {
  it('has an Euler product equal to 1/(1 − pu) as a power series, to order 8', () => {
    for (const p of [2, 3, 5]) {
      const counts = [0, ...[1, 2, 3, 4, 5, 6, 7, 8].map((d) => irreducibleCount(p, d))];
      expect(eulerProductSeries(counts, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => p ** n));
      // With the irreducibles of degree 8 left out, the series is right only up to order 7.
      const short = eulerProductSeries(counts.slice(0, 8), 8);
      expect(short.slice(0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((n) => p ** n));
      expect(short[8]).toBe(p ** 8 - irreducibleCount(p, 8));
    }
    // Counts from the sieve itself.
    expect(eulerProductSeries(runSieve(3, 6).standing, 6)).toEqual([1, 3, 9, 27, 81, 243, 729]);
  });

  it('sums to its closed form, and so does the product', () => {
    for (const p of [2, 3, 5, 7]) {
      for (const s of [1.5, 2, 3]) {
        const exact = polynomialZeta(p, s);
        expect(polynomialZetaPartial(p, s, 200)).toBeCloseTo(exact, 10);
        const counts = [0];
        for (let d = 1; d <= 40; d++) counts.push(irreducibleCount(p, d));
        expect(polynomialEulerProduct(p, s, counts) / exact).toBeCloseTo(1, 6);
        // A partial product is below the full one.
        expect(polynomialEulerProduct(p, s, counts.slice(0, 4))).toBeLessThan(exact);
      }
    }
    expect(polynomialZeta(2, 2)).toBe(2);
    expect(polynomialZetaPartial(3, 2, 2)).toBeCloseTo(1 + 1 / 3 + 1 / 9, 12);
  });
});

describe('finite fields', () => {
  it('satisfy the field axioms on random triples, and x^q = x', () => {
    const rng = makeRng(5);
    for (const [p, k] of [[3, 2], [5, 2], [7, 2], [13, 2], [3, 3], [5, 3], [7, 3], [11, 1]]) {
      const F = finiteField(p, k);
      expect(F.q).toBe(p ** k);
      expect(isIrreducible(F.modulus, p)).toBe(true);
      for (let trial = 0; trial < 300; trial++) {
        const [a, b, c] = [rng.int(F.q), rng.int(F.q), rng.int(F.q)];
        expect(fieldAdd(F, a, b)).toBe(fieldAdd(F, b, a));
        expect(fieldMul(F, a, b)).toBe(fieldMul(F, b, a));
        expect(fieldAdd(F, fieldAdd(F, a, b), c)).toBe(fieldAdd(F, a, fieldAdd(F, b, c)));
        expect(fieldMul(F, fieldMul(F, a, b), c)).toBe(fieldMul(F, a, fieldMul(F, b, c)));
        expect(fieldMul(F, a, fieldAdd(F, b, c))).toBe(fieldAdd(F, fieldMul(F, a, b), fieldMul(F, a, c)));
        expect(fieldAdd(F, a, fieldNeg(F, a))).toBe(0);
        expect(fieldAdd(F, a, 0)).toBe(a);
        expect(fieldMul(F, a, 1)).toBe(a);
        if (a !== 0) expect(fieldMul(F, a, fieldInv(F, a))).toBe(1);
        // Multiplication agrees with multiplying polynomials modulo the defining polynomial.
        const product = polyDivMod(polyMul(fieldElementPoly(F, a), fieldElementPoly(F, b), p), F.modulus, p)[1];
        expect(fieldElementPoly(F, fieldMul(F, a, b))).toEqual(product);
      }
      for (let a = 0; a < F.q; a++) expect(fieldPow(F, a, F.q)).toBe(a);
      // Frobenius fixes exactly the copy of F_p.
      let fixed = 0;
      for (let a = 0; a < F.q; a++) if (fieldPow(F, a, p) === a) fixed++;
      expect(fixed).toBe(p);
      // Half the non-zero elements are squares.
      let squares = 0;
      for (let a = 0; a < F.q; a++) if (fieldIsSquare(F, a)) squares++;
      expect(squares).toBe((F.q - 1) / 2);
    }
    expect(() => fieldInv(finiteField(5, 2), 0)).toThrow();
  });

  it('makes every element of F_p a square in F_(p²)', () => {
    for (const p of [3, 5, 7, 11]) {
      const F = finiteField(p, 2);
      for (let a = 1; a < p; a++) expect(fieldIsSquare(F, a)).toBe(true);
    }
  });
});

describe('curves of genus 1', () => {
  it('counts points as a direct count does, and N₂ = p² + 1 − (a² − 2p)', () => {
    for (const p of [5, 7, 11, 13, 31]) {
      for (const [a, b] of [[1, 1], [2, 3], [0, 1], [p - 1, 0], [3, 2]]) {
        const f: Poly = polyNormalise([b, a, 0, 1], p);
        if (!isSquarefree(f, p)) continue;
        const N1 = countPoints(f, finiteField(p, 1));
        expect(N1).toBe(affinePoints(f, p).length + 1);
        expect(N1).toBe(directCount(f, p, 1));
        const trace = p + 1 - N1;
        const N2 = countPoints(f, finiteField(p, 2));
        expect(N2).toBe(p * p + 1 - (trace * trace - 2 * p));
        expect(N2).toBe(directCount(f, p, 2));
        const P = zetaNumerator([N1], p);
        expect(P).toEqual([1, -trace, p]);
        expect(predictedCount(P, p, 2)).toBe(N2);
        expect(predictedCount(P, p, 3)).toBe(countPoints(f, finiteField(p, 3)));
      }
    }
  });

  it('knows two classical curves', () => {
    // y² = x³ − x over F_p with p ≡ 3 mod 4 has exactly p + 1 points.
    for (const p of [7, 11, 19, 23]) expect(countPoints([0, p - 1, 0, 1], finiteField(p, 1))).toBe(p + 1);
    // y² = x³ + x over F_5: (0,0), (2,0), (3,0) and the point at infinity.
    expect(countPoints([0, 1, 0, 1], finiteField(5, 1))).toBe(4);
  });

  it('handles the points at infinity of a quartic', () => {
    const F = finiteField(7, 1);
    expect(pointsAtInfinity([1, 0, 0, 1], F)).toBe(1);
    expect(pointsAtInfinity([1, 0, 0, 0, 1], F)).toBe(2);
    expect(pointsAtInfinity([1, 0, 0, 0, 3], F)).toBe(0); // 3 is not a square modulo 7
    expect(pointsAtInfinity([1, 0, 0, 0, 3], finiteField(7, 2))).toBe(2);
    expect(genusOfDegree(3)).toBe(1);
    expect(genusOfDegree(4)).toBe(1);
    expect(genusOfDegree(5)).toBe(2);
    expect(genusOfDegree(6)).toBe(2);
    expect(genusOfDegree(7)).toBe(3);
    // A quartic is a curve of genus 1: its P(u), from N₁ alone, must predict N₂ and N₃.
    const rng = makeRng(3);
    for (let trial = 0; trial < 20; trial++) {
      const p = [5, 7, 11][trial % 3];
      const f = randomCurve(p, 4, rng);
      const P = zetaNumerator([countPoints(f, finiteField(p, 1))], p);
      expect(predictedCount(P, p, 2)).toBe(countPoints(f, finiteField(p, 2)));
      expect(predictedCount(P, p, 3)).toBe(countPoints(f, finiteField(p, 3)));
    }
  });

  it('puts the roots on the circle exactly when the count is within 2√p of p + 1', () => {
    const p = 11;
    for (let N1 = 0; N1 <= 2 * p + 2; N1++) {
      const P = zetaNumerator([N1], p);
      const trace = p + 1 - N1;
      const onCircle = zetaRoots(P, p).every((u) => Math.abs(cabs(u) - 1 / Math.sqrt(p)) < 1e-12);
      expect(onCircle).toBe(trace * trace - 4 * p <= 0);
      expect(onCircle).toBe(Math.abs(trace) <= hasseWeilBound(1, p));
      expect(Number.isNaN(frobeniusAngles(P, p)[0])).toBe(!onCircle);
      // Either way the two roots multiply to 1/p.
      const [u, v] = zetaRoots(P, p);
      expect(u.re * v.re - u.im * v.im).toBeCloseTo(1 / p, 12);
    }
  });
});

describe('curves of genus 2 and 3', () => {
  it('genus 2: P(u) is integral and symmetric, its roots have |u| = p^(−½), and it predicts N₃', () => {
    const rng = makeRng(2026);
    for (const p of [7, 11, 13]) {
      for (let trial = 0; trial < 30; trial++) {
        const f = randomCurve(p, trial % 2 ? 5 : 6, rng);
        const counts = [countPoints(f, finiteField(p, 1)), countPoints(f, finiteField(p, 2))];
        const P = zetaNumerator(counts, p);
        expect(P.length).toBe(5);
        for (const c of P) expect(Number.isInteger(c)).toBe(true);
        for (let k = 0; k <= 2; k++) expect(P[4 - k]).toBe(p ** (2 - k) * P[k]);
        expect(predictedCount(P, p, 1)).toBe(counts[0]);
        expect(predictedCount(P, p, 2)).toBe(counts[1]);
        const roots = zetaRoots(P, p);
        expect(roots.length).toBe(4);
        for (const u of roots) {
          expect(Math.abs(cabs(u) - p ** -0.5)).toBeLessThan(1e-9);
          expect(zeroInSPlane(u, p).re).toBeCloseTo(0.5, 9);
          // It is a root: P(u) = 0.
          let re = 0;
          let im = 0;
          for (let k = 4; k >= 0; k--) [re, im] = [re * u.re - im * u.im + P[k], re * u.im + im * u.re];
          expect(Math.hypot(re, im)).toBeLessThan(1e-9);
        }
        expect(frobeniusAngles(P, p).every((theta) => theta >= 0 && theta <= Math.PI)).toBe(true);
        if (trial < 4) expect(predictedCount(P, p, 3)).toBe(countPoints(f, finiteField(p, 3)));
      }
    }
  });

  it('counts over F_(p²) and F_(p³) as a direct count does', () => {
    const rng = makeRng(8);
    for (const [p, degree] of [[5, 5], [5, 6], [7, 5], [7, 6], [5, 7], [3, 7]]) {
      const f = randomCurve(p, degree, rng);
      for (const k of [1, 2, 3]) expect(countPoints(f, finiteField(p, k))).toBe(directCount(f, p, k));
    }
  });

  it('genus 3: six roots on the circle, and P(u) predicts the count over F_(p⁴)', () => {
    const rng = makeRng(77);
    for (const p of [5, 7, 11]) {
      for (let trial = 0; trial < 12; trial++) {
        const f = randomCurve(p, 7, rng);
        const counts = [1, 2, 3].map((k) => countPoints(f, finiteField(p, k)));
        const P = zetaNumerator(counts, p);
        expect(P.length).toBe(7);
        for (const c of P) expect(Number.isInteger(c)).toBe(true);
        for (let k = 0; k <= 3; k++) expect(P[6 - k]).toBe(p ** (3 - k) * P[k]);
        const roots = zetaRoots(P, p);
        expect(roots.length).toBe(6);
        for (const u of roots) expect(Math.abs(cabs(u) - p ** -0.5)).toBeLessThan(1e-7);
        if (p === 5 && trial < 3) expect(predictedCount(P, p, 4)).toBe(countPoints(f, finiteField(p, 4)));
      }
    }
  });

  it('finds the same roots as a general-purpose root finder', () => {
    const rng = makeRng(31);
    for (const degree of [3, 5, 7]) {
      for (let trial = 0; trial < 10; trial++) {
        const p = 7;
        const f = randomCurve(p, degree, rng);
        const g = genusOfDegree(degree);
        const counts = Array.from({ length: g }, (_, k) => countPoints(f, finiteField(p, k + 1)));
        const P = zetaNumerator(counts, p);
        const general = polynomialRoots(P);
        const special = zetaRoots(P, p);
        expect(general.length).toBe(special.length);
        for (const u of special) {
          const nearest = Math.min(...general.map((v) => Math.hypot(u.re - v.re, u.im - v.im)));
          // Repeated roots are found less accurately by both methods.
          expect(nearest).toBeLessThan(1e-5);
        }
        // The eigenvalues are the reciprocals, of absolute value √p, and the pair sums are real.
        for (const alpha of frobeniusEigenvalues(P, p)) expect(cabs(alpha)).toBeCloseTo(Math.sqrt(p), 6);
        for (const t of frobeniusPairSums(P, p)) expect(t.im).toBe(0);
      }
    }
    // (x − 1)(x − 2)(x − 3): a check of the root finder on its own.
    const roots = polynomialRoots([-6, 11, -6, 1]).map((z) => z.re).sort();
    [1, 2, 3].forEach((r, i) => expect(roots[i]).toBeCloseTo(r, 10));
  });

  it('shows roots leaving the circle for a point count no curve has', () => {
    // Genus 2 over F_7 with N₁ = 30 breaks the bound 8 + 4√7 ≈ 18.6.
    const P = zetaNumerator([30, 50], 7);
    expect(zetaRoots(P, 7).some((u) => Math.abs(cabs(u) - 7 ** -0.5) > 1e-3)).toBe(true);
    expect(frobeniusAngles(P, 7).some(Number.isNaN)).toBe(true);
  });
});

describe('the Hasse–Weil bound', () => {
  it('holds for every non-singular curve y² = f(x) of genus 1 and 2 over F_5 and F_7', () => {
    for (const p of [5, 7]) {
      for (const degree of [3, 4, 5, 6]) {
        // Eigenangles as well (which needs the count over F_(p²)) for the smaller field.
        const angles = p === 5;
        const survey = makeCurveSurvey({ p, degree, family: 'general', limit: Infinity, rng: makeRng(1), angles });
        expect(survey.exhaustive).toBe(true);
        while (!stepCurveSurvey(survey, 50)) continue;
        expect(survey.visited).toBe((p - 1) * p ** degree);
        expect(survey.curves + survey.singular).toBe(survey.visited);
        // A polynomial of degree d is squarefree with probability 1 − 1/p.
        expect(survey.singular).toBe((p - 1) * p ** (degree - 1));
        expect(survey.violations).toBe(0);
        expect(survey.maxTrace).toBeLessThanOrEqual(hasseWeilBound(genusOfDegree(degree), p));
        expect(survey.angleCount).toBe(angles ? survey.curves * genusOfDegree(degree) : 0);
        let total = 0;
        for (const n of survey.traceCounts) total += n;
        expect(total).toBe(survey.curves);
      }
    }
  });

  it('holds over the extension fields too, and for a sample of genus 3', () => {
    const rng = makeRng(9);
    for (let trial = 0; trial < 40; trial++) {
      const p = [5, 7, 11][trial % 3];
      const degree = 3 + (trial % 5);
      const f = randomCurve(p, degree, rng);
      for (const k of [1, 2, 3]) {
        const q = p ** k;
        expect(Math.abs(countPoints(f, finiteField(p, k)) - (q + 1))).toBeLessThanOrEqual(hasseWeilBound(genusOfDegree(degree), q));
      }
    }
    const survey = makeCurveSurvey({ p: 11, degree: 7, family: 'general', limit: 3000, rng: makeRng(4) });
    expect(survey.exhaustive).toBe(false);
    stepCurveSurvey(survey, Infinity);
    expect(survey.done).toBe(true);
    expect(survey.visited).toBe(3000);
    expect(survey.violations).toBe(0);
    expect(survey.angles).toBeNull();
    // With eigenangles, a genus-3 survey counts over F_(p²) and F_(p³) and checks all six roots.
    const withAngles = makeCurveSurvey({ p: 7, degree: 7, family: 'general', limit: 400, rng: makeRng(4), angles: true });
    while (!stepCurveSurvey(withAngles, 5)) continue;
    expect(withAngles.violations).toBe(0);
    expect(withAngles.angleCount).toBe(3 * withAngles.curves);
  });

  it('enumerates the families', () => {
    expect(familySize('weierstrass', 7, 3)).toBe(49);
    expect(familySize('monic', 7, 5)).toBe(7 ** 5);
    expect(familySize('general', 7, 5)).toBe(6 * 7 ** 5);
    expect(familyMember('weierstrass', 3 + 7 * 2, 7, 3)).toEqual([3, 2, 0, 1]);
    expect(familyMember('general', 7 ** 3 * 4 + 5, 7, 3)).toEqual([5, 0, 0, 5]);
    const seen = new Set<string>();
    for (let i = 0; i < familySize('general', 3, 3); i++) seen.add(familyMember('general', i, 3, 3).join());
    expect(seen.size).toBe(54);
  });
});

describe('the compact symplectic group', () => {
  it('has eigenangle densities that integrate to 1 and match the closed forms', () => {
    for (const g of [1, 2, 3]) {
      expect(integrate((t) => uspAngleDensity(g, t), 0, Math.PI, 400)).toBeCloseTo(1, 9);
      expect(uspAngleCdf(g, 0)).toBe(0);
      expect(uspAngleCdf(g, Math.PI)).toBeCloseTo(1, 12);
      for (const theta of [0.3, 1.1, 2.5]) {
        expect(integrate((t) => uspAngleDensity(g, t), 0, theta, 400)).toBeCloseTo(uspAngleCdf(g, theta), 9);
      }
    }
    for (const theta of [0, 0.4, 1.3, 2.9]) {
      expect(uspAngleDensity(1, theta)).toBeCloseTo((2 / Math.PI) * Math.sin(theta) ** 2, 12);
      expect(uspAngleDensity(2, theta)).toBeCloseTo((Math.sin(theta) ** 2 * (1 + 4 * Math.cos(theta) ** 2)) / Math.PI, 9);
    }
  });

  it('has a one-angle density that is the marginal of Weyl’s joint density', () => {
    expect(weylDensity([1.2])).toBeCloseTo(uspAngleDensity(1, 1.2), 12);
    // Symmetric, and zero where two angles coincide.
    expect(weylDensity([0.7, 2.1])).toBeCloseTo(weylDensity([2.1, 0.7]), 12);
    expect(weylDensity([1, 1])).toBe(0);
    for (const theta of [0.5, 1.4, 2.6]) {
      const marginal = integrate((t) => weylDensity([theta, t]), 0, Math.PI, 400);
      expect(marginal).toBeCloseTo(uspAngleDensity(2, theta), 9);
    }
    // Its maximum, 128/(27π²), is below the bound used for rejection sampling.
    let max = 0;
    for (let i = 0; i <= 400; i++) for (let j = 0; j <= 400; j++) max = Math.max(max, weylDensity([(Math.PI * i) / 400, (Math.PI * j) / 400]));
    expect(max).toBeCloseTo(128 / (27 * Math.PI ** 2), 3);
    expect(max).toBeLessThan(0.49);
  });

  it('samples USp(2) angles with density (2/π) sin²θ (chi-squared, fixed seed)', () => {
    const rng = makeRng(20261123);
    const bins = 20;
    const n = 40000;
    const counts = new Array<number>(bins).fill(0);
    for (let i = 0; i < n; i++) counts[Math.min(bins - 1, Math.floor((sampleUspAngles(1, rng)[0] / Math.PI) * bins))]++;
    let chi2 = 0;
    for (let b = 0; b < bins; b++) {
      const expected = n * (uspAngleCdf(1, (Math.PI * (b + 1)) / bins) - uspAngleCdf(1, (Math.PI * b) / bins));
      chi2 += (counts[b] - expected) ** 2 / expected;
    }
    // 19 degrees of freedom: the 99.9th percentile is 43.8.
    expect(chi2).toBeLessThan(43.8);
  });

  it('samples USp(4) angle pairs whose angles follow the one-angle density', () => {
    const rng = makeRng(4);
    const n = 20000;
    const sample = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) sample.set(sampleUspAngles(2, rng), 2 * i);
    // The Kolmogorov–Smirnov distance of 2n points is about 1/√(2n) = 0.005.
    expect(ksDistance(sample, (t) => uspAngleCdf(2, t))).toBeLessThan(0.012);
    // Against the wrong group it is far larger.
    expect(ksDistance(sample, (t) => uspAngleCdf(1, t))).toBeGreaterThan(0.04);
  });

  it('measures the Kolmogorov–Smirnov distance', () => {
    expect(ksDistance([0.5], (x) => x)).toBeCloseTo(0.5, 12);
    expect(ksDistance([0.25, 0.75], (x) => x)).toBeCloseTo(0.25, 12);
    expect(ksDistance([0.5, 0.5, 0.5, 0.5], (x) => x)).toBeCloseTo(0.5, 12);
    expect(ksDistance([0.9, 0.1, 0.5], (x) => x, 2)).toBeCloseTo(0.4, 12);
    expect(Number.isNaN(ksDistance([], (x) => x))).toBe(true);
  });
});

describe('families of curves against random matrices', () => {
  it('genus 1: the eigenangles of all curves y² = x³ + ax + b modulo 101 are within 0.04 of sin²', () => {
    const p = 101;
    const survey = makeCurveSurvey({ p, degree: 3, family: 'weierstrass', limit: Infinity, rng: makeRng(1), angles: true });
    stepCurveSurvey(survey, Infinity);
    expect(survey.visited).toBe(p * p);
    // x³ + ax + b is singular exactly when 4a³ + 27b² = 0: p of the p² pairs.
    expect(survey.singular).toBe(p);
    expect(survey.violations).toBe(0);
    expect(survey.angleCount).toBe(p * p - p);
    const distance = ksDistance(survey.angles!, (t) => uspAngleCdf(1, t), survey.angleCount);
    // Not closer than about 1/p: the trace takes only 41 values, and trace 0 alone holds 3.5% of the curves.
    expect(distance).toBeLessThan(0.04);
    expect(distance).toBeGreaterThan(0.02);
    // The traces average to zero over the family.
    let sum = 0;
    survey.traceCounts.forEach((count, i) => (sum += count * (i - p - 1)));
    expect(sum).toBe(0);
  });

  it('gets closer to the random-matrix prediction as p grows', () => {
    const distance = (p: number, degree: number, limit: number) => {
      const survey = makeCurveSurvey({ p, degree, family: degree === 3 ? 'weierstrass' : 'monic', limit, rng: makeRng(12), angles: true });
      stepCurveSurvey(survey, Infinity);
      expect(survey.violations).toBe(0);
      return ksDistance(survey.angles!, (t) => uspAngleCdf(genusOfDegree(degree), t), survey.angleCount);
    };
    const genus1 = [7, 31, 211].map((p) => distance(p, 3, 60000));
    expect(genus1[0]).toBeGreaterThan(genus1[1]);
    expect(genus1[1]).toBeGreaterThan(genus1[2]);
    const genus2 = [5, 13, 47].map((p) => distance(p, 5, 3000));
    expect(genus2[0]).toBeGreaterThan(genus2[1]);
    expect(genus2[1]).toBeGreaterThan(genus2[2]);
    expect(genus2[2]).toBeLessThan(0.04);
  });
});
