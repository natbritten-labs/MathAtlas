import { describe, expect, it, vi } from 'vitest';
import { add, div, formatQ, mul, q, sqrtExact, sub, toNumber, valuation, naiveHeight as naiveQ } from '@/lib/bsd/rational';
import {
  addFloat,
  addPoints,
  badPrimes,
  combination,
  curve,
  invariants,
  multiply,
  negate,
  onCurve,
  orderOf,
  realLocus,
  realRoots,
  reducesSmoothly,
  rpoint,
  toFloat,
  yValues,
} from '@/lib/bsd/curve';
import { canonicalHeight, heightByDoubling, heightPairing, regulator, smoothMultiplier, quadraticForm, heightMatrix } from '@/lib/bsd/heights';
import { agm, realComponents, realPeriod, realPeriodByIntegration, tamagawaMultiplicative } from '@/lib/bsd/period';
import { isClosedUnderAddition, torsionBoundFromReduction, torsionPoints, torsionStructure } from '@/lib/bsd/torsion';
import { CATALOGUE, equationString, getEntry, isSingular } from '@/lib/bsd/catalogue';
import { bsdTerms, coefficientsNeeded, functionalEquationResidual, lCoefficients, lDataOf, nearestSquare, tamagawaNumbers } from '@/lib/bsd/formula';
import { analyticRank } from '@/lib/langlands/lfunction';

vi.setConfig({ testTimeout: 60_000 });

describe('rationals', () => {
  it('keeps fractions in lowest terms with a positive denominator', () => {
    const a = q(6, -8);
    expect(a.num).toBe(BigInt(-3));
    expect(a.den).toBe(BigInt(4));
    expect(toNumber(add(q(1, 2), q(1, 3)))).toBeCloseTo(5 / 6, 15);
    expect(toNumber(div(mul(q(2, 3), q(9, 4)), sub(q(1), q(1, 2))))).toBeCloseTo(3, 15);
    expect(() => q(1, 0)).toThrow();
  });
  it('handles huge numbers', () => {
    const big = BigInt('1' + '0'.repeat(400));
    expect(toNumber(q(big, big * BigInt(4)))).toBeCloseTo(0.25, 12);
    expect(naiveQ(q(big, 7))).toBeCloseTo(400 * Math.LN10, 8);
    expect(sqrtExact(big * big)).toBe(big);
    expect(sqrtExact(big * big + BigInt(1))).toBeNull();
    expect(valuation(BigInt(-48), 2)).toBe(4);
    expect(formatQ(q(-3, 4))).toBe('−3/4');
    expect(formatQ(q(big, 3))).toContain('401 digits');
  });
});

describe('the group law', () => {
  const E37 = curve(0, 0, 1, -1, 0);
  const P = rpoint(0, 0);
  it('adds points to points on the curve, and is associative and commutative', () => {
    const pts = [1, 2, 3, -4, 5].map((n) => multiply(E37, n, P));
    for (const A of pts) for (const B of pts) {
      expect(onCurve(E37, addPoints(E37, A, B))).toBe(true);
      expect(addPoints(E37, A, B)).toEqual(addPoints(E37, B, A));
      for (const C of pts.slice(0, 3)) {
        expect(addPoints(E37, addPoints(E37, A, B), C)).toEqual(addPoints(E37, A, addPoints(E37, B, C)));
      }
    }
  });
  it('agrees with repeated addition and with the float law', () => {
    let R = null as ReturnType<typeof multiply>;
    for (let n = 1; n <= 12; n++) {
      R = addPoints(E37, R, P);
      expect(multiply(E37, n, P)).toEqual(R);
    }
    const A = multiply(E37, 2, P);
    const B = multiply(E37, 3, P);
    const exact = toFloat(addPoints(E37, A, B))!;
    const float = addFloat(E37, toFloat(A), toFloat(B))!;
    expect(float.x).toBeCloseTo(exact.x, 9);
    expect(float.y).toBeCloseTo(exact.y, 9);
  });
  it('handles inverses, the identity and points of order 2', () => {
    expect(addPoints(E37, P, negate(E37, P))).toBeNull();
    expect(addPoints(E37, P, null)).toEqual(P);
    const E = curve(0, 0, 0, -1, 0); // y² = x³ − x
    expect(addPoints(E, rpoint(1, 0), rpoint(1, 0))).toBeNull();
    expect(orderOf(E, rpoint(0, 0))).toBe(2);
    expect(orderOf(E37, P)).toBe(0);
    expect(combination(E37, [2, -2], [P, P])).toBeNull();
  });
  it('fixes the tangent intercept for curves with a₆ ≠ 0', () => {
    const E11 = curve(0, -1, 1, -10, -20);
    expect(multiply(E11, 2, rpoint(5, 5))).toEqual(rpoint(16, -61));
    expect(multiply(E11, 5, rpoint(5, 5))).toBeNull();
  });
  it('computes invariants exactly and finds the real curve', () => {
    expect(invariants(E37).discriminant).toBe(BigInt(37));
    expect(invariants(curve(0, -1, 1, -10, -20)).discriminant).toBe(BigInt(-161051));
    expect(badPrimes(curve(1, 0, 0, -119300, -16229850))).toEqual([2, 3, 5, 7]);
    expect(realRoots(E37)).toHaveLength(3);
    for (const piece of realLocus(E37, 4)) for (const pt of piece) {
      expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true);
    }
    expect(yValues(E37, -5)).toEqual([]);
  });
  it('tells whether a point reduces to a smooth point', () => {
    const E11 = curve(0, -1, 1, -10, -20);
    expect(reducesSmoothly(E11, rpoint(5, 5), 11)).toBe(false);
    expect(reducesSmoothly(E37, P, 37)).toBe(true);
  });
});

