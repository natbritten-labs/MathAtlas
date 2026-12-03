import { describe, expect, it } from 'vitest';
import { factorize, invmod, legendre, multiplicativeOrder, powmod, primesUpTo, radical, sqrtmod } from '@/lib/langlands/arith';
import {
  countRootsMod,
  discriminant,
  factorPattern,
  polyDivMod,
  polyGcd,
  polyMul,
  polyToString,
  reducePoly,
  rootsMod,
} from '@/lib/langlands/polymod';
import {
  bigMul,
  deltaSeries,
  eisenstein,
  etaPartialProducts,
  etaQuotient,
  heckeOperator,
  ramanujanTau,
  sigmaTable,
} from '@/lib/langlands/qseries';
import {
  CURVES,
  addPoints,
  countPoints,
  discriminant as curveDiscriminant,
  getCurve,
  lSeriesCoefficients,
  listPoints,
  multiplyPoint,
  onCurve,
  pointOrder,
  pointsOverExtension,
  reductionType,
  traceOfFrobenius,
} from '@/lib/langlands/elliptic';
import { analyticRank, completedL, criticalZeros, hardyZ, lDataFor, lValue, leadingTaylorCoefficient, logGamma } from '@/lib/langlands/lfunction';
import {
  chebyshevU,
  cmMoment,
  frobeniusAngles,
  satoTateMoment,
  symmetricPowerAverage,
  traceMoment,
} from '@/lib/langlands/satotate';

