import { describe, expect, it, vi } from 'vitest';
import { makeRng, meanAndError, type Rng } from '@/lib/qft/numerics';
import {
  FLOW_BOX,
  INVERSE_ALPHA_0,
  ISING_KC,
  ISING_TC,
  LEPTON_MASSES,
  MSSM_BETA,
  M_Z,
  SM_BETA,
  alphaStrong,
  blockLevels,
  chainCorrelationLength,
  clustersPerSweep,
  criticalR,
  crossingScale,
  decimateChain,
  inverseAlphaLeptonic,
  inverseCouplingsAtMZ,
  inverseGaugeCoupling,
  iterateMap,
  log10QcdLambda,
  magnetisation,
  majorityBlock,
  makeSpins,
  migdalKadanoff,
  migdalKadanoffFixedPoint,
  neighbourCorrelation,
  nuFirstOrder,
  onsagerEnergy,
  onsagerMagnetisation,
  phi4Flow,
  phi4Linearised,
  phi4Trajectory,
  qcdBeta0,
  sampleChain,
  wilsonFisherPoint,
  wolffClusters,
  wolffWarmUp,
} from '@/lib/qft/rg';

vi.setConfig({ testTimeout: 30_000 });

/** Settle a lattice for `sweeps` sweeps and return the number of clusters that make about one more. */
function warmUp(spins: Int8Array, n: number, T: number, sweeps: number, rng: Rng, stack: Int32Array): number {
  const total = { clusters: 0, flipped: 0 };
  for (let i = 0; i < sweeps; i++) {
    const { clusters, flipped } = wolffWarmUp(spins, n, T, rng, stack);
    if (i < sweeps / 2) continue;
    total.clusters += clusters;
    total.flipped += flipped;
  }
  return clustersPerSweep(n, total);
}

/** Thermalise, then measure |m| and the nearest-neighbour correlation about once per sweep. */
function simulate(n: number, T: number, seed: number, thermal: number, measurements: number) {
  const rng = makeRng(seed);
  const spins = makeSpins(n);
  const stack = new Int32Array(n * n);
  const clusters = warmUp(spins, n, T, thermal, rng, stack);
  const m: number[] = [];
  const c: number[] = [];
  for (let i = 0; i < measurements; i++) {
    wolffClusters(spins, n, T, clusters, rng, stack);
    m.push(Math.abs(magnetisation(spins)));
    c.push(neighbourCorrelation(spins, n));
  }
  return { m: meanAndError(m, 20), c: meanAndError(c, 20) };
}

