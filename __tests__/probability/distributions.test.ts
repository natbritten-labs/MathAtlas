import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  FAMILIES,
  binomialPoissonDistance,
  getFamily,
  leCamBound,
  normalApproximationError,
  validParams,
  type Params,
} from '@/lib/probability/distributions';
import { mulberry32 } from '@/lib/probability/random';

const CASES: Params[] = [
  DEFAULT_PARAMS,
  { ...DEFAULT_PARAMS, n: 7, p: 0.8, lambda: 0.7, a: -2, b: 3, mu: 1.5, sigma: 0.4 },
  { ...DEFAULT_PARAMS, n: 150, p: 0.05, lambda: 25, a: 4, b: 5, mu: -3, sigma: 3 },
];

/** Mean, variance and total mass by summation (discrete) or the midpoint rule (continuous). */
function numericalMoments(id: string, q: Params) {
  const fam = getFamily(id as never);
  if (fam.discrete) {
    let mass = 0;
    let m1 = 0;
    let m2 = 0;
    const hi = fam.id === 'geometric' ? 5000 : fam.id === 'poisson' ? 400 : fam.range(q)[1];
    for (let k = 0; k <= hi; k++) {
      const p = fam.f(k, q);
      mass += p;
      m1 += k * p;
      m2 += k * k * p;
    }
    return { mass, mean: m1, variance: m2 - m1 * m1 };
  }
  const [lo0, hi0] = fam.range(q);
  const lo = fam.id === 'exponential' ? 0 : lo0 - 4 * (hi0 - lo0);
  const hi = hi0 + 6 * (hi0 - lo0);
  const steps = 200_000;
  const h = (hi - lo) / steps;
  let mass = 0;
  let m1 = 0;
  let m2 = 0;
  for (let i = 0; i < steps; i++) {
    const x = lo + (i + 0.5) * h;
    const p = fam.f(x, q) * h;
    mass += p;
    m1 += x * p;
    m2 += x * x * p;
  }
  return { mass, mean: m1, variance: m2 - m1 * m1 };
}

describe('distribution families', () => {
  it('have total mass 1 and the closed-form mean and variance', () => {
    for (const fam of FAMILIES)
      for (const raw of CASES) {
        const q = validParams(fam, raw);
        const m = numericalMoments(fam.id, q);
        expect(m.mass, fam.id).toBeCloseTo(1, 3);
        expect(m.mean, fam.id).toBeCloseTo(fam.mean(q), 2);
        expect(m.variance / fam.variance(q), fam.id).toBeCloseTo(1, 2);
      }
  });

  it('have a cdf that is the running sum of the pmf', () => {
    for (const fam of FAMILIES.filter((f) => f.discrete)) {
      const q = validParams(fam, CASES[1]);
      let cum = 0;
      for (let k = 0; k <= 30; k++) {
        cum += fam.f(k, q);
        expect(fam.cdf(k, q), `${fam.id} ${k}`).toBeCloseTo(cum, 9);
      }
    }
  });

  it('sample with the right mean and variance', () => {
    const rng = mulberry32(7);
    for (const fam of FAMILIES) {
      const q = validParams(fam, CASES[1]);
      const xs = Array.from({ length: 40_000 }, () => fam.sample(rng, q));
      const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
      const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
      const sd = Math.sqrt(fam.variance(q));
      expect(Math.abs(mean - fam.mean(q)), fam.id).toBeLessThan((5 * sd) / Math.sqrt(xs.length) + 1e-9);
      expect(v / fam.variance(q), fam.id).toBeGreaterThan(0.95);
      expect(v / fam.variance(q), fam.id).toBeLessThan(1.05);
    }
  });

  it('repair out-of-range parameters', () => {
    const uni = getFamily('uniform');
    expect(validParams(uni, { ...DEFAULT_PARAMS, a: 3, b: 1 }).b).toBeGreaterThan(3);
    expect(validParams(uni, { ...DEFAULT_PARAMS, a: 5, b: 5 })).toMatchObject({ a: 4.5, b: 5 });
    const bin = getFamily('binomial');
    expect(validParams(bin, { ...DEFAULT_PARAMS, n: 1e9, p: -3 })).toMatchObject({ n: 200, p: 0.01 });
    expect(validParams(bin, { ...DEFAULT_PARAMS, n: NaN }).n).toBe(DEFAULT_PARAMS.n);
  });
});

describe('approximations', () => {
  it('binomial → Poisson: distance shrinks like 1/n and stays under Le Cam’s bound', () => {
    const d10 = binomialPoissonDistance(10, 2);
    const d1000 = binomialPoissonDistance(1000, 2);
    expect(d1000).toBeLessThan(d10 / 50);
    for (const n of [5, 20, 100, 1000]) expect(binomialPoissonDistance(n, 2)).toBeLessThanOrEqual(leCamBound(n, 2));
  });

  it('binomial → normal: the continuity correction helps, and the error falls like 1/√n', () => {
    expect(normalApproximationError(30, 0.5, true)).toBeLessThan(normalApproximationError(30, 0.5, false) / 5);
    const e100 = normalApproximationError(100, 0.2, false);
    const e400 = normalApproximationError(400, 0.2, false);
    expect(e100 / e400).toBeGreaterThan(1.7);
    expect(e100 / e400).toBeLessThan(2.3);
  });
});
