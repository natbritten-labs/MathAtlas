import { describe, expect, it } from 'vitest';
import {
  PENROSE_MAX_GAIN,
  areaChange,
  bestPenroseSplit,
  circularEnergy,
  efficiency,
  ergosphere,
  frameDragging,
  horizonArea,
  horizonOmega,
  horizons,
  irreducibleMass,
  iscoRadius,
  penroseRange,
  penroseSplit,
  photonOrbitRadius,
  shadowOutline,
} from '@/lib/black-holes/kerr';
import {
  CMB_TEMPERATURE,
  MASS_AT_CMB_TEMPERATURE,
  MASS_EVAPORATING_NOW,
  entropyInKB,
  evaporationHistory,
  evaporationTime,
  hawkingPower,
  hawkingTemperature,
  massEvaporatingIn,
} from '@/lib/black-holes/hawking';
import {
  chirpMass,
  chirpMassFromRate,
  chirpRate,
  chirpWaveform,
  fitChirpMass,
  frequencyAt,
  integrateChirp,
  iscoFrequency,
  ringdown,
  horizonAreaKm2,
  finalSpinEstimate,
  timeToMerger,
  zeroCrossingFrequencies,
} from '@/lib/black-holes/inspiral';
import { GW150914_H1, GW150914_L1, GW150914_NR_H1, GW150914_RATE, GW150914_START } from '@/lib/black-holes/data/gw150914';
import { M_SUN, YEAR, escapeVelocity, horizonDensity, massForHorizonDensity, schwarzschildRadius, sci, formatDuration, formatLength } from '@/lib/black-holes/units';
import { SCHWARZSCHILD_EFFICIENCY } from '@/lib/black-holes/disk';
import { circularOrbit } from '@/lib/black-holes/schwarzschild';

describe('units', () => {
  it('Schwarzschild radius of the Sun is 2.95 km and of the Earth 8.9 mm', () => {
    expect(schwarzschildRadius(M_SUN) / 1000).toBeCloseTo(2.953, 3);
    expect(schwarzschildRadius(5.972e24) * 1000).toBeCloseTo(8.87, 2);
  });

  it('at the Schwarzschild radius the Newtonian escape velocity is exactly c (Michell’s argument)', () => {
    const M = 10 * M_SUN;
    expect(escapeVelocity(M, schwarzschildRadius(M))).toBeCloseTo(299_792_458, 0);
  });

  it('horizon density falls as 1/M², and a few hundred million suns gives the density of water', () => {
    expect(horizonDensity(2 * M_SUN) / horizonDensity(M_SUN)).toBeCloseTo(0.25, 12);
    const m = massForHorizonDensity(1000);
    expect(horizonDensity(m)).toBeCloseTo(1000, 6);
    expect(m / M_SUN).toBeGreaterThan(1e8);
    expect(m / M_SUN).toBeLessThan(2e8);
  });

  it('formats', () => {
    expect(sci(1.2345e45)).toBe('1.23 × 10⁴⁵');
    expect(sci(9.999e3)).toBe('1 × 10⁴');
    expect(formatLength(2953)).toBe('2.95 km');
    expect(formatDuration(3 * YEAR)).toBe('3 years');
    expect(formatDuration(NaN)).toBe('—');
  });
});

