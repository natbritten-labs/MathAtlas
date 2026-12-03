import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { type Matrix, dot, matMul, matVec, norm, transpose } from '@/lib/linear-algebra/dense';
import { leastSquares, numericalRank } from '@/lib/linear-algebra/decompositions';
import { fMatVec, rank, toFractions, toVec } from '@/lib/linear-algebra/elimination';
import { F_ZERO, fAdd, fEquals, fIsZero, fMul, frac, type Fraction } from '@/lib/linear-algebra/fraction';
import {
  CRUSH_PRESETS_2,
  CRUSH_PRESETS_3,
  FOUR_PRESETS,
  SOLVE_PRESETS,
  clipLineToBox,
  drawingScale,
  nearestInColumnSpace,
  outputReach,
  projectOnto,
  residualOf,
  rightSide,
  solutionPoint,
  solutionSet,
  splitInput,
  subspacePicture,
} from '@/lib/linear-algebra/subspaces';

const rng = seededRng(5_2026_11_30);
const int = (k: number) => Math.floor(rng() * (2 * k + 1)) - k;

/** A random m × n integer matrix of rank at most r, as U (m × r) times V (r × n). */
function lowRank(m: number, n: number, r: number): Matrix {
  const U = Array.from({ length: m }, () => Array.from({ length: r }, () => int(3)));
  const V = Array.from({ length: r }, () => Array.from({ length: n }, () => int(3)));
  return r === 0 ? Array.from({ length: m }, () => new Array(n).fill(0)) : (matMul(U, V) as Matrix);
}

const fDot = (u: readonly Fraction[], v: readonly Fraction[]) => u.reduce((s, x, i) => fAdd(s, fMul(x, v[i])), F_ZERO);
const allZero = (v: readonly Fraction[]) => v.every(fIsZero);

function* shapes() {
  for (let m = 1; m <= 5; m++) for (let n = 1; n <= 5; n++) for (let r = 0; r <= Math.min(m, n); r++) yield [m, n, r] as const;
}

describe('presets', () => {
  it('have the declared rank, exactly and numerically', () => {
    for (const p of [...CRUSH_PRESETS_2, ...CRUSH_PRESETS_3, ...FOUR_PRESETS, ...SOLVE_PRESETS]) {
      expect(rank(p.matrix), p.label).toBe(p.rank);
      expect(numericalRank(p.matrix), p.label).toBe(p.rank);
    }
  });

  it('have the shapes their groups promise', () => {
    CRUSH_PRESETS_2.forEach((p) => expect([p.matrix.length, p.matrix[0].length]).toEqual([2, 2]));
    CRUSH_PRESETS_3.forEach((p) => expect([p.matrix.length, p.matrix[0].length]).toEqual([3, 3]));
    SOLVE_PRESETS.forEach((p) => {
      expect([p.matrix.length, p.matrix[0].length]).toEqual([3, 3]);
      expect(p.rank).toBeLessThan(3);
    });
    const four = FOUR_PRESETS.map((p) => `${p.matrix.length}x${p.matrix[0].length}:${p.rank}`).sort();
    expect(four).toEqual(['2x3:1', '2x3:2', '3x2:1', '3x2:2']);
  });

  it('match the comments: the rank-2 crush preset sends (1, 1, −1) to zero', () => {
    expect(matVec(CRUSH_PRESETS_3[1].matrix, [1, 1, -1])!).toEqual([0, 0, 0]);
    expect(matVec(SOLVE_PRESETS[0].matrix, [1, -1, 1])!).toEqual([0, 0, 0]);
    expect(matVec(SOLVE_PRESETS[1].matrix, [1, -1, -1])!).toEqual([0, 0, 0]);
  });
});

describe('rank–nullity on random low-rank integer matrices', () => {
  it('rank + nullity = n, and the dimensions of all four spaces are r, n − r, r, m − r', () => {
    for (const [m, n, r] of shapes()) {
      for (let trial = 0; trial < 6; trial++) {
        const A = lowRank(m, n, r);
        const pic = subspacePicture(A);
        expect(pic.rank).toBeLessThanOrEqual(r);
        expect(pic.rank).toBe(numericalRank(A));
        expect(pic.rank + pic.nullity).toBe(n);
        expect(pic.exact.column.length).toBe(pic.rank);
        expect(pic.exact.row.length).toBe(pic.rank);
        expect(pic.exact.nullSpace.length).toBe(n - pic.rank);
        expect(pic.exact.leftNull.length).toBe(m - pic.rank);
        // The orthonormal versions span spaces of the same dimension.
        expect(pic.column.length).toBe(pic.rank);
        expect(pic.row.length).toBe(pic.rank);
        expect(pic.nullSpace.length).toBe(n - pic.rank);
        expect(pic.leftNull.length).toBe(m - pic.rank);
        // Row rank equals column rank.
        expect(subspacePicture(transpose(A)).rank).toBe(pic.rank);
      }
    }
  });

  it('generic products U·V reach the full rank r', () => {
    let full = 0;
    let total = 0;
    for (const [m, n, r] of shapes()) {
      const A = lowRank(m, n, r);
      total++;
      if (rank(A) === r) full++;
    }
    expect(full / total).toBeGreaterThan(0.8);
  });
});

