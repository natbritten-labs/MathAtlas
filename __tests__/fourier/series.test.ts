import { describe, expect, it } from 'vitest';
import {
  WAVES,
  coefficient,
  coefficients,
  decayExponent,
  drawingToSamples,
  exactCoefficients,
  geometricRatio,
  harmonicSize,
  paintHeights,
  partialSum,
  POISSON_RATIO,
  rmsError,
  runningCoefficient,
  sampleFunction,
  wrap,
  type WaveId,
} from '@/lib/fourier/series';

const M = 4096;

describe('Fourier coefficients by integration', () => {
  it('are exact for a trigonometric polynomial', () => {
    const f = (x: number) => 0.5 + 2 * Math.cos(3 * x) - Math.sin(x) + 0.25 * Math.sin(7 * x);
    const c = coefficients(sampleFunction(f, 64), 10);
    expect(c.a[0]).toBeCloseTo(1, 12);
    expect(c.a[3]).toBeCloseTo(2, 12);
    expect(c.b[1]).toBeCloseTo(-1, 12);
    expect(c.b[7]).toBeCloseTo(0.25, 12);
    expect(c.a[2]).toBeCloseTo(0, 12);
    for (const x of [-3, 0.2, 2.9]) expect(partialSum(c, x, 10)).toBeCloseTo(f(x), 12);
  });

  it('match the closed forms of every known wave', () => {
    for (const id of Object.keys(WAVES) as WaveId[]) {
      const w = WAVES[id];
      const c = coefficients(sampleFunction(w.f, M), 25);
      const e = exactCoefficients(w, 25);
      for (let n = 0; n <= 25; n++) {
        // Rectangle-rule error is aliasing from harmonics near M: tiny for these waves.
        expect(c.a[n]).toBeCloseTo(e.a[n], 3);
        expect(c.b[n]).toBeCloseTo(e.b[n], 3);
      }
    }
  });

  it('the running integral ends at the coefficient', () => {
    const s = sampleFunction(WAVES.square.f, 512);
    const run = runningCoefficient(s, 3, 'sin');
    expect(run[run.length - 1]).toBeCloseTo(coefficient(s, 3, 'sin'), 12);
    expect(coefficient(s, 3, 'sin')).toBeCloseTo(4 / (3 * Math.PI), 2);
  });

  it('caps N below M/2 and copes with empty or non-finite samples', () => {
    expect(coefficients(new Float64Array(16), 100).a.length).toBe(8);
    expect(coefficients(new Float64Array(0), 5).a.length).toBe(1);
    expect(coefficient([NaN, 1, Infinity, 1], 0, 'cos')).toBe(1);
  });

  it('partial sums converge in mean square, and the RMS error falls as terms are added', () => {
    const s = sampleFunction(WAVES.square.f, M);
    const c = coefficients(s, 200);
    const e10 = rmsError(s, c, 10);
    const e100 = rmsError(s, c, 100);
    expect(e100).toBeLessThan(e10);
    // Parseval: the mean-square error is half the sum of the dropped bₙ², ≈ (8/π²)/N.
    let tail = 0;
    for (let n = 101; n < 20000; n += 2) tail += (4 / (n * Math.PI)) ** 2;
    expect(e100).toBeCloseTo(Math.sqrt(tail / 2), 2);
    // At the jump the sum converges to the midpoint.
    expect(partialSum(c, 0, 200)).toBeCloseTo(0, 12);
    expect(partialSum(c, Math.PI / 2, 199)).toBeCloseTo(1, 2);
  });
});

describe('smoothness sets the decay rate', () => {
  it('jumps decay like 1/n, corners like 1/n², curvature jumps like 1/n³, smooth geometrically', () => {
    const sizesOf = (id: WaveId) => {
      const c = exactCoefficients(WAVES[id], 200);
      return Array.from({ length: 201 }, (_, n) => harmonicSize(c, n));
    };
    expect(decayExponent(sizesOf('square'), 5, 200)).toBeCloseTo(1, 2);
    expect(decayExponent(sizesOf('sawtooth'), 5, 200)).toBeCloseTo(1, 2);
    expect(decayExponent(sizesOf('triangle'), 5, 200)).toBeCloseTo(2, 2);
    expect(decayExponent(sizesOf('cubic'), 5, 200)).toBeCloseTo(3, 2);
    expect(geometricRatio(sizesOf('poisson'), 1, 40)).toBeCloseTo(POISSON_RATIO, 10);
  });

  it('the same exponents come out of coefficients measured from samples', () => {
    for (const id of ['square', 'triangle', 'cubic'] as WaveId[]) {
      const c = coefficients(sampleFunction(WAVES[id].f, M), 60);
      const sizes = Array.from({ length: 61 }, (_, n) => harmonicSize(c, n));
      expect(Math.abs(decayExponent(sizes, 3, 60) - WAVES[id].decay)).toBeLessThan(0.05);
    }
  });

  it('returns NaN with too few points', () => {
    expect(decayExponent([0, 1], 1, 1)).toBeNaN();
    expect(decayExponent([0, 0, 0, 0], 1, 3)).toBeNaN();
  });
});

describe('drawn waves', () => {
  it('wrap reduces to [−π, π)', () => {
    expect(wrap(Math.PI)).toBeCloseTo(-Math.PI, 12);
    expect(wrap(7)).toBeCloseTo(7 - 2 * Math.PI, 12);
  });

  it('paintHeights fills every cell between pointer positions and clamps', () => {
    const h = paintHeights(new Float64Array(10), [-Math.PI, 0], [Math.PI - 0.01, 5], -2, 2);
    expect(h[0]).toBe(0);
    expect(h[9]).toBe(2);
    expect(Array.from(h).every((v, i) => i === 0 || v > 0)).toBe(true);
    // Leftwards strokes too, and non-finite positions are ignored.
    const g = paintHeights(new Float64Array(10), [2, 1], [-2, 1], -2, 2);
    expect(Array.from(g).filter((v) => v === 1).length).toBeGreaterThan(5);
    expect(Array.from(paintHeights(new Float64Array(4), null, [NaN, 1], -2, 2))).toEqual([0, 0, 0, 0]);
  });

  it('drawingToSamples interpolates periodically and handles an empty drawing', () => {
    const s = drawingToSamples([0, 1], 4);
    expect(Array.from(s)).toEqual([0, 0.5, 1, 0.5]);
    expect(Array.from(drawingToSamples([], 3))).toEqual([0, 0, 0]);
  });
});
