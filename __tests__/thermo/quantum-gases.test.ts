import { describe, expect, it, vi } from 'vitest';
import { integrate, makeRng } from '@/lib/mechanics/numerics';
import { C_LIGHT, H_PLANCK, K_B, R_GAS } from '@/lib/thermo/constants';
import {
  ATOMS, CHANDRASEKHAR, COLD_LADDER, DWARFS, METALS, SIGMA, SOLIDS, SUN, WIEN_B, ZETA_32,
  atomEnergy, blackbodyRgb, boseG, bosonOccupation, bosonRatios, boxFraction, boxLevels, boxTc, canonical, cavityEnergies, cavityPrediction,
  chemicalPotential, chromaticity, cloudTemperature, countStates, createCavity, createEvaporation, createHopping, debyeCapacity, degeneracyPressure,
  drawState, einsteinSolid, electronCapacity, fermiEnergy, fermiGasCapacity, fermiGasEnergy, fermiMu, groundShare, inEv, laneEmden, listStates, meanQuanta,
  occupationAt, oneAtomSum, peakFrequency, peakWavelength, phaseSpaceGain, photonFlux, planck, powerShare, radiatedPower, rayleighJeans, releasedWidth,
  scaleTemperature, shareAbove, slowElectronRadius, solidCapacity, solidMisfit, stateChances, stepCavity, stepEvaporation, stepHopping, tallyHopping, thermalColumn, thermalWavelength, togetherChance,
  trapFraction, trapFugacity, trapTc, whiteDwarf, whiteDwarfOfMass, wien, type Kind, type Trap,
} from '@/lib/thermo/quantum-gases';

vi.setConfig({ testTimeout: 30_000 });
const KINDS: Kind[] = ['labelled', 'bosons', 'fermions'];
const close = (a: number, b: number, rel: number) => expect(Math.abs(a / b - 1)).toBeLessThan(rel);

describe('thermal light', () => {
  it('adds up to σT⁴, with the accepted constants', () => {
    close(SIGMA, 5.670374419e-8, 1e-9);
    close(WIEN_B, 2.897771955e-3, 1e-9);
    for (const T of [2.725, 310, 5772, 30_000]) {
      const b = WIEN_B / T;
      const total = Math.PI * integrate((u) => planck(Math.exp(u), T) * Math.exp(u), Math.log(b / 12), Math.log(b * 4000), 4000);
      close(total, radiatedPower(T), 1e-6);
    }
  });
  it('counts photons', () => {
    const T = 1000;
    const b = WIEN_B / T;
    const n = integrate((u) => (Math.PI * planck(Math.exp(u), T) * Math.exp(2 * u)) / (H_PLANCK * C_LIGHT), Math.log(b / 12), Math.log(b * 1e5), 6000);
    close(photonFlux(T), n, 1e-5);
    close(photonFlux(T), 1.5205e15 * T ** 3, 1e-4);
    close(photonFlux(T, 0.1), 1000 * photonFlux(T), 1e-9);
  });
  it('peaks where Wien says, and the background at 160.2 GHz', () => {
    const T = 5772;
    const p = peakWavelength(T);
    expect(planck(p, T)).toBeGreaterThan(planck(p * 1.01, T));
    expect(planck(p, T)).toBeGreaterThan(planck(p * 0.99, T));
    expect(peakFrequency(2.72548) / 1e9).toBeCloseTo(160.23, 1);
  });
  it('becomes the classical law for long waves, Wien’s for short, and the classical one everywhere as h shrinks', () => {
    close(planck(1, 300), rayleighJeans(1, 300), 1e-4);
    close(planck(2e-6, 300), wien(2e-6, 300), 1e-6);
    close(planck(500e-9, 5772, 1e-4), rayleighJeans(500e-9, 5772), 1e-3);
    expect(radiatedPower(300, 0.1) / radiatedPower(300)).toBeCloseTo(1000, 6);
  });
  it('gives shares that add to one', () => {
    const T = 5772;
    const s = powerShare(50e-9, 380e-9, T) + powerShare(380e-9, 750e-9, T) + powerShare(750e-9, 1e-3, T);
    expect(s).toBeCloseTo(1, 4);
    expect(powerShare(380e-9, 750e-9, T)).toBeGreaterThan(0.4);
    expect(powerShare(380e-9, 750e-9, 300)).toBeLessThan(1e-20);
  });
  it('has the right colour', () => {
    // Points of the Planckian locus (CIE 1931): 6500 K and 2856 K (illuminant A).
    const [x, y] = chromaticity(6500);
    expect(Math.abs(x - 0.3135)).toBeLessThan(0.01);
    expect(Math.abs(y - 0.3237)).toBeLessThan(0.01);
    const [xa, ya] = chromaticity(2856);
    expect(Math.abs(xa - 0.4476)).toBeLessThan(0.01);
    expect(Math.abs(ya - 0.4074)).toBeLessThan(0.01);
    const cool = blackbodyRgb(1500);
    const hot = blackbodyRgb(20_000);
    expect(cool[0]).toBe(255);
    expect(cool[0]).toBeGreaterThan(cool[1]);
    expect(cool[1]).toBeGreaterThan(cool[2]);
    expect(hot[2]).toBe(255);
    expect(hot[0]).toBeLessThan(hot[2]);
    for (const T of [2.7, 300, 30_000]) for (const h of [1e-3, 1]) blackbodyRgb(T, h).forEach((v) => expect(Number.isFinite(v)).toBe(true));
  });
});

