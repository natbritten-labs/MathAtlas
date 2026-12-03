import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { det, identity, lu, matMul, type Matrix } from '@/lib/linear-algebra/dense';
import { fEquals, fNeg, fToNumber, frac } from '@/lib/linear-algebra/fraction';
import { applyRowOp, detExact, toFractions } from '@/lib/linear-algebra/elimination';
import {
  areaRatio,
  cofactorDet,
  cofactorMultiplications,
  cofactorTree,
  determinantTrace,
  eliminationOperations,
  factorial,
  formatCount,
  handedness,
  leibnizDet,
  leibnizTerms,
  mapPolygon,
  minor,
  randomIntegerMatrix,
  shoelace,
  tripleProduct,
  type Point2,
} from '@/lib/linear-algebra/determinants';

const randMatrix = (rng: () => number, n: number): Matrix => Array.from({ length: n }, () => Array.from({ length: n }, () => rng() * 6 - 3));
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

/** A random star-shaped polygon (vertices sorted by angle around a random centre). */
function randomPolygon(rng: () => number): Point2[] {
  const k = 3 + Math.floor(rng() * 10);
  const cx = rng() * 4 - 2;
  const cy = rng() * 4 - 2;
  const angles = Array.from({ length: k }, () => rng() * 2 * Math.PI).sort((a, b) => a - b);
  return angles.map((t) => {
    const r = 0.2 + rng() * 2;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)] as const;
  });
}

