import { describe, expect, it } from 'vitest';
import { su2AsymptoticScaling } from '@/lib/qft/lattice-gauge';
import { makeRng, meanAndError } from '@/lib/qft/numerics';
import { advanceSu2Sim, makeSu2Sim, su2LoopAverages } from '@/lib/qft/lattice-gauge';
import { boxLevels, chainCorrelation, chainGap, chainRatio, chainResponse, CHAINS, isingLength, isingLowest, isingMode, isingSectors, makeDrivenChain, sampleChain, stepDrivenChain, tridiagonalLowest } from '@/lib/yang-mills/chains';
import { CANDIDATES, gridX, imaginaryStep, meanEnergy, normaliseState, positivity, realStep, wellLevels, wellState, WELLS } from '@/lib/yang-mills/euclid';
import { betaCoefficients, correlationLength, helicityContribution, makeSpinSim, o3AsymptoticLength, runCoupling, structureFactors, twoLoopSpacing, wolffStep } from '@/lib/yang-mills/running';
import { ACTIONS, character, continuumLoop, latticeLoopAtSpacing, loopFactor, planeLoop, plaquetteWeight, torusLoop } from '@/lib/yang-mills/two-d';
import { fitLine, GLUEBALLS_BY_N, massRatio, O3_LENGTHS, SPECTRA, SU2_3D, SU2_3D_CONTINUUM, SU2_4D, SU3_4D } from '@/lib/yang-mills/data';

describe('chains', () => {
  it('decay at the exact rate', () => {
    const rng = makeRng(2);
    for (const { id } of CHAINS) {
      const c = chainCorrelation(id, sampleChain(id, 1.5, 60000, rng), 4);
      for (let r = 0; r <= 4; r++) expect(Math.abs(c[r] - chainRatio(id, 1.5) ** r)).toBeLessThan(0.03);
      expect(chainGap(id, 1.5)).toBeGreaterThan(0);
      expect(chainRatio(id, 0)).toBe(0);
    }
  });
  it('solves the quantum Ising ring two ways', () => {
    for (const n of [4, 8, 10]) for (const h of [0.4, 1, 1.7]) {
      const exact = isingSectors(n, h);
      expect(isingLowest(n, h, 1)[0]).toBeCloseTo(exact.even, 6);
      expect(isingLowest(n, h, -1)[0]).toBeCloseTo(exact.odd, 6);
    }
    // The first excited state of the even sector fills the two cheapest modes, k = ±π/n.
    const [e0, e1] = isingLowest(8, 1.7, 1, 2, 80);
    expect(e1 - e0).toBeCloseTo(2 * isingMode(1.7, Math.PI / 8), 5);
    expect(isingSectors(400, 1.5).odd - isingSectors(400, 1.5).even).toBeCloseTo(1, 6);
    // At the critical point the gap closes like π/(2n).
    const g = isingSectors(200, 1);
    expect((g.odd - g.even) * 200).toBeCloseTo(Math.PI / 2, 2);
    tridiagonalLowest([2, 2, 2], [-1, -1], 3).forEach((e, i) => expect(e).toBeCloseTo(2 - 2 * Math.cos(((i + 1) * Math.PI) / 4), 10));
  });
  it('lets a driven chain through only above the gap', () => {
    const far = (omega: number) => {
      const s = makeDrivenChain(120, 0.6, omega);
      for (let i = 0; i < 5000; i++) stepDrivenChain(s);
      return s.envelope;
    };
    const low = far(0.2);
    const high = far(1);
    expect(low[40]).toBeLessThan(0.01);
    expect(high[40]).toBeGreaterThan(0.5);
    const { kind, rate } = chainResponse(0.6, 0.2);
    expect(kind).toBe('decays');
    expect(Math.log(low[4] / low[10]) / 6).toBeCloseTo(rate, 1);
    expect(chainResponse(0.6, 1).kind).toBe('travels');
    expect(chainResponse(0.6, 3).kind).toBe('above');
  });
  it('keeps the gap in a growing box only with a mass', () => {
    expect(boxLevels(0, 50, 3)[0].energy).toBeCloseTo((2 * Math.PI) / 50, 10);
    expect(boxLevels(0, 50, 3)[0].count).toBe(6);
    expect(boxLevels(1, 50, 3)[0]).toMatchObject({ energy: 1, count: 1 });
  });
});