describe('Kerr', () => {
  it('reduces to Schwarzschild at a = 0', () => {
    expect(horizons(0).outer).toBe(2);
    expect(iscoRadius(0)).toBeCloseTo(6, 12);
    expect(iscoRadius(0, false)).toBeCloseTo(6, 12);
    expect(photonOrbitRadius(0)).toBeCloseTo(3, 12);
    expect(efficiency(0)).toBeCloseTo(SCHWARZSCHILD_EFFICIENCY, 12);
    expect(circularEnergy(0, 10)).toBeCloseTo(circularOrbit(10).E, 12);
    expect(horizonArea(0)).toBeCloseTo(16 * Math.PI, 12);
    expect(frameDragging(0, 5)).toBe(0);
  });

  it('extremal spin: prograde ISCO and photon orbit → M, retrograde → 9M and 4M, efficiency → 42%', () => {
    const a = 1 - 1e-9;
    expect(iscoRadius(a)).toBeLessThan(1.01);
    expect(iscoRadius(1, false)).toBeCloseTo(9, 10);
    expect(photonOrbitRadius(1, true)).toBeCloseTo(1, 10);
    expect(photonOrbitRadius(1, false)).toBeCloseTo(4, 10);
    expect(efficiency(0.999999)).toBeGreaterThan(0.39);
    expect(efficiency(1 - 1e-12)).toBeCloseTo(1 - 1 / Math.sqrt(3), 2);
    expect(efficiency(0.998)).toBeCloseTo(0.32, 2);
    expect(efficiency(0.9, false)).toBeLessThan(efficiency(0));
  });

  it('ISCO is where dE/dr = 0 on the circular orbits', () => {
    for (const a of [0.3, 0.7, 0.95]) {
      const r = iscoRadius(a);
      const h = 1e-4;
      expect((circularEnergy(a, r + h) - circularEnergy(a, r - h)) / (2 * h)).toBeCloseTo(0, 5);
    }
  });

  it('the ergosphere reaches 2M at the equator and touches the horizon at the poles', () => {
    expect(ergosphere(0.9, Math.PI / 2)).toBe(2);
    expect(ergosphere(0.9, 0)).toBeCloseTo(horizons(0.9).outer, 12);
    expect(frameDragging(0.9, horizons(0.9).outer)).toBeCloseTo(horizonOmega(0.9), 12);
  });

  it('irreducible mass: an extremal hole can give up 1 − 1/√2 ≈ 29% of its mass', () => {
    expect(1 - irreducibleMass(1)).toBeCloseTo(1 - 1 / Math.SQRT2, 12);
    expect(irreducibleMass(0)).toBeCloseTo(1, 12);
  });

  it('the shadow outline is the circle of radius √27 at a = 0, flattened on one side for fast spin', () => {
    const circle = shadowOutline(1e-9, Math.PI / 2);
    for (const [x, y] of circle) expect(Math.hypot(x, y)).toBeCloseTo(Math.sqrt(27), 8);
    // Small spin: nearly round, shifted
    const small = shadowOutline(0.01, Math.PI / 2);
    const xs = small.map((p) => p[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * Math.sqrt(27), 1);
    // Extreme spin seen edge on: the prograde edge sits at α = −2 (flattened), the other at about 7.
    const d = shadowOutline(0.999, Math.PI / 2);
    const dx = d.map((p) => p[0]);
    expect(Math.min(...dx)).toBeGreaterThan(-2.3);
    expect(Math.min(...dx)).toBeLessThan(-1.8);
    expect(Math.max(...dx)).toBeCloseTo(7, 0);
    // Seen along the axis the shadow is round again.
    const pole = shadowOutline(0.9, 0.001);
    const radii = pole.map(([x, y]) => Math.hypot(x, y));
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.05);
  });

  it('Penrose process: impossible without spin, gains energy inside the ergosphere, never beyond 20.7%', () => {
    // a = 0: the first piece can never have negative energy outside the horizon.
    for (const L1 of [-5, -2, -1]) {
      const r = penroseSplit(0, 2.5, L1);
      if (r.ok) expect(r.E1).toBeGreaterThan(0);
    }
    const res = penroseSplit(0.99, 1.4, -0.4);
    expect(res.ok).toBe(true);
    expect(res.E1).toBeLessThan(0);
    expect(res.gain).toBeGreaterThan(0);
    // Scan: the best gain stays below the theoretical limit.
    let best = 0;
    for (let r = 1.15; r < 2; r += 0.05) {
      for (let L = -1; L < 0; L += 0.01) {
        const p = penroseSplit(0.999, r, L);
        if (p.ok) best = Math.max(best, p.gain);
      }
    }
    expect(best).toBeGreaterThan(0.05);
    expect(best).toBeLessThan(PENROSE_MAX_GAIN + 1e-6);
    expect(penroseSplit(0.9, 1.2, -0.3).ok).toBe(false); // inside the horizon r₊ ≈ 1.44
    const range = penroseRange(0.99, 1.4)!;
    expect(range[0]).toBeLessThan(-0.35);
    expect(range[1]).toBeGreaterThan(2);
    expect(penroseSplit(0.99, 1.4, range[0]).ok).toBe(true);
    expect(penroseRange(0.9, 1.2)).toBeNull();
  });

  it('the area theorem: swallowing the negative-energy piece never shrinks the horizon', () => {
    // dA ∝ E − Ω_H L, checked against a finite difference of A(M, J) = 8π(M² + √(M⁴ − J²)).
    const area = (M: number, J: number) => 8 * Math.PI * (M * M + Math.sqrt(M ** 4 - J * J));
    const h = 1e-7;
    for (const [a, E, L] of [
      [0.5, 0.3, 1],
      [0.9, -0.2, -1.5],
    ]) {
      const fd = (area(1 + h * E, a + h * L) - area(1, a)) / h;
      expect(areaChange(a, E, L)).toBeCloseTo(fd, 3);
    }
    for (const a of [0.7, 0.9, 0.99]) {
      for (const r of [1.6, 1.8, 1.95]) {
        const best = bestPenroseSplit(a, r);
        if (!best) continue;
        expect(best.result.E1).toBeLessThan(0);
        // The captured photon carries negative energy and negative angular momentum, and the area still grows.
        expect(best.L1).toBeLessThan(0);
        expect(areaChange(a, best.result.E1, best.L1)).toBeGreaterThanOrEqual(-1e-9);
        expect(best.result.E1 - horizonOmega(a) * best.L1).toBeGreaterThanOrEqual(-1e-9);
      }
    }
    // Outside the ergosphere a split is possible but cannot give the captured piece negative energy.
    expect(bestPenroseSplit(0.5, 2.5)!.result.E1).toBeGreaterThan(0);
  });
});

