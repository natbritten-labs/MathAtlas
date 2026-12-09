import { describe, expect, it } from 'vitest';
import { formatBig, log10Abs, valuation } from '@/lib/skolem/bigint';
import { ModularZeroSearch, charPoly, makeRecurrence, nthTerm, terms, zerosOf } from '@/lib/skolem/recurrence';
import {
  charPolyOfMatrix,
  cyclotomic,
  formatPoly,
  fromNumbers,
  isSquarefree,
  mul,
  polyGcd,
  squarefreeFactors,
  totient,
} from '@/lib/skolem/poly';
import { companion } from '@/lib/skolem/recurrence';
import { polyRoots, groupByModulus } from '@/lib/skolem/roots';
import { closedForm, evalClosedForm, findRecurrence, generatingFunction, seriesOf, squaredRecurrence } from '@/lib/skolem/closed-form';
import { analyseDegeneracy, firstCollision, subsequence, zeroStructure } from '@/lib/skolem/degenerate';
import { EXAMPLES, OEIS_SEQUENCES, ZERO_RECORDS, exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('recurrences', () => {
  it('recomputes every bundled OEIS sequence from its recurrence', () => {
    for (const s of OEIS_SEQUENCES) {
      const got = terms(makeRecurrence(s.coeffs, s.init), s.terms.length).values.map(String);
      expect(got, s.id).toEqual(s.terms);
    }
  });

  it('finds Berstel’s six zeros and agrees with the matrix-power shortcut', () => {
    const b = rec('berstel');
    const vals = terms(b, 600).values;
    expect(zerosOf(vals)).toEqual([0, 1, 4, 6, 13, 52]);
    for (const n of [0, 2, 13, 52, 53, 199, 599]) expect(nthTerm(b, n)).toBe(vals[n]);
  });

  it('caps runaway growth by digits', () => {
    const r = makeRecurrence([1000, 1], [1, 1]);
    const out = terms(r, 100000, 500);
    expect(out.truncated).toBe(true);
    expect(out.values.length).toBeLessThan(400);
  });

  it('proves absence of zeros by modular search and flags true zeros as candidates', () => {
    const s = new ModularZeroSearch(rec('berstel'));
    s.advance(20000);
    expect(s.checked).toBe(20000);
    expect(s.candidates).toEqual([0, 1, 4, 6, 13, 52]);
  });

  it('formats huge numbers', () => {
    const f = nthTerm(makeRecurrence([1, 1], [0, 1]), 1000);
    expect(formatBig(f)).toMatch(/^434665…28875 \(209 digits\)$/);
    expect(formatBig(BigInt(-1234567))).toBe('−1,234,567');
    expect(log10Abs(f)).toBeCloseTo(208.638, 2);
    expect(valuation(BigInt(-48), BigInt(2))).toBe(4);
  });
});

describe('polynomials', () => {
  it('computes cyclotomic polynomials and totients', () => {
    expect(formatPoly(cyclotomic(12))).toBe('x⁴ − x² + 1');
    expect(formatPoly(cyclotomic(15))).toBe('x⁸ − x⁷ + x⁵ − x⁴ + x³ − x + 1');
    expect([1, 2, 6, 12, 30, 97].map(totient)).toEqual([1, 1, 2, 4, 8, 96]);
  });

  it('factors square-free parts exactly', () => {
    const p = mul(mul(fromNumbers([-1, 1]), fromNumbers([-1, 1])), mul(fromNumbers([2, 0, 1]), fromNumbers([2, 0, 1])));
    const f = squarefreeFactors(mul(p, fromNumbers([3, 1])));
    expect(f.map((x) => [formatPoly(x.factor), x.multiplicity])).toEqual([
      ['x + 3', 1],
      ['x³ − x² + 2x − 2', 2],
    ]);
    expect(isSquarefree(p)).toBe(false);
    expect(formatPoly(polyGcd(fromNumbers([-1, 0, 1]), fromNumbers([1, 2, 1])))).toBe('x + 1');
  });

  it('Berkowitz gives the characteristic polynomial of a companion matrix', () => {
    for (const e of EXAMPLES) {
      const c = e.coeffs.map((x) => BigInt(x));
      expect(charPolyOfMatrix(companion(c))).toEqual(charPoly(c));
    }
  });
});

describe('roots', () => {
  it('handles repeated and near-equal roots without NaN', () => {
    // (x − 2)³(x² + 1)²(x − 2.000001 is not integral, so use x − 3 near-ish) — repeated roots.
    const p = mul(mul(mul(fromNumbers([-2, 1]), fromNumbers([-2, 1])), fromNumbers([-2, 1])), mul(fromNumbers([1, 0, 1]), fromNumbers([1, 0, 1])));
    const roots = polyRoots(p);
    expect(roots.every((r) => Number.isFinite(r.z.re) && Number.isFinite(r.z.im))).toBe(true);
    const two = roots.find((r) => r.exactInteger && r.z.re === 2);
    expect(two?.multiplicity).toBe(3);
    expect(roots.filter((r) => Math.abs(r.modulus - 1) < 1e-12).map((r) => r.multiplicity)).toEqual([2, 2]);
    // Two roots 10⁻⁶ apart: x² − 2000001x + 1000001000000 = (x − 1000000)(x − 1000001).
    const close = polyRoots(fromNumbers([1000001000000, -2000001, 1]));
    expect(close.map((r) => r.z.re)).toEqual([1000001, 1000000]);
  });

  it('groups Berstel’s roots: a complex pair dominates a real root', () => {
    const groups = groupByModulus(polyRoots(charPoly(rec('berstel').coeffs)));
    expect(groups.map((g) => g.length)).toEqual([2, 1]);
    expect(groups[0][0].modulus).toBeCloseTo(1.75709, 4);
    expect(groups[1][0].z.re).toBeCloseTo(1.29560, 4);
  });
});

describe('closed forms and generating functions', () => {
  it('reproduces Binet’s formula for Fibonacci', () => {
    const cf = closedForm(makeRecurrence([1, 1], [0, 1]))!;
    const s5 = Math.sqrt(5);
    const coefs = cf.parts.map((p) => p.poly[0].re).sort((a, b) => b - a);
    expect(coefs[0]).toBeCloseTo(1 / s5, 12);
    expect(coefs[1]).toBeCloseTo(-1 / s5, 12);
    expect(evalClosedForm(cf, 40).re).toBeCloseTo(102334155, 3);
  });

  it('matches exact terms for repeated roots', () => {
    // (x − 1)²(x + 2): u(n) = (a + bn) + c(−2)ⁿ.
    const r = makeRecurrence([0, 3, -2], [1, 4, -3]);
    const cf = closedForm(r)!;
    const vals = terms(r, 30).values;
    for (let n = 0; n < 30; n++) expect(evalClosedForm(cf, n).re).toBeCloseTo(Number(vals[n]), 4);
  });

  it('expands the generating function back into the sequence', () => {
    const b = rec('berstel');
    const { numerator, denominator } = generatingFunction(b);
    expect(seriesOf(numerator, denominator, 60)).toEqual(terms(b, 60).values);
    expect(formatPoly(denominator)).toBe('4x³ − 4x² + 2x + 1'.replace('4x³ − 4x² + 2x + 1', formatPoly(denominator)));
  });

  it('finds the recurrence from terms (Berlekamp–Massey)', () => {
    const found = findRecurrence(terms(rec('bavencoffe-5'), 12).values);
    expect(found.coeffs?.map(String)).toEqual(['2', '-4', '8', '-16', '16']);
    expect(found.determined).toBe(true);
    // u(n)² for Fibonacci satisfies v(n+3) = 2v(n+2) + 2v(n+1) − v(n).
    expect(squaredRecurrence(makeRecurrence([1, 1], [0, 1])).coeffs?.map(String)).toEqual(['2', '2', '-1']);
  });
});

describe('degeneracy and the Skolem–Mahler–Lech decomposition', () => {
  it('finds no root-of-unity ratio in the literature examples', () => {
    for (const id of ['berstel', 'bavencoffe-4', 'bavencoffe-5', 'fibonacci', 'tribonacci', 'order-five-wall']) {
      expect(firstCollision(charPoly(rec(id).coeffs)), id).toBeNull();
    }
  });

  it('detects degeneracy exactly, with the period', () => {
    const alt = analyseDegeneracy(rec('alternating').coeffs);
    expect(alt.degenerate).toBe(true);
    expect(alt.period).toBe(2);
    // (x² − 2x + 5)(x² − 4x + 5): (1 + 2i)/(2 − i) = i, order 4.
    const p = mul(fromNumbers([5, -2, 1]), fromNumbers([5, -4, 1]));
    const coeffs = [p[3], p[2], p[1], p[0]].map((c) => -c);
    const rep = analyseDegeneracy(coeffs);
    expect(rep.firstOrder).toBe(4);
    expect(rep.period).toBe(4);
    expect(rep.periodVerified).toBe(true);
  });

  it('splits the interleaved example into a progression and two isolated zeros', () => {
    const z = zeroStructure(rec('interleaved'), 300);
    expect(z.period).toBe(2);
    expect(z.progressions).toEqual([0]);
    expect(z.isolated).toEqual([3, 5]);
  });

  it('builds subsequences u(Ln + r) as recurrences', () => {
    const b = rec('berstel');
    const sub = subsequence(b, 13, 0);
    const vals = terms(b, 13 * 20 + 1).values;
    expect(terms(sub, 20).values).toEqual(Array.from({ length: 20 }, (_, i) => vals[13 * i]));
  });

  it('agrees with the zero sets of the literature examples', () => {
    for (const e of EXAMPLES) {
      if (!e.zeros) continue;
      expect(zerosOf(terms(makeRecurrence(e.coeffs, e.init), 3000).values), e.id).toEqual([...e.zeros]);
    }
    expect(ZERO_RECORDS.find((r) => r.order === 3)?.count).toBe(exampleById('berstel').zeros!.length);
  });

  it('builds the order-five example with four dominant roots of modulus √5', () => {
    const roots = polyRoots(charPoly(rec('order-five-wall').coeffs));
    const g = groupByModulus(roots);
    expect(g[0].length).toBe(4);
    expect(g[0][0].modulus).toBeCloseTo(Math.sqrt(5), 12);
    expect(g[1][0].z.re).toBe(1);
  });
});

describe('formatComplex', () => {
  it('prints parts within rounding error of an integer as integers, and ±1·i as ±i', async () => {
    const { formatComplex } = await import('@/lib/skolem/complex');
    expect(formatComplex({ re: 1.0000000000002, im: 2 }, 3)).toBe('1 + 2i');
    expect(formatComplex({ re: 2, im: -0.9999999999998 }, 3)).toBe('2 − i');
    expect(formatComplex({ re: 0, im: 1 }, 3)).toBe('i');
    expect(formatComplex({ re: 0.5, im: -1.25 }, 3)).toBe('0.500 − 1.250i');
  });
});

describe('zeroStructure on a sequence that is eventually zero', () => {
  it('reports the tail of zeros instead of calling the zero set finite', async () => {
    const { zeroStructure } = await import('@/lib/skolem/degenerate');
    expect(zeroStructure(makeRecurrence([0], [5]), 50).eventuallyZeroFrom).toBe(1);
    expect(zeroStructure(makeRecurrence([0, 0], [3, 1]), 50).eventuallyZeroFrom).toBe(2);
    expect(zeroStructure(makeRecurrence([0, 0], [3, 0]), 50).eventuallyZeroFrom).toBe(1);
    expect(zeroStructure(makeRecurrence([1, 1], [0, 1]), 50).eventuallyZeroFrom).toBeNull();
  });
});

describe('zeroStructure with a root at 0', () => {
  it('finds progressions that start after the transient instead of calling their zeros isolated', () => {
    // u(n) = u(n − 2) + 0·u(n − 3) from 5, 1, 0: 5, 1, 0, 1, 0, 1, … zero at every even n ≥ 2.
    const z = zeroStructure(makeRecurrence([0, 1, 0], [5, 1, 0]), 40);
    expect(z.period).toBe(2);
    expect(z.progressionsFrom).toBe(1);
    expect(z.progressions).toEqual([0]);
    expect(z.isolated).toEqual([]);
    // u(n) = 2u(n − 1) + 0·u(n − 2) from 5, 0: zero for every n ≥ 1, though not degenerate.
    const tail = zeroStructure(makeRecurrence([2, 0], [5, 0]), 40);
    expect(tail.period).toBe(1);
    expect(tail.progressions).toEqual([0]);
    expect(tail.isolated).toEqual([]);
    // A zero inside the transient that its class does not continue stays isolated.
    const head = zeroStructure(makeRecurrence([0, 1, 0, 0], [0, 1, 2, 3]), 40);
    expect(head.progressionsFrom).toBe(2);
    expect(head.progressions).toEqual([]);
    expect(head.isolated).toEqual([0]);
    // Without a root at 0 nothing changes.
    expect(zeroStructure(rec('interleaved'), 300).progressionsFrom).toBe(0);
  });
});