describe('a cavity', () => {
  it('has as many waves as the volume of the octant says, times two, less the edges', () => {
    const c = createCavity(24, 1);
    const k = 24.5;
    // Weyl: 2·(π/6)k³ with no area term for light in a cube; the edge term is −(3/2)k.
    close(c.f.length, (Math.PI / 3) * k ** 3 - 1.5 * k, 0.01);
    expect(Math.min(...c.f)).toBeCloseTo(Math.SQRT2, 12);
    expect(c.modes.reduce((a, b) => a + b, 0)).toBe(c.f.length);
  });
  it.each([[3, 1], [1, 1], [2, 0.1]])('settles to Planck’s average (kT = %d, h = %d)', (kT, h) => {
    const c = createCavity(10, 5);
    stepCavity(c, kT, h, 400);
    const sum = new Float64Array(11);
    const rounds = 600;
    for (let r = 0; r < rounds; r++) {
      stepCavity(c, kT, h, 3);
      cavityEnergies(c, h).forEach((e, i) => (sum[i] += e / rounds));
    }
    const want = cavityPrediction(c, kT, h);
    for (let i = 2; i <= 10; i++) {
      const sd = Math.sqrt(c.modes[i]) * kT; // an over-estimate of one snapshot's scatter
      expect(Math.abs(sum[i] - want[i])).toBeLessThan(Math.max(0.2 * sd, 0.02));
    }
    expect(meanQuanta(1)).toBeCloseTo(1 / (Math.E - 1), 12);
  });
});

describe('solids', () => {
  it('follows Dulong and Petit when warm and Debye’s cube when cold', () => {
    expect(debyeCapacity(5)).toBeCloseTo(1, 2);
    expect(einsteinSolid(5)).toBeCloseTo(debyeCapacity(5), 4);
    close(3 * debyeCapacity(0.01), ((12 * Math.PI ** 4) / 5) * 0.01 ** 3, 1e-5);
    expect(einsteinSolid(0.02)).toBeLessThan(1e-3 * debyeCapacity(0.02));
  });
  it('fits the measured points it is drawn with', () => {
    for (const s of SOLIDS) {
      for (const [T, c] of s.data) {
        const model = 3 * R_GAS * debyeCapacity(T / s.theta) + s.gamma * T;
        expect(Math.abs(model - c)).toBeLessThan(0.13 * 3 * R_GAS);
      }
    }
    const diamond = SOLIDS[2];
    expect(solidMisfit(diamond, 'debye', 1900)).toBeLessThan(0.5);
    expect(solidMisfit(SOLIDS[1], 'debye', 343)).toBeLessThan(solidMisfit(SOLIDS[1], 'debye', 200));
    expect(solidCapacity('einstein', 1e4, 100)).toBeCloseTo(3 * R_GAS, 2);
    // Copper at one kelvin is nearly all electrons.
    const cu = SOLIDS[1];
    close(3 * R_GAS * debyeCapacity(1 / cu.theta) + cu.gamma, cu.data[0][1], 0.01);
  });
});

