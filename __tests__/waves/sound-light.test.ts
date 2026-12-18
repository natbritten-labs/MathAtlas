import { describe, expect, it } from 'vitest';
import {
  beatFrequency,
  beatSignal,
  decibels,
  dopplerAtAngle,
  dopplerShift,
  emissionTimes,
  heardRatio,
  machAngle,
  measuredWavelengths,
  noteName,
  pressureFromDecibels,
  speedOfSoundAir,
  speedOfSoundIdealGas,
  wavefronts,
} from '@/lib/waves/sound';
import { EPSILON_0, Fdtd1D, MU_0, fizeauSpeed, fizeauTransmission, groupVelocity, omegaOf, packet, phaseVelocity, waveSpeed } from '@/lib/waves/light';
import {
  ELECTRON_MASS,
  cumulative,
  deBroglie,
  deBroglieFromVoltage,
  doubleSlitDensity,
  electronWavelength,
  firstOrderAngle,
  fitLine,
  maxKineticEnergy,
  photonEnergyEv,
  sampleBin,
  thresholdWavelength,
} from '@/lib/waves/quanta';
import { SPEEDS_OF_SOUND } from '@/lib/waves/data/speed-of-sound';
import { SPEED_OF_LIGHT, SPEED_OF_LIGHT_HISTORY } from '@/lib/waves/data/speed-of-light';
import { WORK_FUNCTIONS } from '@/lib/waves/data/work-functions';
import { seededRandom } from '@/lib/fourier/random';

describe('sound', () => {
  it('the ideal-gas formula reproduces the measured speed in air', () => {
    const at0 = SPEEDS_OF_SOUND.find((s) => s.medium.startsWith('Dry air, 0'))!.speed;
    const at20 = SPEEDS_OF_SOUND.find((s) => s.medium.startsWith('Dry air, 20'))!.speed;
    expect(speedOfSoundAir(0)).toBeCloseTo(at0, 0);
    expect(speedOfSoundAir(20)).toBeCloseTo(at20, 0);
    // γ = 1.4, M = 28.965 g/mol for dry air.
    expect(speedOfSoundIdealGas(1.4, 273.15, 0.028965)).toBeCloseTo(at0, 0);
  });

  it('decibels: 94 dB is 1 Pa, and every 20 dB is ten times the pressure', () => {
    expect(decibels(1)).toBeCloseTo(93.98, 2);
    expect(pressureFromDecibels(decibels(0.37))).toBeCloseTo(0.37, 12);
    expect(pressureFromDecibels(80) / pressureFromDecibels(60)).toBeCloseTo(10, 12);
  });

  it('beats: the envelope bounds the sum and repeats |f₁ − f₂| times a second', () => {
    expect(beatFrequency(440, 444)).toBe(4);
    for (let t = 0; t < 1; t += 0.0137) {
      const { value, envelope } = beatSignal(440, 444, t);
      expect(Math.abs(value)).toBeLessThanOrEqual(envelope + 1e-9);
    }
    expect(beatSignal(440, 444, 0.125).envelope).toBeCloseTo(0, 9);
  });

  it('Doppler: the measured crest spacing gives the formula', () => {
    const c = 343;
    const f = 100;
    const v = 60;
    const { ahead, behind } = measuredWavelengths(v, c, f);
    expect(c / ahead).toBeCloseTo(dopplerShift(f, c, v), 6);
    expect(c / behind).toBeCloseTo(dopplerShift(f, c, -v), 6);
    expect(dopplerAtAngle(f, v / c, 0)).toBeCloseTo(dopplerShift(f, c, v), 9);
    expect(dopplerAtAngle(f, v / c, Math.PI / 2)).toBeCloseTo(f, 12);
    // A moving listener: (c + v)/c.
    expect(dopplerShift(f, c, 0, v)).toBeCloseTo((f * (c + v)) / c, 12);
  });

  it('Mach cone: fronts are tangent to lines at sin α = 1/M', () => {
    const M = 2;
    const fronts = wavefronts(M, 1, 5, 4);
    const alpha = machAngle(M);
    expect(alpha).toBeCloseTo(Math.PI / 6, 12);
    const tip = M * 4;
    for (const { x, r } of fronts.slice(0, -1)) expect(r / (tip - x)).toBeCloseTo(Math.sin(alpha), 9);
    expect(machAngle(0.8)).toBeNaN();
    expect(wavefronts(1, 1, 0, 1)).toEqual([]);
  });

  it('note names', () => {
    expect(noteName(440)).toEqual({ name: 'A4', cents: 0 });
    expect(noteName(261.63).name).toBe('C4');
    expect(noteName(NaN).name).toBe('—');
  });
});

