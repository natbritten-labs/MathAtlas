import { describe, it, expect } from 'vitest';
import { besselJ, besselZero, drumMode, drumModeNorm, strikeWeight } from '@/lib/fourier/bessel';
import {
  GWW_DRUMS, applyLaplacian, drumEigenvalues, drumGrid, pointInPolygon, polygonArea, polygonPerimeter, startEigen, stepEigen, symmetricEigen, weylCount,
} from '@/lib/fourier/drums';
import {
  chladni, chladniGrid, chladniPitch, dAlembert, pluckShape, sandRestlessness, scatterSand, shakeSand, stringAt, stringCoefficients, stringSound,
} from '@/lib/fourier/strings';
import { seededRandom } from '@/lib/fourier/random';

describe('Bessel functions', () => {
  it('match published values', () => {
    // Abramowitz and Stegun, table 9.1
    expect(besselJ(0, 1)).toBeCloseTo(0.7651976865579666, 13);
    expect(besselJ(1, 1)).toBeCloseTo(0.4400505857449335, 13);
    expect(besselJ(0, 0)).toBe(1);
    expect(besselJ(3, 0)).toBe(0);
    expect(besselJ(1, -2)).toBeCloseTo(-besselJ(1, 2), 14);
  });

  it('agree with Bessel’s integral J_m(x) = (1/π)∫₀^π cos(mτ − x sin τ) dτ', () => {
    for (const m of [0, 1, 2, 5, 9]) {
      for (const x of [0.3, 2.7, 8.1, 19.5, 40]) {
        const steps = 400;
        let s = 0;
        for (let i = 0; i <= steps; i++) {
          const tau = (Math.PI * i) / steps;
          s += (i === 0 || i === steps ? 0.5 : 1) * Math.cos(m * tau - x * Math.sin(tau));
        }
        expect(besselJ(m, x)).toBeCloseTo(s / steps, 12);
      }
    }
  });

  it('satisfy the recurrence J_(m−1) + J_(m+1) = (2m/x) J_m', () => {
    for (const m of [1, 3, 6]) for (const x of [0.5, 4, 13]) expect(besselJ(m - 1, x) + besselJ(m + 1, x)).toBeCloseTo(((2 * m) / x) * besselJ(m, x), 13);
  });

  it('have the known zeros', () => {
    const known: [number, number, number][] = [
      [0, 1, 2.404825557695773],
      [0, 2, 5.520078110286311],
      [0, 3, 8.653727912911013],
      [1, 1, 3.831705970207512],
      [1, 2, 7.015586669815619],
      [2, 1, 5.135622301840683],
      [2, 2, 8.417244140399865],
      [3, 1, 6.380161895923984],
      [4, 1, 7.588342434503805],
    ];
    for (const [m, n, j] of known) {
      expect(besselZero(m, n)).toBeCloseTo(j, 11);
      expect(Math.abs(besselJ(m, besselZero(m, n)))).toBeLessThan(1e-13);
    }
    // a drum's overtones are not harmonics: j₁₁/j₀₁ ≈ 1.593
    expect(besselZero(1, 1) / besselZero(0, 1)).toBeCloseTo(1.5933, 4);
  });

  it('give drum modes that vanish on the rim and have the right norm', () => {
    expect(drumMode(2, 1, 1, 0.3)).toBeCloseTo(0, 12);
    expect(drumMode(0, 1, 1.2, 0)).toBe(0);
    for (const [m, n] of [
      [0, 1],
      [1, 2],
      [3, 1],
    ]) {
      // ∫∫ mode² r dr dθ by the midpoint rule
      let s = 0;
      const N = 400;
      for (let i = 0; i < N; i++) {
        const r = (i + 0.5) / N;
        s += besselJ(m, besselZero(m, n) * r) ** 2 * r;
      }
      expect((s / N) * (m === 0 ? 2 * Math.PI : Math.PI)).toBeCloseTo(drumModeNorm(m, n), 5);
    }
    // a blow at the centre excites only the circularly symmetric modes
    expect(strikeWeight(1, 1, 0)).toBe(0);
    expect(strikeWeight(0, 1, 0)).toBeGreaterThan(0);
  });
});