describe('Hawking radiation', () => {
  it('a solar-mass hole is at 62 nK and outlives the universe by 10⁵⁷', () => {
    expect(hawkingTemperature(M_SUN) * 1e9).toBeCloseTo(61.7, 0);
    expect(evaporationTime(M_SUN) / YEAR).toBeGreaterThan(1e67);
    expect(evaporationTime(M_SUN) / YEAR).toBeLessThan(1e68);
  });

  it('T ∝ 1/M, S ∝ M², lifetime ∝ M³', () => {
    expect(hawkingTemperature(2e20) / hawkingTemperature(1e20)).toBeCloseTo(0.5, 12);
    expect(entropyInKB(2e20) / entropyInKB(1e20)).toBeCloseTo(4, 12);
    expect(evaporationTime(2e20) / evaporationTime(1e20)).toBeCloseTo(8, 12);
    expect(entropyInKB(M_SUN)).toBeGreaterThan(1e77);
    expect(entropyInKB(M_SUN)).toBeLessThan(1.1e77);
  });

  it('first law: dM c² = T dS', () => {
    const m = 1e25;
    const dm = 1e18;
    const dS = (entropyInKB(m + dm) - entropyInKB(m - dm)) * 1.380649e-23;
    expect((hawkingTemperature(m) * dS) / (2 * dm * 299_792_458 ** 2)).toBeCloseTo(1, 8);
  });

  it('mass loss integrated numerically matches the closed-form lifetime', () => {
    const hist = evaporationHistory(1e11, 300);
    const last = hist[hist.length - 1];
    const expected = evaporationTime(1e11) * (1 - (last.m / 1e11) ** 3);
    expect(last.t / expected).toBeCloseTo(1, 4);
    expect(massEvaporatingIn(evaporationTime(5e10))).toBeCloseTo(5e10, -2);
    // P = −c² dM/dt from the closed form
    expect(hawkingPower(1e11)).toBeGreaterThan(0);
  });

  it('the photon-only mass evaporating in the age of the universe is about 1.7 × 10¹¹ kg, and the CMB balance mass about 4.5 × 10²² kg', () => {
    expect(MASS_EVAPORATING_NOW / 1e11).toBeGreaterThan(1.6);
    expect(MASS_EVAPORATING_NOW / 1e11).toBeLessThan(1.8);
    expect(hawkingTemperature(MASS_AT_CMB_TEMPERATURE)).toBeCloseTo(CMB_TEMPERATURE, 10);
    expect(MASS_AT_CMB_TEMPERATURE / 1e22).toBeCloseTo(4.5, 0);
  });
});

