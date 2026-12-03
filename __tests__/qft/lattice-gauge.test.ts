import { describe, expect, it, vi } from 'vitest';
import { makeRng, meanAndError } from '@/lib/qft/numerics';
import {
  HBAR_C_MEV_FM,
  Z2_3D_CRITICAL_BETA,
  advanceCreutzScan,
  advancePolyakovScan,
  advanceSu2Sim,
  advanceZ2Scan,
  besselI,
  creutzEstimate,
  creutzPoint,
  creutzRatio,
  hasSignal,
  latticeSpacingFm,
  logLoopEstimate,
  loopEstimate,
  makeCreutzScan,
  makeGaugeLattice,
  makeLoopSeries,
  makePolyakovScan,
  makeSu2Sim,
  makeZ2Scan,
  plaquetteCount,
  polyakovSummary,
  potentialEstimate,
  quatMul,
  quatNormalise,
  randomSu2,
  recordLoops,
  sampleHeatBathTrace,
  su2Action,
  su2AsymptoticScaling,
  su2AveragePlaquette,
  su2Cold,
  su2Hot,
  su2LoopAverages,
  su2Plaquette,
  su2Plaquette2D,
  su2ScalingGuide,
  su2PolyakovLoops,
  su2RandomGaugeTransform,
  su2StrongCouplingTension,
  su2Update,
  su2WilsonLoop,
  z2Action,
  z2AveragePlaquette,
  z2Cold,
  z2Frustrated,
  z2GaugeTransform,
  z2Hot,
  z2Loop2D,
  z2LoopAverages,
  z2Plaquette,
  z2PolyakovLoop,
  z2RandomGaugeTransform,
  z2StrongCouplingPlaquette,
  z2Sweep,
  z2WeakCouplingPlaquette,
  z2WilsonLoop,
  type Estimate,
  type GaugeLattice,
  type LoopSeries,
  type Su2UpdateKind,
} from '@/lib/qft/lattice-gauge';

vi.setConfig({ testTimeout: 30_000 });

/** |measured − expected| in units of the standard error (plus an optional systematic allowance). */
function pull(e: Estimate, expected: number, allowance = 0): number {
  return Math.max(0, Math.abs(e.value - expected) - allowance) / e.error;
}

/** The 2 × 2 complex matrix a₀ + i a·σ as [re00, im00, re01, im01, re10, im10, re11, im11]. */
function matrix(q: ArrayLike<number>): number[] {
  return [q[0], q[3], q[2], q[1], -q[2], q[1], q[0], -q[3]];
}

function matMul(a: number[], b: number[]): number[] {
  const out = new Array<number>(8).fill(0);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        const ar = a[2 * (2 * i + k)];
        const ai = a[2 * (2 * i + k) + 1];
        const br = b[2 * (2 * k + j)];
        const bi = b[2 * (2 * k + j) + 1];
        out[2 * (2 * i + j)] += ar * br - ai * bi;
        out[2 * (2 * i + j) + 1] += ar * bi + ai * br;
      }
    }
  }
  return out;
}

/** Run an SU(2) simulation and record its loops after thermalisation. */
function su2Loops(dims: number[], beta: number, seed: number, maxLen: number, thermalisation: number, measurements: number): LoopSeries {
  const sim = makeSu2Sim(dims, beta, seed);
  const series = makeLoopSeries(maxLen, measurements);
  while (sim.updates < thermalisation + measurements) {
    if (advanceSu2Sim(sim, sim.lat.volume) && sim.updates > thermalisation) {
      recordLoops(series, su2LoopAverages(sim.lat, sim.links, maxLen));
    }
  }
  return series;
}

function z2Loops(lat: GaugeLattice, beta: number, seed: number, maxLen: number, thermalisation: number, measurements: number): LoopSeries {
  const rng = makeRng(seed);
  const links = z2Hot(lat, rng);
  const series = makeLoopSeries(maxLen, measurements);
  for (let i = 0; i < thermalisation + measurements; i++) {
    z2Sweep(lat, links, beta, rng);
    if (i >= thermalisation) recordLoops(series, z2LoopAverages(lat, links, maxLen));
  }
  return series;
}

