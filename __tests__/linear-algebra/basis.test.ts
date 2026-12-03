import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { approxEqual, det, matMul, trace, vApproxEqual, type Matrix } from '@/lib/linear-algebra/dense';
import { eigenvalues } from '@/lib/linear-algebra/decompositions';
import {
  FIB_MATRIX,
  PHI,
  PSI,
  basisInverse,
  binetAgrees,
  binetRaw,
  binetRounded,
  coordinatesIn,
  diagonalise,
  distanceFromEigenline,
  eigenvaluesSmall,
  fibonacci,
  fibonacciRatio,
  fibonacciSequence,
  firstBinetFailure,
  formatEigenvalues,
  formatEntry,
  formatScientific,
  fromCoordinates,
  inBasis,
  invariants,
  isBasis,
  isScalarMatrix,
  powerByDiagonalisation,
  powerByRepeatedMultiplication,
  shortenDigits,
} from '@/lib/linear-algebra/basis';

const randMatrix = (rng: () => number, n: number, spread = 6): Matrix =>
  Array.from({ length: n }, () => Array.from({ length: n }, () => rng() * spread - spread / 2));
const close = (a: number, b: number, tol = 1e-8) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

describe('coordinates in a basis', () => {
  it('round trips: P·(coordinates of x) = x, over many random bases and vectors', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 300; t++) {
      const n = 2 + (t % 2);
      const P = randMatrix(rng, n);
      const x = Array.from({ length: n }, () => rng() * 10 - 5);
      const c = coordinatesIn(P, x);
      if (!isBasis(P)) continue;
      expect(c).not.toBeNull();
      expect(vApproxEqual(fromCoordinates(P, c!), x, 1e-8)).toBe(true);
    }
  });

  it('gives a known answer', () => {
    // b₁ = (1, 1), b₂ = (−1, 1); x = (3, 1) = 2b₁ − 1b₂
    const P = [
      [1, -1],
      [1, 1],
    ];
    expect(vApproxEqual(coordinatesIn(P, [3, 1])!, [2, -1])).toBe(true);
    expect(approxEqual(matMul(basisInverse(P)!, P)!, [
      [1, 0],
      [0, 1],
    ])).toBe(true);
  });

  it('returns null for dependent, zero or degenerate bases instead of NaN', () => {
    expect(coordinatesIn([[1, 2], [2, 4]], [1, 1])).toBeNull();
    expect(coordinatesIn([[0, 0], [0, 0]], [1, 1])).toBeNull();
    expect(coordinatesIn([[1, 0], [0, 0]], [0, 0])).toBeNull();
    expect(coordinatesIn([[1, 1 + 1e-13], [1, 1]], [1, 0])).toBeNull();
    expect(coordinatesIn([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [1, 2, 3])).toBeNull();
    expect(inBasis([[2, 0], [0, 3]], [[1, 2], [2, 4]])).toBeNull();
    expect(isBasis([[NaN, 0], [0, 1]])).toBe(false);
  });

  it('is scale-free: tiny and huge but independent bases still count', () => {
    expect(isBasis([[1e-8, 0], [0, 1e-8]])).toBe(true);
    expect(isBasis([[1e8, 1], [0, 1e8]])).toBe(true);
    expect(vApproxEqual(coordinatesIn([[1e-8, 0], [0, 1e-8]], [1, 2])!, [1e8, 2e8], 1e-6)).toBe(true);
  });
});

describe('the matrix of a map in another basis, P⁻¹AP', () => {
  it('keeps eigenvalues, trace and determinant', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 200; t++) {
      const n = 2 + (t % 2);
      const A = randMatrix(rng, n);
      const P = randMatrix(rng, n);
      if (!isBasis(P, 1e-3)) continue;
      const B = inBasis(A, P)!;
      expect(close(trace(B), trace(A), 1e-7)).toBe(true);
      expect(close(det(B), det(A), 1e-6)).toBe(true);
      const ea = invariants(A).eigenvalues;
      const eb = invariants(B).eigenvalues;
      ea.forEach((v, i) => {
        expect(close(v.re, eb[i].re, 1e-5)).toBe(true);
        expect(close(v.im, eb[i].im, 1e-5)).toBe(true);
      });
    }
  });

  it('describes the same map: P·(P⁻¹AP)·c = A·(P·c)', () => {
    const A = [
      [2, 1],
      [0, 1],
    ];
    const P = [
      [1, 1],
      [0, -1],
    ];
    // Columns of P are the eigenvectors (1, 0) for 2 and (1, −1) for 1.
    expect(approxEqual(inBasis(A, P)!, [
      [2, 0],
      [0, 1],
    ])).toBe(true);
  });
});