describe('counting', () => {
  it('lists as many states as the formulas say', () => {
    for (let N = 1; N <= 5; N++)
      for (let M = 2; M <= 5; M++)
        for (const kind of KINDS) {
          const s = listStates(kind, N, M);
          expect(s.length).toBe(countStates(kind, N, M));
          s.forEach((t) => expect(t.occupation.reduce((a, b) => a + b, 0)).toBe(N));
        }
    expect(countStates('bosons', 3, 4)).toBe(20);
    expect(countStates('fermions', 5, 4)).toBe(0);
  });
  it('puts two particles in two places together half, two thirds and none of the time', () => {
    const want = { labelled: 1 / 2, bosons: 2 / 3, fermions: 0 };
    for (const kind of KINDS) {
      const s = listStates(kind, 2, 2);
      const p = stateChances(s, Infinity);
      expect(togetherChance(s, p, 2)).toBeCloseTo(want[kind], 12);
      const rng = makeRng(3);
      let hits = 0;
      for (let i = 0; i < 20_000; i++) if (Math.max(...s[drawState(p, rng)].occupation) === 2) hits++;
      expect(Math.abs(hits / 20_000 - want[kind])).toBeLessThan(0.015);
    }
    expect(stateChances([], 1)).toEqual([]);
  });
  it('agrees with the recursion for exactly N particles', () => {
    for (const kind of KINDS)
      for (const T of [0.3, 1, 5])
        for (const [N, M] of [[2, 3], [3, 5], [4, 5], [5, 5]]) {
          const s = listStates(kind, N, M);
          const p = stateChances(s, T);
          const levels = Array.from({ length: M }, (_, i) => i);
          const c = canonical(kind, levels, N, T);
          const least = Math.min(...s.map((q) => q.energy));
          const lnZ = Math.log(s.reduce((a, q) => a + Math.exp(-(q.energy - least) / T), 0)) - least / T;
          expect(c.lnZ).toBeCloseTo(lnZ, 8);
          for (let i = 0; i < M; i++) expect(c.occupation[i]).toBeCloseTo(s.reduce((a, q, k) => a + p[k] * q.occupation[i], 0), 8);
        }
  });
  it('stays exact when cold and crowded', () => {
    const levels = Array.from({ length: 200 }, (_, i) => i);
    for (const T of [0.05, 1, 20]) {
      const f = canonical('fermions', levels, 40, T);
      const b = canonical('bosons', levels, 40, T);
      expect(f.occupation.reduce((a, n) => a + n, 0)).toBeCloseTo(40, 6);
      expect(b.occupation.reduce((a, n) => a + n, 0)).toBeCloseTo(40, 6);
      f.occupation.forEach((n) => expect(n).toBeLessThanOrEqual(1 + 1e-9));
    }
    const cold = canonical('fermions', levels, 40, 0.05);
    expect(cold.occupation[39]).toBeCloseTo(1, 6);
    expect(cold.occupation[40]).toBeCloseTo(0, 6);
  });
  it('approaches the open formulas as N grows', () => {
    const levels = Array.from({ length: 400 }, (_, i) => i);
    for (const kind of ['bosons', 'fermions'] as Kind[]) {
      const error = [5, 40].map((N) => {
        const T = N / 2;
        const mu = chemicalPotential(kind, levels, N, T);
        const c = canonical(kind, levels, N, T);
        const g = levels.map((e) => occupationAt(kind, (e - mu) / T));
        expect(g.reduce((a, n) => a + n, 0)).toBeCloseTo(N, 6);
        return Math.abs(c.occupation[2] - g[2]) / g[2];
      });
      expect(error[1]).toBeLessThan(error[0]);
      expect(error[1]).toBeLessThan(0.06);
    }
    const mu = chemicalPotential('labelled', levels, 10, 5);
    expect(levels.reduce((a, e) => a + occupationAt('labelled', (e - mu) / 5), 0)).toBeCloseTo(10, 8);
    expect(occupationAt('fermions', 0)).toBe(0.5);
    expect(occupationAt('bosons', -1)).toBe(Infinity);
  });
  it.each(KINDS)('is what hopping %s do', (kind) => {
    const levels = Array.from({ length: 60 }, (_, i) => i);
    const s = createHopping(kind, 8, 60, 11);
    stepHopping(s, 4, 40_000);
    for (let i = 0; i < 4000; i++) {
      stepHopping(s, 4, 300);
      tallyHopping(s);
    }
    const c = canonical(kind, levels, 8, 4);
    for (let i = 0; i < 12; i++) expect(Math.abs(s.tally[i] / s.samples - c.occupation[i])).toBeLessThan(0.07 + 0.06 * c.occupation[i]);
    expect(s.occupation.reduce((a, n) => a + n, 0)).toBe(8);
  });
});