describe('the Ising model against Onsager', () => {
  it('has the exact critical temperature and magnetisation formulae', () => {
    expect(ISING_TC).toBeCloseTo(2.269185, 6);
    expect(ISING_KC).toBeCloseTo(1 / ISING_TC, 12);
    // sinh(2 K_c) = 1 is the self-dual point.
    expect(Math.sinh(2 * ISING_KC)).toBeCloseTo(1, 12);
    expect(onsagerMagnetisation(2.0)).toBeCloseTo(0.9113, 4);
    expect(onsagerMagnetisation(ISING_TC)).toBe(0);
    expect(onsagerMagnetisation(3)).toBe(0);
  });

  it('has the exact energy: −√2 at the critical point, −2 at zero temperature, −2 tanh(1/T) leading at high temperature', () => {
    expect(onsagerEnergy(ISING_TC)).toBeCloseTo(-Math.SQRT2, 9);
    expect(onsagerEnergy(ISING_TC + 1e-7)).toBeCloseTo(-Math.SQRT2, 4);
    expect(onsagerEnergy(0.3)).toBeCloseTo(-2, 6);
    // High-temperature series: ⟨s s′⟩ = t + 2t³ + … with t = tanh(1/T).
    const t = Math.tanh(1 / 20);
    expect(-onsagerEnergy(20) / 2).toBeCloseTo(t + 2 * t ** 3, 5);
  });

  it('Wolff updates reproduce the magnetisation and energy at T = 2.0 on a 64 × 64 lattice', () => {
    const { m, c } = simulate(64, 2.0, 7, 60, 600);
    expect(Math.abs(m.mean - onsagerMagnetisation(2.0))).toBeLessThan(0.01);
    expect(Math.abs(m.mean - onsagerMagnetisation(2.0))).toBeLessThan(5 * m.error + 1e-3);
    expect(Math.abs(-2 * c.mean - onsagerEnergy(2.0))).toBeLessThan(5 * 2 * c.error);
  });

  it('Wolff updates reproduce the energy above the critical temperature, with no magnetisation', () => {
    const { m, c } = simulate(64, 3.0, 11, 60, 600);
    expect(Math.abs(-2 * c.mean - onsagerEnergy(3.0))).toBeLessThan(5 * 2 * c.error);
    expect(m.mean).toBeLessThan(0.1);
  });

  it('samples without bias: a 4 × 4 lattice agrees with the sum over all 65,536 configurations', () => {
    const n = 4;
    const T = 2.4;
    const spins = makeSpins(n);
    let weight = 0;
    let sumC = 0;
    let sumM = 0;
    for (let bits = 0; bits < 1 << 16; bits++) {
      for (let i = 0; i < 16; i++) spins[i] = (bits >> i) & 1 ? 1 : -1;
      const c = neighbourCorrelation(spins, n);
      const w = Math.exp((2 * n * n * c) / T);
      weight += w;
      sumC += w * c;
      sumM += w * Math.abs(magnetisation(spins));
    }
    for (const seed of [1, 2, 3]) {
      const { m, c } = simulate(n, T, seed, 100, 40_000);
      expect(Math.abs(c.mean - sumC / weight)).toBeLessThan(5 * c.error);
      expect(Math.abs(m.mean - sumM / weight)).toBeLessThan(5 * m.error);
    }
  });

  it('flips a whole cluster of equal spins and conserves the spin values ±1', () => {
    const n = 16;
    const rng = makeRng(3);
    const spins = makeSpins(n, rng);
    const stack = new Int32Array(n * n);
    for (let i = 0; i < 50; i++) wolffWarmUp(spins, n, 2.3, rng, stack);
    expect(Array.from(spins).every((s) => s === 1 || s === -1)).toBe(true);
    // At very low temperature every aligned neighbour joins: an ordered lattice flips whole.
    const ordered = makeSpins(n);
    wolffClusters(ordered, n, 0.05, 1, rng, stack);
    expect(magnetisation(ordered)).toBe(-1);
  });
});

describe('block spins', () => {
  it('blocks an ordered lattice to an ordered one and a random lattice to a random one', () => {
    const up = makeSpins(27);
    expect(Array.from(majorityBlock(up, 27)).every((s) => s === 1)).toBe(true);
    const random = makeSpins(243, makeRng(5));
    const blocked = majorityBlock(random, 243);
    expect(blocked.length).toBe(81 * 81);
    // 6561 independent ±1 spins: the mean has standard deviation 1/81.
    expect(Math.abs(magnetisation(blocked))).toBeLessThan(5 / 81);
    expect(Math.abs(neighbourCorrelation(blocked, 81))).toBeLessThan(5 / Math.sqrt(2 * 6561));
  });

  it('takes the majority of each block', () => {
    const spins = makeSpins(3);
    spins.set([-1, -1, 1, 1, -1, 1, -1, 1, -1]);
    expect(Array.from(majorityBlock(spins, 3))).toEqual([-1]);
    spins[0] = 1;
    expect(Array.from(majorityBlock(spins, 3))).toEqual([1]);
    expect(() => majorityBlock(makeSpins(4), 4, 2)).toThrow();
  });

  it('builds the tower 243 → 81 → 27 → 9 and counts bonds correctly', () => {
    const levels = blockLevels(makeSpins(243, makeRng(1)), 243, 3);
    expect(levels.map((l) => l.n)).toEqual([243, 81, 27, 9]);
    expect(neighbourCorrelation(makeSpins(9), 9)).toBe(1);
    const stripes = makeSpins(4);
    for (let i = 0; i < 16; i++) stripes[i] = i % 2 === 0 ? 1 : -1;
    // Columns alternate: horizontal bonds −1, vertical bonds +1.
    expect(neighbourCorrelation(stripes, 4)).toBe(0);
  });

  it('blocking drives the correlation up below T_c and down above it', () => {
    const run = (T: number) => {
      const n = 81;
      const rng = makeRng(21);
      const spins = makeSpins(n);
      const stack = new Int32Array(n * n);
      const clusters = warmUp(spins, n, T, 60, rng, stack);
      const sums = [0, 0, 0];
      for (let i = 0; i < 100; i++) {
        wolffClusters(spins, n, T, clusters, rng, stack);
        blockLevels(spins, n, 2).forEach((l, k) => (sums[k] += neighbourCorrelation(l.spins, l.n) / 100));
      }
      return sums;
    };
    const cold = run(2.0);
    expect(cold[1]).toBeGreaterThan(cold[0] + 0.05);
    expect(cold[2]).toBeGreaterThan(cold[1]);
    const hot = run(2.7);
    expect(hot[1]).toBeLessThan(hot[0] - 0.05);
    expect(hot[2]).toBeLessThan(hot[1] - 0.05);
  });
});