describe('sound reaching a listener beside the road', () => {
  it('solves t = τ + r(τ)/c, with one answer below the speed of sound', () => {
    for (const v of [0, 30, 200, 330]) {
      const taus = emissionTimes(0.4, v, 5, 12, 343);
      expect(taus).toHaveLength(1);
      expect(taus[0] + Math.hypot(5 - v * taus[0], 12) / 343).toBeCloseTo(0.4, 9);
    }
  });

  it('is silent before the boom and double after it, above the speed of sound', () => {
    // The Mach cone reaches a listener at sideways distance s when t = along/v + (s/c) cos α.
    const v = 686;
    const boom = (10 / 343) * Math.cos(machAngle(2));
    expect(emissionTimes(boom - 1e-4, v, 0, 10, 343)).toHaveLength(0);
    expect(emissionTimes(boom + 1e-4, v, 0, 10, 343)).toHaveLength(2);
  });

  it('gives the textbook shifts far ahead and far behind', () => {
    expect(heardRatio(0, 34.3, 1e6, 0, 343)).toBeCloseTo(dopplerShift(1, 343, 34.3), 9);
    expect(heardRatio(0, 34.3, -1e6, 0, 343)).toBeCloseTo(dopplerShift(1, 343, -34.3), 9);
  });
});

describe('light', () => {
  it('Maxwell’s constants give c', () => {
    expect(waveSpeed(EPSILON_0, MU_0) / SPEED_OF_LIGHT).toBeCloseTo(1, 9);
  });

  it('FDTD carries a pulse at c in vacuum and c/n in glass', () => {
    for (const epsR of [1, 2.25]) {
      const sim = new Fdtd1D(800, 0.5);
      sim.epsR.fill(epsR);
      sim.pulse(150, 12);
      const e0 = sim.energy();
      const start = sim.peak();
      while (sim.t < 300) sim.step();
      const speed = (sim.peak() - start) / sim.t;
      expect(speed).toBeCloseTo(1 / Math.sqrt(epsR), 1);
      expect(Math.abs(sim.energy() - e0) / e0).toBeLessThan(0.02);
    }
  });

  it('FDTD absorbs a pulse at its ends', () => {
    const sim = new Fdtd1D(300, 0.5);
    sim.pulse(150, 10);
    const e0 = sim.energy();
    while (sim.t < 400) sim.step();
    expect(sim.energy() / e0).toBeLessThan(0.01);
  });

  it('Fizeau’s numbers give his speed, and the wheel goes dark at the first eclipse', () => {
    // 720 teeth, 8633 m, first eclipse at 12.6 turns a second.
    expect(fizeauSpeed(720, 12.6, 8633) / 1000).toBeCloseTo(313274, 0);
    const c = fizeauSpeed(720, 12.6, 8633);
    expect(fizeauTransmission(720, 12.6, 8633, c)).toBeCloseTo(0, 9);
    expect(fizeauTransmission(720, 25.2, 8633, c)).toBeCloseTo(1, 9);
    expect(fizeauTransmission(720, 0, 8633, c)).toBe(1);
  });

  it('historical values close in on the defined speed', () => {
    const last = SPEED_OF_LIGHT_HISTORY[SPEED_OF_LIGHT_HISTORY.length - 1];
    expect(Math.abs(last.value * 1000 - SPEED_OF_LIGHT)).toBeLessThan(2);
  });

  it('phase and group velocity: equal for light, group half the phase for deep water', () => {
    expect(groupVelocity('light', 3)).toBeCloseTo(phaseVelocity('light', 3), 9);
    expect(groupVelocity('deep-water', 3)).toBeCloseTo(phaseVelocity('deep-water', 3) / 2, 6);
    expect(groupVelocity('plasma', 3) * phaseVelocity('plasma', 3)).toBeCloseTo(1, 6);
    expect(groupVelocity('matter', 3)).toBeCloseTo(2 * phaseVelocity('matter', 3), 6);
  });

  it('the envelope of a simulated packet moves at the group velocity', () => {
    for (const kind of ['deep-water', 'plasma', 'matter'] as const) {
      const k0 = 4;
      const t = 6;
      let best = 0;
      let bestX = 0;
      for (let x = -10; x < 40; x += 0.01) {
        const e = packet(kind, k0, 0.25, x, t).envelope;
        if (e > best) {
          best = e;
          bestX = x;
        }
      }
      expect(bestX / t).toBeCloseTo(groupVelocity(kind, k0), 1);
    }
    expect(omegaOf('light', 2)).toBe(2);
  });
});

