import { describe, expect, it } from 'vitest';
import { integrate, makeRng, symmetricEigen } from '@/lib/qft/numerics';
import {
  freePropagator,
  freeSliceCorrelator,
  latticeEnergy,
  makeLattice,
  sampleFreeField,
  sliceCorrelator,
} from '@/lib/qft/scalar-lattice';
import {
  addPower,
  besselK0,
  casimirEnergyDifference,
  casimirEnergyExact,
  casimirForce,
  casimirForceExact,
  casimirPressure,
  continuumPropagator2D,
  discAverage,
  discOffsets,
  effectiveMassEstimate,
  expectedPower,
  fieldPower,
  kernelPower,
  makePowerBins,
  pinnedChainEnergy,
  pinnedChainForce,
  plateEnergy,
  regulatorMoment,
  regulatorWeight,
  sampledCorrelation,
  sampledCovariance,
  segmentFrequencies,
  segmentZeroPointEnergy,
  segmentZeroPointEnergyClosed,
  siteVariance,
  smearedCovariance,
  vacuumEnergyDensity,
  ATMOSPHERE_PA,
  type Regulator,
} from '@/lib/qft/vacuum';

describe('the modified Bessel function K₀', () => {
  it('matches tabulated values', () => {
    expect(besselK0(1)).toBeCloseTo(0.4210244382, 9);
    expect(besselK0(2)).toBeCloseTo(0.1138938727, 9);
    expect(besselK0(0.1)).toBeCloseTo(2.4270690247, 9);
    expect(besselK0(5)).toBeCloseTo(0.0036910983, 9);
  });

  it('is continuous where the series hands over to the integral', () => {
    expect(besselK0(2 + 1e-9)).toBeCloseTo(besselK0(2), 8);
  });

  it('is −ln(x/2) − γ for small arguments', () => {
    for (const x of [1e-2, 1e-3, 1e-5]) {
      expect(besselK0(x)).toBeCloseTo(-Math.log(x / 2) - 0.5772156649, 3);
    }
  });

  it('falls as √(π/2x) e^(−x) for large arguments', () => {
    const x = 30;
    expect(besselK0(x) / (Math.sqrt(Math.PI / (2 * x)) * Math.exp(-x))).toBeCloseTo(1, 2);
  });

  it('gives a continuum propagator the lattice one approaches at a small mass', () => {
    // A 128² lattice with correlation length 10: at a separation of 5 sites the
    // lattice and continuum two-point functions agree to about a percent.
    const m = 0.1;
    const lattice = freePropagator([128, 128], m * m, [5, 0]);
    expect(lattice / continuumPropagator2D(m, 5)).toBeCloseTo(1, 1);
  });
});

describe('smeared fields', () => {
  it('counts the sites of a disc', () => {
    expect(discOffsets(0)).toEqual([[0, 0]]);
    expect(discOffsets(1)).toHaveLength(5);
    expect(discOffsets(2)).toHaveLength(13);
  });

  it('gives the single-site variance at R = 0, equal to the propagator at zero separation', () => {
    const n = 16;
    const m2 = 0.3;
    const exact = smearedCovariance(n, kernelPower(n, 0), expectedPower(n, m2));
    expect(exact).toBeCloseTo(freePropagator([n, n], m2, [0, 0]), 12);
    expect(siteVariance(n, m2)).toBeCloseTo(exact, 12);
  });

  it('agrees with a direct double sum of the propagator over the disc', () => {
    const n = 16;
    const m2 = 0.2;
    const sites = discOffsets(2);
    let direct = 0;
    for (const [ax, ay] of sites) {
      for (const [bx, by] of sites) direct += freePropagator([n, n], m2, [ax - bx, ay - by]);
    }
    direct /= sites.length ** 2;
    expect(smearedCovariance(n, kernelPower(n, 2), expectedPower(n, m2))).toBeCloseTo(direct, 12);
    // And the covariance of two such discs 7 sites apart.
    let apart = 0;
    for (const [ax, ay] of sites) {
      for (const [bx, by] of sites) apart += freePropagator([n, n], m2, [ax - bx + 7, ay - by]);
    }
    apart /= sites.length ** 2;
    expect(smearedCovariance(n, kernelPower(n, 2), expectedPower(n, m2), 7)).toBeCloseTo(apart, 12);
  });

  it('has a variance that falls as the region grows', () => {
    const n = 64;
    const power = expectedPower(n, 0.04);
    let last = Infinity;
    for (const R of [0, 1, 2, 3, 4, 6, 8, 12, 16]) {
      const v = smearedCovariance(n, kernelPower(n, R), power);
      expect(v).toBeLessThan(last);
      last = v;
    }
  });

  it('samples the exact variance and covariance within errors', () => {
    const n = 32;
    const m2 = 0.09;
    const rng = makeRng(2024);
    const acc = makePowerBins(n * n);
    for (let i = 0; i < 400; i++) addPower(acc, fieldPower(n, sampleFreeField([n, n], m2, rng)));
    expect(acc.count).toBe(400);
    const power = expectedPower(n, m2);
    for (const R of [0, 1, 3, 6]) {
      const kernel = kernelPower(n, R);
      for (const d of [0, 2 * R + 1, 2 * R + 5]) {
        const exact = smearedCovariance(n, kernel, power, d);
        const est = sampledCovariance(n, kernel, acc, d);
        expect(est.error).toBeGreaterThan(0);
        expect(Math.abs(est.value - exact)).toBeLessThan(4.5 * est.error);
      }
      const d = 2 * R + 2;
      const rho = sampledCorrelation(n, kernel, acc, d);
      const exactRho = smearedCovariance(n, kernel, power, d) / smearedCovariance(n, kernel, power);
      expect(exactRho).toBeGreaterThan(0.05);
      expect(Math.abs(rho.value - exactRho)).toBeLessThan(4.5 * rho.error);
    }
  });

  it('averages a disc of one configuration directly', () => {
    const n = 8;
    const phi = Float64Array.from({ length: n * n }, (_, i) => i);
    expect(discAverage(n, phi, 3, 3, discOffsets(0))).toBe(27);
    // The four neighbours of an interior site average to the site itself for a linear field.
    expect(discAverage(n, phi, 3, 3, discOffsets(1))).toBeCloseTo(27, 12);
    // Wraps around the periodic edge.
    expect(discAverage(n, phi, 0, 0, discOffsets(1))).toBeCloseTo((0 + 1 + 7 + 8 + 56) / 5, 12);
  });

  it('has a single-site variance that grows by ln 2/(2π) each time the spacing halves', () => {
    // Fixed physical mass and box: m·n held constant while n doubles. (On coarser
    // lattices, where the correlation length is only a few sites, the step is up to 10% larger.)
    const step = Math.log(2) / (2 * Math.PI);
    for (const mn of [3.2, 6.4, 12.8]) {
      for (const n of [64, 128]) {
        const growth = siteVariance(2 * n, (mn / (2 * n)) ** 2) - siteVariance(n, (mn / n) ** 2);
        expect(Math.abs(growth / step - 1)).toBeLessThan(0.03);
      }
    }
  });
});