describe('maps in one coupling', () => {
  it('decimation of the chain is exact: a ring of 8 summed over odd spins is a ring of 4 at K′', () => {
    for (const K of [0.2, 0.7, 1.5]) {
      const Kp = decimateChain(K);
      let ratio: number | null = null;
      for (let even = 0; even < 16; even++) {
        const e = [0, 1, 2, 3].map((i) => ((even >> i) & 1 ? 1 : -1));
        let summed = 0;
        for (let odd = 0; odd < 16; odd++) {
          const o = [0, 1, 2, 3].map((i) => ((odd >> i) & 1 ? 1 : -1));
          // Ring order e0 o0 e1 o1 e2 o2 e3 o3.
          let bonds = 0;
          for (let i = 0; i < 4; i++) bonds += e[i] * o[i] + o[i] * e[(i + 1) % 4];
          summed += Math.exp(K * bonds);
        }
        let coarse = 0;
        for (let i = 0; i < 4; i++) coarse += e[i] * e[(i + 1) % 4];
        const r = summed / Math.exp(Kp * coarse);
        if (ratio === null) ratio = r;
        expect(r / ratio).toBeCloseTo(1, 12);
      }
      // The constant is (2 √cosh 2K)⁴.
      expect(ratio).toBeCloseTo((2 * Math.sqrt(Math.cosh(2 * K))) ** 4, 8);
    }
  });

  it('decimation squares tanh K, halves the correlation length and always flows to K = 0', () => {
    for (const K of [0.1, 0.9, 2.5]) {
      expect(Math.tanh(decimateChain(K))).toBeCloseTo(Math.tanh(K) ** 2, 12);
      expect(chainCorrelationLength(decimateChain(K))).toBeCloseTo(chainCorrelationLength(K) / 2, 9);
      expect(decimateChain(K)).toBeLessThan(K);
    }
    const path = iterateMap(decimateChain, 3, 40);
    expect(path.length).toBe(41);
    expect(path[40]).toBeLessThan(1e-6);
    // No overflow at strong coupling: K′ → K − ½ ln 2.
    expect(decimateChain(500)).toBeCloseTo(500 - Math.LN2 / 2, 9);
  });

  it('a sampled chain has neighbour correlation tanh K, and every second spin of it tanh K′', () => {
    const K = 1.1;
    const length = 200_000;
    const spins = sampleChain(length, K, makeRng(9));
    const correlation = (step: number) => {
      const products: number[] = [];
      for (let i = 0; i + step < length; i += step) products.push(spins[i] * spins[i + step]);
      return meanAndError(products, 50);
    };
    const fine = correlation(1);
    expect(Math.abs(fine.mean - Math.tanh(K))).toBeLessThan(5 * fine.error);
    const coarse = correlation(2);
    expect(Math.abs(coarse.mean - Math.tanh(decimateChain(K)))).toBeLessThan(5 * coarse.error);
    const coarser = correlation(4);
    expect(Math.abs(coarser.mean - Math.tanh(decimateChain(decimateChain(K))))).toBeLessThan(5 * coarser.error);
  });

  it('the Migdal–Kadanoff map has an unstable fixed point at K* = 0.3047 with ν = 1.338', () => {
    const { K, slope, nu } = migdalKadanoffFixedPoint();
    expect(migdalKadanoff(K)).toBeCloseTo(K, 12);
    expect(K).toBeCloseTo(0.3047, 4);
    expect(slope).toBeCloseTo(1.6786, 4);
    expect(slope).toBeCloseTo((migdalKadanoff(K + 1e-6) - migdalKadanoff(K - 1e-6)) / 2e-6, 6);
    expect(nu).toBeCloseTo(1.338, 3);
    expect(iterateMap(migdalKadanoff, K + 0.01, 12)[12]).toBeGreaterThan(5);
    expect(iterateMap(migdalKadanoff, K - 0.01, 12)[12]).toBeLessThan(1e-6);
    // Roughly right, not exactly: the true critical coupling is 0.4407.
    expect(ISING_KC).toBeCloseTo(0.4407, 4);
  });
});