describe('lattice geometry', () => {
  it('has neighbours that undo each other and wrap round', () => {
    const lat = makeGaugeLattice([3, 4, 2]);
    expect(lat.volume).toBe(24);
    expect(plaquetteCount(lat)).toBe(72);
    for (let site = 0; site < lat.volume; site++) {
      for (let mu = 0; mu < 3; mu++) {
        expect(lat.down[lat.up[site * 3 + mu] * 3 + mu]).toBe(site);
        let x = site;
        for (let i = 0; i < lat.dims[mu]; i++) x = lat.up[x * 3 + mu];
        expect(x).toBe(site);
      }
    }
  });
});

describe('quaternions as SU(2)', () => {
  it('multiply like the 2 × 2 matrices a₀ + i a·σ', () => {
    const rng = makeRng(1);
    const a = [0, 0, 0, 0];
    const b = [0, 0, 0, 0];
    const c = [0, 0, 0, 0];
    for (let trial = 0; trial < 200; trial++) {
      randomSu2(rng, a);
      randomSu2(rng, b);
      quatMul(a, 0, b, 0, c, 0);
      const expected = matMul(matrix(a), matrix(b));
      const got = matrix(c);
      for (let k = 0; k < 8; k++) expect(got[k]).toBeCloseTo(expected[k], 13);
      // Unitary with determinant 1: |c|² = 1.
      expect(c[0] ** 2 + c[1] ** 2 + c[2] ** 2 + c[3] ** 2).toBeCloseTo(1, 13);
    }
  });

  it('stay on the group through 10⁵ products when renormalised', () => {
    const rng = makeRng(2);
    const w = [1, 0, 0, 0];
    const g = [0, 0, 0, 0];
    for (let i = 0; i < 100_000; i++) {
      randomSu2(rng, g);
      quatMul(w, 0, g, 0, w, 0);
      if (i % 100 === 99) quatNormalise(w);
    }
    expect(Math.abs(w[0] ** 2 + w[1] ** 2 + w[2] ** 2 + w[3] ** 2 - 1)).toBeLessThan(1e-13);
  });

  it('draws the heat-bath trace from √(1 − a²) e^(αa), by either method', () => {
    // ⟨a₀⟩ = I₂(α) / I₁(α) for that density.
    const rng = makeRng(3);
    for (const alpha of [0, 0.7, 1.9, 2.1, 6]) {
      const xs = Float64Array.from({ length: 40_000 }, () => sampleHeatBathTrace(alpha, rng));
      const m = meanAndError(xs, 40);
      const exact = alpha === 0 ? 0 : besselI(2, alpha) / besselI(1, alpha);
      expect(Math.abs(m.mean - exact) / m.error).toBeLessThan(4.5);
    }
  });
});

