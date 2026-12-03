import { describe, expect, it, vi } from 'vitest';
import { autocorrelationTime, hermitianEigenvalues, makeRng, meanAndError } from '@/lib/qft/numerics';
import {
  FLOW_CHECKS,
  FLOW_START,
  NEUTRON_EDM_BOUND,
  PION_WIDTH_MEASURED_EV,
  anomalySums,
  chargeDistribution,
  countBelow,
  deform,
  doubletCount,
  electricCharges,
  fadd,
  fisZero,
  flowFromCounts,
  flowSlice,
  fmul,
  formatFraction,
  frac,
  fscale,
  fvalue,
  gaugeTransform,
  hermitianWilsonDirac,
  hermiticityDefect,
  integerCharge,
  integratedAutocorrelation,
  makeGaugeField,
  maxPlaquetteAngle,
  meanPlaquette,
  metropolisStep,
  metropolisSweepU1,
  negativeCount,
  neutronEdm,
  pionLifetimeSeconds,
  pionTwoPhotonWidth,
  plaquetteAngles,
  plaquetteCharacteristic,
  plaquetteSusceptibility,
  randomGaugeFunction,
  ringCounts,
  ringFilled,
  ringHamiltonian,
  ringLevels,
  roughDeformation,
  safeLinkChange,
  smoothDeformation,
  solveHypercharges,
  spectralFlow,
  standardModelGeneration,
  thetaBound,
  topologicalCharge,
  tridiagonalEigenvalue,
  tridiagonalise,
  tridiagonaliseSteps,
  uniformFlux,
  wilsonDirac,
  wrapAngle,
  type ComplexMatrix,
} from '@/lib/qft/topology';

vi.setConfig({ testTimeout: 30_000 });

/** Modified Bessel function I_k(x) from its power series. */
function besselI(k: number, x: number): number {
  let term = (x / 2) ** k;
  for (let i = 2; i <= k; i++) term /= i;
  let sum = term;
  for (let j = 1; j < 80; j++) {
    term *= (x * x) / 4 / (j * (j + k));
    sum += term;
  }
  return sum;
}