describe('the Euclidean turn', () => {
  it('finds spring levels and cools to the ground state', () => {
    const e = wellLevels('harmonic', 4);
    e.forEach((x, i) => expect(x).toBeCloseTo(i + 0.5, 1));
    for (const { id } of WELLS) {
      const [e0, e1] = wellLevels(id, 2);
      expect(e1).toBeGreaterThan(e0);
      expect(meanEnergy(id, wellState(id, e1))).toBeCloseTo(e1, 5);
      let psi = normaliseState(Array.from({ length: 161 }, (_, i) => Math.exp(-((gridX(i) - 1.5) ** 2))));
      for (let k = 0; k < 4000; k++) psi = imaginaryStep(id, psi, 0.05);
      expect(meanEnergy(id, psi)).toBeCloseTo(e0, 3);
    }
    let s = { re: normaliseState(Array.from({ length: 161 }, (_, i) => Math.exp(-((gridX(i) - 1) ** 2)))), im: new Array<number>(161).fill(0) };
    for (let k = 0; k < 300; k++) s = realStep('double', s.re, s.im, 0.02);
    expect(s.re.reduce((t, x, i) => t + x * x + s.im[i] ** 2, 0)).toBeCloseTo(1, 9);
  });
  it('judges the candidates correctly', () => {
    const ok = Object.fromEntries(CANDIDATES.map((c) => [c.id, positivity((t) => c.g(t, 1, 0.6)).positive]));
    expect(ok).toEqual({ particle: true, two: true, power: true, gauss: false, ring: false, negative: false });
    const p = positivity((t) => Math.exp(-t * t));
    expect(p.worst.reduce((s, x) => s + x * x, 0)).toBeCloseTo(1, 8);
  });
});

describe('running', () => {
  it('reproduces the textbook coefficients', () => {
    expect(betaCoefficients({ colours: 3, fermions: 6, scalars: 0 })).toMatchObject({ b0: expect.closeTo(7, 10), b1: expect.closeTo(26, 10) });
    expect(betaCoefficients({ colours: 1, fermions: 1, scalars: 0 }).b0).toBeCloseTo(-4 / 3, 12);
    expect(betaCoefficients({ colours: 1, fermions: 1, scalars: 0 }).b1).toBeCloseTo(-4, 12);
    expect(betaCoefficients({ colours: 2, fermions: 0, scalars: 0 }).b1).toBeCloseTo(136 / 3, 10);
    expect(helicityContribution(1, 1).total).toBeCloseTo(11 / 3, 12);
    const path = runCoupling(0.5, { b0: 11, b1: 0 }, 3);
    const [d, a] = path[path.length - 1];
    expect(1 / a).toBeCloseTo(1 / 0.5 + (11 / (2 * Math.PI)) * d * Math.LN10, 6);
    expect(runCoupling(0.3, { b0: 11, b1: 102 }, -3).length).toBeLessThan(200);
  });
  it('measures published O(3) correlation lengths', () => {
    const L = 48;
    const s = makeSpinSim(L, 1.4, 5);
    const g0: number[] = [];
    const g1: number[] = [];
    for (let k = 0; k < 12000; k++) {
      wolffStep(s);
      if (k > 400 && k % 3 === 0) {
        const [a, b] = structureFactors(s);
        g0.push(a);
        g1.push(b);
      }
    }
    const xi = correlationLength(g0, g1, L);
    expect(Math.abs(xi.value - 6.9)).toBeLessThan(Math.max(0.25, 4 * xi.error));
    const last = O3_LENGTHS[4];
    expect(o3AsymptoticLength(1.8) / last.xi[0]).toBeGreaterThan(0.8);
    expect(o3AsymptoticLength(1.8) / last.xi[0]).toBeLessThan(1.5);
  });
});

describe('two dimensions', () => {
  it('matches simulation on a torus, loop by loop', () => {
    const sim = makeSu2Sim([6, 6], 2.5, 9, 'hot');
    const xs: number[][] = [[], [], []];
    for (let k = 0; k < 6000; k++) {
      while (!advanceSu2Sim(sim, 36));
      if (k < 50) continue;
      const w = su2LoopAverages(sim.lat, sim.links, 3);
      xs[0].push(w[0]);
      xs[1].push(w[4]);
      xs[2].push(w[8]);
    }
    [1, 4, 9].forEach((A, i) => {
      const r = meanAndError(xs[i]);
      expect(Math.abs(r.mean - torusLoop(2.5, A, 36)) / r.error).toBeLessThan(4);
    });
    expect(torusLoop(2.5, 4, 4000)).toBeCloseTo(planeLoop('wilson', 2.5, 4), 6);
  });
  it('sends every action to one continuum answer', () => {
    for (const { id } of ACTIONS) {
      const e = [4, 64].map((k) => Math.abs(latticeLoopAtSpacing(id, 1, 2, k) - continuumLoop(1, 2)));
      expect(e[1]).toBeLessThan(0.003);
      expect(e[1]).toBeLessThanOrEqual(e[0] + 1e-12);
      expect(plaquetteWeight(id, 3, 0)).toBeCloseTo(1, 10);
      expect(loopFactor(id, 800, 2)).toBeCloseTo(1 - 1.5 / 800, 5);
    }
    expect(character(3, 0)).toBe(3);
    expect(character(2, Math.PI)).toBe(-2);
  });
});