describe('orthogonality of the four subspaces', () => {
  it('exactly: A sends the null basis to 0, the left null basis kills the columns, rows ⊥ null space', () => {
    for (const [m, n, r] of shapes()) {
      const A = lowRank(m, n, r);
      const F = toFractions(A);
      const { exact } = subspacePicture(A);
      for (const v of exact.nullSpace) expect(allZero(fMatVec(F, v))).toBe(true);
      const Ft = toFractions(transpose(A));
      for (const y of exact.leftNull) expect(allZero(fMatVec(Ft, y))).toBe(true);
      for (const row of exact.row) for (const v of exact.nullSpace) expect(fIsZero(fDot(row, v))).toBe(true);
      for (const col of exact.column) for (const y of exact.leftNull) expect(fIsZero(fDot(col, y))).toBe(true);
    }
  });

  it('numerically: each orthonormal basis is orthonormal, row ⊥ null, column ⊥ left null', () => {
    for (const [m, n, r] of shapes()) {
      const pic = subspacePicture(lowRank(m, n, r));
      const groups = [pic.column, pic.row, pic.nullSpace, pic.leftNull];
      for (const g of groups) {
        g.forEach((q, i) => g.forEach((p, j) => expect(dot(q, p)).toBeCloseTo(i === j ? 1 : 0, 9)));
      }
      for (const q of pic.row) for (const v of pic.nullSpace) expect(Math.abs(dot(q, v))).toBeLessThan(1e-9);
      for (const q of pic.column) for (const v of pic.leftNull) expect(Math.abs(dot(q, v))).toBeLessThan(1e-9);
    }
  });

  it('splitInput: x = x_r + x_n with x_r ⊥ x_n and A x_r = A x', () => {
    for (const [m, n, r] of shapes()) {
      const A = lowRank(m, n, r);
      const pic = subspacePicture(A);
      const x = Array.from({ length: n }, () => int(4) / 2);
      const { rowPart, nullPart } = splitInput(pic, x);
      rowPart.forEach((v, i) => expect(v + nullPart[i]).toBeCloseTo(x[i], 9));
      expect(Math.abs(dot(rowPart, nullPart))).toBeLessThan(1e-9);
      const ax = matVec(A, x)!;
      matVec(A, rowPart)!.forEach((v, i) => expect(v).toBeCloseTo(ax[i], 8));
      expect(norm(matVec(A, nullPart)!)).toBeLessThan(1e-8);
    }
  });
});

describe('solving A x = b', () => {
  it('every particular + null combination solves A x = b exactly', () => {
    for (const [m, n, r] of shapes()) {
      const A = lowRank(m, n, r);
      const F = toFractions(A);
      const x0 = Array.from({ length: n }, () => frac(int(5), 1 + Math.floor(rng() * 3)));
      const b = fMatVec(F, x0);
      const set = solutionSet(A, b);
      expect(set.kind).toBe('some');
      if (set.kind !== 'some') continue;
      expect(set.nullBasis.length).toBe(n - rank(A));
      for (let k = 0; k < 5; k++) {
        const coefs = set.nullBasis.map(() => frac(int(6), 1 + Math.floor(rng() * 4)));
        const x = set.particular.map((p, i) => set.nullBasis.reduce((s, v, j) => fAdd(s, fMul(coefs[j], v[i])), p));
        const ax = fMatVec(F, x);
        ax.forEach((v, i) => expect(fEquals(v, b[i])).toBe(true));
      }
    }
  });

  it('solutionPoint agrees with the exact combination', () => {
    const A = SOLVE_PRESETS[0].matrix;
    const pic = subspacePicture(A);
    const b = rightSide(pic.exact, 3, [frac(1), frac(-1, 2)], [F_ZERO]);
    const set = solutionSet(A, b);
    if (set.kind !== 'some') throw new Error('expected solutions');
    for (const t of [-2, -0.5, 0, 1.25, 3]) {
      const x = solutionPoint(set.particular, set.nullBasis, [t]);
      residualOf(A, x, toVec(b)).forEach((e) => expect(Math.abs(e)).toBeLessThan(1e-12));
    }
  });

  it('rightSide: solvable exactly when every left-null coefficient is zero', () => {
    for (const [m, n, r] of shapes()) {
      const A = lowRank(m, n, r);
      const pic = subspacePicture(A);
      const col = pic.exact.column.map(() => frac(int(4), 2));
      const zero = pic.exact.leftNull.map(() => F_ZERO);
      expect(solutionSet(A, rightSide(pic.exact, m, col, zero)).kind).toBe('some');
      if (pic.exact.leftNull.length === 0) continue;
      const off = pic.exact.leftNull.map((_, j) => (j === 0 ? frac(1, 4) : frac(int(2))));
      expect(solutionSet(A, rightSide(pic.exact, m, col, off)).kind).toBe('none');
    }
  });

  it('the nearest reachable b is the column-space part, and agrees with least squares', () => {
    for (const [m, n, r] of shapes()) {
      if (r === 0) continue;
      const A = lowRank(m, n, r);
      const pic = subspacePicture(A);
      const col = pic.exact.column.map(() => frac(int(4), 2));
      const left = pic.exact.leftNull.map(() => frac(int(4), 2));
      const b = toVec(rightSide(pic.exact, m, col, left));
      const reach = toVec(rightSide(pic.exact, m, col, left.map(() => F_ZERO)));
      const near = nearestInColumnSpace(pic, b);
      near.point.forEach((v, i) => expect(v).toBeCloseTo(reach[i], 8));
      // The residual is perpendicular to every column of A.
      matVec(transpose(A), near.residual)!.forEach((v) => expect(Math.abs(v)).toBeLessThan(1e-8));
      leastSquares(A, b).fitted.forEach((v, i) => expect(v).toBeCloseTo(near.point[i], 6));
    }
  });

  it('a 1 × 1 zero system: 0·x = 0 has every x, 0·x = 1 has none', () => {
    const set = solutionSet([[0]], [F_ZERO]);
    expect(set.kind).toBe('some');
    if (set.kind === 'some') expect(set.nullBasis.length).toBe(1);
    expect(solutionSet([[0]], [frac(1)]).kind).toBe('none');
    const unique = solutionSet([[2]], [frac(3)]);
    expect(unique.kind === 'some' && unique.nullBasis.length === 0 && fEquals(unique.particular[0], frac(3, 2))).toBe(true);
  });
});