describe('gauge invariance', () => {
  it('Z₂: a gauge transformation changes links but no plaquette, loop or action, exactly', () => {
    for (const dims of [[6, 6], [4, 4, 4]]) {
      const lat = makeGaugeLattice(dims);
      const rng = makeRng(4);
      const links = z2Hot(lat, rng);
      for (let i = 0; i < 3; i++) z2Sweep(lat, links, 0.6, rng);
      const before = links.slice();
      const loops = z2LoopAverages(lat, links, 3).slice();
      const action = z2Action(lat, links, 0.6);
      const frustrated = z2Frustrated(lat, links);
      const polyakov = Array.from({ length: lat.volume }, (_, s) => z2PolyakovLoop(lat, links, s, lat.nd - 1));
      const single = z2WilsonLoop(lat, links, 5, 0, 1, 2, 3);

      z2GaugeTransform(lat, links, 7);
      let changed = 0;
      for (let i = 0; i < links.length; i++) if (links[i] !== before[i]) changed++;
      expect(changed).toBe(2 * lat.nd);
      expect(z2Frustrated(lat, links)).toBe(frustrated);

      z2RandomGaugeTransform(lat, links, rng);
      expect(Array.from(links)).not.toEqual(Array.from(before));
      expect(Array.from(z2LoopAverages(lat, links, 3))).toEqual(Array.from(loops));
      expect(z2Action(lat, links, 0.6)).toBe(action);
      expect(z2WilsonLoop(lat, links, 5, 0, 1, 2, 3)).toBe(single);
      for (let s = 0; s < lat.volume; s++) expect(z2PolyakovLoop(lat, links, s, lat.nd - 1)).toBe(polyakov[s]);
    }
  });

  it('Z₂: flipping one link changes exactly 2(d − 1) plaquettes', () => {
    for (const dims of [[6, 6], [4, 4, 4]]) {
      const lat = makeGaugeLattice(dims);
      const links = z2Cold(lat);
      links[9] = -1;
      expect(z2Frustrated(lat, links)).toBe(2 * (lat.nd - 1));
      expect(z2AveragePlaquette(lat, links)).toBeCloseTo(1 - (4 * (lat.nd - 1)) / plaquetteCount(lat), 14);
    }
  });

  it('Z₂: a Wilson loop is the product of the plaquettes inside it', () => {
    const lat = makeGaugeLattice([8, 8]);
    const rng = makeRng(5);
    const links = z2Hot(lat, rng);
    for (const [site, R, T] of [[0, 2, 3], [11, 4, 1], [30, 3, 3]]) {
      let product = 1;
      for (let i = 0; i < R; i++) {
        for (let j = 0; j < T; j++) {
          let x = site;
          for (let k = 0; k < i; k++) x = lat.up[x * 2];
          for (let k = 0; k < j; k++) x = lat.up[x * 2 + 1];
          product *= z2Plaquette(lat, links, x, 0, 1);
        }
      }
      expect(z2WilsonLoop(lat, links, site, 0, 1, R, T)).toBe(product);
    }
  });

  it('SU(2): the action, every Wilson loop and every Polyakov loop are unchanged to 1e-12', () => {
    const lat = makeGaugeLattice([4, 4, 4, 2]);
    const rng = makeRng(6);
    const links = su2Hot(lat, rng);
    for (let i = 0; i < 3; i++) su2Update(lat, links, 2.2, rng);
    const before = links.slice();
    const loops = su2LoopAverages(lat, links, 2).slice();
    const action = su2Action(lat, links, 2.2);
    const local = new Float64Array(64);
    const polyakov = su2PolyakovLoops(lat, links, local);
    const localBefore = local.slice();
    const single = su2WilsonLoop(lat, links, 9, 1, 3, 2, 1);

    su2RandomGaugeTransform(lat, links, rng);
    let moved = 0;
    for (let i = 0; i < links.length; i++) moved = Math.max(moved, Math.abs(links[i] - before[i]));
    expect(moved).toBeGreaterThan(0.5);
    const after = su2LoopAverages(lat, links, 2);
    for (let k = 0; k < 4; k++) expect(Math.abs(after[k] - loops[k])).toBeLessThan(1e-12);
    expect(Math.abs(su2Action(lat, links, 2.2) - action)).toBeLessThan(1e-10);
    expect(Math.abs(su2PolyakovLoops(lat, links, local) - polyakov)).toBeLessThan(1e-12);
    for (let s = 0; s < 64; s++) expect(Math.abs(local[s] - localBefore[s])).toBeLessThan(1e-12);
    expect(Math.abs(su2WilsonLoop(lat, links, 9, 1, 3, 2, 1) - single)).toBeLessThan(1e-12);
  });

  it('SU(2): the shared-line loop averages equal loops multiplied out link by link', () => {
    const lat = makeGaugeLattice([4, 3, 4]);
    const rng = makeRng(7);
    const links = su2Hot(lat, rng);
    const fast = su2LoopAverages(lat, links, 2);
    for (const [R, T] of [[1, 1], [1, 2], [2, 2]]) {
      let sum = 0;
      for (let x = 0; x < lat.volume; x++) {
        for (let mu = 0; mu < 3; mu++) {
          for (let nu = mu + 1; nu < 3; nu++) {
            sum += su2WilsonLoop(lat, links, x, mu, nu, R, T) + su2WilsonLoop(lat, links, x, mu, nu, T, R);
          }
        }
      }
      expect(fast[(R - 1) * 2 + (T - 1)]).toBeCloseTo(sum / (2 * plaquetteCount(lat)), 13);
    }
    expect(su2Plaquette(lat, su2Cold(lat), 0, 0, 1)).toBe(1);
    expect(su2Action(lat, su2Cold(lat), 2)).toBe(0);
  });

  it('SU(2): overrelaxation leaves the action unchanged and keeps links on the group', () => {
    const lat = makeGaugeLattice([4, 4, 4, 4]);
    const rng = makeRng(8);
    const links = su2Hot(lat, rng);
    for (let i = 0; i < 5; i++) su2Update(lat, links, 2.3, rng);
    const action = su2Action(lat, links, 2.3);
    const before = links.slice();
    for (let i = 0; i < 20; i++) su2Update(lat, links, 2.3, rng, 'overrelax');
    expect(Math.abs(su2Action(lat, links, 2.3) - action)).toBeLessThan(1e-8);
    let moved = 0;
    let offGroup = 0;
    for (let i = 0; i < links.length; i += 4) {
      moved = Math.max(moved, Math.abs(links[i] - before[i]));
      offGroup = Math.max(offGroup, Math.abs(links[i] ** 2 + links[i + 1] ** 2 + links[i + 2] ** 2 + links[i + 3] ** 2 - 1));
    }
    expect(moved).toBeGreaterThan(0.1);
    expect(offGroup).toBeLessThan(1e-12);
  });
});

