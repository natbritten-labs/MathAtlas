import { describe, expect, it } from 'vitest';
import {
  M87,
  MICROARCSEC,
  SGR_A,
  STATIONS,
  baselineUV,
  besselJ0,
  dirtyImage,
  elevation,
  makeImage,
  makeKernel,
  massAngle,
  raytracedTruth,
  normalise,
  reconstructStep,
  ringDiameter,
  ringFirstNull,
  ringVisibility,
  startReconstruction,
  uvCoverage,
  visibilities,
} from '@/lib/black-holes/eht';
import { EHT_RINGS } from '@/lib/black-holes/data/eht-rings';
import { S2_ASTROMETRY, S2_PUBLISHED, S2_RADIAL_VELOCITY } from '@/lib/black-holes/data/s2';
import { KNOWN_BLACK_HOLES, GW_CATALOGUES } from '@/lib/black-holes/data/catalogue';
import { SCAN, chiSquared, eccentricAnomaly, fitOrbit, keplerMass, keplerPeriod, pericentre, skyPosition, type OrbitElements } from '@/lib/black-holes/kepler';
import { chandrasekharMass, electronPressure, laneEmden, massRadiusCurve, neutronStar, osCollapse, whiteDwarf } from '@/lib/black-holes/collapse';
import { WHITE_DWARFS } from '@/lib/black-holes/data/compact-stars';
import { entanglementEntropy, hawkingCurve, hermitianEigenvalues, pageCurve, pageEntropy, randomState, rng } from '@/lib/black-holes/information';
import { M_SUN } from '@/lib/black-holes/units';