describe('published tables', () => {
  it('refit to the continuum values the papers quote', () => {
    const fit4 = fitLine(SU2_4D.map((r) => ({ x: r.sqrtSigma[0] ** 2, y: massRatio(r) })))!;
    expect(fit4.intercept[0]).toBeCloseTo(3.78, 1);
    const fit3 = fitLine(SU3_4D.slice(1).map((r) => ({ x: r.sqrtSigma[0] ** 2, y: massRatio(r) })))!;
    expect(Math.abs(fit3.intercept[0] - 3.405)).toBeLessThan(0.08);
    // In 2+1 dimensions βam/4 tends to m/g².
    const fit = fitLine(SU2_3D.slice(4).map((r) => ({ x: 1 / r.beta, y: [(r.beta * r.mass[0]) / 4, (r.beta * r.mass[1]) / 4] as const })))!;
    expect(Math.abs(fit.intercept[0] / 2 - SU2_3D_CONTINUUM.mass[0])).toBeLessThan(0.02);
    expect(fitLine([{ x: 1, y: [1, 1] }])).toBeNull();
    expect(fitLine([{ x: 1, y: [1, 1] }, { x: 1, y: [2, 1] }])).toBeNull();
    for (const g of GLUEBALLS_BY_N) expect(g.masses['0++']![0]).toBeLessThan(g.masses['2++']![0]);
    for (const s of SPECTRA) expect(Math.min(...s.states.map((x) => x.mev))).toBe(s.states[0].mev);
  });
});

describe('two-loop spacing', () => {
  it('agrees with the SU(2) formula of the quantum field theory module', () => {
    const r = (b: number) => twoLoopSpacing(2, b) ** 2 / su2AsymptoticScaling(b);
    expect(r(2.7) / r(2.3)).toBeCloseTo(1, 9);
  });
  it('falls more slowly than the measured SU(2) spacing at these couplings', () => {
    const a = SU2_4D[0];
    const b = SU2_4D[SU2_4D.length - 1];
    expect(a.sqrtSigma[0] / b.sqrtSigma[0]).toBeGreaterThan(twoLoopSpacing(2, a.beta) / twoLoopSpacing(2, b.beta));
  });
});

describe('the correlation length of the quantum Ising chain', () => {
  // ⟨Z₀Z_n⟩ in the infinite chain is a Toeplitz determinant (Pfeuty, 1970).
  function correlation(h: number, n: number): number {
    const N = 2048;
    const c = (r: number) => {
      let s = 0;
      for (let j = 0; j < N; j++) {
        const p = (2 * Math.PI * (j + 0.5)) / N;
        const [x, y] = [1 - h * Math.cos(p), -h * Math.sin(p)];
        s += (x * Math.cos(r * p) + y * Math.sin(r * p)) / Math.hypot(x, y);
      }
      return s / N;
    };
    const a = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => c(i - j)));
    let det = 1;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
      if (p !== i) {
        [a[i], a[p]] = [a[p], a[i]];
        det = -det;
      }
      det *= a[i][i];
      for (let r = i + 1; r < n; r++) {
        const f = a[r][i] / a[i][i];
        for (let k = i; k < n; k++) a[r][k] -= f * a[i][k];
      }
    }
    return Math.abs(det);
  }
  it('is half as long below h = 1, where a pair of flips is needed', () => {
    const rate = (h: number, floor: number) => Math.log((correlation(h, 10) - floor) / (correlation(h, 12) - floor)) / 2;
    // Power-law prefactors make the rate at n ≈ 11 a little too high.
    const below = rate(0.7, (1 - 0.7 ** 2) ** 0.25) * isingLength(0.7);
    const above = rate(1 / 0.7, 0) * isingLength(1 / 0.7);
    expect(below).toBeGreaterThan(1);
    expect(below).toBeLessThan(1.35);
    expect(above).toBeGreaterThan(1);
    expect(above).toBeLessThan(1.2);
    expect(isingLength(1)).toBe(Infinity);
    expect(isingLength(0)).toBe(0);
  });
});