describe('a Fermi sea', () => {
  it('gives copper 7.0 eV and 81 600 K', () => {
    const cu = METALS.find((m) => m.name === 'Copper')!;
    expect(inEv(fermiEnergy(cu.n))).toBeCloseTo(7.0, 1);
    close(fermiEnergy(cu.n) / K_B, 81_600, 0.005);
    const others: Record<string, number> = { Sodium: 3.24, Silver: 5.49, Aluminium: 11.7 };
    for (const [name, ev] of Object.entries(others)) close(inEv(fermiEnergy(METALS.find((m) => m.name === name)!.n)), ev, 0.01);
    expect(degeneracyPressure(cu.n)).toBeCloseTo(0.4 * cu.n * fermiEnergy(cu.n), 3);
    close(degeneracyPressure(8 * cu.n) / degeneracyPressure(cu.n), 32, 1e-9);
  });
  it('has the cold and hot limits', () => {
    expect(fermiMu(0)).toBe(1);
    close(1 - fermiMu(0.02), (Math.PI ** 2 / 12) * 0.02 ** 2, 0.01);
    expect(fermiGasEnergy(0)).toBe(0.6);
    close(fermiGasEnergy(20), 30, 0.01);
    close(fermiGasCapacity(0.01), (Math.PI ** 2 / 2) * 0.01, 0.01);
    close(fermiGasCapacity(0.00099), fermiGasCapacity(0.00101) * (0.99 / 1.01), 0.001);
    close(fermiGasCapacity(10), 1.5, 0.01);
    close(shareAbove(0.005), 1.5 * 0.005 * Math.LN2, 0.02);
    expect(shareAbove(0)).toBe(0);
    expect(shareAbove(50)).toBeGreaterThan(0.99);
    // The two ways of doing the integrals meet.
    close(fermiGasEnergy(0.0245), fermiGasEnergy(0.0246), 1e-3);
    for (const t of [1e-4, 0.02, 0.0244, 0.025, 0.3, 1, 3]) {
      const mu = fermiMu(t);
      const n = integrate((y) => 2 * y * y * occupationAt('fermions', (y * y - mu) / t), 0, Math.sqrt(Math.max(0, mu) + 60 * t), 40_000);
      expect(n).toBeCloseTo(2 / 3, 5);
    }
  });
  it('matches the free-electron coefficients', () => {
    const listed: Record<string, number> = { Copper: 0.505e-3, Sodium: 1.094e-3, Aluminium: 0.912e-3, Silver: 0.645e-3 };
    for (const m of METALS) close(electronCapacity(m, 1), listed[m.name], 0.02);
  });
  it('pushes on its box as 2U/L', () => {
    const E = (L: number) => canonical('fermions', boxLevels(L, 60), 6, 1e-3).energy;
    const L = 2;
    close((E(L - 1e-3) - E(L + 1e-3)) / 2e-3, (2 * E(L)) / L, 1e-4);
    close(E(L), 91 / 4, 1e-9);
    close(canonical('bosons', boxLevels(L, 60), 6, 1e-3).energy, 6 / 4, 1e-9);
  });
});