describe('Z₂ gauge theory against exact results', () => {
  it('two dimensions: ⟨W(R, T)⟩ = (tanh β)^(RT), the area law', () => {
    // 16 × 16 plaquettes: the finite-volume correction is below 1e-30 here.
    const beta = 0.7;
    const series = z2Loops(makeGaugeLattice([16, 16]), beta, 11, 3, 200, 6000);
    for (const [R, T] of [[1, 1], [1, 2], [2, 2], [1, 3], [2, 3], [3, 3]]) {
      const w = loopEstimate(series, R, T);
      expect(z2Loop2D(beta, R * T, 256)).toBeCloseTo(Math.tanh(beta) ** (R * T), 12);
      expect(pull(w, Math.tanh(beta) ** (R * T))).toBeLessThan(4.5);
    }
    // Loops of equal area and different shape agree: it is the area that counts.
    const thin = logLoopEstimate(series, 1, 2);
    expect(pull(thin, -2 * Math.log(Math.tanh(beta)))).toBeLessThan(4.5);
  });

  it('two dimensions on a small torus: the finite-volume formula, not the infinite-volume one', () => {
    // 4 × 4: the 16 plaquettes multiply to +1, which raises W(2, 2) by about 7% at β = 1.
    const beta = 1;
    const series = z2Loops(makeGaugeLattice([4, 4]), beta, 12, 2, 200, 40_000);
    const w = loopEstimate(series, 2, 2);
    const finite = z2Loop2D(beta, 4, 16);
    const infinite = z2Loop2D(beta, 4);
    expect(finite / infinite).toBeGreaterThan(1.05);
    expect(pull(w, finite)).toBeLessThan(4.5);
    expect(pull(w, infinite)).toBeGreaterThan(6);
  });

  it('three dimensions: the plaquette follows the strong- and weak-coupling expansions', () => {
    const lat = makeGaugeLattice([8, 8, 8]);
    const strong = loopEstimate(z2Loops(lat, 0.3, 13, 1, 100, 1500), 1, 1);
    // The neglected terms are O(t⁹) ≈ 2e-5 at β = 0.3.
    expect(pull(strong, z2StrongCouplingPlaquette(0.3, 3), 1e-4)).toBeLessThan(4.5);
    // The correction to the leading term is visible: t alone is not enough.
    expect(z2StrongCouplingPlaquette(0.3, 3) - Math.tanh(0.3)).toBeGreaterThan(0.003);
    const weak = loopEstimate(z2Loops(lat, 1.1, 14, 1, 300, 1500), 1, 1);
    expect(pull(weak, z2WeakCouplingPlaquette(1.1, 3), 2e-4)).toBeLessThan(4.5);
    expect(Z2_3D_CRITICAL_BETA).toBeCloseTo(0.7614, 4);
  });

  it('three dimensions: equal-perimeter loops go from area-law to perimeter-law decay across the transition', () => {
    const betas = [0.4, 1.0];
    const scan = makeZ2Scan({ dims: [8, 8, 8], betas, thermalisation: 300, measurements: 2500, seed: 15 });
    let guard = 0;
    while (!advanceZ2Scan(scan, 500)) expect(guard++).toBeLessThan(100);
    expect(scan.work).toBe(scan.totalWork);
    const [confined, deconfined] = scan.results;
    // 2 × 2 against 1 × 3: areas 4 and 3, perimeters 8 and 8.
    expect(Math.abs(confined!.ratio.value - 4 / 3)).toBeLessThan(0.04 + 4.5 * confined!.ratio.error);
    expect(Math.abs(deconfined!.ratio.value - 1)).toBeLessThan(0.04 + 4.5 * deconfined!.ratio.error);
    expect(confined!.plaquette.value).toBeLessThan(0.45);
    expect(deconfined!.plaquette.value).toBeGreaterThan(0.99);
  });
});