describe('U(1) gauge fields on a torus', () => {
  it('reduces angles to (−π, π]', () => {
    expect(wrapAngle(Math.PI)).toBeCloseTo(Math.PI, 14);
    expect(wrapAngle(-Math.PI)).toBeCloseTo(Math.PI, 14);
    expect(wrapAngle(7)).toBeCloseTo(7 - 2 * Math.PI, 14);
    expect(wrapAngle(-3.5)).toBeCloseTo(2 * Math.PI - 3.5, 14);
  });

  it('gives an integer charge for smooth and for rough configurations', () => {
    const rng = makeRng(3);
    for (const L of [8, 13, 24]) {
      for (let trial = 0; trial < 6; trial++) {
        const smooth = deform(uniformFlux(L, trial - 3), smoothDeformation(L, rng), 0.8);
        const rough = deform(smooth, roughDeformation(L, rng), 3);
        for (const g of [smooth, rough]) {
          const q = topologicalCharge(g);
          expect(Math.abs(q - Math.round(q))).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('builds a uniform flux with Q = n and equal plaquette angles', () => {
    for (const L of [8, 9, 16, 24]) {
      for (let n = -3; n <= 3; n++) {
        const g = uniformFlux(L, n);
        expect(topologicalCharge(g)).toBeCloseTo(n, 9);
        const p = plaquetteAngles(g);
        for (let i = 0; i < p.length; i++) expect(p[i]).toBeCloseTo((2 * Math.PI * n) / (L * L), 9);
      }
    }
  });

  it('is unchanged by random gauge transformations', () => {
    const rng = makeRng(5);
    const g = deform(deform(uniformFlux(12, 2), smoothDeformation(12, rng), 0.6), roughDeformation(12, rng), 0.5);
    const h = gaugeTransform(g, randomGaugeFunction(12, rng));
    let moved = 0;
    for (let i = 0; i < g.theta.length; i++) moved = Math.max(moved, Math.abs(g.theta[i] - h.theta[i]));
    expect(moved).toBeGreaterThan(1);
    const a = plaquetteAngles(g);
    const b = plaquetteAngles(h);
    for (let i = 0; i < a.length; i++) expect(Math.abs(wrapAngle(a[i] - b[i]))).toBeLessThan(1e-12);
    expect(topologicalCharge(h)).toBeCloseTo(topologicalCharge(g), 9);
    expect(meanPlaquette(h)).toBeCloseTo(meanPlaquette(g), 12);
  });

  it('keeps Q under any deformation inside the stated bound, and scales smooth noise as promised', () => {
    const rng = makeRng(7);
    for (let trial = 0; trial < 40; trial++) {
      const L = 8 + 2 * (trial % 5);
      const n = (trial % 7) - 3;
      const base = deform(uniformFlux(L, n), smoothDeformation(L, rng), 0.8);
      expect(integerCharge(base)).toBe(n);
      const delta = safeLinkChange(base);
      expect(delta).toBeGreaterThan(0);
      const moved = deform(base, roughDeformation(L, rng), 0.999 * delta);
      expect(integerCharge(moved)).toBe(n);
      expect(maxPlaquetteAngle(moved)).toBeLessThan(Math.PI);
    }
    // A unit of smooth noise changes no plaquette by more than one radian.
    const d = smoothDeformation(16, rng);
    const curl = plaquetteAngles({ L: 16, theta: d });
    let worst = 0;
    for (let i = 0; i < curl.length; i++) worst = Math.max(worst, Math.abs(curl[i]));
    expect(worst).toBeCloseTo(1, 9);
  });

  it('lets rough enough noise change the charge', () => {
    const rng = makeRng(11);
    let changed = 0;
    for (let trial = 0; trial < 20; trial++) {
      const g = deform(uniformFlux(12, 1), roughDeformation(12, rng), 1.5);
      if (integerCharge(g) !== 1) changed++;
    }
    expect(changed).toBeGreaterThan(5);
  });

  it('has a single-plaquette characteristic function equal to a ratio of Bessel functions', () => {
    for (const beta of [0.5, 2, 6]) {
      for (const k of [0, 1, 2, 3]) {
        expect(plaquetteCharacteristic(beta, k)).toBeCloseTo(besselI(k, beta) / besselI(0, beta), 9);
      }
    }
    // Weak coupling: θ is nearly Gaussian of variance 1/β.
    expect(plaquetteSusceptibility(40) * 4 * Math.PI ** 2 * 40).toBeCloseTo(1, 1);
    // Strong coupling: θ uniform, variance π²/3.
    expect(plaquetteSusceptibility(0)).toBeCloseTo(1 / 12, 9);
  });

  it('computes the exact charge distribution, normalised as the character expansion says', () => {
    for (const [beta, V] of [
      [1, 64],
      [3, 100],
      [8, 64],
      [6, 144],
    ]) {
      const dist = chargeDistribution(beta, V);
      let characters = 1;
      for (let k = 1; k < 30; k++) characters += 2 * (besselI(k, beta) / besselI(0, beta)) ** V;
      expect(dist.weightSum).toBeCloseTo(characters, 7);
      expect(dist.probability.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      // symmetric in Q
      dist.probability.forEach((p, i) => expect(p).toBeCloseTo(dist.probability[2 * dist.qMax - i], 9));
    }
    // In a large volume the susceptibility is the single-plaquette value…
    expect(chargeDistribution(1, 256).susceptibility).toBeCloseTo(plaquetteSusceptibility(1), 8);
    // …and in a small one at weak coupling it falls below it.
    expect(chargeDistribution(8, 64).susceptibility).toBeLessThan(0.85 * plaquetteSusceptibility(8));
  });

  it('samples ⟨Q²⟩/V and the mean plaquette in agreement with the exact values', () => {
    const L = 12;
    const beta = 2;
    const rng = makeRng(2024);
    const g = makeGaugeField(L);
    for (let i = 0; i < 300; i++) metropolisSweepU1(g, beta, rng);
    const q2: number[] = [];
    const plaq: number[] = [];
    let acceptance = 0;
    const sweeps = 6000;
    for (let i = 0; i < sweeps; i++) {
      acceptance += metropolisSweepU1(g, beta, rng);
      const q = Math.round(topologicalCharge(g));
      q2.push((q * q) / (L * L));
      plaq.push(meanPlaquette(g));
    }
    expect(acceptance / sweeps).toBeGreaterThan(0.3);
    expect(acceptance / sweeps).toBeLessThan(0.8);
    expect(metropolisStep(2)).toBeCloseTo(2.4 / Math.SQRT2, 12);
    const chi = meanAndError(q2, 20);
    const exact = chargeDistribution(beta, L * L).susceptibility;
    expect(chi.error).toBeGreaterThan(0);
    expect(chi.error).toBeLessThan(0.15 * exact);
    expect(Math.abs(chi.mean - exact)).toBeLessThan(4.5 * chi.error);
    const p = meanAndError(plaq, 20);
    // The constraint changes ⟨cos θ⟩ only by terms of order (I_1/I_0)^V.
    expect(Math.abs(p.mean - besselI(1, beta) / besselI(0, beta))).toBeLessThan(4.5 * p.error);
  });

  it('measures an autocorrelation time, and says when it cannot', () => {
    const rng = makeRng(31);
    // An AR(1) series x' = ρ x + noise has τ = (1 + ρ) / (2 (1 − ρ)).
    for (const rho of [0, 0.6, 0.9]) {
      const xs: number[] = [];
      let x = 0;
      for (let i = 0; i < 40000; i++) {
        x = rho * x + rng.gaussian();
        xs.push(x);
      }
      const exact = (1 + rho) / (2 * (1 - rho));
      const a = integratedAutocorrelation(xs);
      expect(a.measurable).toBe(true);
      expect(Math.abs(a.tau - exact)).toBeLessThan(5 * a.error);
      expect(a.error).toBeLessThan(0.2 * exact);
      expect(a.tau).toBeCloseTo(autocorrelationTime(xs), 6);
    }
    expect(integratedAutocorrelation(new Array(500).fill(2)).measurable).toBe(false);
    // One jump in the whole series: far too slow to measure.
    const step = Array.from({ length: 2000 }, (_, i) => (i < 1000 ? 0 : 1));
    expect(integratedAutocorrelation(step).measurable).toBe(false);
  });

  it('freezes at weak coupling: the charge does not move in a short run', () => {
    const rng = makeRng(9);
    const g = makeGaugeField(12);
    let changes = 0;
    let last = 0;
    for (let i = 0; i < 400; i++) {
      metropolisSweepU1(g, 9, rng);
      const q = Math.round(topologicalCharge(g));
      if (q !== last) changes++;
      last = q;
    }
    expect(changes).toBeLessThan(3);
    // although the exact distribution has plenty of weight away from Q = 0
    expect(chargeDistribution(9, 144).probability[chargeDistribution(9, 144).qMax]).toBeLessThan(0.7);
  });
});

describe('fermions on a ring', () => {
  const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);

  it('has the spectrum of its position-space Hamiltonian', () => {
    for (const kind of ['naive', 'wilson'] as const) {
      for (const r of [1, 0.4]) {
        for (const flux of [0, 0.3, 0.77]) {
          const { re, im } = ringHamiltonian(10, flux, kind, r);
          const matrix = hermitianEigenvalues(re, im);
          const formula = sorted(ringLevels(10, flux, kind, r).map((l) => l.energy));
          matrix.forEach((e, i) => expect(e).toBeCloseTo(formula[i], 9));
        }
      }
    }
  });

  it('returns to the same spectrum after one flux quantum', () => {
    for (const kind of ['naive', 'wilson'] as const) {
      const before = sorted(ringLevels(16, 0, kind, 1).map((l) => l.energy));
      const after = sorted(ringLevels(16, 1, kind, 1).map((l) => l.energy));
      const half = sorted(ringLevels(16, 0.5, kind, 1).map((l) => l.energy));
      before.forEach((e, i) => expect(after[i]).toBeCloseTo(e, 12));
      expect(Math.max(...before.map((e, i) => Math.abs(e - half[i])))).toBeGreaterThan(0.05);
      // No level sits at zero when the flux is a whole number; half of them are filled.
      expect(Math.min(...before.map(Math.abs))).toBeGreaterThan(0.1);
      let filled = 0;
      for (let j = -8; j < 8; j++) for (const b of [1, -1] as const) if (ringFilled(16, kind, 1, j, b)) filled++;
      expect(filled).toBe(16);
    }
  });

  it('carries one right-mover up and one left-mover down per flux quantum with Wilson fermions', () => {
    for (const r of [1, 0.5, 0.2]) {
      expect(ringCounts(16, 0, 'wilson', r)).toEqual({ right: 0, left: 0, chiralNearZero: 0, chiralNearPi: 0 });
      expect(ringCounts(16, 1, 'wilson', r)).toEqual({ right: 1, left: -1, chiralNearZero: 2, chiralNearPi: 0 });
      expect(ringCounts(16, 2, 'wilson', r)).toEqual({ right: 2, left: -2, chiralNearZero: 4, chiralNearPi: 0 });
    }
    // The levels that cross are almost purely of one chirality.
    const crossing = ringLevels(16, 0.5, 'wilson', 1).filter((l) => Math.abs(l.energy) < 1e-9);
    expect(crossing).toHaveLength(2);
    expect(crossing.map((l) => l.chirality).sort()).toEqual([-1, 1]);
  });

  it('cancels the flow exactly with naive fermions: the doubler flows the other way', () => {
    expect(ringCounts(16, 1, 'naive', 1)).toEqual({ right: 0, left: 0, chiralNearZero: 2, chiralNearPi: -2 });
    expect(ringCounts(16, 2, 'naive', 1)).toEqual({ right: 0, left: 0, chiralNearZero: 4, chiralNearPi: -4 });
    // Four levels touch zero at half a flux quantum, two of each chirality.
    const crossing = ringLevels(16, 0.5, 'naive', 1).filter((l) => Math.abs(l.energy) < 1e-9);
    expect(crossing).toHaveLength(4);
    expect(crossing.reduce((s, l) => s + l.chirality, 0)).toBe(0);
  });
});

describe('the Wilson–Dirac operator in two dimensions', () => {
  const dense = (a: ComplexMatrix) => ({
    re: Array.from({ length: a.n }, (_, i) => Array.from(a.re.subarray(i * a.n, (i + 1) * a.n))),
    im: Array.from({ length: a.n }, (_, i) => Array.from(a.im.subarray(i * a.n, (i + 1) * a.n))),
  });

  it('is γ5-Hermitian', () => {
    const rng = makeRng(21);
    const g = deform(deform(uniformFlux(6, 1), smoothDeformation(6, rng), 0.5), roughDeformation(6, rng), 1);
    // γ5 D γ5 = D† is the statement that γ5 D is Hermitian.
    expect(hermiticityDefect(hermitianWilsonDirac(g, 0.7))).toBeLessThan(1e-12);
    // D itself is not Hermitian.
    expect(hermiticityDefect(wilsonDirac(g, 0.7))).toBeGreaterThan(0.1);
  });

  it('has the free spectrum on a trivial background', () => {
    const L = 6;
    const m = 0.5;
    const t = tridiagonalise(hermitianWilsonDirac(makeGaugeField(L), m));
    const expected: number[] = [];
    for (let a = 0; a < L; a++) {
      for (let b = 0; b < L; b++) {
        const px = (2 * Math.PI * a) / L;
        const py = (2 * Math.PI * b) / L;
        const e = Math.sqrt(Math.sin(px) ** 2 + Math.sin(py) ** 2 + (2 - Math.cos(px) - Math.cos(py) - m) ** 2);
        expected.push(e, -e);
      }
    }
    expected.sort((x, y) => x - y);
    expected.forEach((e, i) => expect(tridiagonalEigenvalue(t, i)).toBeCloseTo(e, 9));
  });

  it('finds the same eigenvalues by Householder reduction as by Jacobi rotations', () => {
    const rng = makeRng(22);
    const g = deform(uniformFlux(4, 1), roughDeformation(4, rng), 0.8);
    const h = hermitianWilsonDirac(g, 0.3);
    const { re, im } = dense(h);
    const jacobi = hermitianEigenvalues(re, im);
    const steps = tridiagonaliseSteps(hermitianWilsonDirac(g, 0.3));
    let yields = 0;
    let result = steps.next();
    while (!result.done) {
      yields++;
      result = steps.next();
    }
    expect(yields).toBe(h.n - 2);
    const t = result.value;
    jacobi.forEach((e, i) => expect(tridiagonalEigenvalue(t, i)).toBeCloseTo(e, 9));
    expect(countBelow(t, 0)).toBe(jacobi.filter((e) => e < 0).length);
    const slice = flowSlice(t, 0.3, 3);
    expect(slice.negative).toBe(countBelow(t, 0));
    slice.central.forEach((e, i) => expect(e).toBeCloseTo(jacobi[h.n / 2 - 3 + i], 9));
  });

  it('has a spectral flow equal to the topological charge on smooth fields', () => {
    const rng = makeRng(23);
    for (const L of [6, 8]) {
      for (let n = -2; n <= 2; n++) {
        const g = deform(uniformFlux(L, n), smoothDeformation(L, rng), 0.3);
        const q = integerCharge(g);
        expect(q).toBe(n);
        // Below zero mass nothing has crossed: as many negative eigenvalues as positive.
        expect(negativeCount(g, FLOW_START)).toBe(L * L);
        const flow = spectralFlow(g);
        expect(flow.counts).toHaveLength(FLOW_CHECKS.length);
        expect(flow.ambiguous).toBe(false);
        expect(flow.counts[0]).toBe(q);
      }
    }
  });

  it('has a gauge-invariant spectral flow, and flags counts that depend on where the flow stops', () => {
    const rng = makeRng(24);
    const g = deform(uniformFlux(6, -1), smoothDeformation(6, rng), 0.4);
    const h = gaugeTransform(g, randomGaugeFunction(6, rng));
    expect(spectralFlow(h)).toEqual(spectralFlow(g));
    expect(flowFromCounts(36, [35, 35, 35])).toEqual({ counts: [1, 1, 1], ambiguous: false });
    expect(flowFromCounts(36, [35, 36, 35]).ambiguous).toBe(true);
  });
});

describe('anomaly cancellation', () => {
  it('does exact arithmetic with fractions', () => {
    expect(fadd(frac(1, 6), frac(1, 3))).toEqual(frac(1, 2));
    expect(fmul(frac(-2, 3), frac(3, 4))).toEqual({ n: -1, d: 2 });
    expect(fscale(frac(1, 6), 3)).toEqual({ n: 1, d: 2 });
    expect(frac(2, -4)).toEqual({ n: -1, d: 2 });
    expect(formatFraction(frac(-1, 3))).toBe('−1/3');
    expect(formatFraction(frac(4, 2))).toBe('2');
    expect(fvalue(frac(1, 8))).toBe(0.125);
  });

  it('cancels all four anomalies in one Standard Model generation, exactly', () => {
    const sums = anomalySums(standardModelGeneration(), 3);
    expect(sums.colour).toEqual({ n: 0, d: 1 });
    expect(sums.weak).toEqual({ n: 0, d: 1 });
    expect(sums.cubic).toEqual({ n: 0, d: 1 });
    expect(sums.gravitational).toEqual({ n: 0, d: 1 });
    expect(doubletCount(standardModelGeneration(), 3)).toBe(4);
  });

  it('fails with four colours and unchanged charges, or with a changed charge', () => {
    const four = anomalySums(standardModelGeneration(), 4);
    expect(four.weak).toEqual(frac(1, 6));
    expect(fisZero(four.cubic)).toBe(false);
    expect(fisZero(four.colour)).toBe(true);
    const edited = standardModelGeneration().map((f) => (f.id === 'e' ? { ...f, hypercharge: frac(-5, 6) } : f));
    const sums = anomalySums(edited, 3);
    expect(fisZero(sums.gravitational)).toBe(false);
    expect(fisZero(sums.cubic)).toBe(false);
    // Quarks alone, or leptons alone, are anomalous.
    const quarks = standardModelGeneration().filter((f) => f.coloured);
    expect(fisZero(anomalySums(quarks, 3).weak)).toBe(false);
    const leptons = standardModelGeneration().filter((f) => !f.coloured);
    expect(fisZero(anomalySums(leptons, 3).cubic)).toBe(false);
  });

  it('solves for the hypercharges at any number of colours, and makes hydrogen neutral', () => {
    for (let nc = 1; nc <= 7; nc++) {
      const fields = solveHypercharges(nc);
      const sums = anomalySums(fields, nc);
      for (const s of [sums.colour, sums.weak, sums.cubic, sums.gravitational]) expect(fisZero(s)).toBe(true);
      const charges = electricCharges(fields, nc);
      expect(charges.electron).toEqual(frac(-1));
      if (nc % 2 === 1) {
        expect(charges.proton).toEqual(frac(1));
        expect(charges.hydrogen).toEqual(frac(0));
      } else {
        expect(charges.proton).toBeNull();
        expect(doubletCount(fields, nc) % 2).toBe(1);
      }
    }
    expect(solveHypercharges(3).map((f) => f.hypercharge)).toEqual(standardModelGeneration().map((f) => f.hypercharge));
    const sm = electricCharges(standardModelGeneration(), 3);
    expect(sm.up).toEqual(frac(2, 3));
    expect(sm.down).toEqual(frac(-1, 3));
  });
});

describe('the pion and the neutron', () => {
  it('predicts the neutral pion’s two-photon width', () => {
    const width = pionTwoPhotonWidth(3);
    expect(width).toBeGreaterThan(7.6);
    expect(width).toBeLessThan(7.9);
    expect(Math.abs(width - PION_WIDTH_MEASURED_EV.value)).toBeLessThan(PION_WIDTH_MEASURED_EV.error);
    expect(pionTwoPhotonWidth(1) / width).toBeCloseTo(1 / 9, 12);
    expect(pionTwoPhotonWidth(5) / width).toBeCloseTo(25 / 9, 12);
    // Measured lifetime: (8.43 ± 0.13) × 10⁻¹⁷ s.
    const tau = pionLifetimeSeconds(width);
    expect(tau).toBeGreaterThan(8.3e-17);
    expect(tau).toBeLessThan(8.56e-17);
  });

  it('gives the same width for every number of colours once the quark charges cancel the anomalies', () => {
    const three = pionTwoPhotonWidth(3);
    for (const nc of [1, 3, 5, 7]) {
      const charges = electricCharges(solveHypercharges(nc), nc);
      expect(pionTwoPhotonWidth(nc, fvalue(charges.up), fvalue(charges.down))).toBeCloseTo(three, 9);
    }
  });

  it('turns the neutron dipole bound into a bound on theta', () => {
    expect(thetaBound()).toBeCloseTo(1.8e-10, 20);
    expect(neutronEdm(thetaBound())).toBeCloseTo(NEUTRON_EDM_BOUND, 36);
    expect(neutronEdm(-1e-3)).toBeCloseTo(1e-19, 30);
  });
});