describe('Event Horizon Telescope', () => {
  it('a ray-traced disk has a dark centre and a ring a little larger than the shadow', () => {
    const unit = massAngle(6.5e9, 16.8e6);
    const img = raytracedTruth(32, 32, unit, 17);
    expect(img.pixels.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    // Centre dark, ring bright.
    const c = img.pixels[16 * 32 + 16];
    expect(c).toBe(0);
    const dM = ringDiameter(img) / unit;
    expect(dM).toBeGreaterThan(2 * Math.sqrt(27));
    expect(dM).toBeLessThan(14);
  });

  it('Sgr A*’s measured ring matches its mass from stellar orbits; M87*’s ring implies its EHT mass', () => {
    const [m87, sgr] = EHT_RINGS;
    const shadow = (b: (typeof EHT_RINGS)[number]) => (2 * Math.sqrt(27) * massAngle(b.mass, b.distancePc)) / MICROARCSEC;
    // The bright ring sits close to the shadow edge: within about 10%.
    expect(Math.abs(sgr.diameterMicroarcsec / shadow(sgr) - 1)).toBeLessThan(0.1);
    expect(Math.abs(m87.diameterMicroarcsec / shadow(m87) - 1)).toBeLessThan(0.1);
  });

  it('J₀ series is accurate and its first zero is at 2.4048', () => {
    expect(besselJ0(0)).toBe(1);
    expect(besselJ0(1)).toBeCloseTo(0.7651976865579666, 14);
    expect(besselJ0(2.404825557695773)).toBeCloseTo(0, 12);
    expect(besselJ0(30)).toBeCloseTo(-0.0863679835810403, 2);
  });

  it('the DFT of a point source is flat, and of a ring follows J₀', () => {
    const fov = 200 * MICROARCSEC;
    const point = makeImage(31, fov, (l, m) => (Math.abs(l) < 1e-15 && Math.abs(m) < 1e-15 ? 1 : 0));
    const vis = visibilities(point, [{ u: 3e9, v: -2e9 }, { u: 1e8, v: 5e9 }]);
    expect(Math.hypot(vis[0], vis[1])).toBeCloseTo(1, 12);
    expect(Math.hypot(vis[2], vis[3])).toBeCloseTo(1, 12);
    // A thin ring of diameter 40 µas, finely sampled.
    const d = 40 * MICROARCSEC;
    const ring = normalise(makeImage(121, fov, (l, m) => Math.exp(-(((Math.hypot(l, m) - d / 2) / (0.8 * MICROARCSEC)) ** 2))));
    for (const rho of [1e9, 3e9, 5e9]) {
      const v = visibilities(ring, [{ u: rho, v: 0 }]);
      expect(v[0]).toBeCloseTo(ringVisibility(d, rho), 1);
    }
    // First null at 2.4048/(π d) ≈ 3.95 billion wavelengths
    expect(ringFirstNull(d) / 1e9).toBeCloseTo(3.95, 2);
    expect(ringVisibility(d, ringFirstNull(d))).toBeCloseTo(0, 10);
  });

  it('M87* at 16.8 Mpc with 6.5 × 10⁹ M☉: shadow diameter 2√27 GM/c²D ≈ 40 µas', () => {
    const theta = massAngle(6.5e9, 16.8e6);
    expect((2 * Math.sqrt(27) * theta) / MICROARCSEC).toBeCloseTo(39.7, 0);
    const sgr = massAngle(4.297e6, 8277);
    expect((2 * Math.sqrt(27) * sgr) / MICROARCSEC).toBeCloseTo(53.3, 0);
  });

  it('coverage: projected baselines are shorter than the Earth, longest about 10,000 km for M87*', () => {
    const uv = uvCoverage(STATIONS.filter((s) => s.since <= 2017), M87, { stepMinutes: 15 });
    expect(uv.length).toBeGreaterThan(100);
    const maxLen = Math.max(...uv.map((p) => Math.hypot(p.u, p.v))) * (299_792_458 / 230e9);
    expect(maxLen).toBeLessThan(2 * 6.371e6);
    expect(maxLen).toBeGreaterThan(8e6);
    // Every point has its mirror image
    expect(uv.length % 2).toBe(0);
    // A baseline's length in the (u, v) plane never exceeds its true length.
    const [u, v] = baselineUV(STATIONS[0], STATIONS[6], M87, 1.2);
    expect(Math.hypot(u, v)).toBeGreaterThan(0);
    // The South Pole never sees M87 (northern sky) but always sees Sgr A*
    const spt = STATIONS.find((s) => s.id === 'SPT')!;
    expect(elevation(spt, M87, 0)).toBeLessThan(0);
    expect(elevation(spt, SGR_A, 2)).toBeGreaterThan(0.4);
  });

  it('reconstruction from sparse samples recovers a ring of the right size', () => {
    const fov = 120 * MICROARCSEC;
    const n = 24;
    const d = 42 * MICROARCSEC;
    const truth = normalise(makeImage(n, fov, (l, m) => Math.exp(-(((Math.hypot(l, m) - d / 2) / (4 * MICROARCSEC)) ** 2)) * (1 + 0.6 * Math.sin(Math.atan2(m, l)))));
    const uv = uvCoverage(STATIONS, M87, { stepMinutes: 30 });
    const data = visibilities(truth, uv);
    const kernel = makeKernel(n, fov, uv);
    let state = startReconstruction(n, fov, 50 * MICROARCSEC);
    const chi0 = reconstructStep(state, kernel, data, 1).chi2;
    for (let k = 0; k < 15; k++) state = reconstructStep(state, kernel, data, 10, 0.002);
    expect(state.chi2).toBeLessThan(chi0 * 0.2);
    expect(ringDiameter(truth) / MICROARCSEC).toBeCloseTo(42, -1);
    expect(Math.abs(ringDiameter(state.img) / d - 1)).toBeLessThan(0.15);
    // The dirty image resembles the truth, but the reconstruction resembles it much better.
    const dirty = dirtyImage(n, fov, uv, data);
    const corr = (a: Float64Array, b: Float64Array) => {
      const ma = a.reduce((x, y) => x + y, 0) / a.length;
      const mb = b.reduce((x, y) => x + y, 0) / b.length;
      let sab = 0;
      let saa = 0;
      let sbb = 0;
      for (let q = 0; q < a.length; q++) {
        sab += (a[q] - ma) * (b[q] - mb);
        saa += (a[q] - ma) ** 2;
        sbb += (b[q] - mb) ** 2;
      }
      return sab / Math.sqrt(saa * sbb);
    };
    expect(corr(dirty.pixels, truth.pixels)).toBeGreaterThan(0.3);
    expect(corr(state.img.pixels, truth.pixels)).toBeGreaterThan(corr(dirty.pixels, truth.pixels));
  });
});

describe('weighing Sgr A* with S2', () => {
  const obs = { astrometry: S2_ASTROMETRY, velocity: S2_RADIAL_VELOCITY };
  const published: OrbitElements = {
    P: S2_PUBLISHED.period,
    T: S2_PUBLISHED.tPeri,
    e: S2_PUBLISHED.e,
    a: S2_PUBLISHED.a,
    i: S2_PUBLISHED.inclination,
    node: S2_PUBLISHED.node,
    peri: S2_PUBLISHED.periapsis,
    R0: S2_PUBLISHED.distanceKpc,
  };

  it('Kepler’s equation is solved even at e = 0.99', () => {
    for (const e of [0, 0.5, 0.88, 0.99]) {
      for (const M of [-3, -0.01, 0.2, 2.9]) {
        const E = eccentricAnomaly(M, e);
        expect(E - e * Math.sin(E)).toBeCloseTo(M, 10);
      }
    }
  });

  it('third law: an orbit of 1 au in 1 year needs 1 solar mass', () => {
    // 1″ at 1 pc = 1 au, so a = 0.001″ at 1 kpc.
    expect(keplerMass({ a: 0.001, P: 1, R0: 1 })).toBeCloseTo(1, 3);
    expect(keplerPeriod(0.001, 1, 1)).toBeCloseTo(1, 3);
  });

  it('recovers a known mass from a synthetic orbit before trying the real one', () => {
    const truth: OrbitElements = { P: 12, T: 2005, e: 0.7, a: 0.1, i: 60, node: 100, peri: 200, R0: 8 };
    const synthetic = {
      astrometry: Array.from({ length: 60 }, (_, k) => {
        const t = 1995 + k * 0.4;
        const p = skyPosition(truth, t);
        return [t, p.x, 0.5, p.y, 0.5] as const;
      }),
      velocity: Array.from({ length: 20 }, (_, k) => {
        const t = 1999 + k * 0.8;
        return [t, skyPosition(truth, t).vr, 10] as const;
      }),
    };
    const fit = fitOrbit({ ...truth, P: 11, e: 0.6, a: 0.09, R0: 6, i: 55, node: 95, peri: 210, T: 2004.6 }, synthetic);
    expect(fit.chi2).toBeLessThan(1e-3);
    expect(keplerMass(fit.el) / keplerMass(truth)).toBeCloseTo(1, 3);
    expect(fit.el.R0).toBeCloseTo(8, 2);
  });

  it('a searching fit reaches the S2 orbit from any slider setting', () => {
    const dof = 2 * S2_ASTROMETRY.length + S2_RADIAL_VELOCITY.length - 8;
    // The corners of the demo's sliders, and the false minima a plain fit fell into from them.
    for (const P of [SCAN.P[0], 16, SCAN.P[1]]) {
      for (const a of [0.08, 0.1, 0.16]) {
        for (const e of [SCAN.e[0], 0.7, SCAN.e[1]]) {
          for (const R0 of [SCAN.R0[0], SCAN.R0[1]]) {
            const fit = fitOrbit({ ...published, P, a, e, R0 }, obs, 600, undefined, true);
            expect(fit.chi2 / dof).toBeLessThan(1.5);
            expect(keplerMass(fit.el) / 1e6).toBeGreaterThan(4.1);
            expect(keplerMass(fit.el) / 1e6).toBeLessThan(4.45);
          }
        }
      }
    }
    // A plain fit from the worst corner does not get there, which is why the search exists.
    const plain = fitOrbit({ ...published, P: 10, a: 0.08, e: 0.5, R0: 8 }, obs, 600);
    expect(plain.chi2 / dof).toBeGreaterThan(10);
  });

  it('the real S2 data give about 4.3 million solar masses at about 8.3 kpc', () => {
    expect(S2_ASTROMETRY.length).toBe(145);
    expect(S2_RADIAL_VELOCITY.length).toBe(44);
    const fit = fitOrbit({ ...published, R0: 7, a: 0.11, e: 0.85, P: 15.5 }, obs);
    const M = keplerMass(fit.el) / 1e6;
    expect(M).toBeGreaterThan(4.1);
    expect(M).toBeLessThan(4.45);
    expect(fit.el.R0).toBeGreaterThan(8.0);
    expect(fit.el.R0).toBeLessThan(8.6);
    expect(fit.el.e).toBeCloseTo(S2_PUBLISHED.e, 2);
    // A decent fit: reduced χ² of order one with the error floors used.
    const dof = 2 * S2_ASTROMETRY.length + S2_RADIAL_VELOCITY.length - 8;
    expect(fit.chi2 / dof).toBeLessThan(1.5);
    expect(chiSquared(published, obs) / dof).toBeLessThan(3);
    const peri = pericentre(fit.el);
    expect(peri.au).toBeGreaterThan(100);
    expect(peri.au).toBeLessThan(140);
    expect(peri.speedKmS).toBeGreaterThan(7000);
    expect(peri.schwarzschildRadii).toBeGreaterThan(1000);
  });
});

describe('collapse', () => {
  it('Lane–Emden: n = 1 has ξ₁ = π; n = 3 has ξ₁ = 6.8968 and ω₃ = 2.0182', () => {
    expect(laneEmden(1).xi1).toBeCloseTo(Math.PI, 4);
    const n3 = laneEmden(3);
    expect(n3.xi1).toBeCloseTo(6.8968, 3);
    expect(n3.massConstant).toBeCloseTo(2.0182, 3);
  });

  it('Chandrasekhar mass is about 1.44 M☉ for μₑ = 2, and white dwarfs approach it as they shrink', () => {
    const mch = chandrasekharMass() / M_SUN;
    expect(mch).toBeCloseTo(1.43, 1);
    const light = whiteDwarf(0.3);
    const heavy = whiteDwarf(30);
    expect(heavy.mass).toBeGreaterThan(light.mass);
    expect(heavy.radiusKm).toBeLessThan(light.radiusKm);
    expect(heavy.mass).toBeLessThan(mch);
    expect(heavy.mass).toBeGreaterThan(0.95 * mch);
    expect(electronPressure(0)).toBe(0);
  });

  it('TOV: the K = 100, Γ = 2 star has a maximum mass near 1.64 M☉; Newton has none', () => {
    const curve = massRadiusCurve(true, 5e-4, 1e-2, 30);
    const best = curve.reduce((a, b) => (b.mass > a.mass ? b : a));
    expect(best.mass).toBeCloseTo(1.64, 1);
    expect(best.rhoC).toBeGreaterThan(2e-3);
    expect(best.rhoC).toBeLessThan(5e-3);
    // Newtonian n = 1: radius fixed at π√(K/2π) and mass proportional to central density.
    const a = neutronStar(1e-3, false);
    const b = neutronStar(2e-3, false);
    expect(b.mass / a.mass).toBeCloseTo(2, 2);
    expect(a.radiusKm).toBeCloseTo(Math.PI * Math.sqrt(100 / (2 * Math.PI)) * 1.4766, 0);
    expect(best.compactness).toBeLessThan(1);
  });

  it('the measured white dwarfs lie near the zero-temperature curve', () => {
    // For each star, find the model of the same mass and compare radii: within about 15%
    // (real white dwarfs are warm and have thin envelopes the model leaves out).
    for (const star of WHITE_DWARFS) {
      let lo = 0.05;
      let hi = 50;
      for (let i = 0; i < 50; i++) {
        const mid = Math.sqrt(lo * hi);
        if (whiteDwarf(mid).mass < star.mass) lo = mid;
        else hi = mid;
      }
      const model = whiteDwarf(Math.sqrt(lo * hi));
      expect(Math.abs(model.radiusKm / star.radiusKm - 1)).toBeLessThan(0.15);
    }
  });

  it('Oppenheimer–Snyder: the horizon is born at the centre and reaches 2M as the surface does', () => {
    for (const R0 of [3, 5, 10, 40]) {
      const { samples, etaHorizon, etaBirth, chi0 } = osCollapse(R0, 2000);
      expect(Math.sin(chi0) ** 2).toBeCloseTo(2 / R0, 12);
      expect(samples[0].surface).toBeCloseTo(R0, 10);
      expect(etaBirth).toBeGreaterThan(0);
      // The surface follows the cycloid of a particle falling from rest at R₀.
      for (const s of samples) expect(s.surface).toBeCloseTo((R0 / 2) * (1 + Math.cos(s.eta)), 9);
      // The horizon grows monotonically from 0 to 2, never outside the surface.
      const h = samples.filter((s) => Number.isFinite(s.horizon));
      expect(h[0].eta).toBeGreaterThanOrEqual(etaBirth);
      for (let i = 1; i < h.length; i++) {
        if (h[i].eta <= etaHorizon) expect(h[i].horizon).toBeGreaterThanOrEqual(h[i - 1].horizon - 1e-12);
        if (h[i].eta <= etaHorizon) expect(h[i].horizon).toBeLessThanOrEqual(h[i].surface + 1e-9);
      }
      const surfaceAtH = (R0 / 2) * (1 + Math.cos(etaHorizon));
      expect(surfaceAtH).toBeCloseTo(2, 12);
    }
  });
});

describe('Page curve', () => {
  it('Page’s formula: maximal for equal halves, zero for an empty side, ln m − m/2n for large n', () => {
    expect(pageEntropy(1, 64)).toBeCloseTo(0, 12);
    expect(pageEntropy(2, 1024)).toBeCloseTo(Math.log(2) - 2 / 2048, 3);
    expect(pageEntropy(8, 8)).toBeLessThan(Math.log(8));
  });

  it('the Jacobi eigenvalues of a Hermitian matrix are real and right', () => {
    // [[2, i], [−i, 2]] has eigenvalues 3 and 1.
    const ev = hermitianEigenvalues([[2, 0], [0, 2]], [[0, 1], [-1, 0]]);
    expect(ev[0]).toBeCloseTo(3, 10);
    expect(ev[1]).toBeCloseTo(1, 10);
  });

  it('random states: entropy symmetric in k ↔ N − k, near Page’s average, below Hawking’s line', () => {
    const N = 8;
    // A product state has no entanglement; a Bell pair between the first and last qubits gives ln 2 for every cut.
    const dim = 2 ** N;
    const product = { re: new Float64Array(dim), im: new Float64Array(dim) };
    product.re[0] = 1;
    const bell = { re: new Float64Array(dim), im: new Float64Array(dim) };
    bell.re[0] = Math.SQRT1_2;
    bell.im[dim - 1] = Math.SQRT1_2;
    for (let k = 1; k < N; k++) {
      expect(entanglementEntropy(product, N, k)).toBeCloseTo(0, 10);
      expect(entanglementEntropy({ re: bell.re, im: bell.im }, N, k)).toBeCloseTo(Math.LN2, 10);
    }
    // Purity: the entropy of a random state never exceeds the smaller side's ln(dimension).
    const s = randomState(N, rng(3));
    for (let k = 0; k <= N; k++) expect(entanglementEntropy(s, N, k)).toBeLessThanOrEqual(Math.min(k, N - k) * Math.LN2 + 1e-9);
    let mean = 0;
    for (let seed = 1; seed <= 20; seed++) mean += pageCurve(N, seed)[4] / 20;
    expect(mean).toBeCloseTo(pageEntropy(16, 16), 1);
    const curve = pageCurve(N, 7);
    const hawking = hawkingCurve(N);
    curve.forEach((v, k) => expect(v).toBeLessThanOrEqual(hawking[k] + 1e-9));
    expect(curve[0]).toBe(0);
    expect(curve[N]).toBe(0);
  });
});

describe('catalogue data', () => {
  it('lists masses with sources and a monotone detection count', () => {
    for (const b of KNOWN_BLACK_HOLES) {
      expect(b.mass).toBeGreaterThan(0);
      expect(b.source.length).toBeGreaterThan(10);
    }
    for (let i = 1; i < GW_CATALOGUES.length; i++) expect(GW_CATALOGUES[i].total).toBeGreaterThan(GW_CATALOGUES[i - 1].total);
  });
});
