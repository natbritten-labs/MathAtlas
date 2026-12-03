import { describe, expect, it } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import { countRootsMod, discriminant, factorPattern, rootsMod } from '@/lib/langlands/polymod';
import { etaPartialProducts, etaQuotient, pentagonalTerms } from '@/lib/langlands/qseries';
import {
  CUBIC,
  ETA_SPEC,
  FORMS,
  Q1,
  Q2,
  Q3,
  classifyPrime,
  comparisonRow,
  comparisonTable,
  completelySplitPrimes,
  cubicFormCoefficient,
  cubicFormSeries,
  discriminantSymbol,
  ellipseExtent,
  eulerCoefficient,
  evalForm,
  formDiscriminant,
  isReduced,
  isSquareMod23,
  nextPrimeAtLeast,
  previousPrimeAtMost,
  reducedForms,
  representations,
  rootWitness,
  seriesTerms,
  tallyComparison,
  thetaDifference,
  thetaIdentityRows,
  thetaSeries,
} from '@/lib/langlands/cubic-law';

describe('the product q ∏ (1 − qⁿ)(1 − q²³ⁿ)', () => {
  it('starts q − q² − q³ + q⁶ + q⁸ − q¹³ − q¹⁶ + q²³', () => {
    expect(seriesTerms(cubicFormSeries(23))).toEqual([
      { exp: 1, coeff: 1 },
      { exp: 2, coeff: -1 },
      { exp: 3, coeff: -1 },
      { exp: 6, coeff: 1 },
      { exp: 8, coeff: 1 },
      { exp: 13, coeff: -1 },
      { exp: 16, coeff: -1 },
      { exp: 23, coeff: 1 },
    ]);
  });

  it('Euler coefficients match the pentagonal number theorem', () => {
    const limit = 5000;
    const expected = new Array<number>(limit + 1).fill(0);
    for (const { exp, sign } of pentagonalTerms(1, limit)) expected[exp] = sign;
    for (let m = 0; m <= limit; m++) expect(eulerCoefficient(m)).toBe(expected[m]);
    expect(eulerCoefficient(-1)).toBe(0);
  });

  it('single coefficients agree with the expanded series up to q^20000', () => {
    const limit = 20000;
    const series = etaQuotient(ETA_SPEC, limit);
    for (let n = 0; n <= limit; n++) expect(cubicFormCoefficient(n)).toBe(series[n]);
  });

  it('partial products lock in: after n factors, coefficients up to q^(n+1) are final', () => {
    const maxExp = 60;
    const full = cubicFormSeries(maxExp);
    const frames = etaPartialProducts(ETA_SPEC, maxExp, maxExp);
    expect(frames).toHaveLength(maxExp + 1);
    for (let n = 0; n <= maxExp; n++) {
      for (let k = 0; k <= Math.min(maxExp, n + 1); k++) expect(frames[n][k]).toBe(full[k]);
    }
    expect(Array.from(frames[maxExp])).toEqual(Array.from(full));
  });

  it('a(p) is −1, 0 or 2 at every prime p ≠ 23 below 20,000, and a(23) = 1', () => {
    const series = cubicFormSeries(20000);
    const seen = new Set<number>();
    for (const p of primesUpTo(20000)) {
      if (p === 23) continue;
      expect([-1, 0, 2]).toContain(series[p]);
      seen.add(series[p]);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([-1, 0, 2]);
    expect(series[23]).toBe(1);
  });
});

describe('quadratic forms of discriminant −23', () => {
  it('there are exactly three reduced forms, and they are Q₁, Q₂, Q₃', () => {
    expect(discriminant(CUBIC)).toBe(BigInt(-23));
    expect(reducedForms(-23)).toEqual([
      [1, 1, 6],
      [2, -1, 3],
      [2, 1, 3],
    ]);
    for (const form of FORMS) {
      expect(formDiscriminant(form)).toBe(-23);
      expect(isReduced(form)).toBe(true);
    }
    // sanity: class numbers of some other discriminants
    expect(reducedForms(-4)).toHaveLength(1);
    expect(reducedForms(-20)).toHaveLength(2);
    expect(reducedForms(-47)).toHaveLength(5);
  });

  it('representations really are solutions, and agree with the theta series', () => {
    const maxN = 600;
    for (const form of FORMS) {
      const theta = thetaSeries(form, maxN);
      expect(theta[0]).toBe(1);
      for (let n = 0; n <= maxN; n++) {
        const reps = representations(form, n);
        expect(reps.length).toBe(theta[n]);
        for (const [x, y] of reps) expect(evalForm(form, x, y)).toBe(n);
        expect(new Set(reps.map(([x, y]) => `${x},${y}`)).size).toBe(reps.length);
      }
    }
  });

  it('theta series agree with a brute-force count over a box', () => {
    const maxN = 300;
    for (const form of FORMS) {
      const brute = new Int32Array(maxN + 1);
      for (let x = -40; x <= 40; x++) {
        for (let y = -40; y <= 40; y++) {
          const v = evalForm(form, x, y);
          if (v <= maxN) brute[v]++;
        }
      }
      expect(Array.from(thetaSeries(form, maxN))).toEqual(Array.from(brute));
    }
  });

  it('Q₂ and Q₃ have equal representation counts', () => {
    expect(Array.from(thetaSeries(Q2, 3000))).toEqual(Array.from(thetaSeries(Q3, 3000)));
  });

  it('lattice points on Q = n lie inside the ellipse extent', () => {
    for (const form of FORMS) {
      for (const n of [2, 3, 59, 101, 499]) {
        const ext = ellipseExtent(form, n);
        for (const [x, y] of representations(form, n)) {
          expect(Math.abs(x)).toBeLessThanOrEqual(ext.x + 1e-9);
          expect(Math.abs(y)).toBeLessThanOrEqual(ext.y + 1e-9);
        }
      }
    }
  });

  it('η(z)η(23z) = ½(θ₁ − θ₂), coefficient by coefficient up to q^2000', () => {
    const maxN = 2000;
    const eta = etaQuotient(ETA_SPEC, maxN);
    const diff = thetaDifference(maxN);
    for (let n = 0; n <= maxN; n++) expect(diff[n]).toBe(eta[n]);
    const rows = thetaIdentityRows(60);
    expect(rows).toHaveLength(60);
    expect(rows.every((row) => row.agree)).toBe(true);
    expect(rows[58]).toEqual({ n: 59, r1: 4, r2: 0, half: 2, a: 2, agree: true });
    expect(rows[1]).toEqual({ n: 2, r1: 0, r2: 2, half: -1, a: -1, agree: true });
  });
});

describe('classifying primes', () => {
  it('(−23 / p) = 1 exactly when p is a square mod 23, and when −23 has a square root mod p', () => {
    for (const p of primesUpTo(5000)) {
      if (p === 23) {
        expect(discriminantSymbol(p)).toBe(0);
        continue;
      }
      expect(discriminantSymbol(p) === 1).toBe(isSquareMod23(p));
      if (p > 2) {
        let hasRoot = false;
        if (p < 400) {
          for (let x = 0; x < p; x++) if ((x * x + 23) % p === 0) hasRoot = true;
          expect(hasRoot).toBe(discriminantSymbol(p) === 1);
        }
      }
    }
  });

  it('Legendre symbol, then which form: agrees with how the cubic factors, for every p < 5000', () => {
    const series = cubicFormSeries(5000);
    for (const p of primesUpTo(5000)) {
      if (p === 23) continue;
      const c = classifyPrime(p);
      const pattern = factorPattern(CUBIC, p);
      expect(pattern.squarefree).toBe(true);
      expect(c.predictedDegrees).toEqual(pattern.degrees);
      expect(c.predictedRoots).toBe(countRootsMod(CUBIC, p));
      expect(c.predictedA).toBe(series[p]);
      // a prime with (−23/p) = 1 is represented by exactly one of Q₁, Q₂; otherwise by neither
      if (c.symbol === 1) expect(c.byQ1.length > 0).toBe(c.byQ2.length === 0);
      else expect(c.byQ1.length + c.byQ2.length).toBe(0);
    }
  });

  it('the ramified prime 23', () => {
    const c = classifyPrime(23);
    expect(c.kind).toBe('ramified');
    expect(rootsMod(CUBIC, 23)).toEqual([3, 10]);
    expect(factorPattern(CUBIC, 23).squarefree).toBe(false);
    const row = comparisonRow(23);
    expect(row).toMatchObject({ rootCount: 2, a: 1, ramified: true });
  });

  it('the first completely split primes are 59, 101, 167, 173, 211', () => {
    expect(completelySplitPrimes(220)).toEqual([59, 101, 167, 173, 211]);
    expect(representations(Q1, 59)).toEqual([
      [-5, -2],
      [7, -2],
      [-7, 2],
      [5, 2],
    ]);
    expect(classifyPrime(2).kind).toBe('nonprincipal');
    expect(classifyPrime(5).kind).toBe('inert');
  });
});

describe('the comparison table', () => {
  it('all 1,228 primes below 10,000 other than 23 agree', () => {
    const primes = primesUpTo(10000);
    expect(primes).toHaveLength(1229);
    const rows = comparisonTable(primes, cubicFormSeries(10000));
    const tally = tallyComparison(rows);
    expect(tally.checked).toBe(1228);
    expect(tally.agree).toBe(1228);
    expect(tally.threeRoots + tally.oneRoot + tally.noRoots).toBe(1228);
    // Chebotarev for S₃: about 1/6, 1/2 and 1/3
    expect(tally.threeRoots / 1228).toBeGreaterThan(0.12);
    expect(tally.threeRoots / 1228).toBeLessThan(0.2);
    expect(tally.oneRoot / 1228).toBeGreaterThan(0.45);
    expect(tally.oneRoot / 1228).toBeLessThan(0.55);
  });

  it('roots at p = 59, with witnesses', () => {
    const row = comparisonRow(59);
    expect(row.roots).toEqual([4, 13, 42]);
    expect(row).toMatchObject({ rootCount: 3, a: 2, agree: true, ramified: false });
    expect(rootWitness(4, 59)).toEqual({ value: 59, multiple: 1 });
    for (const r of row.roots ?? []) expect(Number.isInteger(rootWitness(r, 59).multiple)).toBe(true);
  });

  it('with and without a cached series, and by either root count, the row is the same', () => {
    const series = cubicFormSeries(3000);
    for (const p of primesUpTo(3000)) {
      const row = comparisonRow(p);
      expect(row).toEqual(comparisonRow(p, series));
      expect(row.rootCount).toBe(countRootsMod(CUBIC, p));
    }
  });

  it('spot checks at large primes below 100,000 and beyond', () => {
    for (const start of [10007, 31337, 65537, 77777, 99991]) {
      const p = nextPrimeAtLeast(start);
      const row = comparisonRow(p);
      expect(row.agree).toBe(true);
      expect(row.rootCount).toBe(countRootsMod(CUBIC, p));
      for (const r of row.roots ?? []) expect(Number.isInteger(rootWitness(r, p).multiple)).toBe(true);
    }
    const big = comparisonRow(nextPrimeAtLeast(1000000));
    expect(big.roots).toBeNull();
    expect(big.agree).toBe(true);
  });

  it('neighbouring primes', () => {
    expect(nextPrimeAtLeast(24)).toBe(29);
    expect(nextPrimeAtLeast(29)).toBe(29);
    expect(nextPrimeAtLeast(-5)).toBe(2);
    expect(previousPrimeAtMost(28)).toBe(23);
    expect(previousPrimeAtMost(1)).toBe(2);
  });
});