describe('the mass from the decay of vacuum correlations', () => {
  it('extracts the lattice energy from sampled time-slice correlators', () => {
    const n = 32;
    const m = 0.4;
    const lat = makeLattice([n, n]);
    const rng = makeRng(77);
    const series: number[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < 600; i++) {
      const c = sliceCorrelator(lat, sampleFreeField([n, n], m * m, rng));
      for (let t = 0; t < n; t++) series[t].push(c[t]);
    }
    const E = latticeEnergy(m * m, 0);
    for (const t of [0, 1, 2, 3]) {
      const est = effectiveMassEstimate(series[t], series[t + 1], t, n);
      expect(est.error).toBeGreaterThan(0);
      expect(est.error).toBeLessThan(0.1);
      expect(Math.abs(est.value - E)).toBeLessThan(4.5 * est.error);
    }
    // The exact correlator gives exactly E at every t.
    const exact = Array.from({ length: n }, (_, t) => freeSliceCorrelator(n, m * m, t));
    const flat = effectiveMassEstimate([exact[5], exact[5]], [exact[6], exact[6]], 5, n, 2);
    expect(flat.value).toBeCloseTo(E, 8);
  });
});

describe('the Casimir energy on a line', () => {
  const SMOOTH: Regulator[] = ['exponential', 'gaussian', 'quartic'];

  it('has regulator moments ∫ u g(u) du', () => {
    for (const reg of [...SMOOTH, 'sharp'] as Regulator[]) {
      const numeric = integrate((u) => u * regulatorWeight(reg, u), 0, reg === 'sharp' ? 1 : 45, 20000);
      expect(numeric).toBeCloseTo(regulatorMoment(reg), 6);
    }
  });

  it('uses a closed form for the exponential regulator that matches the direct sum', () => {
    const L = 1.7;
    const cutoff = 23;
    let s = 0;
    for (let n = 1; n < 20000; n++) {
      const w = (Math.PI * n) / L;
      s += 0.5 * w * Math.exp(-w / cutoff);
    }
    expect(plateEnergy(L, cutoff, 'exponential') / s).toBeCloseTo(1, 12);
  });

  it('diverges like Λ² L ∫u g du/(2π)', () => {
    for (const reg of SMOOTH) {
      const L = 2;
      const cutoff = 400;
      expect(plateEnergy(L, cutoff, reg) / (L * vacuumEnergyDensity(cutoff, reg))).toBeCloseTo(1, 5);
      expect(plateEnergy(L, 2 * cutoff, reg) / plateEnergy(L, cutoff, reg)).toBeCloseTo(4, 4);
    }
    expect(vacuumEnergyDensity(10, 'exponential')).toBeCloseTo(100 / (2 * Math.PI), 12);
  });

  it('leaves −π/(24L) for every smooth regulator, a tiny difference of two huge numbers', () => {
    for (const reg of SMOOTH) {
      for (const L of [0.5, 1, 3]) {
        const cutoff = 60 / L;
        const exact = -Math.PI / (24 * L);
        const diff = casimirEnergyDifference(L, cutoff, reg);
        expect(Math.abs(diff / exact - 1)).toBeLessThan(1e-3);
        expect(plateEnergy(L, cutoff, reg)).toBeGreaterThan(100 * Math.abs(exact));
        expect(L * vacuumEnergyDensity(cutoff, reg)).toBeGreaterThan(100 * Math.abs(exact));
      }
    }
  });

  it('gives the same answer in a finite box with the plate moved off centre', () => {
    for (const reg of SMOOTH) {
      const L = 1;
      const B = 16;
      const diff = casimirEnergyDifference(L, 60, reg, B);
      expect(Math.abs(diff / casimirEnergyExact(L, B) - 1)).toBeLessThan(1e-3);
      expect(casimirEnergyDifference(B / 2, 60, reg, B)).toBe(0);
    }
    expect(casimirEnergyExact(1, 1e9)).toBeCloseTo(casimirEnergyExact(1), 8);
  });

  it('gives the force −π/(24L²)', () => {
    for (const reg of SMOOTH) {
      expect(Math.abs(casimirForce(1.5, 50, reg) / casimirForceExact(1.5) - 1)).toBeLessThan(2e-3);
      expect(Math.abs(casimirForce(1.5, 50, reg, 12) / casimirForceExact(1.5, 12) - 1)).toBeLessThan(2e-3);
    }
    expect(casimirForceExact(2)).toBeCloseTo(-Math.PI / 96, 12);
  });

  it('does not settle with a sharp cut: the difference swings by about Λ/2 as modes cross it', () => {
    const L = 1;
    for (const base of [50, 200, 800]) {
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i < 400; i++) {
        const cutoff = base + (i / 400) * 2 * Math.PI;
        const d = casimirEnergyDifference(L, cutoff, 'sharp');
        lo = Math.min(lo, d);
        hi = Math.max(hi, d);
      }
      expect((hi - lo) / (base / 2)).toBeGreaterThan(0.9);
      expect((hi - lo) / (base / 2)).toBeLessThan(1.1);
    }
  });
});