describe('quanta', () => {
  it('photon energies and thresholds', () => {
    expect(photonEnergyEv(1239.84198)).toBeCloseTo(1, 6);
    const cs = WORK_FUNCTIONS.find((w) => w.metal === 'Caesium')!;
    expect(thresholdWavelength(cs.phi)).toBeCloseTo(635.8, 0);
    expect(maxKineticEnergy(700, cs.phi)).toBe(0);
    expect(maxKineticEnergy(400, cs.phi)).toBeCloseTo(photonEnergyEv(400) - cs.phi, 12);
  });

  it('a line through stopping voltages recovers h/e', () => {
    const phi = 2.29;
    const pts: [number, number][] = [300, 350, 400, 450, 500].map((nm) => [299792458 / (nm * 1e-9), maxKineticEnergy(nm, phi)]);
    const { slope, intercept } = fitLine(pts);
    expect(slope).toBeCloseTo(6.62607015e-34 / 1.602176634e-19, 20);
    expect(-intercept).toBeCloseTo(phi, 9);
    expect(fitLine([[1, 1]]).slope).toBeNaN();
  });

  it('double slit: fringes with both paths open, none when the path is known', () => {
    const open = doubleSlitDensity(1, 5, 1, 0.5, 200, false);
    const known = doubleSlitDensity(1, 5, 1, 0.5, 200, true);
    const sum = (a: Float64Array) => a.reduce((s, v) => s + v, 0);
    expect(sum(open)).toBeCloseTo(1, 12);
    // First dark fringe at sin θ = λ/2d = 0.1: bin (0.1 + 0.5)/1 × 200 = 120.
    expect(open[120] / open[100]).toBeLessThan(0.02);
    expect(known[120] / known[100]).toBeGreaterThan(0.8);
  });

  it('sampling from the density reproduces it', () => {
    const density = doubleSlitDensity(1, 5, 1, 0.5, 50, false);
    const cdf = cumulative(density);
    const rand = seededRandom(7);
    const counts = new Array(50).fill(0);
    const n = 200000;
    for (let i = 0; i < n; i++) counts[sampleBin(cdf, rand())]++;
    for (let b = 0; b < 50; b++) expect(Math.abs(counts[b] / n - density[b])).toBeLessThan(0.004);
  });

  it('Davisson and Germer: 54 eV electrons, nickel spacing 0.215 nm, peak near 50°', () => {
    const lambda = deBroglieFromVoltage(ELECTRON_MASS, 54);
    expect(lambda * 1e9).toBeCloseTo(0.167, 3);
    expect(electronWavelength(54) / lambda).toBeCloseTo(1, 4);
    expect((firstOrderAngle(lambda, 0.215e-9) * 180) / Math.PI).toBeCloseTo(51, 0);
    expect(firstOrderAngle(1, 0.5)).toBeNaN();
    // A 0.145 kg baseball at 40 m/s: about 1e-34 m.
    expect(deBroglie(0.145, 40)).toBeLessThan(2e-34);
  });
});
