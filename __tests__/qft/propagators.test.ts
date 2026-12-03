import { describe, expect, it } from 'vitest';
import { cabs, cabs2 } from '@/lib/qft/complex';
import { makeRng } from '@/lib/qft/numerics';
import { freePropagator } from '@/lib/qft/scalar-lattice';
import {
  ALL_CHANNELS,
  HBAR_C_MEV_FM,
  applyStaticOperator,
  bornAmplitude,
  boost,
  breitWigner,
  centreOfMassMomenta,
  channelPropagators,
  contactAmplitude,
  differentialCrossSection,
  exchangePotential,
  fieldEnergy,
  forceRangeFm,
  fullWidthHalfMaximum,
  interactionEnergy,
  lifetimeSeconds,
  mandelstam,
  mandelstamFromMomenta,
  minkowskiDot,
  momentumTransfer,
  pairEnergy,
  periodicDistance,
  poleOffset,
  propagatorDenominator,
  propagatorInTime,
  propagatorInTimeNumeric,
  propagatorIntegrand,
  propagatorPoles,
  propagatorResidues,
  rutherfordCrossSection,
  scatteringLength,
  solveStatic,
  sourceDensity,
  staticGreen,
  survivalAmplitude,
  tChannelTotalCrossSection,
  totalCrossSection,
  treeAmplitude,
  unstablePole,
  yukawa2D,
  yukawa3D,
  yukawaFourier,
  yukawaFourierNumeric,
  type ExchangeTheory,
  type FourVector,
  type StaticSource,
} from '@/lib/qft/propagators';

const N = 32;