describe('the vibrating string', () => {
  it('pluck coefficients rebuild the triangle and skip the modes with a node at the pluck', () => {
    const b = stringCoefficients('pluck', 0.3, 400);
    for (const x of [0.1, 0.3, 0.55, 0.9]) expect(stringAt(b, 'pluck', x, 0)).toBeCloseTo(pluckShape(0.3, x), 2);
    const mid = stringCoefficients('pluck', 0.5, 10);
    for (const n of [2, 4, 6]) expect(mid[n]).toBeCloseTo(0, 14);
    expect(mid[1]).toBeCloseTo(8 / Math.PI ** 2, 14);
    expect(mid[3]).toBeCloseTo(-8 / (9 * Math.PI ** 2), 14);
  });

  it('the mode sum is d’Alembert’s pair of travelling waves', () => {
    const b = stringCoefficients('pluck', 0.2, 600);
    for (const t of [0.13, 0.5, 1.37]) for (const x of [0.15, 0.4, 0.8]) expect(stringAt(b, 'pluck', x, t)).toBeCloseTo(dAlembert(0.2, x, t), 2);
    // period 2: the shape returns
    expect(dAlembert(0.2, 0.33, 2)).toBeCloseTo(pluckShape(0.2, 0.33), 12);
    expect(dAlembert(0.2, 0.33, 1)).toBeCloseTo(-pluckShape(0.2, 0.67), 12);
  });

  it('a narrow strike starts flat and its coefficients fall only like 1/n, against the pluck’s 1/n²', () => {
    const c = stringCoefficients('strike', 0.25, 50, 0.002);
    expect(stringAt(c, 'strike', 0.4, 0)).toBe(0);
    expect(Math.abs(c[1] / c[9])).toBeCloseTo(9, 1);
    const b = stringCoefficients('pluck', 0.25, 50);
    expect(Math.abs(b[1] / b[9])).toBeCloseTo(81, 6);
  });

  it('sounds at the harmonics of the fundamental', () => {
    const sr = 8000;
    const s = stringSound(stringCoefficients('pluck', 0.5, 20), 200, 0.5, sr);
    expect(Math.max(...s.map(Math.abs))).toBeCloseTo(0.8, 6);
    // the pluck in the middle has no 2nd harmonic: correlate with 400 Hz
    const corr = (f: number) => Math.abs(s.reduce((acc, v, i) => acc + v * Math.sin((2 * Math.PI * f * i) / sr), 0));
    expect(corr(400)).toBeLessThan(corr(600) / 10);
  });
});

