import { describe, expect, it } from 'vitest';
import { multiplicativeOrder, primesUpTo } from '@/lib/langlands/arith';
import { discriminant, factorPattern, patternLabel, polyMul, reducePoly, rootsMod } from '@/lib/langlands/polymod';
import {
  POLYNOMIALS,
  PatternTally,
  SplitScanner,
  centredCoefficients,
  expectedProportion,
  factorMod,
  getPolynomial,
  largestGap,
  purityAnalysis,
  purityScan,
  smallestPureModulus,
  splitAt,
  splitTable,
  tallyPatterns,
  unitsMod,
} from '@/lib/langlands/reciprocity';

const LIMIT = 30_000;
const tables = new Map<string, ReturnType<typeof splitTable>>();
function table(id: string) {
  let t = tables.get(id);
  if (!t) {
    t = splitTable(getPolynomial(id).coeffs, LIMIT);
    tables.set(id, t);
  }
  return t;
}

describe('the polynomial catalogue', () => {
  it('lists the discriminant of every polynomial', () => {
    for (const poly of POLYNOMIALS) {
      expect(discriminant(poly.coeffs), poly.label).toBe(BigInt(poly.discriminant));
    }
  });

  it('has cycle types that add up to the group and to the degree', () => {
    for (const poly of POLYNOMIALS) {
      const n = poly.coeffs.length - 1;
      expect(poly.cycleTypes.reduce((s, c) => s + c.count, 0), poly.label).toBe(poly.groupOrder);
      for (const c of poly.cycleTypes) expect(c.degrees.reduce((s, d) => s + d, 0)).toBe(n);
      // exactly one element, the identity, fixes every root
      expect(expectedProportion(poly, new Array(n).fill(1).join('+'))).toBeCloseTo(1 / poly.groupOrder, 12);
    }
  });

  it('gives a modulus exactly to the abelian groups', () => {
    for (const poly of POLYNOMIALS) expect(poly.modulus !== null, poly.label).toBe(poly.abelian);
  });

  it('labels polynomials readably', () => {
    expect(getPolynomial('x3-x-1').label).toBe('x³ − x − 1');
    expect(getPolynomial('phi5').label).toBe('x⁴ + x³ + x² + x + 1');
  });
});

describe('splitting of primes', () => {
  it('counts roots in agreement with brute force', () => {
    for (const poly of POLYNOMIALS) {
      for (const p of primesUpTo(200)) {
        const split = splitAt(poly.coeffs, p);
        expect(split.roots, `${poly.label} mod ${p}`).toBe(rootsMod(poly.coeffs, p).length);
        expect(split.ramified, `${poly.label} mod ${p}`).toBe(poly.discriminant % p === 0);
      }
    }
  });

  it('follows the classical laws', () => {
    for (const s of table('x2+1')) if (s.p > 2) expect(s.roots).toBe(s.p % 4 === 1 ? 2 : 0);
    for (const s of table('x2-2')) if (s.p > 2) expect(s.roots).toBe(s.p % 8 === 1 || s.p % 8 === 7 ? 2 : 0);
    for (const s of table('x2-5')) if (s.p !== 2 && s.p !== 5) expect(s.roots).toBe(s.p % 5 === 1 || s.p % 5 === 4 ? 2 : 0);
    for (const s of table('x2+x+1')) if (s.p !== 3) expect(s.roots).toBe(s.p % 3 === 1 ? 2 : 0);
    for (const s of table('x3-3x+1')) if (s.p !== 3) expect(s.key).toBe(s.p % 9 === 1 || s.p % 9 === 8 ? '1+1+1' : '3');
    // x³ − 2 always has exactly one root when p ≡ 2 mod 3
    for (const s of table('x3-2')) if (s.p > 3 && s.p % 3 === 2) expect(s.key).toBe('2+1');
  });

  it('factors cyclotomic polynomials by the multiplicative order of p', () => {
    for (const [id, n] of [['phi5', 5], ['phi7', 7], ['x4+1', 8]] as const) {
      const deg = getPolynomial(id).coeffs.length - 1;
      for (const s of table(id)) {
        if (s.ramified) continue;
        const order = multiplicativeOrder(s.p, n);
        expect(s.degrees, `${id} mod ${s.p}`).toEqual(new Array(deg / order).fill(order));
      }
    }
  });

  it('finds x⁴ + 1 reducible modulo every prime below 10,000', () => {
    for (const p of primesUpTo(10_000)) {
      expect(factorPattern([1, 0, 0, 0, 1], p).degrees.length, `p = ${p}`).toBeGreaterThan(1);
    }
  });

  it('scans in slices to the same table', () => {
    const scanner = new SplitScanner(getPolynomial('x3-x-1').coeffs, 2000);
    expect(scanner.advance(5).map((s) => s.p)).toEqual([2, 3, 5, 7, 11]);
    let guard = 0;
    while (!scanner.step(1) && guard++ < 10_000);
    expect(scanner.finished).toBe(true);
    expect(scanner.done).toBe(scanner.total);
    expect(scanner.splits).toEqual(splitTable(getPolynomial('x3-x-1').coeffs, 2000));
  });
});