describe('heights', () => {
  const E37 = curve(0, 0, 1, -1, 0);
  it('match the LMFDB to 1e-12', () => {
    expect(canonicalHeight(E37, rpoint(0, 0))).toBeCloseTo(0.0511114082399688, 12);
    expect(regulator(curve(0, 1, 1, -2, 0), [rpoint(-1, 1), rpoint(0, 0)])).toBeCloseTo(0.152460177943144, 12);
    expect(regulator(curve(0, 0, 1, -7, 6), [rpoint(-2, 3), rpoint(-1, 3), rpoint(0, 2)])).toBeCloseTo(0.417143558758384, 12);
  });
  it('agree with the slow definition by doubling', () => {
    for (const e of [getEntry('37a1'), getEntry('389a1'), getEntry('5077a1'), getEntry('65a1')]) {
      for (const G of e.generators) {
        expect(Math.abs(canonicalHeight(e.curve, G) - heightByDoubling(e.curve, G, 7))).toBeLessThan(5e-4);
      }
    }
  });
  it('are quadratic: ĥ(nP) = n²ĥ(P), and zero on torsion', () => {
    const h = canonicalHeight(E37, rpoint(0, 0));
    for (const n of [2, 3, 5, 7]) expect(canonicalHeight(E37, multiply(E37, n, rpoint(0, 0)))).toBeCloseTo(n * n * h, 10);
    const E11 = curve(0, -1, 1, -10, -20);
    expect(canonicalHeight(E11, rpoint(5, 5))).toBe(0);
    expect(smoothMultiplier(E11, rpoint(5, 5))).toBeNull();
    expect(canonicalHeight(E37, null)).toBe(0);
  });
  it('handle points that meet a singular point at a bad prime', () => {
    // Multiples of a generator, with heights from local heights at each multiple.
    const e = CATALOGUE.find((c) => c.label === '65a1')!;
    const G = e.generators[0];
    const h = canonicalHeight(e.curve, G);
    expect(canonicalHeight(e.curve, multiply(e.curve, 3, G))).toBeCloseTo(9 * h, 9);
  });
  it('give a bilinear pairing whose quadratic form is ĥ', () => {
    const e = getEntry('389a1');
    const [A, B] = e.generators;
    const M = heightMatrix(e.curve, [A, B]);
    expect(heightPairing(e.curve, A, B)).toBeCloseTo(M[0][1], 12);
    const C = combination(e.curve, [3, -2], [A, B]);
    expect(canonicalHeight(e.curve, C)).toBeCloseTo(quadraticForm(M, [3, -2]), 9);
  });
});

describe('periods and Tamagawa numbers', () => {
  it('compute Ω by the AGM, agreeing with integration and the LMFDB', () => {
    for (const e of CATALOGUE.filter((c) => c.ref?.realPeriod)) {
      expect(realPeriod(e.curve)).toBeCloseTo(e.ref!.realPeriod!, 12);
    }
    for (const e of CATALOGUE.slice(0, 13)) {
      expect(Math.abs(realPeriod(e.curve) / realPeriodByIntegration(e.curve) - 1)).toBeLessThan(1e-6);
    }
    expect(agm(1, Math.SQRT2)).toBeCloseTo(1.19814023473559220744, 14);
    expect(realComponents(curve(0, 0, 1, -1, 0))).toBe(2);
    expect(realComponents(curve(0, -1, 1, -10, -20))).toBe(1);
  });
  it('find Tamagawa numbers at multiplicative primes', () => {
    const E14 = curve(1, 0, 1, 4, -6);
    expect(tamagawaMultiplicative(E14, 2)).toBe(2);
    expect(tamagawaMultiplicative(E14, 7)).toBe(3);
    expect(tamagawaMultiplicative(curve(0, -1, 1, -10, -20), 11)).toBe(5);
    expect(tamagawaMultiplicative(curve(0, -1, 1, 0, 0), 11)).toBe(1);
    expect(tamagawaMultiplicative(curve(0, 0, 0, -1, 0), 2)).toBeNull(); // additive
    expect(tamagawaMultiplicative(curve(0, 0, 1, -1, 0), 5)).toBe(1); // good
  });
});