describe('SU(2) gauge theory against exact results', () => {
  it('modified Bessel functions', () => {
    expect(besselI(0, 1)).toBeCloseTo(1.2660658777520084, 13);
    expect(besselI(1, 2)).toBeCloseTo(1.5906368546373291, 13);
    expect(besselI(2, 2)).toBeCloseTo(0.6889484476987382, 13);
    // Recurrence I₀ − I₂ = (2/x) I₁.
    expect(besselI(0, 3.7) - besselI(2, 3.7)).toBeCloseTo((2 / 3.7) * besselI(1, 3.7), 12);
    // Small β: I₂/I₁ → β/4.
    expect(su2Plaquette2D(0.01)).toBeCloseTo(0.0025, 7);
  });

  it('two dimensions: ⟨½ Tr U_p⟩ = I₂(β)/I₁(β) and loops obey the area law with that base', () => {
    // 12 × 12: corrections from the torus are of relative order (I₃/I₁)^144, far below the errors.
    const beta = 2;
    const series = su2Loops([12, 12], beta, 21, 3, 100, 2500);
    const base = su2Plaquette2D(beta);
    expect(base).toBeCloseTo(0.43312742672231, 12);
    for (const [R, T] of [[1, 1], [1, 2], [2, 2], [1, 3], [2, 3]]) {
      expect(pull(loopEstimate(series, R, T), base ** (R * T))).toBeLessThan(4.5);
    }
    // Every Creutz ratio is the same string tension, −ln of the base.
    expect(pull(creutzEstimate(series, 2, 2), -Math.log(base))).toBeLessThan(4.5);
    expect(pull(potentialEstimate(series, 2, 1), -2 * Math.log(base))).toBeLessThan(4.5);
  });

  it('four dimensions at strong coupling: ⟨½ Tr U_p⟩ ≈ β/4 at β = 0.4', () => {
    const series = su2Loops([4, 4, 4, 4], 0.4, 22, 1, 30, 400);
    const p = loopEstimate(series, 1, 1);
    expect(Math.abs(p.value - 0.1)).toBeLessThan(0.02 * 0.1 + 4.5 * p.error);
  });

  it('four dimensions at β = 2.2 on a 4⁴ lattice: the plaquette is 0.575 ± 0.01', () => {
    // Measured here: 0.574–0.577 on 4⁴ from hot and cold starts. Large lattices
    // give about 0.569; the small volume raises it slightly.
    const series = su2Loops([4, 4, 4, 4], 2.2, 23, 1, 60, 400);
    const p = loopEstimate(series, 1, 1);
    expect(p.value).toBeGreaterThan(0.565);
    expect(p.value).toBeLessThan(0.585);
    expect(p.error).toBeLessThan(0.004);
  });

  it('hot and cold starts, heat bath and Metropolis all reach the same plaquette', () => {
    const beta = 1.8;
    const run = (start: 'hot' | 'cold', kind: Su2UpdateKind, sweeps: number, seed: number): Estimate => {
      const sim = makeSu2Sim([4, 4, 4, 4], beta, seed, start);
      const xs: number[] = [];
      for (let i = 0; i < sweeps; i++) {
        su2Update(sim.lat, sim.links, beta, sim.rng, kind);
        if (i >= sweeps / 5) xs.push(su2AveragePlaquette(sim.lat, sim.links));
      }
      const m = meanAndError(xs, 20);
      return { value: m.mean, error: m.error };
    };
    const hot = run('hot', 'heatbath', 500, 31);
    const cold = run('cold', 'heatbath', 500, 32);
    const metropolis = run('cold', 'metropolis', 1500, 33);
    const differ = (a: Estimate, b: Estimate) => Math.abs(a.value - b.value) / Math.hypot(a.error, b.error);
    expect(differ(hot, cold)).toBeLessThan(4.5);
    expect(differ(hot, metropolis)).toBeLessThan(4.5);
    expect(hot.error).toBeLessThan(0.003);
    expect(metropolis.error).toBeLessThan(0.004);
  });

  it('Creutz ratios at small β match the strong-coupling string tension −ln(β/4)', () => {
    const beta = 1;
    const series = su2Loops([4, 4, 4, 4], beta, 24, 2, 30, 1200);
    const leading = su2StrongCouplingTension(beta);
    expect(leading).toBeCloseTo(Math.log(4), 12);
    // Higher orders of the expansion shift the ratios by a few per cent at β = 1.
    for (const [R, T] of [[1, 1], [1, 2]]) {
      const chi = creutzEstimate(series, R, T);
      expect(Math.abs(chi.value - leading)).toBeLessThan(0.05 * leading + 4.5 * chi.error);
    }
    const point = creutzPoint(series, beta);
    expect(point.chi[0].value).toBeCloseTo(-Math.log(point.plaquette.value), 10);
    expect(point.signal[0]).toBe(true);
  });

  it('the Creutz ratio cancels perimeter and constant terms exactly', () => {
    const W = (R: number, T: number) => Math.exp(-0.21 * R * T - 0.4 * (R + T) - 0.3);
    expect(creutzRatio(W, 3, 3)).toBeCloseTo(0.21, 12);
    expect(creutzRatio(W, 2, 4)).toBeCloseTo(0.21, 12);
    expect(hasSignal({ value: 0.01, error: 0.002 })).toBe(true);
    expect(hasSignal({ value: 0.003, error: 0.002 })).toBe(false);
    expect(hasSignal({ value: NaN, error: NaN })).toBe(false);
  });

  it('a Creutz scan shows the string tension falling as β rises', () => {
    const config = { dims: [4, 4, 4, 4], betas: [1.6, 2.4], thermalisation: 20, measurements: 150, maxLen: 2, seed: 25 };
    const scan = makeCreutzScan(config);
    let guard = 0;
    while (!advanceCreutzScan(scan, 100)) expect(guard++).toBeLessThan(100_000);
    expect(scan.work).toBe(scan.totalWork);
    const [strong, weak] = scan.results;
    expect(strong!.chi[1].value).toBeGreaterThan(2 * weak!.chi[1].value);
    expect(strong!.chi[1].error).toBeGreaterThan(0);
    // The same seed gives the same numbers.
    const again = makeCreutzScan(config);
    while (!advanceCreutzScan(again, 257));
    expect(again.results[1]!.chi[1].value).toBe(weak!.chi[1].value);
  });

  it('asymptotic scaling and the conversion to femtometres', () => {
    // d ln(aΛ)²/dβ = −6π²/11 + (102/121)/β.
    const h = 1e-5;
    const slope = (Math.log(su2AsymptoticScaling(2.5 + h)) - Math.log(su2AsymptoticScaling(2.5 - h))) / (2 * h);
    expect(slope).toBeCloseTo((-6 * Math.PI ** 2) / 11 + 102 / 121 / 2.5, 6);
    // With Creutz's normalisation the guide passes through the ratios measured
    // on an 8⁴ lattice: χ(4, 4) = 0.20(4) at β = 2.3 and 0.070(7) at β = 2.5.
    expect(su2ScalingGuide(2.3)).toBeCloseTo(0.207, 2);
    expect(su2ScalingGuide(2.5)).toBeCloseTo(0.076, 2);
    expect(HBAR_C_MEV_FM).toBeCloseTo(197.327, 3);
    expect(latticeSpacingFm(1)).toBeCloseTo(197.327 / 440, 12);
    expect(latticeSpacingFm(0.04)).toBeCloseTo(0.2 * (197.327 / 440), 12);
  });
});