describe('static sources on a lattice', () => {
  it('the FFT solution satisfies (−∇² + m²) φ = J for random sources', () => {
    const rng = makeRng(11);
    for (const m2 of [0.01, 0.25, 1.7]) {
      const J = new Float64Array(N * N);
      for (let i = 0; i < J.length; i++) J[i] = rng.gaussian();
      const phi = solveStatic(N, m2, J);
      const back = applyStaticOperator(N, m2, phi);
      let worst = 0;
      for (let i = 0; i < J.length; i++) worst = Math.max(worst, Math.abs(back[i] - J[i]));
      expect(worst).toBeLessThan(1e-10);
    }
  });

  it('with m = 0 it solves the Poisson equation for neutral sources, with zero average field', () => {
    const J = sourceDensity(N, [
      { x: 5, y: 7, charge: 1 },
      { x: 20, y: 9, charge: -1 },
    ]);
    const phi = solveStatic(N, 0, J);
    const back = applyStaticOperator(N, 0, phi);
    let worst = 0;
    let sum = 0;
    for (let i = 0; i < J.length; i++) {
      worst = Math.max(worst, Math.abs(back[i] - J[i]));
      sum += phi[i];
    }
    expect(worst).toBeLessThan(1e-10);
    expect(Math.abs(sum)).toBeLessThan(1e-9);
  });

  it('the Green’s function is the exact lattice propagator', () => {
    const m2 = 0.09;
    const G = staticGreen(N, m2);
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [3, 4],
      [16, 0],
      [9, 30],
    ]) {
      expect(G[x + N * y]).toBeCloseTo(freePropagator([N, N], m2, [x, y]), 11);
    }
  });

  it('the solved field minimises the energy', () => {
    const rng = makeRng(3);
    const m2 = 0.2;
    const J = sourceDensity(N, [
      { x: 4, y: 4, charge: 1 },
      { x: 12, y: 9, charge: -2 },
    ]);
    const phi = solveStatic(N, m2, J);
    const e0 = fieldEnergy(N, m2, phi, J);
    // E = −½ Σ J φ at the minimum.
    let half = 0;
    for (let i = 0; i < J.length; i++) half -= 0.5 * J[i] * phi[i];
    expect(e0).toBeCloseTo(half, 10);
    for (let trial = 0; trial < 5; trial++) {
      const other = Float64Array.from(phi, (v) => v + 0.01 * rng.gaussian());
      expect(fieldEnergy(N, m2, other, J)).toBeGreaterThan(e0);
    }
  });

  it('the energy of two sources computed from fields is −g₁g₂ G(r)', () => {
    const m2 = 0.16;
    const G = staticGreen(N, m2);
    const cases: [StaticSource, StaticSource][] = [
      [{ x: 3, y: 5, charge: 1 }, { x: 9, y: 5, charge: 1 }],
      [{ x: 3, y: 5, charge: 1.5 }, { x: 7, y: 12, charge: -2 }],
      [{ x: 30, y: 1, charge: 1 }, { x: 2, y: 31, charge: 1 }],
    ];
    for (const [a, b] of cases) {
      const fromFields = interactionEnergy(N, m2, [a, b]);
      const dx = (((b.x - a.x) % N) + N) % N;
      const dy = (((b.y - a.y) % N) + N) % N;
      const exact = -a.charge * b.charge * freePropagator([N, N], m2, [dx, dy]);
      expect(fromFields).toBeCloseTo(exact, 10);
      expect(pairEnergy(N, G, a, b)).toBeCloseTo(exact, 10);
    }
  });

  it('like charges attract by scalar exchange and repel by vector exchange', () => {
    const m2 = 0.16;
    const like: StaticSource[] = [
      { x: 3, y: 5, charge: 1 },
      { x: 8, y: 5, charge: 1 },
    ];
    const unlike: StaticSource[] = [like[0], { ...like[1], charge: -1 }];
    expect(interactionEnergy(N, m2, like, 'scalar')).toBeLessThan(0);
    expect(interactionEnergy(N, m2, like, 'vector')).toBeGreaterThan(0);
    expect(interactionEnergy(N, m2, unlike, 'scalar')).toBeGreaterThan(0);
    expect(interactionEnergy(N, m2, unlike, 'vector')).toBeLessThan(0);
    expect(interactionEnergy(N, m2, like, 'vector')).toBeCloseTo(-interactionEnergy(N, m2, like, 'scalar'), 12);
    // Attraction grows as the sources approach.
    const closer = [like[0], { ...like[1], x: 5 }];
    expect(interactionEnergy(N, m2, closer)).toBeLessThan(interactionEnergy(N, m2, like));
  });

  it('interaction energies of several sources add in pairs', () => {
    const m2 = 0.3;
    const G = staticGreen(N, m2);
    const sources: StaticSource[] = [
      { x: 3, y: 5, charge: 1 },
      { x: 10, y: 8, charge: -1 },
      { x: 20, y: 25, charge: 1 },
    ];
    let pairs = 0;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) pairs += pairEnergy(N, G, sources[i], sources[j]);
    expect(interactionEnergy(N, m2, sources)).toBeCloseTo(pairs, 10);
  });

  it('the lattice propagator approaches the continuum K₀(mr)/(2π) at intermediate distances', () => {
    const n = 64;
    const m = 0.3;
    const G = staticGreen(n, m * m);
    for (const r of [4, 6, 10]) {
      const continuum = -yukawa2D(m, r);
      expect(Math.abs(G[r] - continuum) / continuum).toBeLessThan(0.02);
    }
    expect(yukawa2D(m, 5, 'vector')).toBeCloseTo(-yukawa2D(m, 5, 'scalar'), 14);
  });

  it('measures distance the short way round the lattice', () => {
    expect(periodicDistance(32, { x: 1, y: 1 }, { x: 31, y: 1 })).toBe(2);
    expect(periodicDistance(32, { x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});

describe('Yukawa and Coulomb potentials', () => {
  it('the numerical 3D Fourier transform of e^(−mr)/(4πr) is 1/(q² + m²)', () => {
    for (const m of [0.5, 1, 2]) {
      for (const q of [0, 0.3, 1, 2.5, 6]) {
        expect(Math.abs(yukawaFourierNumeric(m, q) - yukawaFourier(m, q))).toBeLessThan(1e-4);
      }
    }
  });

  it('Yukawa is Coulomb times e^(−mr), and Coulomb is the m = 0 case', () => {
    expect(yukawa3D(0, 2)).toBeCloseTo(-1 / (8 * Math.PI), 14);
    expect(yukawa3D(0.7, 2) / yukawa3D(0, 2)).toBeCloseTo(Math.exp(-1.4), 14);
    expect(yukawa3D(0.7, 2, 'vector')).toBeGreaterThan(0);
  });

  it('ranges in everyday units: pion 1.41 fm, W boson 0.0025 fm, photon infinite', () => {
    expect(HBAR_C_MEV_FM).toBeCloseTo(197.327, 3);
    expect(forceRangeFm(139.57)).toBeCloseTo(1.41, 2);
    expect(forceRangeFm(80400)).toBeCloseTo(0.0025, 4);
    expect(forceRangeFm(0)).toBe(Infinity);
    // Yukawa's estimate: a range of 1.4 fm needs about 270 electron masses.
    expect(HBAR_C_MEV_FM / 1.4 / 0.511).toBeGreaterThan(200);
  });
});

describe('the propagator in energy and time', () => {
  it('the imaginary part of 1/(E² − ω² + iε) is a spike of area π/(2ω) at each of E = ±ω', () => {
    const omega = 1.3;
    const eps = 0.01;
    expect(propagatorDenominator(omega, omega, eps).im).toBeCloseTo(-1 / eps, 8);
    expect(propagatorDenominator(omega, omega, eps).re).toBeCloseTo(0, 8);
    // Area under −Im near E = +ω.
    let area = 0;
    const h = 1e-4;
    for (let E = omega - 0.6; E < omega + 0.6; E += h) area -= propagatorDenominator(E, omega, eps).im * h;
    expect(area).toBeCloseTo(Math.PI / (2 * omega), 2);
    expect(propagatorDenominator(-0.4, omega, eps).im).toBeCloseTo(propagatorDenominator(0.4, omega, eps).im, 14);
  });

  it('each prescription puts the poles on the stated side of the axis', () => {
    const [fPlus, fMinus] = propagatorPoles('feynman', 1, 0.1);
    expect(fPlus.re).toBeGreaterThan(0);
    expect(fPlus.im).toBeLessThan(0);
    expect(fMinus.im).toBeGreaterThan(0);
    expect(-fPlus.im).toBeCloseTo(poleOffset(1, 0.1), 3);
    for (const pole of propagatorPoles('retarded', 1, 0.1)) expect(pole.im).toBeLessThan(0);
    for (const pole of propagatorPoles('advanced', 1, 0.1)) expect(pole.im).toBeGreaterThan(0);
    // The integrand really does blow up there.
    const [rPlus] = propagatorPoles('retarded', 1, 0.1);
    expect(cabs(propagatorIntegrand('retarded', rPlus.re, 1, 0.1))).toBeGreaterThan(
      5 * cabs(propagatorIntegrand('retarded', rPlus.re + 0.5, 1, 0.1)),
    );
  });

  it('the exact time-domain forms have the textbook ε → 0 limits', () => {
    const omega = 1.4;
    const eps = 1e-9;
    for (const t of [-3.1, -0.4, 0.7, 2.9]) {
      const F = propagatorInTime('feynman', t, omega, eps);
      expect(F.re).toBeCloseTo(Math.cos(omega * Math.abs(t)) / (2 * omega), 7);
      expect(F.im).toBeCloseTo(-Math.sin(omega * Math.abs(t)) / (2 * omega), 7);
      const R = propagatorInTime('retarded', t, omega, eps);
      expect(R.re).toBeCloseTo(0, 7);
      expect(R.im).toBeCloseTo(t > 0 ? -Math.sin(omega * t) / omega : 0, 7);
      const A = propagatorInTime('advanced', t, omega, eps);
      expect(A.im).toBeCloseTo(t < 0 ? Math.sin(omega * t) / omega : 0, 7);
    }
  });

  it('Feynman carries positive frequencies forward in time and negative ones backward', () => {
    const later = propagatorResidues('feynman', 2, 1, 0.05);
    expect(cabs(later.negative)).toBe(0);
    expect(cabs(later.positive)).toBeGreaterThan(0.3);
    const earlier = propagatorResidues('feynman', -2, 1, 0.05);
    expect(cabs(earlier.positive)).toBe(0);
    expect(cabs(earlier.negative)).toBeGreaterThan(0.3);
    const retarded = propagatorResidues('retarded', 2, 1, 0.05);
    expect(cabs(retarded.positive)).toBeGreaterThan(0.3);
    expect(cabs(retarded.negative)).toBeGreaterThan(0.3);
  });

  it('the numerical retarded propagator vanishes for t < 0', () => {
    const series = propagatorInTimeNumeric('retarded', 1, 0.2, 20);
    let worstBefore = 0;
    let largestAfter = 0;
    for (let i = 0; i < series.t.length; i++) {
      const size = Math.hypot(series.re[i], series.im[i]);
      if (series.t[i] < -1e-9) worstBefore = Math.max(worstBefore, size);
      else largestAfter = Math.max(largestAfter, size);
    }
    expect(worstBefore).toBeLessThan(1e-6);
    expect(largestAfter).toBeGreaterThan(0.5);
  });

  it('the numerical advanced propagator vanishes for t > 0', () => {
    const series = propagatorInTimeNumeric('advanced', 1.5, 0.3, 15);
    for (let i = 0; i < series.t.length; i++) {
      if (series.t[i] > 1e-9) expect(Math.hypot(series.re[i], series.im[i])).toBeLessThan(1e-6);
    }
  });

  it('the numerical transforms match the exact residues for all three prescriptions', () => {
    for (const prescription of ['feynman', 'retarded', 'advanced'] as const) {
      for (const [omega, eps] of [
        [1, 0.2],
        [2.2, 0.05],
      ]) {
        const series = propagatorInTimeNumeric(prescription, omega, eps, 12);
        expect(series.t.length).toBeGreaterThan(50);
        for (let i = 0; i < series.t.length; i += 3) {
          const exact = propagatorInTime(prescription, series.t[i], omega, eps);
          expect(Math.abs(series.re[i] - exact.re)).toBeLessThan(2e-4);
          expect(Math.abs(series.im[i] - exact.im)).toBeLessThan(2e-4);
        }
      }
    }
  });

  it('the numerical Feynman propagator matches e^(−iω|t|)/(2ω) to 1e-3 at small ε', () => {
    const omega = 1;
    const eps = 0.002;
    const series = propagatorInTimeNumeric('feynman', omega, eps, 0.9);
    // Damping e^(−ε|t|/2ω) is below 1e-3 for |t| < 0.9.
    for (let i = 0; i < series.t.length; i++) {
      const t = Math.abs(series.t[i]);
      expect(Math.abs(series.re[i] - Math.cos(omega * t) / (2 * omega))).toBeLessThan(1e-3);
      expect(Math.abs(series.im[i] + Math.sin(omega * t) / (2 * omega))).toBeLessThan(1e-3);
    }
  });
});

describe('unstable particles', () => {
  it('the Breit–Wigner full width at half maximum is Γ', () => {
    for (const [M, width] of [
      [91.1876, 2.4952],
      [1, 0.05],
      [3096.9, 0.0926],
    ]) {
      const measured = fullWidthHalfMaximum((E) => breitWigner(E, M, width), M - 6 * width, M + 6 * width);
      expect(Math.abs(measured - width) / width).toBeLessThan(0.01);
      expect(breitWigner(M, M, width)).toBeCloseTo(1, 12);
    }
  });

  it('the pole sits at M − iΓ/2 and the survival probability falls as e^(−Γt)', () => {
    const M = 91.1876;
    const width = 2.4952;
    const pole = unstablePole(M, width);
    expect(pole.re).toBeCloseTo(M, 1);
    expect(pole.im).toBeCloseTo(-width / 2, 3);
    const t = 1 / width;
    expect(cabs2(survivalAmplitude(t, M, width))).toBeCloseTo(Math.exp(-1), 3);
    expect(cabs2(survivalAmplitude(0, M, width))).toBe(1);
  });

  it('lifetimes: Z boson 2.64 × 10⁻²⁵ s, J/ψ 7.1 × 10⁻²¹ s', () => {
    expect(lifetimeSeconds(2495.2) / 1e-25).toBeCloseTo(2.64, 2);
    expect(lifetimeSeconds(0.0926) / 1e-21).toBeCloseTo(7.11, 2);
    expect(lifetimeSeconds(0)).toBe(Infinity);
  });
});

describe('two-to-two scattering', () => {
  const theory: ExchangeTheory = { m: 1, M: 2.5, g: 1.3, width: 0.2 };

  it('s + t + u = 4m² for random kinematics in random frames', () => {
    const rng = makeRng(17);
    for (let trial = 0; trial < 50; trial++) {
      const m = 0.2 + 2 * rng.uniform();
      const sqrtS = 2 * m + 5 * rng.uniform();
      const theta = Math.PI * rng.uniform();
      const direction: [number, number, number] = [rng.gaussian(), rng.gaussian(), rng.gaussian()];
      const norm = Math.hypot(...direction);
      const unit = direction.map((v) => v / norm) as [number, number, number];
      const rapidity = 1.5 * rng.gaussian();
      const momenta = centreOfMassMomenta(sqrtS, theta, m).map((p) => boost(p, rapidity, unit)) as [
        FourVector,
        FourVector,
        FourVector,
        FourVector,
      ];
      for (const p of momenta) expect(minkowskiDot(p, p)).toBeCloseTo(m * m, 8);
      for (let c = 0; c < 4; c++) {
        expect(momenta[0][c] + momenta[1][c]).toBeCloseTo(momenta[2][c] + momenta[3][c], 9);
      }
      const k = mandelstamFromMomenta(...momenta);
      expect(k.s + k.t + k.u).toBeCloseTo(4 * m * m, 8);
      const closed = mandelstam(sqrtS, theta, m);
      expect(k.s).toBeCloseTo(closed.s, 8);
      expect(k.t).toBeCloseTo(closed.t, 8);
      expect(k.u).toBeCloseTo(closed.u, 8);
    }
  });

  it('the amplitude is symmetric under t ↔ u, that is θ → π − θ', () => {
    for (const theta of [0.2, 0.9, 1.4]) {
      const a = treeAmplitude(mandelstam(3.1, theta, theory.m), theory);
      const b = treeAmplitude(mandelstam(3.1, Math.PI - theta, theory.m), theory);
      expect(a.re).toBeCloseTo(b.re, 12);
      expect(a.im).toBeCloseTo(b.im, 12);
      // A single channel on its own is not symmetric.
      const onlyT = { s: false, t: true, u: false };
      expect(differentialCrossSection(3.1, theta, theory, onlyT)).not.toBeCloseTo(
        differentialCrossSection(3.1, Math.PI - theta, theory, onlyT),
        6,
      );
    }
  });

  it('the amplitude is the sum of its channels', () => {
    const k = mandelstam(3.4, 0.8, theory.m);
    const d = channelPropagators(k, theory);
    const all = treeAmplitude(k, theory, ALL_CHANNELS);
    expect(all.re).toBeCloseTo(-(theory.g ** 2) * (d.s.re + d.t.re + d.u.re), 12);
    expect(all.im).toBeCloseTo(-(theory.g ** 2) * d.s.im, 12);
    expect(d.t.re).toBeCloseTo(1 / (k.t - theory.M ** 2), 14);
    expect(cabs(treeAmplitude(k, theory, { s: false, t: false, u: false }))).toBe(0);
  });

  it('massless t-channel exchange gives Rutherford’s 1/sin⁴(θ/2)', () => {
    const massless: ExchangeTheory = { m: 1, M: 0, g: 1, width: 0 };
    const onlyT = { s: false, t: true, u: false };
    for (const sqrtS of [2.05, 3, 9]) {
      const reference = differentialCrossSection(sqrtS, Math.PI / 2, massless, onlyT) * Math.sin(Math.PI / 4) ** 4;
      for (const theta of [0.1, 0.5, 1.2, 2, 3]) {
        const value = differentialCrossSection(sqrtS, theta, massless, onlyT) * Math.sin(theta / 2) ** 4;
        expect(Math.abs(value / reference - 1)).toBeLessThan(1e-6);
        expect(
          Math.abs(differentialCrossSection(sqrtS, theta, massless, onlyT) / rutherfordCrossSection(sqrtS, theta, massless) - 1),
        ).toBeLessThan(1e-10);
      }
    }
  });

  it('at low speed the t-channel amplitude equals the Born amplitude of the Yukawa potential', () => {
    const slow: ExchangeTheory = { m: 1, M: 0.4, g: 2, width: 0 };
    const onlyT = { s: false, t: true, u: false };
    const p = 0.1;
    const sqrtS = 2 * Math.sqrt(1 + p * p);
    for (const theta of [0.3, 1, 2, 3]) {
      const relativistic = scatteringLength(treeAmplitude(mandelstam(sqrtS, theta, slow.m), slow, onlyT), sqrtS);
      const born = bornAmplitude(sqrtS, theta, slow);
      expect(relativistic.im).toBeCloseTo(0, 14);
      expect(Math.abs(relativistic.re / born - 1)).toBeLessThan(0.01);
      expect(momentumTransfer(sqrtS, theta, 1)).toBeCloseTo(2 * p * Math.sin(theta / 2), 10);
    }
    // The potential is attractive, and of the Yukawa form with charge g/(2m).
    expect(exchangePotential(1.5, slow)).toBeCloseTo(-Math.exp(-0.6) / (4 * Math.PI * 1.5), 12);
    // Away from the slow limit the two part company.
    const fast = 6;
    const relativistic = scatteringLength(treeAmplitude(mandelstam(fast, 1, slow.m), slow, onlyT), fast);
    expect(Math.abs(relativistic.re / bornAmplitude(fast, 1, slow) - 1)).toBeGreaterThan(0.2);
  });

  it('a heavy exchanged particle gives a constant amplitude, +g²/M² per channel', () => {
    const heavy: ExchangeTheory = { m: 1, M: 60, g: 3, width: 0 };
    for (const theta of [0.2, 1.5, 2.8]) {
      const a = treeAmplitude(mandelstam(3, theta, heavy.m), heavy);
      expect(Math.abs(a.re / contactAmplitude(heavy) - 1)).toBeLessThan(0.005);
    }
    expect(contactAmplitude(heavy, { s: false, t: true, u: false })).toBeCloseTo(9 / 3600, 14);
  });

  it('the total cross-section integral matches the closed form for the t channel', () => {
    const onlyT = { s: false, t: true, u: false };
    for (const M of [0.05, 0.3, 1, 5]) {
      for (const sqrtS of [2.2, 4, 10]) {
        const th: ExchangeTheory = { m: 1, M, g: 1, width: 0 };
        const numeric = totalCrossSection(sqrtS, th, onlyT);
        expect(Math.abs(numeric / tChannelTotalCrossSection(sqrtS, th) - 1)).toBeLessThan(1e-5);
      }
    }
    expect(totalCrossSection(3, { m: 1, M: 0, g: 1, width: 0 }, onlyT)).toBe(Infinity);
  });

  it('the s channel is isotropic and peaks at √s = M with the width put in', () => {
    const onlyS = { s: true, t: false, u: false };
    const th: ExchangeTheory = { m: 1, M: 4, g: 1, width: 0.1 };
    expect(differentialCrossSection(3.7, 0.3, th, onlyS)).toBeCloseTo(differentialCrossSection(3.7, 2.1, th, onlyS), 14);
    // σ = ½ · 4π · dσ/dΩ for an isotropic distribution.
    expect(totalCrossSection(3.7, th, onlyS)).toBeCloseTo(2 * Math.PI * differentialCrossSection(3.7, 1, th, onlyS), 10);
    // s σ(√s) is the Breit–Wigner shape, of full width Γ.
    const shape = (e: number) => e * e * totalCrossSection(e, th, onlyS);
    const measured = fullWidthHalfMaximum(shape, 3.5, 4.5);
    expect(Math.abs(measured / th.width - 1)).toBeLessThan(0.01);
    expect(shape(4) / shape(4.05)).toBeCloseTo(1 / breitWigner(4.05, 4, 0.1), 6);
  });
});