describe('φ⁴ flow in 4 − ε dimensions', () => {
  it('has the Gaussian fixed point always and the Wilson–Fisher one at u* ∝ ε', () => {
    expect(phi4Flow(0, 0, 0.7)).toEqual([0, 0]);
    for (const eps of [0.01, 0.3, 1]) {
      const { r, u } = wilsonFisherPoint(eps);
      const [dr, du] = phi4Flow(r, u, eps);
      expect(dr).toBeCloseTo(0, 12);
      expect(du).toBeCloseTo(0, 12);
      expect(u).toBeGreaterThan(0);
      expect(r).toBeLessThan(0);
    }
    // To first order u* = 2ε/3 and r* = −ε/6.
    const small = wilsonFisherPoint(1e-4);
    expect(small.u / 1e-4).toBeCloseTo(2 / 3, 3);
    expect(small.r / 1e-4).toBeCloseTo(-1 / 6, 3);
    expect(wilsonFisherPoint(0).u).toBe(0);
  });

  it('has one relevant and one irrelevant direction at the Wilson–Fisher point, with ν = ½ + ε/12 to first order', () => {
    for (const eps of [0.02, 0.05, 0.5, 1]) {
      const { r, u } = wilsonFisherPoint(eps);
      const [relevant, irrelevant] = phi4Linearised(r, u, eps);
      expect(relevant.value).toBeGreaterThan(0);
      expect(irrelevant.value).toBeLessThan(0);
      expect(Math.hypot(...relevant.vector)).toBeCloseTo(1, 12);
      if (eps <= 0.05) {
        expect(Math.abs(1 / relevant.value - nuFirstOrder(eps))).toBeLessThan(eps * eps);
        expect(Math.abs(irrelevant.value + eps)).toBeLessThan(eps * eps);
      }
    }
    expect(nuFirstOrder(1)).toBeCloseTo(0.5833, 4);
    expect(nuFirstOrder(0)).toBe(0.5);
  });

  it('eigen-directions agree with a finite-difference Jacobian', () => {
    const eps = 1;
    const { r, u } = wilsonFisherPoint(eps);
    const h = 1e-6;
    for (const { value, vector } of phi4Linearised(r, u, eps)) {
      const [dr, du] = phi4Flow(r + h * vector[0], u + h * vector[1], eps);
      expect(dr / h).toBeCloseTo(value * vector[0], 4);
      expect(du / h).toBeCloseTo(value * vector[1], 4);
    }
  });

  it('at the Gaussian point the mass is relevant with eigenvalue 2 and u has eigenvalue ε', () => {
    const [first, second] = phi4Linearised(0, 0, 0.4);
    expect(first.value).toBeCloseTo(2, 12);
    expect(second.value).toBeCloseTo(0.4, 12);
    expect(phi4Linearised(0, 0, 0)[1].value).toBeCloseTo(0, 12);
  });

  it('finds the critical surface: it passes through the fixed points and splits the two phases', () => {
    for (const eps of [0.5, 1]) {
      const fixed = wilsonFisherPoint(eps);
      expect(criticalR(fixed.u, eps)).toBeCloseTo(fixed.r, 6);
      expect(criticalR(0, eps)).toBeCloseTo(0, 6);
    }
    const eps = 1;
    const rc = criticalR(0.1, eps);
    const above = phi4Trajectory(rc + 1e-4, 0.1, eps);
    const below = phi4Trajectory(rc - 1e-4, 0.1, eps);
    expect(above[above.length - 1][1]).toBeGreaterThan(FLOW_BOX.rMax);
    expect(below[below.length - 1][1]).toBeLessThan(FLOW_BOX.rMin);
  });

  it('shows universality: nearly critical trajectories from different couplings pass close to the Wilson–Fisher point', () => {
    const eps = 1;
    const fixed = wilsonFisherPoint(eps);
    for (const u0 of [0.05, 0.25, 0.8]) {
      const path = phi4Trajectory(criticalR(u0, eps) + 1e-8, u0, eps);
      const closest = Math.min(...path.map(([, r, u]) => Math.hypot(r - fixed.r, u - fixed.u)));
      expect(closest).toBeLessThan(0.01);
      expect(path[path.length - 1][1]).toBeGreaterThan(FLOW_BOX.rMax);
    }
  });
});