describe('white dwarfs', () => {
  it('solves Lane–Emden', () => {
    const three = laneEmden(3);
    expect(three.mass).toBeCloseTo(2.01824, 4);
    expect(three.xi).toBeCloseTo(6.89685, 3);
    expect(laneEmden(0).xi).toBeCloseTo(Math.sqrt(6), 5);
    expect(laneEmden(1).xi).toBeCloseTo(Math.PI, 5);
    expect(laneEmden(1.5).xi).toBeCloseTo(3.65375, 4);
  });
  it('has a limit near 1.44 Suns', () => {
    close(CHANDRASEKHAR, 1.44, 0.015);
    close(whiteDwarf(300).mass, CHANDRASEKHAR, 0.001);
    expect(whiteDwarfOfMass(1.5)).toBeNull();
    expect(whiteDwarfOfMass(0)).toBeNull();
  });
  it('shrinks as it gains mass, like the slow-electron formula when light', () => {
    let last = Infinity;
    for (const m of [0.05, 0.2, 0.6, 1, 1.3, 1.42, 1.45]) {
      const w = whiteDwarfOfMass(m)!;
      close(w.mass, m, 1e-3);
      expect(w.radius).toBeLessThan(last);
      last = w.radius;
      expect(w.profile[0]).toEqual([0, 1]);
      expect(w.speed).toBeLessThan(1);
    }
    close(whiteDwarf(0.05).radius, slowElectronRadius(whiteDwarf(0.05).mass), 0.005);
    close(slowElectronRadius(0.8) / slowElectronRadius(0.1), 0.5, 1e-9);
  });
  it('is near the measured ones', () => {
    for (const d of DWARFS) close(whiteDwarfOfMass(d.mass)!.radius / SUN.radius, d.radius, 0.09);
  });
  it('does not depend on the step', () => {
    for (const x of [0.1, 1, 5, 100]) {
      close(whiteDwarf(x, 500).mass, whiteDwarf(x, 4000).mass, 2e-3);
      close(whiteDwarf(x, 500).radius, whiteDwarf(x, 4000).radius, 2e-3);
    }
  });
});