describe('a chain with a pinned site', () => {
  it('has the eigenfrequencies of two fixed-end segments', () => {
    // Sites 1 … N − 1 move, sites 0 and N are walls, site j is pinned (removed).
    const N = 24;
    const j = 9;
    const free = Array.from({ length: N - 1 }, (_, i) => i + 1).filter((s) => s !== j);
    const K = free.map((a) => free.map((b) => (a === b ? 2 : Math.abs(a - b) === 1 ? -1 : 0)));
    const omegas = symmetricEigen(K, false).values.map(Math.sqrt);
    const expected = [...segmentFrequencies(j), ...segmentFrequencies(N - j)].sort((a, b) => a - b);
    expect(omegas).toHaveLength(expected.length);
    omegas.forEach((w, i) => expect(w).toBeCloseTo(expected[i], 9));
    const zeroPoint = omegas.reduce((s, w) => s + w / 2, 0);
    expect(pinnedChainEnergy(N, j)).toBeCloseTo(zeroPoint, 9);
  });

  it('has the closed-form zero-point energy ½ cot(π/4M) − ½', () => {
    for (const M of [2, 3, 10, 57, 400]) {
      expect(segmentZeroPointEnergy(M)).toBeCloseTo(segmentZeroPointEnergyClosed(M), 9);
    }
    // 2M/π − ½ − π/(24M): bulk, ends, Casimir.
    const M = 200;
    const remainder = segmentZeroPointEnergyClosed(M) - (2 * M) / Math.PI + 0.5;
    expect(remainder / (-Math.PI / (24 * M))).toBeCloseTo(1, 4);
  });

  it('pulls the pinned site towards the nearer wall with force −π/(24L²)', () => {
    const N = 4000;
    for (const L of [20, 30, 50, 100, 200]) {
      const force = pinnedChainForce(N, L);
      expect(force).toBeLessThan(0);
      expect(Math.abs(force / casimirForceExact(L, N) - 1)).toBeLessThan(0.02);
      expect(Math.abs(force / (-Math.PI / (24 * L * L)) - 1)).toBeLessThan(0.02);
    }
    expect(pinnedChainForce(400, 200)).toBeCloseTo(0, 12);
  });
});

describe('the Casimir pressure between perfect mirrors', () => {
  it('is 1.30 mPa at one micrometre and 13 Pa at 100 nm', () => {
    expect(Math.abs(casimirPressure(1e-6) / 1.3e-3 - 1)).toBeLessThan(0.01);
    expect(Math.abs(casimirPressure(1e-7) / 13 - 1)).toBeLessThan(0.01);
  });

  it('falls as the fourth power of the separation and passes one atmosphere near 10 nm', () => {
    expect(casimirPressure(1e-6) / casimirPressure(2e-6)).toBeCloseTo(16, 10);
    expect(casimirPressure(1e-8)).toBeGreaterThan(ATMOSPHERE_PA);
    expect(casimirPressure(1.2e-8)).toBeLessThan(ATMOSPHERE_PA);
  });
});