describe('running couplings', () => {
  it('derives the three inverse couplings at M_Z', () => {
    const [a1, a2, a3] = inverseCouplingsAtMZ();
    expect(Math.abs(a1 - 59.0)).toBeLessThan(0.1);
    expect(Math.abs(a2 - 29.6)).toBeLessThan(0.1);
    expect(Math.abs(a3 - 8.47)).toBeLessThan(0.1);
    // 1/α_em = (5/3)/α₁ + 1/α₂.
    expect((5 / 3) * a1 + a2).toBeCloseTo(127.95, 9);
    expect(inverseGaugeCoupling(0, M_Z)).toBeCloseTo(a1, 12);
  });

  it('runs in straight lines in ln μ with the stated slopes, continuous across the threshold', () => {
    ([0, 1, 2] as const).forEach((i) => {
      const slope = (inverseGaugeCoupling(i, 1e6) - inverseGaugeCoupling(i, 1e5)) / Math.log(10);
      expect(slope).toBeCloseTo(-SM_BETA[i] / (2 * Math.PI), 10);
      const options = { superpartners: true, threshold: 1000 };
      expect(inverseGaugeCoupling(i, 1000 * (1 + 1e-9), options)).toBeCloseTo(inverseGaugeCoupling(i, 1000, options), 6);
      const susy = (inverseGaugeCoupling(i, 1e6, options) - inverseGaugeCoupling(i, 1e5, options)) / Math.log(10);
      expect(susy).toBeCloseTo(-MSSM_BETA[i] / (2 * Math.PI), 10);
    });
  });

  it('the crossings spread over more than three decades without superpartners and meet near 2 × 10¹⁶ GeV with them', () => {
    const pairs: [0 | 1 | 2, 0 | 1 | 2][] = [
      [0, 1],
      [0, 2],
      [1, 2],
    ];
    const plain = pairs.map(([i, j]) => crossingScale(i, j));
    expect(Math.log10(Math.max(...plain) / Math.min(...plain))).toBeGreaterThan(3);
    const susy = pairs.map(([i, j]) => crossingScale(i, j, { superpartners: true }));
    for (const scale of susy) {
      expect(scale).toBeGreaterThan(2e16 / 3);
      expect(scale).toBeLessThan(2e16 * 3);
    }
    pairs.forEach(([i, j], k) => {
      expect(inverseGaugeCoupling(i, plain[k])).toBeCloseTo(inverseGaugeCoupling(j, plain[k]), 8);
      const options = { superpartners: true };
      expect(inverseGaugeCoupling(i, susy[k], options)).toBeCloseTo(inverseGaugeCoupling(j, susy[k], options), 8);
    });
  });

  it('QCD is asymptotically free up to 16 flavours and not from 17', () => {
    expect(qcdBeta0(0)).toBe(11);
    expect(qcdBeta0(6)).toBe(7);
    expect(qcdBeta0(16)).toBeGreaterThan(0);
    expect(qcdBeta0(17)).toBeLessThan(0);
    expect(alphaStrong(1000, 5)).toBeLessThan(alphaStrong(M_Z, 5));
    expect(alphaStrong(1000, 17)).toBeGreaterThan(alphaStrong(M_Z, 17));
    expect(alphaStrong(M_Z, 5)).toBeCloseTo(0.118, 12);
  });

  it('the one-loop coupling blows up at Λ of order a hundred MeV', () => {
    for (const nf of [3, 4, 5]) {
      const lambda = 10 ** log10QcdLambda(nf);
      expect(lambda).toBeGreaterThan(0.05);
      expect(lambda).toBeLessThan(0.3);
      expect(alphaStrong(lambda * 1.001, nf)).toBeGreaterThan(50);
      expect(alphaStrong(lambda * 0.999, nf)).toBe(Infinity);
    }
    expect(10 ** log10QcdLambda(3)).toBeCloseTo(0.246, 3);
    expect(log10QcdLambda(17)).toBeGreaterThan(19);
  });

  it('charged leptons alone take 1/α from 137.036 to about 132.7 at M_Z', () => {
    expect(inverseAlphaLeptonic(1e-5)).toBe(INVERSE_ALPHA_0);
    expect(Math.abs(inverseAlphaLeptonic(M_Z) - 132.73)).toBeLessThan(0.05);
    // Continuous where each lepton switches on.
    for (const m of LEPTON_MASSES) {
      const at = m * Math.exp(5 / 6);
      expect(inverseAlphaLeptonic(at * 1.0001)).toBeCloseTo(inverseAlphaLeptonic(at * 0.9999), 3);
    }
    expect(inverseAlphaLeptonic(M_Z)).toBeGreaterThan(128.9);
  });
});