describe('condensation', () => {
  it('gives helium 3.13 K, and rubidium 170 nK for 2 × 10⁴ atoms in a trap of about 140 Hz', () => {
    expect(boxTc(145 / ATOMS.helium, ATOMS.helium)).toBeCloseTo(3.13, 1);
    const n = 1e19;
    expect(n * thermalWavelength(ATOMS.rubidium, boxTc(n, ATOMS.rubidium)) ** 3).toBeCloseTo(ZETA_32, 9);
    close(trapTc(2e4, 2 * Math.PI * 140), 170e-9, 0.02);
    close(trapTc(8e4, 1000) / trapTc(1e4, 1000), 2, 1e-9);
  });
  it('knows the Bose functions', () => {
    expect(boseG(2, 1)).toBeCloseTo(Math.PI ** 2 / 6, 5);
    expect(boseG(3, 1)).toBeCloseTo(1.2020569, 5);
    expect(boseG(2, 0.5)).toBeCloseTo(Math.PI ** 2 / 12 - Math.log(2) ** 2 / 2, 9);
    expect(boseG(2, 0.99)).toBeCloseTo(1.588625, 4);
    expect(boseG(2, 0)).toBe(0);
    expect(trapFugacity(1)).toBe(1);
    expect(boseG(3, trapFugacity(1.5)) * 1.5 ** 3).toBeCloseTo(1.2020569, 5);
    expect(thermalColumn(1, 0)).toBe(1);
  });
  it('approaches the endless-gas laws as N grows', () => {
    const laws: Record<'trap3' | 'box3', (t: number) => number> = { trap3: trapFraction, box3: boxFraction };
    for (const kind of ['trap3', 'box3'] as const) {
      const gap = [10, 100, 1000].map((N) => Math.abs(groundShare(kind, N, 0.5 * scaleTemperature(kind, N)) - laws[kind](0.5)));
      expect(gap[1]).toBeLessThan(gap[0]);
      expect(gap[2]).toBeLessThan(gap[1]);
      expect(gap[2]).toBeLessThan(kind === 'trap3' ? 0.07 : 0.15);
    }
    expect(trapFraction(1.2)).toBe(0);
    expect(boxFraction(0.25)).toBeCloseTo(1 - 1 / 8, 12);
  });
  it('agrees with a listing of levels, and with every atom counted', () => {
    const levels = Array.from({ length: 200 }, (_, i) => i);
    const c = canonical('bosons', levels, 20, 6);
    const r = bosonRatios('trap1', 20, 6);
    for (const e of [0, 1, 5]) expect(bosonOccupation(r, e, 6)).toBeCloseTo(c.occupation[e], 8);
    const r3 = bosonRatios('trap3', 200, 5);
    let sum = 0;
    for (let s = 0; s < 300; s++) sum += ((s + 1) * (s + 2) * bosonOccupation(r3, s, 5)) / 2;
    expect(sum).toBeCloseTo(200, 5);
  });
  it('survives the ends of the sliders', () => {
    for (const kind of ['trap3', 'box3', 'trap2', 'trap1'] as Trap[])
      for (const N of [2, 10, 1000])
        for (const t of [0.02, 1, 1.6]) {
          const g = groundShare(kind, N, t * scaleTemperature(kind, N));
          expect(g).toBeGreaterThan(0);
          expect(g).toBeLessThanOrEqual(1 + 1e-9);
        }
    expect(oneAtomSum('trap1', 1)).toBeCloseTo(1 / (1 - Math.exp(-1)), 12);
  });
  it('lets a tight direction fly out fastest', () => {
    const m = ATOMS.rubidium;
    const a = releasedWidth(m, 2 * Math.PI * 200, 1e-7, 0.05, true);
    const b = releasedWidth(m, 2 * Math.PI * 50, 1e-7, 0.05, true);
    expect(a / b).toBeCloseTo(2, 1);
    close(releasedWidth(m, 1000, 1e-7, 1, false), Math.sqrt((K_B * 1e-7) / m), 1e-3);
    close(releasedWidth(m, 1000, 1e-7, 1, false), releasedWidth(m, 100, 1e-7, 1, false), 1e-3);
  });
});

describe('evaporation', () => {
  it('keeps energy, and temperature, while nobody leaves', () => {
    const s = createEvaporation(800, 2);
    const T = cloudTemperature(s);
    close(T, 1, 0.1);
    for (let i = 0; i < 200; i++) stepEvaporation(s, 0.05, Infinity);
    expect(s.n).toBe(800);
    close(cloudTemperature(s), T, 1e-9);
    expect(s.collisions).toBeGreaterThan(200);
    expect(phaseSpaceGain(s)).toBeCloseTo(1 / T ** 3, 6);
  });
  it('cools and raises the phase-space density when the edge is lowered, and hardly without collisions', () => {
    const run = (collide: boolean) => {
      const s = createEvaporation(1500, 4);
      let edge = 12;
      for (let i = 0; i < 900; i++) {
        edge = Math.min(edge, Math.max(5.5 * cloudTemperature(s), 0.4));
        stepEvaporation(s, 0.05, edge, collide);
      }
      for (let i = 0; i < s.n; i++) expect(atomEnergy(s, i)).toBeLessThan(edge + 1);
      return { T: cloudTemperature(s), gain: phaseSpaceGain(s), n: s.n };
    };
    const on = run(true);
    const off = run(false);
    expect(on.T).toBeLessThan(0.6);
    expect(on.n).toBeLessThan(1200);
    expect(on.gain).toBeGreaterThan(2);
    expect(on.gain).toBeGreaterThan(off.gain);
  });
  it('has a ladder that runs from hot to cold', () => {
    expect(COLD_LADDER[0].kelvin).toBeGreaterThan(1e7);
    expect(COLD_LADDER[COLD_LADDER.length - 1].kelvin).toBe(9.7e-12);
  });
});
