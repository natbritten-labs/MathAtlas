import { describe, it, expect } from 'vitest';
import {
  tridiagonalEigenvalues,
  symmetricEigenvalues,
  embedHermitian,
  undoubleSpectrum,
} from '@/lib/random-matrix/eigen';
import {
  makeSeededRandom,
  gaussian,
  chi,
  drawEntry,
  denseSymmetric,
  goeSpectrum,
  gueSpectrum,
  betaEnsembleSpectrum,
  semicircleDensity,
  marchenkoPasturDensity,
  marchenkoPasturUpperEdge,
  wishartSpectrum,
} from '@/lib/random-matrix/ensembles';

describe('symmetric eigensolver', () => {
  it('diagonalises a diagonal matrix', () => {
    const values = symmetricEigenvalues([
      [3, 0, 0],
      [0, -1, 0],
      [0, 0, 7],
    ]);
    expect(values).toEqual([-1, 3, 7]);
  });

  it('matches a hand-computable 2x2', () => {
    // [[1,2],[2,1]] has eigenvalues 1 +/- 2 = -1 and 3.
    const values = symmetricEigenvalues([
      [1, 2],
      [2, 1],
    ]);
    expect(values[0]).toBeCloseTo(-1, 10);
    expect(values[1]).toBeCloseTo(3, 10);
  });

  it('reproduces a known spectrum built by conjugation', () => {
    // Build Q D Q^T for a known D and an explicit rotation Q, so the answer is
    // known independently of the solver.
    const target = [-2.5, 0.5, 1.25, 4];
    const n = 4;
    let a = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? target[i] : 0)),
    );
    const rotate = (p: number, q: number, angle: number) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const out = a.map((r) => [...r]);
      for (let k = 0; k < n; k++) {
        out[k][p] = c * a[k][p] - s * a[k][q];
        out[k][q] = s * a[k][p] + c * a[k][q];
      }
      const out2 = out.map((r) => [...r]);
      for (let k = 0; k < n; k++) {
        out2[p][k] = c * out[p][k] - s * out[q][k];
        out2[q][k] = s * out[p][k] + c * out[q][k];
      }
      a = out2;
    };
    rotate(0, 1, 0.7);
    rotate(2, 3, 1.1);
    rotate(1, 2, 0.4);

    const values = symmetricEigenvalues(a);
    for (let i = 0; i < n; i++) expect(values[i]).toBeCloseTo(target[i], 8);
  });

  it('preserves trace and sum of squares', () => {
    const random = makeSeededRandom(7);
    const a = denseSymmetric(20, random);
    const values = symmetricEigenvalues(a);
    let trace = 0;
    let frobenius = 0;
    for (let i = 0; i < 20; i++) {
      trace += a[i][i];
      for (let j = 0; j < 20; j++) frobenius += a[i][j] * a[i][j];
    }
    expect(values.reduce((s, x) => s + x, 0)).toBeCloseTo(trace, 8);
    expect(values.reduce((s, x) => s + x * x, 0)).toBeCloseTo(frobenius, 8);
  });
});