describe('finite temperature', () => {
  it('the Polyakov loop is small at β = 1.4 and large at β = 2.4 for N_t = 2', () => {
    const scan = makePolyakovScan({ dims: [6, 6, 6, 2], betas: [1.4, 2.4], thermalisation: 60, measurements: 300, seed: 41 });
    let guard = 0;
    while (!advancePolyakovScan(scan, 432)) expect(guard++).toBeLessThan(10_000);
    expect(scan.work).toBe(scan.totalWork);
    const [confined, deconfined] = scan.results;
    expect(confined!.absP.value).toBeLessThan(0.1);
    expect(deconfined!.absP.value).toBeGreaterThan(0.5);
    expect(deconfined!.absP.value - confined!.absP.value).toBeGreaterThan(20 * Math.hypot(confined!.absP.error, deconfined!.absP.error));
  });

  it('summarises a series of Polyakov loops', () => {
    const series = Float64Array.from({ length: 400 }, (_, i) => (i % 2 ? 0.5 : -0.5));
    const s = polyakovSummary(series, 100);
    expect(s.absP.value).toBeCloseTo(0.5, 12);
    expect(s.susceptibility.value).toBeCloseTo(0, 10);
    expect(Number.isNaN(polyakovSummary([0.1], 100).absP.value)).toBe(true);
  });
});
