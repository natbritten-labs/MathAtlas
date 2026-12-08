import { describe, expect, it } from 'vitest';
import {
  CBRT2_MEASURES,
  cbrt2SearchRange,
  cbrt2SolutionsUpTo,
  certifiedProgress,
  complexRoots,
  FORMS,
  formRoots,
  MAX_CERTIFIED_Y,
  smallValues,
  solveCbrt2Certified,
  startCertifiedSearch,
  stepCertifiedSearch,
  thueConstant,
} from '@/lib/diophantine/thue';
import { bakerDavenport, classNumberOne, classNumbers, fibonacciPowerSieve, MAX_CLASS_LIMIT, searchThreeTwo } from '@/lib/diophantine/linear-forms';
import { gapCountBound, measureExponentCap, rothDilemma } from '@/lib/diophantine/effective';
import { convergentExponents } from '@/lib/diophantine/approx';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';

const voutier = CBRT2_MEASURES[CBRT2_MEASURES.length - 1];
const bennett = CBRT2_MEASURES.find((m) => m.who === 'Bennett')!;

function runAll(m: number, measure: { c: number; kappa: number }) {
  const s = startCertifiedSearch(m, measure);
  let guard = 0;
  while (stepCertifiedSearch(s, 250_000) && guard++ < 10_000);
  return s;
}

describe('the certified search for x³ − 2y³ = m', () => {
  it('agrees with the exact BigInt search', () => {
    for (const m of [1, -1, 6, 10, -27, 100, 1999]) expect(cbrt2SearchRange(m, 0, 3000)).toEqual(cbrt2SolutionsUpTo(m, 0, 3000));
  });

  it('matches solveCbrt2Certified when run in chunks', () => {
    for (const m of [1, -1, 3, 5, 6, 25, 46, -27, 100, 2000]) {
      const s = runAll(m, voutier);
      expect(s.phase).toBe('done');
      expect(certifiedProgress(s)).toBe(1);
      expect(s.solutions, String(m)).toEqual(solveCbrt2Certified(m).solutions);
    }
  });

  it('refuses bounds it cannot search, and survives junk input', () => {
    const liouville = startCertifiedSearch(1, CBRT2_MEASURES[0]);
    expect(liouville.yBound).toBe(Infinity);
    expect(liouville.searchable).toBe(false);
    expect(stepCertifiedSearch(liouville, 10)).toBe(false);
    expect(certifiedProgress(liouville)).toBe(0);
    const baker = startCertifiedSearch(1, CBRT2_MEASURES[1]);
    expect(baker.log10Bound).toBeGreaterThan(100);
    expect(baker.searchable).toBe(false);
    // The largest m with Bennett’s measure still fits under the cap.
    const big = startCertifiedSearch(-1e9, bennett);
    expect(big.m).toBe(-2000);
    expect(big.yBound).toBeLessThanOrEqual(MAX_CERTIFIED_Y);
    expect(startCertifiedSearch(Number.NaN, voutier).m).toBe(1);
    expect(startCertifiedSearch(0, voutier).m).toBe(1);
  });
});

