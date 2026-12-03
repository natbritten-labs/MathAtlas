import { describe, expect, it } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import { CURVES, discriminant, getCurve, invariants, lSeriesCoefficients, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { matMul } from '@/lib/langlands/modular';
import { etaQuotient } from '@/lib/langlands/qseries';
import {
  FULL_TERMS,
  act,
  arithmeticSide,
  balancedBasePoint,
  combine,
  compareTraces,
  eichlerIntegral,
  factorsUntilSettled,
  fermatRatioLowerBound,
  freyCubic,
  freyData,
  gamma0Sample,
  genusTerms,
  genusX0,
  invariantsAtTerms,
  isFreyPair,
  isGoodPrimeFor,
  latticeInvariants,
  period,
  periodData,
  periodFrom,
  periodPath,
  recoverCurve,
  reduceLattice,
  shortModel,
} from '@/lib/langlands/modularity';

const ETA_CURVES = CURVES.filter((c) => c.eta);
const PRESETS: Array<[number, number]> = [
  [1, 8],
  [5, 27],
  [1, 80],
  [3, 125],
  [1, 2400],
  [2, 3 ** 10 * 109],
];

describe('the genus of X₀(N)', () => {
  it('reproduces the known lists of genus 0 and genus 1 levels', () => {
    const genus0: number[] = [];
    const genus1: number[] = [];
    for (let N = 1; N <= 100; N++) {
      const g = genusX0(N);
      if (g === 0) genus0.push(N);
      if (g === 1) genus1.push(N);
    }
    expect(genus0).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 16, 18, 25]);
    expect(genus1).toEqual([11, 14, 15, 17, 19, 20, 21, 24, 27, 32, 36, 49]);
  });

  it('has no cusp forms of weight 2 and level 2, and exactly one at level 11', () => {
    expect(genusX0(2)).toBe(0);
    expect(genusX0(11)).toBe(1);
  });

  it('matches published values further out', () => {
    // Standard tables: g(X₀(23)) = 2, g(37) = 2, g(43) = 3, g(50) = 2, g(64) = 3, g(100) = 7.
    expect([23, 37, 43, 50, 64, 100].map(genusX0)).toEqual([2, 2, 3, 2, 3, 7]);
    // For a prime p ≡ 11 mod 12 the genus is (p + 1)/12.
    for (const p of [11, 23, 47, 59, 71, 83]) expect(genusX0(p)).toBe((p + 1) / 12);
  });

  it('breaks the formula into its terms', () => {
    expect(genusTerms(11)).toEqual({ level: 11, mu: 12, nu2: 0, nu3: 0, nuInf: 2, genus: 1 });
    expect(genusTerms(2)).toEqual({ level: 2, mu: 3, nu2: 1, nu3: 0, nuInf: 2, genus: 0 });
    expect(genusTerms(1)).toEqual({ level: 1, mu: 1, nu2: 1, nu3: 1, nuInf: 1, genus: 0 });
    expect(genusTerms(36)).toEqual({ level: 36, mu: 72, nu2: 0, nu3: 0, nuInf: 12, genus: 1 });
    for (let N = 1; N <= 200; N++) {
      const t = genusTerms(N);
      expect(1 + t.mu / 12 - t.nu2 / 4 - t.nu3 / 3 - t.nuInf / 2).toBeCloseTo(t.genus, 9);
      expect(t.genus).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('the Frey curve', () => {
  it('has discriminant 16(ABC)²', () => {
    for (const [A, B] of PRESETS.slice(0, 5)) {
      const data = freyData(A, B);
      expect(Number(data.discriminant)).toBe(invariants(data.curve).discriminant);
      expect(Number(data.discriminant)).toBe(16 * (A * B * (A + B)) ** 2);
    }
    const big = freyData(2, 3 ** 10 * 109);
    expect(big.C).toBe(23 ** 5);
    const abc = BigInt(2) * BigInt(3 ** 10 * 109) * BigInt(23 ** 5);
    expect(big.discriminant).toBe(BigInt(16) * abc * abc);
  });

  it('factorises the discriminant correctly', () => {
    for (const [A, B] of PRESETS) {
      const data = freyData(A, B);
      let product = BigInt(1);
      for (const [p, e] of data.discriminantFactors) product *= BigInt(p) ** BigInt(e);
      expect(product).toBe(data.discriminant);
      expect(data.logDiscriminant).toBeCloseTo(Math.log(Number(data.discriminant)), 9);
    }
    expect(freyData(2, 3 ** 10 * 109).discriminantFactors).toEqual([
      [2, 6],
      [3, 20],
      [23, 10],
      [109, 2],
    ]);
  });

  it('has a node at every odd prime dividing ABC', () => {
    for (const [A, B] of PRESETS) {
      const data = freyData(A, B);
      expect(data.oddPrimes.length).toBeGreaterThan(0);
      for (const prime of data.oddPrimes) {
        expect(prime.multiplicative).toBe(true);
        expect(Math.abs(traceOfFrobenius(data.curve, prime.p))).toBe(1);
        // The node criterion: p divides Δ but not c₄ = 16(A² + AB + B²).
        expect((16 * (A * A + A * B + B * B)) % prime.p).not.toBe(0);
      }
    }
    // The same for every coprime pair in a box.
    for (let A = 1; A <= 30; A++) {
      for (let B = 1; B <= 30; B++) {
        if (!isFreyPair(A, B)) continue;
        for (const prime of freyData(A, B).oddPrimes) expect(prime.multiplicative).toBe(true);
      }
    }
  });

  it('has odd conductor equal to the odd part of the radical', () => {
    expect(freyData(1, 8).oddConductor).toBe(3);
    expect(freyData(5, 27).oddConductor).toBe(15);
    expect(freyData(1, 80).oddConductor).toBe(15);
    expect(freyData(3, 125).oddConductor).toBe(15);
    expect(freyData(1, 2400).oddConductor).toBe(105);
    expect(freyData(2, 3 ** 10 * 109).oddConductor).toBe(3 * 23 * 109);
  });

  it('computes the ratio of logarithms, which is large for the famous triples', () => {
    expect(freyData(1, 8).oddSzpiroRatio).toBeCloseTo(4, 12);
    expect(freyData(3, 125).oddSzpiroRatio).toBeCloseTo(Math.log(375 ** 2) / Math.log(15), 12);
    expect(freyData(2, 3 ** 10 * 109).oddSzpiroRatio).toBeGreaterThan(7);
    expect(freyData(1, 1).oddSzpiroRatio).toBeNull();
    expect(fermatRatioLowerBound(5)).toBe(10);
  });

  it('rejects pairs with a common factor and draws the right cubic', () => {
    expect(isFreyPair(6, 9)).toBe(false);
    expect(isFreyPair(0, 5)).toBe(false);
    expect(() => freyData(6, 9)).toThrow();
    expect(freyCubic(3, 5, 3)).toBe(0);
    expect(freyCubic(3, 5, -5)).toBe(0);
    expect(freyCubic(3, 5, 1)).toBe(-12);
  });
});

describe('periods of the level 11 form', () => {
  const f = etaQuotient(getCurve('11a').eta!, FULL_TERMS);
  const matrices = gamma0Sample(11);

  it('samples Γ₀(11) correctly', () => {
    expect(matrices).toHaveLength(10 + 10 + 20);
    for (const m of matrices) {
      expect(m.a * m.d - m.b * m.c).toBe(1);
      expect(m.c % 11).toBe(0);
    }
  });

  it('gives a period that does not depend on the base point', () => {
    for (const m of matrices.slice(0, 10)) {
      const balanced = period(f, m, FULL_TERMS);
      // Base points near the balanced one, so that τ and γτ both stay at a workable height.
      for (const tau of [
        { re: (-m.d + 0.3) / m.c, im: 1.3 / m.c },
        { re: (-m.d - 0.45) / m.c, im: 0.8 / m.c },
      ]) {
        const other = periodFrom(f, m, tau, FULL_TERMS);
        expect(other.re).toBeCloseTo(balanced.re, 9);
        expect(other.im).toBeCloseTo(balanced.im, 9);
      }
    }
  });

  it('is additive: P(γ₁γ₂) = P(γ₁) + P(γ₂)', () => {
    // The product has a much larger lower-left entry, so its period needs more terms.
    const long = etaQuotient(getCurve('11a').eta!, 4000);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const product = matMul(matrices[i], matrices[j]);
        expect(product.c % 11).toBe(0);
        if (product.c === 0) continue;
        const lhs = period(long, product, 4000);
        const p1 = period(f, matrices[i], FULL_TERMS);
        const p2 = period(f, matrices[j], FULL_TERMS);
        expect(lhs.re).toBeCloseTo(p1.re + p2.re, 8);
        expect(lhs.im).toBeCloseTo(p1.im + p2.im, 8);
      }
    }
  });

  it('follows a path whose running integral ends at the period', () => {
    const m = matrices[2];
    const path = periodPath(f, m, FULL_TERMS, 40);
    expect(path).toHaveLength(41);
    expect(path[0].integral.re).toBeCloseTo(0, 12);
    const tau = balancedBasePoint(m);
    const end = act(m, tau);
    expect(path[40].z.re).toBeCloseTo(end.re, 10);
    expect(path[40].z.im).toBeCloseTo(end.im, 10);
    expect(end.im).toBeCloseTo(tau.im, 12);
    const P = period(f, m, FULL_TERMS);
    expect(path[40].integral.re).toBeCloseTo(P.re, 10);
    expect(path[40].integral.im).toBeCloseTo(P.im, 10);
    for (const step of path) expect(step.z.im).toBeGreaterThanOrEqual(tau.im - 1e-12);
    // F is an antiderivative of 2πi f: check by a central difference.
    const z = { re: 0.2, im: 0.5 };
    const h = 1e-5;
    const up = eichlerIntegral(f, { re: z.re + h, im: z.im }, 200);
    const down = eichlerIntegral(f, { re: z.re - h, im: z.im }, 200);
    let fre = 0;
    let fim = 0;
    for (let n = 1; n <= 200; n++) {
      const amp = f[n] * Math.exp(-2 * Math.PI * n * z.im);
      fre += amp * Math.cos(2 * Math.PI * n * z.re);
      fim += amp * Math.sin(2 * Math.PI * n * z.re);
    }
    // 2πi (fre + i fim) = −2π fim + 2πi fre
    expect((up.re - down.re) / (2 * h)).toBeCloseTo(-2 * Math.PI * fim, 6);
    expect((up.im - down.im) / (2 * h)).toBeCloseTo(2 * Math.PI * fre, 6);
  });

  it('has periods that form a lattice, generated by the reduced basis', () => {
    const data = periodData(getCurve('11a').eta!, 11);
    const { lattice, periods } = data;
    expect(lattice.ok).toBe(true);
    expect(lattice.maxResidual).toBeLessThan(1e-8);
    periods.forEach((w, j) => {
      const [m, n] = lattice.coordinates[j];
      expect(Math.hypot(w.re - m * lattice.omega1.re - n * lattice.omega2.re, w.im - m * lattice.omega1.im - n * lattice.omega2.im)).toBeLessThan(1e-8);
    });
    // The basis vectors are themselves whole-number combinations of the periods.
    const w1 = combine(lattice.combo1, periods);
    const w2 = combine(lattice.combo2, periods);
    expect(Math.hypot(w1.re - lattice.omega1.re, w1.im - lattice.omega1.im)).toBeLessThan(1e-10);
    expect(Math.hypot(w2.re - lattice.omega2.re, w2.im - lattice.omega2.im)).toBeLessThan(1e-10);
    // Published periods of 11a1: real period 1.26920930…, the other ½·1.2692… + 1.45881661… i.
    expect(lattice.omega1.re).toBeCloseTo(1.2692093042795, 10);
    expect(lattice.omega1.im).toBeCloseTo(0, 10);
    expect(lattice.omega2.re).toBeCloseTo(1.2692093042795 / 2, 10);
    expect(lattice.omega2.im).toBeCloseTo(1.4588166169385, 10);
  });

  it('recovers c₄ = 496 and c₆ = 20008: the curve 11a1', () => {
    const data = periodData(getCurve('11a').eta!, 11);
    const { c4, c6, tau } = latticeInvariants(data.lattice.omega1, data.lattice.omega2);
    expect(tau.im).toBeGreaterThan(0);
    expect(Math.abs(c4.re - 496)).toBeLessThan(1e-8);
    expect(Math.abs(c6.re - 20008)).toBeLessThan(1e-7);
    expect(Math.abs(c4.im)).toBeLessThan(1e-8);
    expect(Math.abs(c6.im)).toBeLessThan(1e-7);
    // y² + y = x³ − x² − 10x − 20 has exactly these invariants.
    const cremona = invariants({ a1: 0, a2: -1, a3: 1, a4: -10, a6: -20 });
    expect([cremona.c4, cremona.c6]).toEqual([496, 20008]);
    // The catalogue's 11a is a different (isogenous) curve.
    const catalogue = invariants(getCurve('11a').curve);
    expect([catalogue.c4, catalogue.c6]).toEqual([16, -152]);
  });

  it('converges on the integers as terms are added', () => {
    const data = periodData(getCurve('11a').eta!, 11);
    const errors = [5, 20, 60, 150].map((terms) => Math.abs(invariantsAtTerms(data, terms).c4.re - 496));
    expect(errors[0]).toBeGreaterThan(1);
    expect(errors[1]).toBeLessThan(0.1);
    expect(errors[2]).toBeLessThan(1e-6);
    expect(errors[3]).toBeLessThan(1e-9);
  });
});

describe('the lattice reduction', () => {
  it('finds a basis of a lattice from scrambled combinations', () => {
    const u = { re: 1.3, im: 0.2 };
    const v = { re: -0.4, im: 0.9 };
    const combos: Array<[number, number]> = [
      [6, 4],
      [9, 6],
      [4, 2],
      [3, 7],
      [10, -5],
      [1, 1],
    ];
    const vectors = combos.map(([m, n]) => ({ re: m * u.re + n * v.re, im: m * u.im + n * v.im }));
    const lattice = reduceLattice(vectors);
    expect(lattice.ok).toBe(true);
    const area = Math.abs(lattice.omega1.re * lattice.omega2.im - lattice.omega1.im * lattice.omega2.re);
    expect(area).toBeCloseTo(Math.abs(u.re * v.im - u.im * v.re), 10);
    expect(lattice.omega1.re * lattice.omega2.im - lattice.omega1.im * lattice.omega2.re).toBeGreaterThan(0);
  });

  it('reports failure for vectors on one line, or with no common lattice', () => {
    expect(reduceLattice([{ re: 1, im: 0 }, { re: 2.5, im: 0 }]).ok).toBe(false);
    expect(reduceLattice([]).ok).toBe(false);
    expect(
      reduceLattice([
        { re: 1, im: 0 },
        { re: 0, im: 1 },
        { re: Math.SQRT2, im: Math.PI / 7 },
      ]).ok,
    ).toBe(false);
  });
});

describe('from the form back to a curve, level by level', () => {
  it.each(ETA_CURVES.map((c) => [c.label, c] as const))('%s: integral invariants and matching a_p', (_label, entry) => {
    const recovered = recoverCurve(entry.eta!, entry.conductor);
    expect(recovered.data.lattice.ok).toBe(true);
    expect(recovered.data.lattice.maxResidual).toBeLessThan(1e-8);
    // Whole numbers to well beyond six digits.
    expect(recovered.integralityError).toBeLessThan(1e-7);
    const catalogue = invariants(entry.curve);
    if (entry.label === '11a') {
      expect([recovered.c4, recovered.c6]).toEqual([496, 20008]);
    } else {
      expect([recovered.c4, recovered.c6]).toEqual([catalogue.c4, catalogue.c6]);
    }
    const rows = compareTraces(recovered.c4, recovered.c6, recovered.data.coefficients, 20);
    expect(rows).toHaveLength(20);
    for (const row of rows) {
      expect(row.agree).toBe(true);
      expect(isGoodPrimeFor(recovered.c4, recovered.c6, row.p)).toBe(true);
      expect(entry.conductor % row.p).not.toBe(0);
      // and the recovered curve agrees with the catalogue curve too
      expect(traceOfFrobenius(shortModel(recovered.c4, recovered.c6), row.p)).toBe(traceOfFrobenius(entry.curve, row.p));
    }
  });
});

describe('the two machines', () => {
  it('builds a(n) for every n exactly as lSeriesCoefficients does', () => {
    for (const label of ['11a', '14a', '27a', '36a']) {
      const entry = getCurve(label);
      const side = arithmeticSide(entry.curve, discriminant(entry.curve), 2000);
      side.advanceTo(137);
      expect(side.done).toBe(137);
      side.advanceTo(5000);
      expect(side.done).toBe(2000);
      const reference = lSeriesCoefficients(entry.curve, 2000);
      for (let n = 1; n <= 2000; n++) expect(Math.abs(side.values[n] - reference[n])).toBe(0);
    }
  });

  it('agrees with the eta quotient at every n up to 3000, primes and composites alike', () => {
    for (const entry of ETA_CURVES) {
      const side = arithmeticSide(entry.curve, discriminant(entry.curve), 3000);
      side.advanceTo(3000);
      const form = etaQuotient(entry.eta!, 3000);
      for (let n = 1; n <= 3000; n++) expect(Math.abs(side.values[n] - form[n])).toBe(0);
    }
  });

  it('gives a(11) = +1 at the bad prime of the flagship curve', () => {
    const entry = getCurve('11a');
    expect(traceOfFrobenius(entry.curve, 11)).toBe(1);
    expect(etaQuotient(entry.eta!, 11)[11]).toBe(1);
    expect(Array.from(etaQuotient(entry.eta!, 11)).slice(1)).toEqual([1, -2, -1, 2, 1, 2, -2, 0, -2, -2, 1]);
  });

  it('knows when a coefficient of the product has settled', () => {
    for (const entry of ETA_CURVES) {
      const final = etaQuotient(entry.eta!, 60);
      for (const p of primesUpTo(60)) {
        const steps = factorsUntilSettled(entry.eta!, p);
        // multiplying out further factors would not change q^p
        expect(steps).toBeLessThanOrEqual(p);
        expect(final[p]).toBe(etaQuotient(entry.eta!, p)[p]);
      }
    }
    expect(factorsUntilSettled([[1, 2], [11, 2]], 13)).toBe(12);
    expect(factorsUntilSettled([[6, 4]], 13)).toBe(2);
  });
});
