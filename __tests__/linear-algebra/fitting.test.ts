import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { matVec, norm, transpose, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { conditionNumber, leastSquares } from '@/lib/linear-algebra/decompositions';
import { CO2_ANNUAL } from '@/lib/linear-algebra/data/co2';
import {
  CONDITION_CEILING,
  MAX_DEGREE,
  RAW,
  compareMethods,
  conditioningTable,
  evalPoly,
  fitLine,
  lineErrors,
  lineThrough,
  normalMatrix,
  polyDesign,
  polyFitSplit,
  rSquared,
  residualAngleCheck,
  scaleValue,
  scalingFor,
  solveByQR,
  solveLeastSquares,
  solveNormalEquations,
  sumSquares,
  threePointPicture,
} from '@/lib/linear-algebra/fitting';

const years = CO2_ANNUAL.map((r) => r[0]);
const ppm = CO2_ANNUAL.map((r) => r[1]);
const randMatrix = (rng: () => number, m: number, n: number): Matrix =>
  Array.from({ length: m }, () => Array.from({ length: n }, () => rng() * 4 - 2));
const randVec = (rng: () => number, n: number): Vec => Array.from({ length: n }, () => rng() * 10 - 5);

describe('the Mauna Loa CO₂ data', () => {
  it('matches the NOAA GML file as fetched (co2_annmean_mlo.txt, created 19 Nov 2026)', () => {
    expect(CO2_ANNUAL[0]).toEqual([1959, 315.98]);
    expect(CO2_ANNUAL[CO2_ANNUAL.length - 1]).toEqual([2025, 427.35]);
    expect(CO2_ANNUAL[1]).toEqual([1960, 316.91]);
    expect(CO2_ANNUAL.find((r) => r[0] === 2000)).toEqual([2000, 369.71]);
  });

  it('has one value for every year from 1959 to 2025, rising overall', () => {
    expect(CO2_ANNUAL).toHaveLength(67);
    CO2_ANNUAL.forEach(([y], i) => expect(y).toBe(1959 + i));
    // Every annual mean in the record is higher than the one before.
    for (let i = 1; i < ppm.length; i++) expect(ppm[i]).toBeGreaterThan(ppm[i - 1]);
  });
});

describe('design matrices and scaling', () => {
  it('builds the columns 1, x, x², …', () => {
    expect(polyDesign([2, 3], 3)).toEqual([
      [1, 2, 4, 8],
      [1, 3, 9, 27],
    ]);
    expect(polyDesign([5], 0)).toEqual([[1]]);
  });

  it('maps the data range onto [−1, 1], and copes with a single x', () => {
    const s = scalingFor(years);
    expect(scaleValue(1959, s)).toBeCloseTo(-1, 12);
    expect(scaleValue(2025, s)).toBeCloseTo(1, 12);
    expect(scalingFor([4, 4, 4])).toEqual({ centre: 4, half: 1 });
    expect(scalingFor([])).toEqual({ centre: 0, half: 1 });
  });

  it('evaluates polynomials by Horner’s rule', () => {
    expect(evalPoly([1, -2, 3], 2)).toBe(1 - 4 + 12);
    expect(evalPoly([], 7)).toBe(0);
  });
});

describe('straight lines', () => {
  it('fits collinear points exactly, by every method', () => {
    const x = [0, 1, 2, 3, 5];
    const y = x.map((t) => 2 * t + 1);
    const fit = fitLine(x, y)!;
    expect(fit.intercept).toBeCloseTo(1, 10);
    expect(fit.slope).toBeCloseTo(2, 10);
    expect(fit.sse).toBeLessThan(1e-20);
    expect(fit.r2).toBeCloseTo(1, 12);
    expect(fit.unique).toBe(true);
    const a = polyDesign(x, 1);
    for (const method of ['pseudoinverse', 'qr', 'normal'] as const) {
      const c = solveLeastSquares(a, y, method)!;
      expect(c[0]).toBeCloseTo(1, 10);
      expect(c[1]).toBeCloseTo(2, 10);
    }
  });

  it('gives the textbook answer for a small example', () => {
    // Points (0, 6), (1, 0), (2, 0): the best line is y = 5 − 3x, with residuals (1, −2, 1) and SSE 6.
    const fit = fitLine([0, 1, 2], [6, 0, 0])!;
    expect(fit.intercept).toBeCloseTo(5, 12);
    expect(fit.slope).toBeCloseTo(-3, 12);
    fit.residuals.forEach((r, i) => expect(r).toBeCloseTo([1, -2, 1][i], 12));
    expect(fit.sse).toBeCloseTo(6, 12);
    expect(fit.r2).toBeCloseTo(0.75, 12);
  });

  it('beats every nearby line', () => {
    const rng = seededRng(41);
    for (let trial = 0; trial < 30; trial++) {
      const x = randVec(rng, 8);
      const y = randVec(rng, 8);
      const fit = fitLine(x, y)!;
      expect(lineErrors(x, y, fit).sse).toBeCloseTo(fit.sse, 9);
      for (let k = 0; k < 10; k++) {
        const other = { intercept: fit.intercept + rng() - 0.5, slope: fit.slope + rng() - 0.5 };
        expect(lineErrors(x, y, other).sse).toBeGreaterThan(fit.sse);
      }
    }
  });

  it('reports a tie when every x is the same, and still passes through the mean', () => {
    const fit = fitLine([3, 3, 3], [1, 2, 6])!;
    expect(fit.unique).toBe(false);
    expect(fit.intercept + fit.slope * 3).toBeCloseTo(3, 10);
    expect(fit.slope).toBeCloseTo(0, 12);
    expect(fit.sse).toBeCloseTo(14, 10);
    expect(fitLine([], [])).toBeNull();
  });

  it('stays accurate when every x is large', () => {
    const fit = fitLine([1e6, 1e6 + 1, 1e6 + 2], [1, 2, 4])!;
    expect(fit.unique).toBe(true);
    expect(fit.slope).toBeCloseTo(1.5, 8);
    expect(fit.intercept + fit.slope * (1e6 + 1)).toBeCloseTo(7 / 3, 6);
    expect(fit.sse).toBeCloseTo(1 / 6, 8);
  });

  it('gives no line through two points with the same x', () => {
    expect(lineThrough({ x: 1, y: 0 }, { x: 1, y: 5 })).toBeNull();
    expect(lineThrough({ x: 0, y: 1 }, { x: 2, y: 5 })).toEqual({ intercept: 1, slope: 2 });
  });

  it('has no R² when y has no spread', () => {
    expect(rSquared([2, 2, 2], [2, 2, 2])).toBeNull();
    expect(rSquared([1], [1])).toBeNull();
    expect(sumSquares([1, 2], [0, 0])).toBe(5);
  });
});

describe('the residual is perpendicular to the column space', () => {
  it('holds for random polynomial fits', () => {
    const rng = seededRng(7);
    for (let trial = 0; trial < 40; trial++) {
      const m = 6 + Math.floor(rng() * 10);
      const d = Math.floor(rng() * 4);
      const x = randVec(rng, m).map((t) => t / 5);
      const y = randVec(rng, m);
      const a = polyDesign(x, d);
      const c = solveByQR(a, y)!;
      const r = y.map((t, i) => t - evalPoly(c, x[i]));
      expect(residualAngleCheck(a, r)).toBeLessThan(1e-10);
    }
  });

  it('shows up in the three-point picture as Aᵀe = 0 and b = b̂ + e', () => {
    const rng = seededRng(3);
    for (let trial = 0; trial < 50; trial++) {
      const xs = randVec(rng, 3);
      const ys = randVec(rng, 3);
      const p = threePointPicture(xs, ys);
      expect(p.rank).toBe(2);
      expect(Math.abs(p.ate[0]) + Math.abs(p.ate[1])).toBeLessThan(1e-9);
      p.b.forEach((t, i) => expect(p.bHat[i] + p.e[i]).toBeCloseTo(t, 12));
      // The fitted values lie on the fitted line, and the residuals are the components of e.
      xs.forEach((t, i) => expect(p.coeffs[0] + p.coeffs[1] * t).toBeCloseTo(p.bHat[i], 9));
    }
    const flat = threePointPicture([1, 1, 1], [0, 1, 5]);
    expect(flat.rank).toBe(1);
    flat.bHat.forEach((t) => expect(t).toBeCloseTo(2, 10));
  });
});

describe('three ways to solve', () => {
  it('QR, the normal equations and the pseudoinverse agree on well-conditioned problems', () => {
    const rng = seededRng(11);
    for (let trial = 0; trial < 40; trial++) {
      const n = 1 + Math.floor(rng() * 4);
      const m = n + 1 + Math.floor(rng() * 8);
      const a = randMatrix(rng, m, n);
      const b = randVec(rng, m);
      const viaQR = solveByQR(a, b)!;
      const viaNormal = solveNormalEquations(a, b)!;
      const viaPinv = leastSquares(a, b).x;
      expect(conditionNumber(a)).toBeLessThan(1e4);
      viaQR.forEach((t, i) => {
        expect(t).toBeCloseTo(viaNormal[i], 7);
        expect(t).toBeCloseTo(viaPinv[i], 7);
      });
    }
  });

  it('solves a square system exactly, and refuses dependent columns', () => {
    const a = [
      [2, 1],
      [1, 3],
    ];
    const x = solveByQR(a, [3, 5])!;
    expect(x[0]).toBeCloseTo(0.8, 12);
    expect(x[1]).toBeCloseTo(1.4, 12);
    const dependent = [
      [1, 2],
      [2, 4],
      [3, 6],
    ];
    expect(solveByQR(dependent, [1, 2, 3])).toBeNull();
    expect(solveNormalEquations(dependent, [1, 2, 3])).toBeNull();
    expect(solveByQR([[1, 2, 3]], [1])).toBeNull();
    expect(solveNormalEquations([], [])).toBeNull();
    // The pseudoinverse still answers, with the shortest coefficient vector.
    const c = solveLeastSquares(dependent, [1, 2, 3], 'pseudoinverse')!;
    expect(c[0]).toBeCloseTo(0.2, 10);
    expect(c[1]).toBeCloseTo(0.4, 10);
  });

  it('agrees on the CO₂ data once the years are scaled, and comes apart on raw years', () => {
    const s = scalingFor(years);
    for (let d = 0; d <= MAX_DEGREE; d++) {
      const scaled = compareMethods(years, ppm, d, s);
      expect(scaled.qr).not.toBeNull();
      expect(scaled.normal).not.toBeNull();
      expect(Math.abs(scaled.qr! - scaled.pseudoinverse!) / scaled.qr!).toBeLessThan(1e-9);
      expect(Math.abs(scaled.qr! - scaled.normal!) / scaled.qr!).toBeLessThan(1e-9);
    }
    // On raw years AᵀA is singular to working precision from degree 2, and the others lose accuracy.
    expect(compareMethods(years, ppm, 1, RAW).normal).not.toBeNull();
    expect(compareMethods(years, ppm, 2, RAW).normal).toBeNull();
    const best5 = compareMethods(years, ppm, 5, s).qr!;
    const raw5 = compareMethods(years, ppm, 5, RAW);
    expect(raw5.pseudoinverse!).toBeGreaterThan(1.5 * best5);
    expect(compareMethods(years, ppm, 10, RAW).qr).toBeNull();
  });
});

describe('condition numbers', () => {
  it('cond(AᵀA) = cond(A)², to rounding', () => {
    const rng = seededRng(5);
    for (let trial = 0; trial < 30; trial++) {
      const n = 2 + Math.floor(rng() * 3);
      const a = randMatrix(rng, n + 3, n);
      const c = conditionNumber(a);
      expect(conditionNumber(normalMatrix(a)) / (c * c)).toBeCloseTo(1, 6);
    }
    const table = conditioningTable(years);
    for (const row of table.slice(0, 8)) expect(row.scaledNormal / row.scaledA ** 2).toBeCloseTo(1, 6);
  });

  it('is enormous for degree 10 on raw years and modest on scaled years', () => {
    const table = conditioningTable(years);
    expect(table).toHaveLength(MAX_DEGREE + 1);
    expect(table[0].rawA).toBeCloseTo(1, 12);
    const top = table[MAX_DEGREE];
    expect(top.rawA).toBeGreaterThan(CONDITION_CEILING);
    expect(top.rawNormal).toBeGreaterThan(CONDITION_CEILING);
    // Measured: about 2.9 × 10³ for A and 8.4 × 10⁶ for AᵀA once the years are scaled onto [−1, 1].
    expect(top.scaledA).toBeLessThan(1e4);
    expect(top.scaledNormal).toBeLessThan(1e7);
    // Already at degree 1, raw years make AᵀA worse than 10¹⁰.
    expect(table[1].rawNormal).toBeGreaterThan(1e10);
    expect(table[1].scaledNormal).toBeLessThan(10);
  });
});

describe('polynomial fits of the CO₂ series', () => {
  it('a quadratic accounts for more than 99.9% of the variation', () => {
    const fit = polyFitSplit(years, ppm, 2, 2025)!;
    // Measured R² ≈ 0.99948, RMS error ≈ 0.74 ppm.
    expect(fit.r2!).toBeGreaterThan(0.999);
    expect(fit.trainRmse).toBeLessThan(0.8);
    expect(fit.testRmse).toBeNull();
    expect(fit.testCount).toBe(0);
    const line = polyFitSplit(years, ppm, 1, 2025)!;
    expect(line.r2!).toBeGreaterThan(0.98);
    expect(line.r2!).toBeLessThan(fit.r2!);
    // The slope of the straight line, in ppm per year: about 1.65.
    expect(line.coeffs[1] / line.scaling.half).toBeGreaterThan(1.5);
    expect(line.coeffs[1] / line.scaling.half).toBeLessThan(1.8);
  });

  it('training error falls with degree while extrapolation goes wild', () => {
    let previous = Infinity;
    for (let d = 0; d <= MAX_DEGREE; d++) {
      const fit = polyFitSplit(years, ppm, d, 2000)!;
      expect(fit.trainRmse).toBeLessThanOrEqual(previous + 1e-9);
      previous = fit.trainRmse;
    }
    const quad = polyFitSplit(years, ppm, 2, 2000)!;
    const wild = polyFitSplit(years, ppm, 10, 2000)!;
    expect(quad.testRmse!).toBeLessThan(3);
    expect(wild.testRmse!).toBeGreaterThan(1000);
    expect(quad.trainCount + quad.testCount).toBe(67);
  });

  it('needs at least degree + 1 training points', () => {
    expect(polyFitSplit(years, ppm, 10, 1968)).toBeNull();
    expect(polyFitSplit(years, ppm, 9, 1968)).not.toBeNull();
    expect(polyFitSplit([], [], 0, 2000)).toBeNull();
  });

  it('matches the normal equations solved on scaled years', () => {
    const fit = polyFitSplit(years, ppm, 3, 2025)!;
    const a = polyDesign(years.map((t) => scaleValue(t, fit.scaling)), 3);
    const c = solveNormalEquations(a, ppm)!;
    fit.coeffs.forEach((t, i) => expect(t).toBeCloseTo(c[i], 6));
    const r = ppm.map((t, i) => t - fit.predict(years[i]));
    expect(norm(matVec(transpose(a), r) as Vec) / norm(r)).toBeLessThan(1e-9);
  });
});