describe('Chladni figures', () => {
  it('the pattern is symmetric or antisymmetric under swapping x and y, with pitch n² + m²', () => {
    expect(chladni(3, 1, 1, 0.2, 0.7)).toBeCloseTo(chladni(3, 1, 1, 0.7, 0.2), 14);
    expect(chladni(3, 1, -1, 0.2, 0.7)).toBeCloseTo(-chladni(3, 1, -1, 0.7, 0.2), 14);
    expect(chladni(2, 1, -1, 0.4, 0.4)).toBeCloseTo(0, 14); // the diagonal is a nodal line
    expect(chladniPitch(3, 1)).toBe(10);
    expect(chladniGrid(2, 1, 1, 8)).toHaveLength(64);
  });

  it('sand settles on the nodal lines', () => {
    const sand = scatterSand(400, 3);
    const before = sandRestlessness(sand, 3, 1, 1);
    const random = seededRandom(9);
    for (let i = 0; i < 400; i++) shakeSand(sand, 3, 1, 1, random, 0.05);
    expect(sandRestlessness(sand, 3, 1, 1)).toBeLessThan(before / 4);
    expect(sand.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});

describe('isospectral drums', () => {
  it('the two drums share area and perimeter, yet are different shapes', () => {
    const [a, b] = GWW_DRUMS.map((d) => d.vertices);
    expect(polygonArea(a)).toBe(14);
    expect(polygonArea(b)).toBe(14);
    expect(polygonPerimeter(a)).toBeCloseTo(12 + 6 * Math.SQRT2, 12);
    expect(polygonPerimeter(b)).toBeCloseTo(12 + 6 * Math.SQRT2, 12);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
    expect(pointInPolygon(0, 0, a)).toBe(1);
    expect(pointInPolygon(-1, -2, a)).toBe(0);
    expect(pointInPolygon(2, 2.5, a)).toBe(-1);
  });

  it('the eigen-solver reproduces the exact discrete spectrum of a square', () => {
    // a 3 × 3 square with h = 1/4: λ = (4/h²)(sin²(pπh/6) + sin²(qπh/6))
    const square: [number, number][] = [
      [0, 0],
      [3, 0],
      [3, 3],
      [0, 3],
    ];
    const h = 1 / 4;
    const exact: number[] = [];
    for (let p = 1; p < 12; p++) for (let q = 1; q < 12; q++) exact.push((4 / h ** 2) * (Math.sin((p * Math.PI * h) / 6) ** 2 + Math.sin((q * Math.PI * h) / 6) ** 2));
    exact.sort((x, y) => x - y);
    const s = drumEigenvalues(square, 4, 5);
    for (let k = 0; k < 5; k++) expect(s.values[k]).toBeCloseTo(exact[k], 8);
    // continuum value for the lowest mode is 2π²/9
    expect(s.values[0]).toBeCloseTo((2 * Math.PI ** 2) / 9, 1);
  });

  it('the two drums have the same grid spectrum to many digits', () => {
    const [a, b] = GWW_DRUMS.map((d) => drumEigenvalues(d.vertices, 4, 6, 1e-11));
    expect(a.grid.count).toBe(b.grid.count);
    for (let k = 0; k < 6; k++) expect(a.values[k]).toBeCloseTo(b.values[k], 8);
    // and the spectrum is not trivially that of some symmetric shape: distinct eigenvalues
    for (let k = 1; k < 6; k++) expect(a.values[k] - a.values[k - 1]).toBeGreaterThan(0.3);
  });

  it('approach Driscoll’s published eigenvalues as the grid is refined', () => {
    // T. A. Driscoll, "Eigenmodes of isospectral drums", SIAM Review 39 (1997), table 3.1
    const driscoll = [2.5379439998, 3.65550971352, 5.17555935622, 6.53755744376, 7.24807786256, 9.2092949984];
    const s = drumEigenvalues(GWW_DRUMS[0].vertices, 8, 6, 1e-10);
    for (let k = 0; k < 6; k++) expect(Math.abs(s.values[k] / driscoll[k] - 1)).toBeLessThan(0.01);
  });

  it('steps a little at a time, and Weyl’s law grows with area', () => {
    let s = startEigen(drumGrid(GWW_DRUMS[0].vertices, 2), 3);
    s = stepEigen(s);
    expect(s.iterations).toBe(1);
    expect(s.values.every(Number.isFinite)).toBe(true);
    const x = new Float64Array(s.grid.count).fill(1);
    const y = new Float64Array(s.grid.count);
    applyLaplacian(s.grid, x, y);
    expect(y.every((v) => v >= 0)).toBe(true);
    expect(weylCount(14, 20, 50)).toBeGreaterThan(weylCount(10, 20, 50));
    const { values } = symmetricEigen([2, 1, 1, 2], 2);
    expect(Array.from(values)).toEqual([expect.closeTo(1, 12), expect.closeTo(3, 12)]);
  });
});