describe('the Frobenius density theorem, numerically', () => {
  it('tallies over primes below 30,000 match the proportions of cycle types', () => {
    // Measured largest gaps at this limit run from 0.0005 (x³ − 3x + 1) to 0.0088 (x⁵ − x − 1); 0.02 leaves room.
    for (const poly of POLYNOMIALS) {
      const tally = tallyPatterns(table(poly.id));
      expect(tally.unramified + tally.ramified).toBe(table(poly.id).length);
      // no pattern outside the group ever appears
      for (const key of tally.counts.keys()) expect(expectedProportion(poly, key), `${poly.label}: ${key}`).toBeGreaterThan(0);
      expect(largestGap(poly, tally), poly.label).toBeLessThan(0.02);
    }
  });

  it('sets ramified primes aside', () => {
    const tally = new PatternTally();
    for (const s of splitTable(getPolynomial('x3-x-1').coeffs, 100)) tally.add(s);
    expect(tally.ramified).toBe(1); // only 23
    expect(tally.unramified).toBe(24);
    expect(tally.count('1+1+1')).toBe(1); // 59 is the first prime that splits completely
    expect(tally.proportion('1+1+1')).toBeCloseTo(1 / 24, 12);
  });
});

describe('purity of residue classes', () => {
  it('lists the units', () => {
    expect(unitsMod(12)).toEqual([1, 5, 7, 11]);
    expect(unitsMod(9)).toEqual([1, 2, 4, 5, 7, 8]);
  });

  it('is exactly 1 at the modulus of each abelian polynomial, and at its multiples', () => {
    const cases: Array<[string, number]> = [
      ['x2+1', 4],
      ['x2-2', 8],
      ['x2-5', 5],
      ['x2+x+1', 3],
      ['x3-3x+1', 9],
      ['phi5', 5],
      ['phi7', 7],
      ['x4+1', 8],
    ];
    for (const [id, m] of cases) {
      const poly = getPolynomial(id);
      expect(poly.modulus).toBe(m);
      expect(purityAnalysis(table(id), m).purity, `${poly.label} mod ${m}`).toBe(1);
      expect(purityAnalysis(table(id), 3 * m).purity, `${poly.label} mod ${3 * m}`).toBe(1);
      expect(smallestPureModulus(table(id), 200), poly.label).toBe(m);
    }
  });

  it('is 1 only at multiples of the modulus', () => {
    for (const id of ['x2+1', 'x2-5', 'x3-3x+1', 'phi5', 'phi7']) {
      const m0 = getPolynomial(id).modulus!;
      for (const { m, purity } of purityScan(table(id), 2, 120)) {
        expect(purity === 1, `${id} mod ${m}`).toBe(m % m0 === 0);
      }
    }
  });

  it('stays below 1 for the non-abelian polynomials for every modulus up to 200', () => {
    for (const id of ['x3-x-1', 'x3-2', 'x4-2', 'x4+x+1', 'x5-x-1']) {
      expect(smallestPureModulus(table(id), 200), id).toBeNull();
    }
  });

  it('sorts x³ − 2 half-way at modulus 3', () => {
    const report = purityAnalysis(table('x3-2'), 3);
    const [one, two] = report.classes;
    expect(one.residue).toBe(1);
    expect(one.pure).toBe(false);
    expect(two.pure).toBe(true);
    expect(two.counts).toEqual([['2+1', two.total]]);
    expect(report.inPure).toBe(two.total);
    expect(report.purity).toBeGreaterThan(0.45);
    expect(report.purity).toBeLessThan(0.55);
    expect(report.counted).toBe(table('x3-2').length - 2);
  });
});

describe('factorMod', () => {
  it('returns irreducible factors whose product is f and whose degrees match the pattern', () => {
    for (const poly of POLYNOMIALS) {
      for (const p of primesUpTo(260)) {
        const factors = factorMod(poly.coeffs, p);
        const pattern = factorPattern(poly.coeffs, p);
        if (!pattern.squarefree) {
          expect(factors).toBeNull();
          continue;
        }
        expect(factors).not.toBeNull();
        const product = factors!.reduce((acc, f) => polyMul(acc, f, p), [1]);
        expect(product, `${poly.label} mod ${p}`).toEqual(reducePoly(poly.coeffs, p));
        expect(patternLabel(factors!.map((f) => f.length - 1).sort((a, b) => b - a))).toBe(patternLabel(pattern.degrees));
        for (const f of factors!) expect(factorPattern(f, p).degrees).toEqual([f.length - 1]);
      }
    }
  });

  it('reproduces small factorisations', () => {
    // x² + 1 ≡ (x − 5)(x + 5) mod 13, since 5² = 25 ≡ −1
    expect(factorMod([1, 0, 1], 13)!.map((f) => centredCoefficients(f, 13))).toEqual([[5, 1], [-5, 1]]);
    // x⁴ + 1 ≡ (x² + x + 2)(x² − x + 2) mod 3
    expect(factorMod([1, 0, 0, 0, 1], 3)!.map((f) => centredCoefficients(f, 3))).toEqual([[-1, 1, 1], [-1, -1, 1]]);
    // x³ − x − 1 ≡ (x − 2)(x² + 2x + 3) mod 5
    expect(factorMod([-1, -1, 0, 1], 5)!.map((f) => centredCoefficients(f, 5))).toEqual([[-2, 1], [-2, 2, 1]]);
  });
});