describe('tridiagonal eigensolver', () => {
  it('handles trivial sizes', () => {
    expect(tridiagonalEigenvalues([], [])).toEqual([]);
    expect(tridiagonalEigenvalues([5], [])).toEqual([5]);
  });

  it('matches a hand-computable 2x2', () => {
    const values = tridiagonalEigenvalues([1, 1], [2]);
    expect(values[0]).toBeCloseTo(-1, 10);
    expect(values[1]).toBeCloseTo(3, 10);
  });

  it('reproduces the known spectrum of the path graph', () => {
    // The n x n tridiagonal matrix with 0 on the diagonal and 1 off it has
    // eigenvalues 2*cos(k*pi/(n+1)), a closed form independent of the solver.
    const n = 12;
    const expected = Array.from({ length: n }, (_, k) =>
      2 * Math.cos(((k + 1) * Math.PI) / (n + 1)),
    ).sort((a, b) => a - b);
    const values = tridiagonalEigenvalues(
      new Array(n).fill(0),
      new Array(n - 1).fill(1),
    );
    for (let i = 0; i < n; i++) expect(values[i]).toBeCloseTo(expected[i], 8);
  });

  it('agrees with the dense solver on the same matrix', () => {
    const random = makeSeededRandom(21);
    const n = 25;
    const diagonal = Array.from({ length: n }, () => gaussian(random));
    const off = Array.from({ length: n - 1 }, () => Math.abs(gaussian(random)) + 0.1);
    const dense = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) dense[i][i] = diagonal[i];
    for (let i = 0; i < n - 1; i++) {
      dense[i][i + 1] = off[i];
      dense[i + 1][i] = off[i];
    }
    const fromTridiagonal = tridiagonalEigenvalues(diagonal, off);
    const fromDense = symmetricEigenvalues(dense);
    for (let i = 0; i < n; i++) {
      expect(fromTridiagonal[i]).toBeCloseTo(fromDense[i], 7);
    }
  });

  it('does not modify its inputs', () => {
    const diagonal = [1, 2, 3];
    const off = [0.5, 0.5];
    tridiagonalEigenvalues(diagonal, off);
    expect(diagonal).toEqual([1, 2, 3]);
    expect(off).toEqual([0.5, 0.5]);
  });
});

describe('Hermitian embedding', () => {
  it('doubles every eigenvalue', () => {
    // A real diagonal Hermitian matrix embeds to a doubled real spectrum.
    const re = [
      [2, 0],
      [0, -3],
    ];
    const im = [
      [0, 0],
      [0, 0],
    ];
    const values = symmetricEigenvalues(embedHermitian(re, im));
    expect(values.map((v) => Math.round(v * 1e8) / 1e8)).toEqual([-3, -3, 2, 2]);
    expect(undoubleSpectrum(values)).toEqual([-3, 2]);
  });

  it('handles a genuinely complex example', () => {
    // [[0, -i], [i, 0]] is Hermitian with eigenvalues -1 and 1.
    const re = [
      [0, 0],
      [0, 0],
    ];
    const im = [
      [0, -1],
      [1, 0],
    ];
    const values = undoubleSpectrum(symmetricEigenvalues(embedHermitian(re, im)));
    expect(values[0]).toBeCloseTo(-1, 10);
    expect(values[1]).toBeCloseTo(1, 10);
  });
});

describe('random draws', () => {
  it('gives each entry distribution unit variance, except Cauchy', () => {
    const random = makeSeededRandom(99);
    for (const distribution of ['gaussian', 'rademacher', 'uniform'] as const) {
      let sum = 0;
      let sumSquares = 0;
      const n = 40000;
      for (let i = 0; i < n; i++) {
        const x = drawEntry(distribution, random);
        sum += x;
        sumSquares += x * x;
      }
      const mean = sum / n;
      const variance = sumSquares / n - mean * mean;
      expect(Math.abs(mean)).toBeLessThan(0.05);
      expect(variance).toBeGreaterThan(0.93);
      expect(variance).toBeLessThan(1.07);
    }
  });

  it('gives chi the right mean square', () => {
    // E[chi_k^2] = k.
    const random = makeSeededRandom(5);
    for (const k of [1, 4, 17, 100.5]) {
      let sum = 0;
      const trials = 8000;
      for (let i = 0; i < trials; i++) {
        const c = chi(k, random);
        sum += c * c;
      }
      expect(sum / trials).toBeGreaterThan(k * 0.9);
      expect(sum / trials).toBeLessThan(k * 1.1);
    }
  });
});