describe('inspiral', () => {
  it('chirp mass of 36 + 29 is about 28', () => {
    expect(chirpMass(36, 29)).toBeCloseTo(28.1, 1);
    expect(chirpMass(10, 10)).toBeCloseTo(10 / 2 ** 0.2, 12);
  });

  it('integrating df/dt reproduces the closed-form f(τ)', () => {
    const mc = 30;
    const f0 = 35;
    const tau0 = timeToMerger(f0, mc);
    const track = integrateChirp(f0, mc, tau0 * 0.95, 20_000);
    const last = track[track.length - 1];
    expect(last.f / frequencyAt(tau0 - last.t, mc)).toBeCloseTo(1, 6);
    expect(frequencyAt(timeToMerger(100, mc), mc)).toBeCloseTo(100, 10);
  });

  it('chirp mass recovered from f and ḟ, and from zero crossings of a synthetic waveform', () => {
    expect(chirpMassFromRate(80, chirpRate(80, 27.3))).toBeCloseTo(27.3, 10);
    const w = chirpWaveform(30, 4096, 35, 250);
    const track = zeroCrossingFrequencies(w.t, w.h);
    const fit = fitChirpMass(track)!;
    expect(fit.mc).toBeCloseTo(30, 0);
    expect(Math.abs(fit.tc)).toBeLessThan(0.01);
  });

  it('final spin and the area theorem for GW150914 and GW250114', () => {
    // Equal masses: about 0.69; GW150914 (36 + 29) was measured at 0.67 (+0.05 −0.07).
    expect(finalSpinEstimate(30, 30)).toBeCloseTo(0.69, 1);
    expect(Math.abs(finalSpinEstimate(36, 29) - 0.67)).toBeLessThan(0.05);
    // A test particle: no spin.
    expect(finalSpinEstimate(1e6, 1)).toBeLessThan(1e-5);
    // Schwarzschild area 16π(GM/c²)².
    expect(horizonAreaKm2(1, 0)).toBeCloseTo(16 * Math.PI * 1.4766250385 ** 2, 9);
    // GW250114's parents, 33.6 and 32.2 M☉ with little spin: about 240,000 km² together, as reported.
    const before = horizonAreaKm2(33.6, 0) + horizonAreaKm2(32.2, 0);
    expect(before / 240_000).toBeCloseTo(1, 1);
    // GW150914: 36 + 29 → 62 with χ = 0.67 grows the area.
    expect(horizonAreaKm2(62, 0.67)).toBeGreaterThan(horizonAreaKm2(36, 0) + horizonAreaKm2(29, 0));
  });

  it('ISCO and ringdown frequencies for GW150914’s numbers', () => {
    expect(iscoFrequency(65)).toBeCloseTo(67.6, 0);
    const ring = ringdown(62, 0.67);
    expect(ring.f).toBeGreaterThan(240);
    expect(ring.f).toBeLessThan(290);
    expect(ring.tau * 1000).toBeGreaterThan(3);
    expect(ring.tau * 1000).toBeLessThan(5);
  });

  it('real GW150914 strain: the zero-crossing chirp fit gives a chirp mass near 30 M☉', () => {
    expect(GW150914_H1.length).toBe(GW150914_L1.length);
    expect(GW150914_NR_H1.length).toBe(GW150914_H1.length);
    const t = GW150914_H1.map((_, i) => GW150914_START + i / GW150914_RATE);
    // The inspiral part: from 0.35 s to the peak near 0.42 s (seconds after 09:50:45).
    const sel = t.map((tt, i) => [tt, GW150914_NR_H1[i]] as const).filter(([tt]) => tt > 0.33 && tt < 0.42);
    const track = zeroCrossingFrequencies(sel.map((p) => p[0]), sel.map((p) => p[1]));
    const fit = fitChirpMass(track)!;
    expect(fit.mc).toBeGreaterThan(25);
    expect(fit.mc).toBeLessThan(40);
    // The data themselves: noisy, but the same answer to within a few solar masses.
    const selH = t.map((tt, i) => [tt, GW150914_H1[i]] as const).filter(([tt]) => tt > 0.36 && tt < 0.42);
    const fitH = fitChirpMass(zeroCrossingFrequencies(selH.map((p) => p[0]), selH.map((p) => p[1])))!;
    expect(fitH.mc).toBeGreaterThan(20);
    expect(fitH.mc).toBeLessThan(45);
  });
});

describe('clocks on Kerr orbits', () => {
  it('reduce to √(1 − 3M/r) without spin and slow without limit as the spin nears 1', async () => {
    const { orbitClockRateKerr, spinDeficitForSlowdown, iscoRadius } = await import('@/lib/black-holes/kerr');
    for (const r of [6, 10, 40]) expect(orbitClockRateKerr(0, r)).toBeCloseTo(Math.sqrt(1 - 3 / r), 12);
    let prev = Infinity;
    for (const k of [2, 4, 6, 8, 10]) {
      const a = 1 - 10 ** -k;
      const rate = orbitClockRateKerr(a, iscoRadius(a, true));
      expect(rate).toBeLessThan(prev);
      prev = rate;
    }
    // One hour for seven years needs the spin within about one part in 10¹⁴ of the maximum.
    const deficit = spinDeficitForSlowdown(7 * 365.25 * 24);
    expect(deficit).toBeGreaterThan(1e-14);
    expect(deficit).toBeLessThan(2e-14);
  });
});
