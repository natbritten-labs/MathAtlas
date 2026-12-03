import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { approxEqual, identity, matMul, matVec, type Matrix, vApproxEqual } from '@/lib/linear-algebra/dense';
import { F_ONE, F_ZERO, fAdd, fEquals, fIsZero, fMul, frac, type Fraction } from '@/lib/linear-algebra/fraction';
import { fromFractions, type FMatrix } from '@/lib/linear-algebra/elimination';
import {
  NAMED_PAIRS,
  TRANSFORMS,
  collidingInputs,
  commutes,
  describeRelation,
  formatDotProduct,
  gaussJordanInverse,
  productColumn,
  productTrace,
} from '@/lib/linear-algebra/composition';

const randMatrix = (rng: () => number, m: number, n: number, integers = false): Matrix =>
  Array.from({ length: m }, () => Array.from({ length: n }, () => (integers ? Math.floor(rng() * 11) - 5 : rng() * 10 - 5)));

function fMatMul(a: FMatrix, b: FMatrix): FMatrix {
  return a.map((row) => b[0].map((_, j) => row.reduce<Fraction>((s, x, k) => fAdd(s, fMul(x, b[k][j])), F_ZERO)));
}

function isIdentity(a: FMatrix): boolean {
  return a.every((row, i) => row.every((x, j) => fEquals(x, i === j ? F_ONE : F_ZERO)));
}

function inverseOf(a: Matrix): FMatrix {
  const r = gaussJordanInverse(a);
  if (r.kind !== 'invertible') throw new Error('expected an inverse');
  return r.inverse;
}

describe('productTrace', () => {
  it('agrees with matMul on random matrices of many shapes', () => {
    const rng = seededRng(301);
    for (let t = 0; t < 200; t++) {
      const m = 1 + Math.floor(rng() * 4);
      const n = 1 + Math.floor(rng() * 4);
      const p = 1 + Math.floor(rng() * 4);
      const a = randMatrix(rng, m, n);
      const b = randMatrix(rng, n, p);
      const trace = productTrace(a, b)!;
      expect(approxEqual(trace.product, matMul(a, b)!, 1e-12)).toBe(true);
      expect(trace.entries).toHaveLength(m * p);
      for (const e of trace.entries) {
        expect(e.terms).toHaveLength(n);
        expect(e.value).toBeCloseTo(e.terms.reduce((s, [x, y]) => s + x * y, 0), 12);
        expect(e.value).toBe(trace.product[e.i][e.j]);
      }
    }
  });

  it('is null when the inner sizes disagree or a matrix is empty', () => {
    expect(productTrace([[1, 2, 3], [4, 5, 6]], [[1, 2], [3, 4]])).toBeNull();
    expect(productTrace([], [[1]])).toBeNull();
    expect(productTrace([[1]], [])).toBeNull();
  });

  it('is associative: (AB)C = A(BC)', () => {
    const rng = seededRng(302);
    for (let t = 0; t < 200; t++) {
      const [m, n, p, q] = Array.from({ length: 4 }, () => 1 + Math.floor(rng() * 4));
      const a = randMatrix(rng, m, n);
      const b = randMatrix(rng, n, p);
      const c = randMatrix(rng, p, q);
      const left = productTrace(productTrace(a, b)!.product, c)!.product;
      const right = productTrace(a, productTrace(b, c)!.product)!.product;
      expect(approxEqual(left, right, 1e-9)).toBe(true);
    }
  });

  it('applies B and then A: (AB)x = A(Bx)', () => {
    const rng = seededRng(303);
    for (let t = 0; t < 100; t++) {
      const a = randMatrix(rng, 2, 2);
      const b = randMatrix(rng, 2, 2);
      const x = [rng() * 4 - 2, rng() * 4 - 2];
      expect(vApproxEqual(matVec(productTrace(a, b)!.product, x)!, matVec(a, matVec(b, x)!)!, 1e-9)).toBe(true);
    }
  });

  it('builds column j of AB as A times column j of B', () => {
    const rng = seededRng(304);
    for (let t = 0; t < 100; t++) {
      const a = randMatrix(rng, 3, 2);
      const b = randMatrix(rng, 2, 3);
      const ab = productTrace(a, b)!.product;
      for (let j = 0; j < 3; j++) expect(vApproxEqual(productColumn(a, b, j)!, ab.map((r) => r[j]), 1e-12)).toBe(true);
    }
    expect(productColumn([[1]], [[1]], 3)).toBeNull();
  });
});

describe('formatDotProduct', () => {
  it('writes the sum as on paper, with negative numbers in brackets', () => {
    expect(formatDotProduct([[2, 1], [3, -1]], -1)).toBe('2·1 + 3·(−1) = −1');
    expect(formatDotProduct([[-2, 0.5]], -1)).toBe('−2·0.5 = −1');
    expect(formatDotProduct([[0.1, 0.2], [0, -0]], 0.1 * 0.2)).toBe('0.1·0.2 + 0·0 = 0.02');
  });
});

describe('commutes', () => {
  it('rotations commute with each other', () => {
    const rng = seededRng(305);
    const rot = (t: number): Matrix => [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]];
    for (let t = 0; t < 100; t++) expect(commutes(rot(rng() * 7), rot(rng() * 7))!.commute).toBe(true);
  });

  it('matches the stated verdict for each named pair, and AB ≠ BA in general', () => {
    for (const pair of NAMED_PAIRS) expect(commutes(pair.a, pair.b)!.commute).toBe(pair.commute);
    const [rotate, shear] = [TRANSFORMS[0].matrix, TRANSFORMS[1].matrix];
    const c = commutes(rotate, shear)!;
    expect(c.commute).toBe(false);
    expect(c.ab).toEqual([[0, -1], [1, 1]]);
    expect(c.ba).toEqual([[1, -1], [1, 0]]);
  });

  it('the identity and the zero matrix commute with everything; mismatched shapes give null', () => {
    const rng = seededRng(306);
    const a = randMatrix(rng, 3, 3);
    expect(commutes(a, identity(3))!.commute).toBe(true);
    expect(commutes(a, [[0, 0, 0], [0, 0, 0], [0, 0, 0]])!.commute).toBe(true);
    expect(commutes([[1, 2]], [[1], [2]])).toBeNull();
  });
});