describe('degenerate inputs', () => {
  it('the zero matrix: rank 0, everything is crushed, the column space is just 0', () => {
    const pic = subspacePicture([[0, 0, 0], [0, 0, 0]]);
    expect(pic.rank).toBe(0);
    expect(pic.nullSpace.length).toBe(3);
    expect(pic.leftNull.length).toBe(2);
    expect(projectOnto(pic.column, [1, 2])).toEqual([0, 0]);
    const s = splitInput(pic, [1, -2, 3]);
    expect(s.rowPart.every((v) => Math.abs(v) < 1e-12)).toBe(true);
    s.nullPart.forEach((v, i) => expect(v).toBeCloseTo([1, -2, 3][i], 12));
  });

  it('huge and tiny entries keep the exact rank and stay finite', () => {
    for (const A of [
      [[1000, 2000], [0.001, 0.002]],
      [[1e-6, 0], [0, 1e-6]],
      [[999, -999, 0], [-999, 999, 0], [0, 0, 1]],
    ]) {
      const pic = subspacePicture(A);
      for (const g of [pic.column, pic.row, pic.nullSpace, pic.leftNull]) for (const q of g) q.forEach((v) => expect(Number.isFinite(v)).toBe(true));
      expect(pic.rank + pic.nullity).toBe(A[0].length);
    }
    expect(subspacePicture([[1000, 2000], [0.001, 0.002]]).rank).toBe(1);
    expect(subspacePicture([[1e-6, 0], [0, 1e-6]]).rank).toBe(2);
  });
});

describe('drawing helpers', () => {
  it('clipLineToBox: the end points lie on the cube and the middle inside', () => {
    for (let i = 0; i < 300; i++) {
      const p = [int(3), int(3), int(3)].map((v) => v * 0.7);
      const d = [int(2), int(2), int(2)];
      const t = clipLineToBox(p, d, 4);
      if (Math.hypot(...d) === 0) {
        expect(t).toBeNull();
        continue;
      }
      expect(t).not.toBeNull();
      const [t0, t1] = t!;
      const at = (s: number) => p.map((v, k) => v + s * d[k]);
      expect(Math.max(...at(t0).map(Math.abs))).toBeCloseTo(4, 9);
      expect(Math.max(...at(t1).map(Math.abs))).toBeCloseTo(4, 9);
      expect(Math.max(...at((t0 + t1) / 2).map(Math.abs))).toBeLessThanOrEqual(4 + 1e-9);
    }
    expect(clipLineToBox([10, 0, 0], [0, 1, 0], 4)).toBeNull();
    expect(clipLineToBox([6, 6, 0], [1, -1, 0], 4)).toBeNull();
  });

  it('outputReach matches the worst corner of the input cube', () => {
    for (let i = 0; i < 100; i++) {
      const A = lowRank(3, 3, 3).map((row) => row.map((v) => v / 4));
      let worst = 0;
      for (const sx of [-2, 2]) for (const sy of [-2, 2]) for (const sz of [-2, 2]) worst = Math.max(worst, ...matVec(A, [sx, sy, sz])!.map(Math.abs));
      expect(outputReach(A, 2)).toBeCloseTo(worst, 9);
    }
  });

  it('drawingScale halves until the reach fits, and stays finite', () => {
    expect(drawingScale(3, 4)).toBe(1);
    expect(drawingScale(6, 4)).toBe(0.5);
    expect(drawingScale(16.1, 4)).toBe(0.125);
    expect(drawingScale(1e9, 4)).toBe(1 / 64);
    expect(drawingScale(Infinity, 4)).toBe(1 / 64);
    expect(drawingScale(0, 4)).toBe(1);
  });
});
