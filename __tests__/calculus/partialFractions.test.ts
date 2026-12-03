import { describe, expect, it } from 'vitest';
import {
  coverUp,
  decompose,
  evaluateAntiderivative,
  evaluateDecomposition,
  groupRoots,
  polyDivide,
  polyEval,
  polyFromRoots,
  taylorShift,
} from '@/lib/calculus/partialFractions';

const coeff = (d: ReturnType<typeof decompose>, root: number, power: number) =>
  d.terms.find((t) => Math.abs(t.root - root) < 1e-9 && t.power === power)?.coeff;

describe('partial fractions', () => {
  it('splits 1/(x² − 1) into ½/(x − 1) − ½/(x + 1)', () => {
    const d = decompose([1], [-1, 1]);
    expect(coeff(d, 1, 1)).toBeCloseTo(0.5, 12);
    expect(coeff(d, -1, 1)).toBeCloseTo(-0.5, 12);
    expect(d.quotient).toEqual([0]);
  });

  it('agrees with the cover-up rule for distinct roots', () => {
    const P = [5, 3]; // 3x + 5
    const roots = [-1, 1, 3];
    const d = decompose(P, roots);
    const A = coverUp(P, roots);
    roots.forEach((r, i) => expect(coeff(d, r, 1)).toBeCloseTo(A[i], 12));
    // (3x + 5)/((x + 1)(x − 1)(x − 3)) = (1/4)/(x + 1) − 2/(x − 1) + (7/4)/(x − 3)
    expect(A[0]).toBeCloseTo(0.25, 12);
    expect(A[1]).toBeCloseTo(-2, 12);
    expect(A[2]).toBeCloseTo(1.75, 12);
  });

  it('reassembles to P/Q away from the roots', () => {
    const P = [2, -1, 0.5];
    const roots = [-2.3, 0.4, 1.7];
    const Q = polyFromRoots(roots);
    const d = decompose(P, roots);
    for (const x of [-4, -1, 0, 1, 2.5, 5]) {
      expect(evaluateDecomposition(d, x)).toBeCloseTo(polyEval(P, x) / polyEval(Q, x), 10);
    }
  });

  it('handles a repeated root: 1/(x(x − 1)²) = 1/x − 1/(x − 1) + 1/(x − 1)²', () => {
    const d = decompose([1], [0, 1, 1]);
    expect(d.groups).toEqual([
      { root: 0, multiplicity: 1 },
      { root: 1, multiplicity: 2 },
    ]);
    expect(coeff(d, 0, 1)).toBeCloseTo(1, 12);
    expect(coeff(d, 1, 1)).toBeCloseTo(-1, 12);
    expect(coeff(d, 1, 2)).toBeCloseTo(1, 12);
  });

  it('divides first when the fraction is improper: (x² + 1)/(x² − 1) = 1 + 1/(x − 1) − 1/(x + 1)', () => {
    const d = decompose([1, 0, 1], [-1, 1]);
    expect(d.quotient[0]).toBeCloseTo(1, 12);
    expect(coeff(d, 1, 1)).toBeCloseTo(1, 12);
    expect(coeff(d, -1, 1)).toBeCloseTo(-1, 12);
    const { quotient, remainder } = polyDivide([1, 0, 0, 1], [1, 1]); // (x³ + 1)/(x + 1) = x² − x + 1
    expect(quotient).toEqual([1, -1, 1]);
    expect(remainder[0]).toBeCloseTo(0, 12);
  });

  it('expands about a point (Taylor shift)', () => {
    // x³ about 2: 8 + 12(x − 2) + 6(x − 2)² + (x − 2)³
    expect(taylorShift([0, 0, 0, 1], 2)).toEqual([8, 12, 6, 1]);
  });

  it('merges nearby roots into a repeated one', () => {
    expect(groupRoots([1, -2, 1.00001], 1e-3)).toEqual([
      { root: -2, multiplicity: 1 },
      { root: 1.000005, multiplicity: 2 },
    ]);
  });

  it('gives an antiderivative whose derivative is the integrand', () => {
    const d = decompose([1, 2, 0, 1], [0, 1, 1, -2]);
    const h = 1e-5;
    for (const x of [-3, -1, 0.5, 2, 4]) {
      const slope = (evaluateAntiderivative(d, x + h) - evaluateAntiderivative(d, x - h)) / (2 * h);
      expect(slope).toBeCloseTo(evaluateDecomposition(d, x), 5);
    }
  });
});