describe('gaussJordanInverse', () => {
  it('A·A⁻¹ = I and A⁻¹·A = I exactly, in fractions', () => {
    const rng = seededRng(307);
    let tested = 0;
    for (let t = 0; t < 150; t++) {
      const n = 1 + Math.floor(rng() * 4);
      const a = randMatrix(rng, n, n, true);
      const r = gaussJordanInverse(a);
      if (r.kind !== 'invertible') continue;
      const A = a.map((row) => row.map((x) => frac(x)));
      expect(isIdentity(fMatMul(A, r.inverse))).toBe(true);
      expect(isIdentity(fMatMul(r.inverse, A))).toBe(true);
      // The last step leaves [I | A⁻¹].
      const last = r.steps.length ? r.steps[r.steps.length - 1].matrix : r.start;
      expect(isIdentity(last.map((row) => row.slice(0, n)))).toBe(true);
      tested++;
    }
    expect(tested).toBeGreaterThan(100);
  });

  it('gives the 2 × 2 formula (1/(ad − bc))·[[d, −b], [−c, a]]', () => {
    const inv = inverseOf([[2, 1], [1, 3]]);
    expect(inv).toEqual([
      [frac(3, 5), frac(-1, 5)],
      [frac(-1, 5), frac(2, 5)],
    ]);
    // Decimal inputs are read exactly: 0.1 is 1/10.
    expect(inverseOf([[0.1, 0], [0, 4]])).toEqual([
      [frac(10), F_ZERO],
      [F_ZERO, frac(1, 4)],
    ]);
  });

  it('(AB)⁻¹ = B⁻¹A⁻¹ exactly', () => {
    const rng = seededRng(308);
    let tested = 0;
    for (let t = 0; t < 120; t++) {
      const n = 2 + Math.floor(rng() * 2);
      const a = randMatrix(rng, n, n, true);
      const b = randMatrix(rng, n, n, true);
      const ra = gaussJordanInverse(a);
      const rb = gaussJordanInverse(b);
      if (ra.kind !== 'invertible' || rb.kind !== 'invertible') continue;
      const abInv = inverseOf(productTrace(a, b)!.product);
      expect(abInv).toEqual(fMatMul(rb.inverse, ra.inverse));
      tested++;
    }
    expect(tested).toBeGreaterThan(60);
  });

  it('returns the rank and a true column relation for singular input', () => {
    const cases: Matrix[] = [
      [[2, 4], [1, 2]],
      [[0, 0], [0, 0]],
      [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
      [[0, 1], [0, 3]],
      [[1.5, 3], [0.5, 1]],
    ];
    const ranks = [1, 0, 2, 1, 1];
    cases.forEach((a, idx) => {
      const r = gaussJordanInverse(a);
      expect(r.kind).toBe('singular');
      if (r.kind !== 'singular') return;
      expect(r.rank).toBe(ranks[idx]);
      expect(r.relation.some((c) => !fIsZero(c))).toBe(true);
      const A = a.map((row) => row.map((x) => frac(Math.round(x * 2), 2)));
      for (const row of A) expect(fIsZero(row.reduce<Fraction>((s, x, k) => fAdd(s, fMul(x, r.relation[k])), F_ZERO))).toBe(true);
    });
  });

  it('refuses a non-square matrix', () => {
    expect(gaussJordanInverse([[1, 2, 3], [4, 5, 6]]).kind).toBe('not-square');
    expect(gaussJordanInverse([]).kind).toBe('not-square');
  });

  it('is accurate for a nearly singular matrix, where entries blow up', () => {
    const a = [[2, 2.1], [1, 1.1]];
    const inv = fromFractions(inverseOf(a));
    expect(inv).toEqual([[11, -21], [-10, 20]]);
  });
});

describe('describeRelation and collidingInputs', () => {
  it('solves the relation for the last column used', () => {
    expect(describeRelation([frac(-2), frac(1)])).toBe('a₂ = 2·a₁');
    expect(describeRelation([frac(1), F_ZERO])).toBe('a₁ = 0');
    expect(describeRelation([frac(1), frac(-2), frac(1)])).toBe('a₃ = −a₁ + 2·a₂');
    expect(describeRelation([frac(3), frac(2)])).toBe('a₂ = −3/2·a₁');
    expect(describeRelation([F_ZERO, F_ZERO])).toBe('');
  });

  it('finds two different inputs with the same output exactly when A is singular', () => {
    const singular: Matrix[] = [[[2, 4], [1, 2]], [[0, 0], [0, 0]], [[0, 1], [0, 0]], [[1, 1], [1, 1]]];
    for (const a of singular) {
      const pair = collidingInputs(a, [1, 0.5])!;
      expect(pair).not.toBeNull();
      expect(vApproxEqual(pair[0], pair[1], 1e-6)).toBe(false);
      expect(vApproxEqual(matVec(a, pair[0])!, matVec(a, pair[1])!, 1e-9)).toBe(true);
    }
    expect(collidingInputs([[1, 2], [3, 4]], [1, 1])).toBeNull();
  });
});