describe('diagonalise', () => {
  it('A = PDP⁻¹ for random symmetric matrices and random matrices with real distinct eigenvalues', () => {
    const rng = seededRng(21);
    let checked = 0;
    for (let t = 0; t < 400; t++) {
      const n = 2 + (t % 2);
      const M = randMatrix(rng, n);
      const A = t % 3 === 0 ? M.map((r, i) => r.map((x, j) => (x + M[j][i]) / 2)) : M;
      const d = diagonalise(A);
      if (!d.ok) {
        expect(['complex', 'defective']).toContain(d.reason);
        if (d.reason === 'complex') expect(eigenvalues(A).some((v) => v.im !== 0)).toBe(true);
        continue;
      }
      checked++;
      const back = matMul(matMul(d.P, d.D)!, d.Pinv)!;
      expect(approxEqual(back, A, 1e-7)).toBe(true);
      for (let i = 1; i < d.values.length; i++) expect(d.values[i - 1]).toBeGreaterThanOrEqual(d.values[i]);
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('a rotation has complex eigenvalues and no real eigenbasis', () => {
    const d = diagonalise([
      [0, -1],
      [1, 0],
    ]);
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.reason).toBe('complex');
  });

  it('a shear is defective: one eigen-direction', () => {
    for (const A of [
      [
        [1, 1],
        [0, 1],
      ],
      [
        [2, 0.5],
        [0, 2],
      ],
      [
        [3, 1, 0],
        [0, 3, 1],
        [0, 0, 3],
      ],
    ]) {
      const d = diagonalise(A);
      expect(d.ok).toBe(false);
      if (!d.ok) {
        expect(d.reason).toBe('defective');
        expect(d.directions).toBe(1);
      }
    }
  });

  it('handles repeated eigenvalues that are not defective (λI, and diag(2, 2, 5))', () => {
    for (const A of [
      [
        [0, 0],
        [0, 0],
      ],
      [
        [4, 0],
        [0, 4],
      ],
      [
        [2, 0, 0],
        [0, 5, 0],
        [0, 0, 2],
      ],
    ]) {
      const d = diagonalise(A);
      expect(d.ok).toBe(true);
      if (d.ok) expect(approxEqual(matMul(matMul(d.P, d.D)!, d.Pinv)!, A, 1e-9)).toBe(true);
    }
    const d = diagonalise([
      [2, 0, 0],
      [0, 5, 0],
      [0, 0, 2],
    ]);
    if (d.ok) expect(d.values.map((v) => Math.round(v * 1e12) / 1e12)).toEqual([5, 2, 2]);
    expect(isScalarMatrix([[4, 0], [0, 4]])).toBe(true);
    expect(isScalarMatrix([[4, 1e-3], [0, 4]])).toBe(false);
  });

  it('finds the golden ratio in the Fibonacci matrix', () => {
    const d = diagonalise(FIB_MATRIX);
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(close(d.values[0], PHI, 1e-12)).toBe(true);
    expect(close(d.values[1], PSI, 1e-12)).toBe(true);
    // the eigenvector for φ has slope 1/φ
    expect(close(d.P[1][0] / d.P[0][0], 1 / PHI, 1e-10)).toBe(true);
    expect(close(PHI, 1.6180339887, 1e-10)).toBe(true);
  });
});

describe('eigenvaluesSmall', () => {
  it('agrees with the library on random 3 × 3 matrices and keeps a triple root real', () => {
    const rng = seededRng(8);
    for (let t = 0; t < 200; t++) {
      const A = randMatrix(rng, 3);
      const mine = eigenvaluesSmall(A);
      const lib = eigenvalues(A);
      mine.forEach((v, i) => {
        expect(close(v.re, lib[i].re, 1e-6)).toBe(true);
        expect(close(v.im, lib[i].im, 1e-6)).toBe(true);
      });
      expect(close(mine.reduce((s, v) => s + v.re, 0), trace(A), 1e-9)).toBe(true);
    }
    expect(eigenvaluesSmall([[3, 1, 0], [0, 3, 1], [0, 0, 3]])).toEqual([
      { re: 3, im: 0 },
      { re: 3, im: 0 },
      { re: 3, im: 0 },
    ]);
    const double = eigenvaluesSmall([[2, 1, 0], [0, 2, 0], [0, 0, 7]]);
    expect(double.map((v) => v.re)).toEqual([7, 2, 2].map((x) => expect.closeTo(x, 9)));
    expect(double.every((v) => v.im === 0)).toBe(true);
  });
});

describe('powers', () => {
  it('PDᵏP⁻¹ agrees with repeated multiplication, and the operation counts are as stated', () => {
    const A = [
      [2, 1],
      [1, 2],
    ];
    const d = diagonalise(A);
    if (!d.ok) throw new Error('should diagonalise');
    for (let k = 0; k <= 30; k++) {
      const slow = powerByRepeatedMultiplication(A, k);
      const fast = powerByDiagonalisation(d, k);
      // Aᵏ = ½[[3ᵏ + 1, 3ᵏ − 1], [3ᵏ − 1, 3ᵏ + 1]]
      const exact = [
        [(3 ** k + 1) / 2, (3 ** k - 1) / 2],
        [(3 ** k - 1) / 2, (3 ** k + 1) / 2],
      ];
      expect(approxEqual(slow.result, exact, 1e-12 * 3 ** k + 1e-12)).toBe(true);
      expect(approxEqual(fast.result, exact, 1e-10 * 3 ** k + 1e-10)).toBe(true);
      expect(slow.multiplications).toBe(k === 0 ? 0 : 8 * (k - 1));
      expect(fast.multiplications).toBe(k === 0 ? 0 : 2 * (k - 1) + 4 + 8);
    }
  });
});

describe('Fibonacci', () => {
  it('matches known values, exactly', () => {
    expect(fibonacci(0)).toBe(BigInt(0));
    expect(fibonacci(1)).toBe(BigInt(1));
    expect(fibonacci(2)).toBe(BigInt(1));
    expect(fibonacci(10)).toBe(BigInt(55));
    expect(fibonacci(100)!.toString()).toBe('354224848179261915075');
    expect(fibonacci(300)!.toString()).toBe('222232244629420445529739893461909967206666939096499764990979600');
    expect(fibonacci(-1)).toBeNull();
    expect(fibonacci(2.5)).toBeNull();
  });

  it('matrix powers agree with stepping the vector one multiplication at a time', () => {
    const seq = fibonacciSequence(300);
    expect(seq.length).toBe(301);
    for (let n = 0; n <= 300; n += 7) expect(fibonacci(n)).toBe(seq[n]);
    for (let n = 2; n <= 300; n++) expect(seq[n]).toBe(seq[n - 1] + seq[n - 2]);
  });

  it('Binet’s formula in double precision first fails at n = 71', () => {
    expect(firstBinetFailure(300)).toBe(71);
    const seq = fibonacciSequence(71);
    expect(binetAgrees(70, seq[70])).toBe(true);
    expect(binetAgrees(71, seq[71])).toBe(false);
    expect(seq[71].toString()).toBe('308061521170129');
    expect(binetRounded(71)).toBe(308061521170130);
    expect(binetRounded(0)).toBe(0);
    expect(Number.isFinite(binetRaw(300))).toBe(true);
  });

  it('exact Binet (with ψ) holds in floating point for small n', () => {
    for (let n = 0; n < 40; n++) expect(close((PHI ** n - PSI ** n) / Math.sqrt(5), Number(fibonacci(n)), 1e-12)).toBe(true);
  });

  it('the distance from the eigen-line matches a direct computation for small n', () => {
    const u = [PHI, 1].map((x) => x / Math.hypot(PHI, 1));
    const seq = fibonacciSequence(31);
    for (let n = 0; n < 30; n++) {
      const p = [Number(seq[n + 1]), Number(seq[n])];
      const direct = Math.abs(p[0] * u[1] - p[1] * u[0]);
      expect(Math.abs(direct - distanceFromEigenline(n))).toBeLessThan(1e-9);
    }
    expect(distanceFromEigenline(300)).toBeGreaterThan(0);
  });

  it('the ratio tends to φ and is undefined at n = 0', () => {
    const seq = fibonacciSequence(301);
    expect(fibonacciRatio(seq[1], seq[0])).toBeNull();
    expect(fibonacciRatio(seq[2], seq[1])).toBe(1);
    expect(close(fibonacciRatio(seq[41], seq[40])!, PHI, 1e-15)).toBe(true);
    expect(close(fibonacciRatio(seq[301], seq[300])!, PHI, 1e-15)).toBe(true);
    const huge = BigInt(10) ** BigInt(400);
    expect(fibonacciRatio(huge * BigInt(2), huge)).toBe(2);
  });
});

describe('display helpers', () => {
  it('shortens long digit strings', () => {
    expect(shortenDigits('12345')).toBe('12345');
    expect(shortenDigits('354224848179261915075')).toBe('354224848179261915075');
    expect(shortenDigits('222232244629420445529739893461909967206666939096499764990979600')).toBe('2222322446…4990979600 (63 digits)');
    expect(shortenDigits('-222232244629420445529739893461909967206666939096499764990979600', 3)).toBe('−222…600 (63 digits)');
  });

  it('writes scientific notation with Unicode', () => {
    expect(formatScientific(3.24e-63)).toBe('3.2 × 10⁻⁶³');
    expect(formatScientific(0)).toBe('0');
    expect(formatScientific(Infinity)).toBe('—');
    expect(formatScientific(0.0123)).toBe('0.012');
    expect(formatScientific(9.96e-10)).toBe('1 × 10⁻⁹');
    expect(formatScientific(-2.5e20)).toBe('−2.5 × 10²⁰');
  });

  it('formats entries and eigenvalues without e-notation, −0 or NaN', () => {
    expect(formatEntry(-0)).toBe('0');
    expect(formatEntry(1e-17)).toBe('0');
    expect(formatEntry(-1.234)).toBe('−1.23');
    expect(formatEntry(2.2e23)).toBe('2.2 × 10²³');
    expect(formatEntry(NaN)).toBe('—');
    expect(formatEigenvalues([{ re: 3, im: 0 }, { re: 1, im: 0 }])).toBe('3, 1');
    expect(formatEigenvalues([{ re: 0, im: 1 }, { re: 0, im: -1 }])).toBe('0 ± 1i');
  });
});