describe('forms and their small values', () => {
  it('finds the roots of each form', () => {
    expect(formRoots([1, 0, 0, -2]).map((r) => r.toFixed(10))).toEqual([Math.cbrt(2).toFixed(10)]);
    for (const f of FORMS) {
      const roots = complexRoots(f.coeffs);
      expect(roots).toHaveLength(f.coeffs.length - 1);
      expect(formRoots(f.coeffs).length).toBeGreaterThan(0);
    }
  });

  it('lists the small values, including the published solutions of F = 1', () => {
    for (const f of FORMS) {
      const vals = smallValues(f.coeffs, 60, 1);
      const got = new Set(vals.map((v) => `${v.x},${v.y}`));
      for (const [x, y] of f.knownOne!) {
        if (y > 0) expect(got.has(`${x},${y}`), `${f.id} ${x},${y}`).toBe(true);
        if (y < 0) expect(got.has(`${-x},${-y}`), `${f.id} ${-x},${-y}`).toBe(true);
      }
      for (const v of vals) expect(Math.abs(v.value)).toBe(1);
    }
  });

  it('puts every small value inside Thue’s cone |θ − x/y| ≤ C·M/y^d for large y', () => {
    const coeffs = [1, 0, 0, -2];
    const theta = formRoots(coeffs)[0];
    const C = thueConstant(coeffs, theta);
    expect(C).toBeCloseTo(1 / (3 * Math.cbrt(4)), 6);
    const vals = smallValues(coeffs, 400, 100).filter((v) => v.y >= 10);
    expect(vals.length).toBeGreaterThanOrEqual(3);
    for (const v of vals) expect(v.log10Dist).toBeLessThanOrEqual(Math.log10((C * Math.abs(v.value) * 1.05) / v.y ** 3));
  });

  it('clamps its inputs', () => {
    expect(smallValues([1, 0, 0, -2], Number.NaN, Number.NaN).every((v) => Number.isFinite(v.log10Dist))).toBe(true);
    expect(smallValues([1, 0, 0, -2], 1e9, 1e9).length).toBeGreaterThan(0);
  });
});

describe('class numbers and Fibonacci powers', () => {
  it('lists class numbers of fundamental discriminants', () => {
    const list = classNumbers(200);
    expect(list.find(([D]) => D === -23)![1]).toBe(3);
    expect(list.filter(([, h]) => h === 1).map(([D]) => D)).toEqual(classNumberOne(200));
    expect(classNumbers(Number.NaN)).toEqual([[-3, 1]]);
    expect(classNumbers(1e9).length).toBe(classNumbers(MAX_CLASS_LIMIT).length);
  });

  it('sieves Fibonacci numbers for perfect powers', () => {
    const s = fibonacciPowerSieve(1500);
    expect(s.powers.map(([n]) => n)).toEqual([1, 2, 6, 12]);
    expect(s.powers.find(([n]) => n === 12)![1]).toBe(BigInt(12));
    expect(s.byExponent[0].k).toBe(2);
    expect(s.exactChecks).toBeLessThan(100);
    expect(fibonacciPowerSieve(Number.NaN).powers.map(([n]) => n)).toEqual([1]);
  });
});

describe('effective and ineffective bounds', () => {
  it('turns a measure into an exponent cap that no convergent of ∛2 crosses', () => {
    const exps = convergentExponents(numberValue('cbrt2', 600), numberCF('cbrt2', 600));
    expect(exps.length).toBeGreaterThan(100);
    for (const m of CBRT2_MEASURES) for (const e of exps) expect(e.exponent).toBeLessThan(measureExponentCap(m.c, m.kappa, e.log10q));
    expect(measureExponentCap(0.25, 2.5, 0)).toBe(Infinity);
    expect(measureExponentCap(0.25, 2.5, 100)).toBeCloseTo(2.5 + Math.log10(4) / 100, 12);
  });

  it('counts with the gap principle', () => {
    expect(gapCountBound(1, 0.5)).toBe(1);
    expect(gapCountBound(1000, 1)).toBe(1 + Math.floor(Math.log(1000) / Math.LN2));
    expect(Number.isFinite(gapCountBound(Number.NaN, Number.NaN))).toBe(true);
    const r = rothDilemma(5, 1e6, 0.5);
    expect(r.loglogCeiling).toBeCloseTo(11, 12);
    expect(r.countInWindow).toBe(gapCountBound(1e6, 0.5));
    expect(Number.isFinite(rothDilemma(Number.NaN, Number.NaN, Number.NaN).loglogCeiling)).toBe(true);
  });
});

describe('the Baker–Davenport reduction at the largest starting bound', () => {
  it('stays finite and still finds every solution', () => {
    for (const c of [1, -1, 5, -13, 65]) {
      const steps = bakerDavenport(c, 400);
      expect(steps.length).toBeGreaterThan(0);
      for (const s of steps) expect(Number.isFinite(s.after)).toBe(true);
      expect(steps[0].after).toBeLessThan(2000);
      const final = steps[steps.length - 1].after;
      expect(searchThreeTwo(c, Math.max(8, final))).toEqual(searchThreeTwo(c, 2000));
    }
  });
});