describe('the semicircle law', () => {
  it('is a probability density on [-2, 2]', () => {
    let integral = 0;
    const steps = 20000;
    for (let i = 0; i < steps; i++) {
      const x = -2 + (4 * (i + 0.5)) / steps;
      integral += semicircleDensity(x) * (4 / steps);
    }
    expect(integral).toBeCloseTo(1, 3);
    expect(semicircleDensity(0)).toBeCloseTo(1 / Math.PI, 10);
    expect(semicircleDensity(2.5)).toBe(0);
  });

  it('is what dense symmetric spectra converge to', () => {
    const random = makeSeededRandom(2024);
    const values = goeSpectrum(220, random);
    // Edges near +/- 2.
    expect(values[0]).toBeGreaterThan(-2.35);
    expect(values[values.length - 1]).toBeLessThan(2.35);
    expect(values[0]).toBeLessThan(-1.7);
    expect(values[values.length - 1]).toBeGreaterThan(1.7);
    // Density near the origin close to 1/pi.
    const window = 0.4;
    const inWindow = values.filter((x) => Math.abs(x) < window / 2).length;
    const empirical = inWindow / (values.length * window);
    expect(empirical).toBeGreaterThan(1 / Math.PI - 0.06);
    expect(empirical).toBeLessThan(1 / Math.PI + 0.06);
  });

  it('holds for non-Gaussian entries too', () => {
    // Universality of the global law: plus-or-minus-one entries give the same
    // semicircle.
    const random = makeSeededRandom(31);
    const values = goeSpectrum(200, random, 'rademacher');
    const window = 0.4;
    const empirical =
      values.filter((x) => Math.abs(x) < window / 2).length / (values.length * window);
    expect(empirical).toBeGreaterThan(1 / Math.PI - 0.07);
    expect(empirical).toBeLessThan(1 / Math.PI + 0.07);
  });

  it('puts GUE on the same scale', () => {
    const random = makeSeededRandom(808);
    const values = gueSpectrum(90, random);
    expect(values.length).toBe(90);
    expect(values[0]).toBeGreaterThan(-2.4);
    expect(values[values.length - 1]).toBeLessThan(2.4);
  });
});

describe('the beta ensembles', () => {
  it('returns n eigenvalues on the semicircle scale for each beta', () => {
    const random = makeSeededRandom(1234);
    for (const beta of [1, 2, 4]) {
      const values = betaEnsembleSpectrum(150, beta, random);
      expect(values.length).toBe(150);
      expect(values[0]).toBeGreaterThan(-2.5);
      expect(values[values.length - 1]).toBeLessThan(2.5);
      // Sorted ascending.
      for (let i = 1; i < values.length; i++) {
        expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
      }
    }
  });

  it('matches the dense samplers in bulk density', () => {
    const random = makeSeededRandom(4321);
    const window = 0.5;
    const density = (values: number[]) =>
      values.filter((x) => Math.abs(x) < window / 2).length / (values.length * window);

    const dense = goeSpectrum(200, random);
    const tridiagonal = betaEnsembleSpectrum(200, 1, random);
    expect(Math.abs(density(dense) - density(tridiagonal))).toBeLessThan(0.06);
  });

  it('accepts non-integer beta', () => {
    const random = makeSeededRandom(6);
    const values = betaEnsembleSpectrum(60, 2.5, random);
    expect(values.length).toBe(60);
    expect(values.every(Number.isFinite)).toBe(true);
  });
});

describe('Marchenko-Pastur', () => {
  it('is a probability density on its support', () => {
    for (const lambda of [0.2, 0.5, 1]) {
      const lower = (1 - Math.sqrt(lambda)) ** 2;
      const upper = marchenkoPasturUpperEdge(lambda);
      let integral = 0;
      const steps = 200000;
      for (let i = 0; i < steps; i++) {
        const x = lower + ((upper - lower) * (i + 0.5)) / steps;
        integral += marchenkoPasturDensity(x, lambda) * ((upper - lower) / steps);
      }
      expect(integral).toBeCloseTo(1, 2);
    }
  });

  it('puts the noise edge where sample covariance eigenvalues stop', () => {
    // The PCA claim the module makes: with pure noise, no eigenvalue should sit
    // meaningfully above (1 + sqrt(p/n))^2.
    const random = makeSeededRandom(555);
    const p = 60;
    const n = 240;
    const values = wishartSpectrum(p, n, random);
    const edge = marchenkoPasturUpperEdge(p / n);
    expect(edge).toBeCloseTo((1 + 0.5) ** 2, 10);
    expect(values[values.length - 1]).toBeLessThan(edge * 1.15);
    expect(values[values.length - 1]).toBeGreaterThan(edge * 0.75);
  });
});