describe('torsion', () => {
  it('finds the torsion points and agrees with the bound from reduction', () => {
    const expected: Record<string, number[]> = { '11a1': [5], '11a2': [], '11a3': [5], '14a1': [6], '15a1': [2, 4], '37b1': [3], '37a1': [], '65a1': [2], '210e8': [2] };
    for (const [label, structure] of Object.entries(expected)) {
      const E = getEntry(label).curve;
      const t = torsionPoints(E);
      expect(torsionStructure(t)).toEqual(structure);
      expect(isClosedUnderAddition(E, t)).toBe(true);
      expect(torsionBoundFromReduction(E) % t.length).toBe(0);
      for (const r of t) expect(onCurve(E, r.point)).toBe(true);
    }
    expect(torsionStructure(torsionPoints(curve(0, 0, 0, -1, 0)))).toEqual([2, 2]);
    // A = 0 in the short form, and coefficients large enough to pass 2⁵³ in c₆.
    expect(torsionStructure(torsionPoints(curve(0, 0, 1, 0, 0)))).toEqual([3]);
    expect(torsionStructure(torsionPoints(curve(0, 0, 0, 0, 1)))).toEqual([6]);
    expect(torsionStructure(torsionPoints(curve(449, -85260, -1193640, 0, 0)))).toEqual([2, 8]);
  });
});

describe('the catalogue and the formula', () => {
  it('has the right conductors: the functional equation holds for them and fails for nearby guesses', () => {
    for (const e of CATALOGUE) {
      const N = e.conductor;
      const a = lCoefficients(e.curve, coefficientsNeeded(2 * N));
      const w = e.rank % 2 === 0 ? 1 : -1;
      expect(functionalEquationResidual(a, N, w)).toBeLessThan(1e-9);
      expect(functionalEquationResidual(a, N, w === 1 ? -1 : 1)).toBeGreaterThan(1e-3);
      expect(functionalEquationResidual(a, Math.round(1.1 * N), w)).toBeGreaterThan(1e-5);
      expect(functionalEquationResidual(a, 2 * N, w)).toBeGreaterThan(1e-5);
    }
  });
  it('lists curves with independent generators on the curve, and readable equations', () => {
    for (const e of CATALOGUE) {
      expect(isSingular(e.curve)).toBe(false);
      expect(e.generators).toHaveLength(e.rank);
      for (const G of e.generators) expect(onCurve(e.curve, G)).toBe(true);
      if (e.rank > 0) expect(regulator(e.curve, e.generators)).toBeGreaterThan(1e-3);
      expect(e.equation).not.toMatch(/[-^_]/);
    }
    expect(equationString(curve(1, -1, 0, -79, 289))).toBe('y² + xy = x³ − x² − 79x + 289');
    expect(equationString(curve(0, 0, 1, -1, 0))).toBe('y² + y = x³ − x');
  });
  it('gives analytic rank = rank and the order of Sha as the tabulated square', () => {
    for (const e of CATALOGUE) {
      const t = bsdTerms(e);
      expect(t.analyticRank).toBe(e.rank);
      const s = nearestSquare(t.shaAnalytic);
      expect(s.square).toBe(e.sha);
      expect(s.error).toBeLessThan(1e-6);
      if (e.ref?.special) expect(t.leading).toBeCloseTo(e.ref.special, 9);
      if (e.ref?.torsion) expect(t.torsionOrder).toBe(e.ref.torsion);
    }
  });
  it('matches the LMFDB Tamagawa numbers', () => {
    expect(tamagawaNumbers(getEntry('14a1'))).toEqual([{ p: 2, c: 2 }, { p: 7, c: 3 }]);
    expect(tamagawaNumbers(getEntry('11a1'))).toEqual([{ p: 11, c: 5 }]);
    expect(analyticRank(lDataOf(getEntry('5077a1')))).toBe(3);
  });
});