describe('shoelace and area scaling', () => {
  it('gives the closed-form areas of a unit square, a triangle and a clockwise square', () => {
    expect(shoelace([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(1);
    expect(shoelace([[0, 0], [4, 0], [0, 3]])).toBe(6);
    expect(shoelace([[0, 0], [0, 1], [1, 1], [1, 0]])).toBe(-1);
    expect(shoelace([[0, 0], [1, 1]])).toBe(0);
  });

  it('a regular 2000-gon of radius 1 has area close to π', () => {
    const poly = Array.from({ length: 2000 }, (_, i) => [Math.cos((2 * Math.PI * i) / 2000), Math.sin((2 * Math.PI * i) / 2000)] as const);
    expect(Math.abs(shoelace(poly) - Math.PI)).toBeLessThan(1e-5);
  });

  it('area of A·polygon = det A × area of the polygon (signed), for random polygons and matrices', () => {
    const rng = seededRng(601);
    for (let t = 0; t < 500; t++) {
      const a = randMatrix(rng, 2);
      const poly = randomPolygon(rng);
      const before = shoelace(poly);
      const after = shoelace(mapPolygon(a, poly));
      expect(close(after, det(a) * before, 1e-9)).toBe(true);
      expect(close(Math.abs(after), Math.abs(det(a)) * Math.abs(before), 1e-9)).toBe(true);
      expect(close(areaRatio(a, poly) as number, det(a), 1e-7)).toBe(true);
    }
  });

  it('the ratio is null for a polygon with no area, and 0 for a flattening matrix', () => {
    expect(areaRatio(identity(2), [[0, 0], [1, 1], [2, 2]])).toBeNull();
    expect(areaRatio(identity(2), [])).toBeNull();
    expect(areaRatio([[1, 2], [2, 4]], [[0, 0], [1, 0], [0, 1]])).toBe(0);
  });
});

describe('triple product and handedness', () => {
  it('equals det of the matrix with those columns', () => {
    const rng = seededRng(602);
    for (let t = 0; t < 300; t++) {
      const a = randMatrix(rng, 3);
      const col = (j: number) => [a[0][j], a[1][j], a[2][j]];
      expect(close(tripleProduct(col(0), col(1), col(2)), det(a))).toBe(true);
    }
  });

  it('classifies the standard frame, a reflection and a flat matrix', () => {
    expect(handedness(identity(3))).toBe('right');
    expect(handedness([[1, 0, 0], [0, 1, 0], [0, 0, -1]])).toBe('left');
    expect(handedness([[1, 2, 3], [4, 5, 6], [7, 8, 9]])).toBe('flat');
    expect(handedness([[0, 0, 0], [0, 0, 0], [0, 0, 0]])).toBe('flat');
    // A tiny matrix is judged by its shape, not its size.
    expect(handedness([[1e-6, 0, 0], [0, 1e-6, 0], [0, 0, 1e-6]])).toBe('right');
  });
});

describe('cofactor, Leibniz, LU and exact elimination agree', () => {
  it('on random integer matrices from 1 × 1 to 6 × 6', () => {
    const rng = seededRng(603);
    for (let n = 1; n <= 6; n++) {
      for (let t = 0; t < (n <= 4 ? 40 : 8); t++) {
        const a = randomIntegerMatrix(Math.floor(rng() * 1e9), n, 5);
        const exact = detExact(toFractions(a));
        const expected = fToNumber(exact);
        expect(cofactorDet(a).value).toBe(expected);
        expect(leibnizDet(a)).toBe(expected);
        expect(cofactorTree(a).value).toBe(expected);
        expect(close(det(a), expected, 1e-9)).toBe(true);
        const trace = determinantTrace(toFractions(a));
        expect(fEquals(trace.det, exact)).toBe(true);
      }
    }
  });

  it('elimination pivots are the diagonal of floating-point LU, with the same number of swaps', () => {
    const rng = seededRng(604);
    for (let t = 0; t < 60; t++) {
      const n = 2 + Math.floor(rng() * 5);
      const a = randomIntegerMatrix(Math.floor(rng() * 1e9), n, 6);
      const trace = determinantTrace(toFractions(a));
      if (trace.emptyColumn !== null) continue;
      const { U, sign } = lu(a);
      trace.pivots.forEach((p, i) => expect(close(fToNumber(p), U[i][i], 1e-9)).toBe(true));
      expect(trace.swaps.length % 2 === 0 ? 1 : -1).toBe(sign);
    }
  });

  it('records swaps that flip the sign, and stops at a column with no pivot', () => {
    const swap = determinantTrace(toFractions([[0, 1], [2, 3]]));
    expect(swap.swaps).toEqual([{ i: 0, j: 1 }]);
    expect(fEquals(swap.det, frac(-2))).toBe(true);
    const singular = determinantTrace(toFractions([[1, 2, 3], [2, 4, 6], [1, 1, 1]]));
    expect(fEquals(singular.det, frac(0))).toBe(true);
    const zero = determinantTrace(toFractions([[0, 0], [0, 0]]));
    expect(zero.emptyColumn).toBe(0);
    expect(zero.steps).toEqual([]);
    expect(fEquals(determinantTrace([]).det, frac(1))).toBe(true);
  });
});

describe('the rules that characterise det', () => {
  it('det(AB) = det A · det B', () => {
    const rng = seededRng(605);
    for (let t = 0; t < 200; t++) {
      const n = 2 + Math.floor(rng() * 4);
      const a = randMatrix(rng, n);
      const b = randMatrix(rng, n);
      expect(close(det(matMul(a, b) as Matrix), det(a) * det(b), 1e-8)).toBe(true);
    }
  });

  it('swapping two rows flips the sign; adding a multiple of a row changes nothing (exactly)', () => {
    const rng = seededRng(606);
    for (let t = 0; t < 100; t++) {
      const n = 2 + Math.floor(rng() * 4);
      const a = toFractions(randomIntegerMatrix(Math.floor(rng() * 1e9), n, 5));
      const i = Math.floor(rng() * n);
      const j = (i + 1 + Math.floor(rng() * (n - 1))) % n;
      const d = detExact(a);
      const swapped = detExact(applyRowOp(a, { kind: 'swap', i, j }));
      expect(fEquals(swapped, fNeg(d))).toBe(true);
      const added = detExact(applyRowOp(a, { kind: 'add', target: i, source: j, factor: frac(Math.floor(rng() * 7) - 3, 2) }));
      expect(fEquals(added, d)).toBe(true);
    }
  });

  it('det I = 1 by every method', () => {
    for (let n = 1; n <= 6; n++) {
      expect(cofactorDet(identity(n)).value).toBe(1);
      expect(leibnizDet(identity(n))).toBe(1);
      expect(fToNumber(determinantTrace(toFractions(identity(n))).det)).toBe(1);
    }
  });
});

describe('Leibniz terms', () => {
  it('lists the six 3 × 3 terms with the familiar signs', () => {
    const a = [[1, 2, 3], [4, 5, 6], [7, 8, 10]];
    const terms = leibnizTerms(a)!;
    expect(terms.map((t) => t.perm.join(''))).toEqual(['012', '021', '102', '120', '201', '210']);
    expect(terms.map((t) => t.sign)).toEqual([1, -1, -1, 1, 1, -1]);
    expect(terms.map((t) => t.product)).toEqual([50, 48, 80, 84, 96, 105]);
    expect(leibnizDet(a)).toBe(-3);
    expect(leibnizTerms(identity(9))).toBeNull();
  });

  it('has n! terms', () => {
    for (let n = 1; n <= 6; n++) expect(leibnizTerms(identity(n))!.length).toBe(factorial(n));
  });
});

describe('operation counts', () => {
  it('cofactor expansion performs M(n) multiplications and adds n! terms', () => {
    expect([1, 2, 3, 4, 5].map(cofactorMultiplications)).toEqual([0, 2, 9, 40, 205]);
    for (let n = 1; n <= 6; n++) {
      const r = cofactorDet(randomIntegerMatrix(n, n));
      expect(r.multiplications).toBe(cofactorMultiplications(n));
      expect(r.terms).toBe(factorial(n));
    }
  });

  it('gives the n = 20 figures: 20! ≈ 2.43 × 10¹⁸ terms against about 5,100 operations (2n³/3 ≈ 5,333)', () => {
    expect(factorial(20)).toBe(2432902008176640000);
    expect(formatCount(factorial(20))).toBe('2.4 × 10¹⁸');
    expect(eliminationOperations(20)).toBe(5149);
    expect(Math.abs(eliminationOperations(20) - (2 * 20 ** 3) / 3) / eliminationOperations(20)).toBeLessThan(0.05);
    expect(eliminationOperations(2)).toBe(4);
    expect(eliminationOperations(1)).toBe(0);
    expect(formatCount(5149)).toBe('5,149');
    expect(formatCount(9.96e6)).toBe('9,960,000');
    expect(formatCount(9.99e9)).toBe('1.0 × 10¹⁰');
    expect(formatCount(Infinity)).toBe('—');
  });
});

describe('helpers', () => {
  it('minor removes a row and a column', () => {
    expect(minor([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 0, 1)).toEqual([[4, 6], [7, 9]]);
  });

  it('random integer matrices are reproducible and in range', () => {
    expect(randomIntegerMatrix(7, 4)).toEqual(randomIntegerMatrix(7, 4));
    const a = randomIntegerMatrix(8, 7, 4);
    expect(a.flat().every((x) => Number.isInteger(x) && Math.abs(x) <= 4)).toBe(true);
  });

  it('the cofactor tree of a 4 × 4 has 4 children of size 3, each with 3 leaves of size 2', () => {
    const tree = cofactorTree(randomIntegerMatrix(3, 4));
    expect(tree.children.length).toBe(4);
    expect(tree.children.every((c) => c.node.children.length === 3 && c.node.children.every((g) => g.node.matrix.length === 2 && g.node.children.length === 0))).toBe(true);
  });
});