describe('arith', () => {
  it('sieves primes', () => {
    expect(primesUpTo(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    expect(primesUpTo(100000).length).toBe(9592);
  });
  it('computes powers, inverses and square roots', () => {
    expect(powmod(2, 10, 1000)).toBe(24);
    expect(invmod(3, 7)).toBe(5);
    expect(invmod(2, 4)).toBeNull();
    for (const p of [5, 13, 17, 97, 7919]) {
      const r = sqrtmod(p - 1, p);
      if (p % 4 === 1) expect((r! * r!) % p).toBe(p - 1);
      else expect(r).toBeNull();
    }
    expect(legendre(2, 7)).toBe(1);
    expect(legendre(3, 7)).toBe(-1);
  });
  it('factorises', () => {
    expect(factorize(360)).toEqual([[2, 3], [3, 2], [5, 1]]);
    expect(radical(360)).toBe(30);
    expect(multiplicativeOrder(2, 7)).toBe(3);
  });
});

describe('polynomials modulo p', () => {
  const cubic = [-1, -1, 0, 1]; // x³ − x − 1
  it('divides and takes gcds', () => {
    const p = 7;
    const a = reducePoly([1, 2, 3, 4, 5], p);
    const b = reducePoly([3, 0, 1], p);
    const { quotient, remainder } = polyDivMod(a, b, p);
    const back = polyMul(quotient, b, p);
    for (let i = 0; i < a.length; i++) {
      expect(((back[i] ?? 0) + (remainder[i] ?? 0)) % p).toBe(a[i]);
    }
    expect(polyGcd(polyMul([1, 1], [2, 1], p), polyMul([1, 1], [3, 1], p), p)).toEqual([1, 1]);
  });
  it('computes discriminants exactly', () => {
    expect(discriminant([1, 0, 1])).toBe(BigInt(-4));
    expect(discriminant(cubic)).toBe(BigInt(-23));
    expect(discriminant([-2, 0, 0, 1])).toBe(BigInt(-108));
    expect(discriminant([1, 1, 0, 0, 1])).toBe(BigInt(229));
    expect(discriminant([-1, -1, 0, 0, 0, 1])).toBe(BigInt(2869));
    expect(discriminant([3, 2, 5])).toBe(BigInt(4 - 60));
  });
  it('root counts agree with brute force and with the factor pattern', () => {
    for (const f of [cubic, [1, 0, 1], [1, 1, 0, 0, 1], [-1, -1, 0, 0, 0, 1], [-2, 0, 0, 1]]) {
      for (const p of primesUpTo(120)) {
        const pattern = factorPattern(f, p);
        const brute = rootsMod(f, p).length;
        expect(countRootsMod(f, p)).toBe(brute);
        expect(pattern.degrees.reduce((a, b) => a + b, 0)).toBe(f.length - 1);
        if (pattern.squarefree) expect(pattern.degrees.filter((d) => d === 1).length).toBe(brute);
      }
    }
  });
  it('flags ramified primes', () => {
    expect(factorPattern(cubic, 23).squarefree).toBe(false);
    expect(factorPattern(cubic, 23).degrees).toEqual([1, 1, 1]);
    expect(factorPattern([1, 0, 1], 2)).toMatchObject({ squarefree: false, degrees: [1, 1] });
    expect(factorPattern(cubic, 59).degrees).toEqual([1, 1, 1]);
    expect(factorPattern(cubic, 5).degrees).toEqual([2, 1]);
    expect(factorPattern(cubic, 2).degrees).toEqual([3]);
  });
  it('x² + 1 has roots exactly at p ≡ 1 mod 4', () => {
    for (const p of primesUpTo(2000)) {
      if (p === 2) continue;
      expect(countRootsMod([1, 0, 1], p)).toBe(p % 4 === 1 ? 2 : 0);
    }
  });
  it('Chebotarev: x³ − x − 1 has Frobenius cycle types in proportion 1 : 3 : 2', () => {
    const tally: Record<string, number> = {};
    const primes = primesUpTo(30000).filter((p) => p !== 23);
    for (const p of primes) {
      const key = factorPattern(cubic, p).degrees.join('+');
      tally[key] = (tally[key] ?? 0) + 1;
    }
    expect(tally['1+1+1'] / primes.length).toBeCloseTo(1 / 6, 1);
    expect(tally['2+1'] / primes.length).toBeCloseTo(1 / 2, 1);
    expect(tally['3'] / primes.length).toBeCloseTo(1 / 3, 1);
  });
  it('prints polynomials', () => {
    expect(polyToString(cubic)).toBe('x³ − x − 1');
    expect(polyToString([4, 0, -3, 2])).toBe('2x³ − 3x² + 4');
  });
});

describe('q-series', () => {
  it('Ramanujan tau', () => {
    const tau = ramanujanTau(30);
    expect(tau.slice(1, 13).map(Number)).toEqual([1, -24, 252, -1472, 4830, -6048, -16744, 84480, -113643, -115920, 534612, -370944]);
    // multiplicative, with τ(p²) = τ(p)² − p¹¹
    expect(tau[6]).toBe(tau[2] * tau[3]);
    expect(tau[4]).toBe(tau[2] * tau[2] - BigInt(2) ** BigInt(11));
    expect(tau[25]).toBe(tau[5] * tau[5] - BigInt(5) ** BigInt(11));
  });
  it('Δ = (E₄³ − E₆²) / 1728 and equals the eta product', () => {
    const n = 60;
    const e4 = eisenstein(4, n);
    const e6 = eisenstein(6, n);
    const e4cubed = bigMul(bigMul(e4, e4, n), e4, n);
    const e6squared = bigMul(e6, e6, n);
    const delta = deltaSeries(n);
    const viaEta = etaQuotient([[1, 24]], n);
    for (let i = 0; i <= n; i++) {
      expect(e4cubed[i] - e6squared[i]).toBe(BigInt(1728) * delta[i]);
      expect(viaEta[i]).toBe(Number(delta[i]));
    }
    // E₄² = E₈ because the space of weight 8 forms is one-dimensional.
    const e8 = eisenstein(8, n);
    const e4squared = bigMul(e4, e4, n);
    for (let i = 0; i <= n; i++) expect(e4squared[i]).toBe(e8[i]);
  });
  it('τ(n) ≡ σ₁₁(n) mod 691', () => {
    const tau = ramanujanTau(200);
    const sigma = sigmaTable(11, 200);
    for (let n = 1; n <= 200; n++) expect((tau[n] - sigma[n]) % BigInt(691)).toBe(BigInt(0));
  });
  it('Δ is a Hecke eigenform with eigenvalue τ(p)', () => {
    const delta = deltaSeries(210);
    for (const p of [2, 3, 5, 7]) {
      const image = heckeOperator(delta, p, 12);
      for (let n = 0; n < image.length; n++) expect(image[n]).toBe(delta[p] * delta[n]);
    }
  });
  it('partial products converge to the eta quotient', () => {
    const spec = [[1, 2], [11, 2]] as const;
    const full = etaQuotient(spec, 40);
    const frames = etaPartialProducts(spec, 40, 40);
    expect(Array.from(frames[40])).toEqual(Array.from(full));
    expect(Array.from(frames[0]).slice(0, 3)).toEqual([0, 1, 0]);
    // after m factors, coefficients up to q^(m+1) are final
    for (let m = 1; m < 40; m++) for (let k = 0; k <= m + 1; k++) expect(frames[m][k]).toBe(full[k]);
  });
  it('handles negative exponents', () => {
    // η(z)^24 / η(z)^24 · η(z)^24
    const a = etaQuotient([[1, 48], [1, -24]], 30);
    expect(Array.from(a)).toEqual(Array.from(etaQuotient([[1, 24]], 30)));
  });
});

describe('a reciprocity law for x³ − x − 1', () => {
  it('the number of roots mod p is 1 + a(p) for η(z)η(23z)', () => {
    const limit = 5000;
    const form = etaQuotient([[1, 1], [23, 1]], limit);
    expect(Array.from(form.slice(0, 8))).toEqual([0, 1, -1, -1, 0, 0, 1, 0]);
    for (const p of primesUpTo(limit)) {
      if (p === 23) continue;
      expect(countRootsMod([-1, -1, 0, 1], p)).toBe(1 + form[p]);
    }
  });
});

describe('elliptic curves', () => {
  const E = getCurve('11a').curve;
  it('discriminants and conductors are consistent', () => {
    expect(curveDiscriminant(E)).toBe(-11);
    for (const c of CURVES) {
      const disc = curveDiscriminant(c.curve);
      expect(disc).not.toBe(0);
      // the discriminant of a minimal model and the conductor share their primes
      expect(factorize(disc).map(([p]) => p)).toEqual(factorize(c.conductor).map(([p]) => p));
    }
  });
  it('counts points', () => {
    expect([2, 3, 5, 7, 11, 13, 17, 19].map((p) => traceOfFrobenius(E, p))).toEqual([-2, -1, 1, -2, 1, 4, -2, 0]);
    for (const p of [5, 7, 13, 31]) {
      expect(listPoints(E, p).length).toBe(countPoints(E, p));
    }
    expect(reductionType(E, 11)).toBe('split multiplicative');
    expect(reductionType(E, 13)).toBe('good');
    expect(reductionType(getCurve('27a').curve, 3)).toBe('additive');
  });
  it('Hasse bound', () => {
    for (const c of CURVES) {
      for (const p of primesUpTo(400)) {
        expect(Math.abs(traceOfFrobenius(c.curve, p))).toBeLessThanOrEqual(2 * Math.sqrt(p));
      }
    }
  });
  it('the group law is a group law', () => {
    for (const p of [7, 13, 23]) {
      const pts = listPoints(E, p);
      const n = pts.length;
      for (let i = 0; i < Math.min(pts.length, 12); i++) {
        for (let j = 0; j < Math.min(pts.length, 12); j++) {
          const sum = addPoints(E, pts[i], pts[j], p);
          expect(onCurve(E, sum, p)).toBe(true);
          expect(addPoints(E, pts[j], pts[i], p)).toEqual(sum);
          const k = (i + j + 1) % pts.length;
          expect(addPoints(E, sum, pts[k], p)).toEqual(addPoints(E, pts[i], addPoints(E, pts[j], pts[k], p), p));
        }
        expect(multiplyPoint(E, n, pts[i], p)).toBeNull();
        expect(n % pointOrder(E, pts[i], p)).toBe(0);
      }
    }
  });
  it('point counts over extensions follow from a_p', () => {
    expect(pointsOverExtension(5, 1, 1)).toBe(5);
    // y² = x³ + 1 over F_5 is supersingular: a = 0, so #E(F_25) = 25 + 1 + 10
    expect(pointsOverExtension(5, 0, 2)).toBe(36);
  });
  it('modularity: every eta-quotient curve matches its form', () => {
    const limit = 1500;
    for (const c of CURVES) {
      if (!c.eta) continue;
      const form = etaQuotient(c.eta, limit);
      const a = lSeriesCoefficients(c.curve, limit);
      for (let n = 1; n <= limit; n++) {
        if (a[n] !== form[n]) throw new Error(`${c.label}: a(${n}) = ${a[n]} but the form has ${form[n]}`);
      }
    }
  });
  it('CM curves have a_p = 0 at inert primes', () => {
    for (const p of primesUpTo(500)) {
      if (p > 3 && p % 3 === 2) expect(traceOfFrobenius(getCurve('27a').curve, p)).toBe(0);
      if (p % 4 === 3) expect(traceOfFrobenius(getCurve('32a').curve, p)).toBe(0);
    }
  });
});

describe('L-functions', () => {
  it('log gamma', () => {
    expect(Math.exp(logGamma(5))).toBeCloseTo(24, 10);
    expect(Math.exp(logGamma(0.5))).toBeCloseTo(Math.sqrt(Math.PI), 12);
  });
  it('special values match the published ones', () => {
    expect(lValue(lDataFor('11a'), 1)).toBeCloseTo(0.2538418608559107, 10);
    expect(leadingTaylorCoefficient(lDataFor('37a'), 0)).toBeCloseTo(0, 10);
    expect(leadingTaylorCoefficient(lDataFor('37a'), 1)).toBeCloseTo(0.3059997738340523, 9);
    expect(leadingTaylorCoefficient(lDataFor('389a'), 2)).toBeCloseTo(0.7593165002, 8);
    expect(leadingTaylorCoefficient(lDataFor('5077a'), 3)).toBeCloseTo(1.7318499001, 7);
  });
  it('analytic rank equals rank for the catalogue', () => {
    for (const c of CURVES) expect(analyticRank(lDataFor(c.label))).toBe(c.rank);
  });
  it('satisfies the functional equation and agrees with the Dirichlet series', () => {
    const data = lDataFor('11a');
    const a = completedL(data, 1.7, 2.3);
    const b = completedL(data, 0.3, -2.3);
    expect(a.re).toBeCloseTo(b.re, 10);
    expect(a.im).toBeCloseTo(b.im, 10);
    const coeffs = lSeriesCoefficients(getCurve('11a').curve, 20000);
    let sum = 0;
    for (let n = 1; n <= 20000; n++) sum += coeffs[n] / n ** 3;
    expect(lValue(data, 3)).toBeCloseTo(sum, 6);
  });
  it('finds the first zeros on the critical line', () => {
    const zeros = criticalZeros(lDataFor('11a'), 0.5, 12);
    expect(zeros[0]).toBeCloseTo(6.36261389, 4);
    expect(zeros[1]).toBeCloseTo(8.60353962, 4);
    expect(Math.abs(hardyZ(lDataFor('11a'), 0))).toBeCloseTo(0.2538418608559107, 8);
    const z37 = criticalZeros(lDataFor('37a'), 0.5, 8);
    expect(z37[0]).toBeCloseTo(5.00317001, 4);
  });
});

describe('Sato–Tate', () => {
  it('Chebyshev polynomials are symmetric power traces', () => {
    const theta = 0.7;
    for (let k = 0; k < 8; k++) {
      expect(chebyshevU(k, Math.cos(theta))).toBeCloseTo(Math.sin((k + 1) * theta) / Math.sin(theta), 10);
    }
  });
  it('theoretical moments', () => {
    expect([0, 2, 4, 6, 8].map(satoTateMoment)).toEqual([1, 1, 2, 5, 14]);
    expect([0, 2, 4, 6].map(cmMoment)).toEqual([1, 1, 3, 10]);
  });
  it('a non-CM curve follows the semicircle and a CM curve does not', () => {
    const generic = frobeniusAngles(getCurve('11a').curve, 20000);
    expect(traceMoment(generic, 2)).toBeCloseTo(1, 1);
    expect(traceMoment(generic, 4)).toBeCloseTo(2, 0);
    for (let k = 1; k <= 4; k++) expect(Math.abs(symmetricPowerAverage(generic, k))).toBeLessThan(0.08);
    const cm = frobeniusAngles(getCurve('32a').curve, 20000);
    expect(traceMoment(cm, 4)).toBeCloseTo(3, 0);
    expect(symmetricPowerAverage(cm, 2)).toBeCloseTo(0, 1);
    expect(symmetricPowerAverage(cm, 4)).toBeGreaterThan(0.5);
  });
});
