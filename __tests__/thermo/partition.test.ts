import { describe, expect, it, vi } from 'vitest';
import { K_B, R_GAS } from '@/lib/thermo/constants';
import { gasEnergy, stepGas, temperatureOf } from '@/lib/thermo/gas';
import {
  AIRBORNE,
  AIR_MASS,
  ColumnTally,
  DIATOMICS,
  E_CHARGE,
  MU_BOHR,
  type Levels,
  arrheniusFactor,
  balmerPeak,
  balmerWavelength,
  barrierFor,
  bathBeta,
  betaForMean,
  boltzmannShares,
  boxLevels,
  calciumReady,
  createChannels,
  createColumn,
  createHoppers,
  createJostled,
  createLoan,
  createSpins,
  crossingTemperature,
  crossingTime,
  demagnetised,
  diatomicCapacity,
  einsteinCapacity,
  exchange,
  feltField,
  flickerChannels,
  flipSpins,
  heightDensity,
  hopLevels,
  hydrogenStates,
  lnCrowdChance,
  lnCrowdWays,
  jostle,
  kramersRate,
  lnLoan,
  loanEnergy,
  loanProbabilities,
  magnetisation,
  meanHeight,
  measuredThermal,
  occupation,
  openProbability,
  oscillatorLevels,
  rotationCapacity,
  rotorLevels,
  rotorShares,
  scaleHeight,
  schottkyCapacity,
  shareEntropy,
  spinEntropy,
  spinRatio,
  standardPressure,
  stepLoan,
  thermal,
  thermalVoltage,
  wellEnergy,
} from '@/lib/thermo/partition';
import { integrate } from '@/lib/mechanics/numerics';

vi.setConfig({ testTimeout: 30_000 });

const ladder = (n: number) => Array.from({ length: n }, (_, i) => i);
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

describe('borrowing from a finite bath', () => {
  it('counts the bath exactly', () => {
    // Two oscillators share q quanta in q + 1 ways.
    expect(Math.exp(lnLoan(2, 9, 4))).toBeCloseTo(6 / 10, 12);
    expect(lnLoan(5, 3, 4)).toBe(-Infinity);
    // One oscillator and a bath of two, with two quanta: 3, 2 and 1 arrangements.
    const p = loanProbabilities([0, 1, 2], 2, 2);
    [3 / 6, 2 / 6, 1 / 6].forEach((x, i) => expect(p[i]).toBeCloseTo(x, 12));
  });

  it('gives the sum over all the ways of sharing, as one more oscillator', () => {
    // Σ Ω(q − e) over e is the count for n + 1 oscillators, so P(0) = n/(n + q).
    for (const [n, q] of [[2, 3], [10, 20], [1000, 1500]]) {
      const p = loanProbabilities(ladder(q + 1), n, q);
      expect(sum(p)).toBeCloseTo(1, 12);
      expect(p[0]).toBeCloseTo(n / (n + q), 9);
    }
  });

  it('becomes exponential, with the slope of the bath’s own entropy, as the bath grows', () => {
    const worst = [10, 100, 1000].map((n) => {
      const q = 2 * n;
      const beta = bathBeta(n, q);
      return Math.max(...ladder(9).map((e) => Math.abs(lnLoan(n, q, e) + beta * e)));
    });
    expect(worst[2]).toBeLessThan(0.02);
    expect(worst[1] / worst[2]).toBeGreaterThan(8);
    expect(worst[0] / worst[1]).toBeGreaterThan(5);
    // Large-bath limit for oscillators: β = ln(1 + 1/u).
    expect(bathBeta(100_000, 200_000)).toBeCloseTo(Math.log(1.5), 5);
  });

  it('walk: conserves energy and settles on the exact bars for one oscillator', () => {
    const n = 12;
    const q = 24;
    const energies = ladder(q + 1);
    const s = createLoan(energies, n, q, 3);
    expect(loanEnergy(s)).toBe(q);
    stepLoan(s, 5000);
    const tally = new Float64Array(q + 1);
    const tries = 1_500_000;
    stepLoan(s, tries, tally);
    expect(loanEnergy(s)).toBe(q);
    const p = loanProbabilities(energies, n, q);
    for (let e = 0; e < 8; e++) expect(Math.abs(tally[e] / tries - p[e])).toBeLessThan(0.012);
  });

  it('walk: does the same for an uneven ladder, including a bath of two', () => {
    for (const [n, q] of [[2, 12], [40, 80]]) {
      const energies = [0, 1, 1, 4, 6, 11];
      const s = createLoan(energies, n, q, 8);
      stepLoan(s, 2000);
      const tally = new Float64Array(energies.length);
      const tries = 1_200_000;
      stepLoan(s, tries, tally);
      const p = loanProbabilities(energies, n, q);
      energies.forEach((_, i) => expect(Math.abs(tally[i] / tries - p[i])).toBeLessThan(0.015));
    }
  });
});

describe('discs under gravity', () => {
  it('formulas: density integrates to one and has the stated mean, in every limit', () => {
    for (const H of [0.05, 0.4, 3, 1e6]) {
      expect(integrate((y) => heightDensity(y, H, 2), 0, 2, 2000)).toBeCloseTo(1, 6);
      expect(integrate((y) => y * heightDensity(y, H, 2), 0, 2, 2000)).toBeCloseTo(meanHeight(H, 2), 5);
    }
    expect(meanHeight(Infinity, 2)).toBe(1);
    expect(meanHeight(0.01, 2)).toBeCloseTo(0.01, 12);
  });

  it('light and heavy discs keep their own scale heights at one temperature', () => {
    const o = { n: 160, width: 1.5, height: 2, radius: 0.0035, temperature: 1, gravity: 3, heavy: 3, seed: 5, start: 'settled' as const };
    const gas = createColumn(o);
    expect(Number.isFinite(gasEnergy(gas))).toBe(true);
    for (const kind of [0, 1]) expect(temperatureOf(gas, (i) => gas.kind[i] === kind)).toBeCloseTo(1, 12);
    stepGas(gas, 2);
    const tally = new ColumnTally(10);
    for (let i = 0; i < 1000; i++) {
      stepGas(gas, 0.025);
      tally.add(gas);
    }
    const L = o.height - 2 * o.radius;
    const light = tally.meanRise(0) / meanHeight(1 / 3, L);
    const heavy = tally.meanRise(1) / meanHeight(1 / 9, L);
    expect(Math.abs(light - 1)).toBeLessThan(0.08);
    expect(Math.abs(heavy - 1)).toBeLessThan(0.08);
    // Same temperature at the bottom and higher up.
    const T = (k: 0 | 1, b: number) => tally.energy[k][b] / tally.counts[k][b];
    for (const b of [0, 1, 2]) expect(Math.abs(T(0, b) - 1)).toBeLessThan(0.1);
    expect(Math.abs(T(1, 0) - 1)).toBeLessThan(0.08);
    expect(Math.abs(T(1, 1) - 1)).toBeLessThan(0.14);
    const all = (k: 0 | 1) => sum([...tally.energy[k]]) / sum([...tally.counts[k]]);
    expect(Math.abs(all(0) / all(1) - 1)).toBeLessThan(0.08);
  });

  it('settles there even when it starts lifted', () => {
    const o = { n: 100, width: 1.5, height: 2, radius: 0.006, temperature: 1, gravity: 3, heavy: 3, seed: 11, start: 'lifted' as const };
    const gas = createColumn(o);
    const before = gas.y.reduce((a, b) => a + b, 0) / gas.n;
    stepGas(gas, 12);
    const tally = new ColumnTally(8);
    for (let i = 0; i < 400; i++) {
      stepGas(gas, 0.025);
      tally.add(gas);
    }
    expect(tally.meanRise(1)).toBeLessThan(0.4 * before);
    expect(tally.meanRise(0) / meanHeight(1 / 3, 1.988)).toBeLessThan(1.25);
    expect(sum([...tally.density(0, 1.988)]) * (1.988 / 8)).toBeCloseTo(1, 10);
  });

  it('real air: about 8 km, Everest about a third, helium seven times higher', () => {
    expect(scaleHeight(AIR_MASS, 288.15)).toBeGreaterThan(8200);
    expect(scaleHeight(AIR_MASS, 288.15)).toBeLessThan(8600);
    expect(Math.exp(-8849 / scaleHeight(AIR_MASS, 288.15))).toBeCloseTo(0.35, 2);
    expect(standardPressure(8849)).toBeCloseTo(0.31, 2);
    expect(standardPressure(11_000)).toBeCloseTo(0.2234, 3);
    expect(standardPressure(0)).toBe(1);
    expect(standardPressure(20_000)).toBeCloseTo(0.0540, 3);
    const he = AIRBORNE.find((a) => a.id === 'he')!;
    expect(scaleHeight(he.mass, 288.15) / scaleHeight(AIR_MASS, 288.15)).toBeCloseTo(28.96 / 4.0026, 2);
    const grain = AIRBORNE.find((a) => a.id === 'grain')!;
    expect(scaleHeight(grain.mass, 293)).toBeGreaterThan(5e-5);
    expect(scaleHeight(grain.mass, 293)).toBeLessThan(7e-5);
  });
});

describe('the partition function', () => {
  const cases: Levels[] = [
    { e: [0, 1], g: [1, 1] },
    { e: [-0.5, 0.3, 0.35, 2], g: [1, 3, 2, 50] },
    oscillatorLevels(0.5, 3),
    rotorLevels(0.2, 3),
    boxLevels(0.1, 3),
  ];

  it('gives U, S, C and F that agree with slopes of ln Z and of one another', () => {
    for (const levels of cases) {
      for (const T of [0.2, 0.7, 3]) {
        const t = thermal(levels, T);
        const h = 1e-4;
        const lnZ = (beta: number) => thermal(levels, 1 / beta).lnZ - beta * levels.e[0];
        expect(-(lnZ(1 / T + h) - lnZ(1 / T - h)) / (2 * h)).toBeCloseTo(t.U, 5);
        const hT = 1e-4 * T;
        const up = thermal(levels, T + hT);
        const down = thermal(levels, T - hT);
        expect((up.U - down.U) / (2 * hT)).toBeCloseTo(t.C, 5);
        expect(-(up.F - down.F) / (2 * hT)).toBeCloseTo(t.S, 5);
        expect(t.U - T * t.S).toBeCloseTo(t.F, 10);
        expect(t.variance).toBeCloseTo(T * T * t.C, 10);
        expect(sum(t.p)).toBeCloseTo(1, 12);
        expect(-sum(t.p.map((p, i) => (p > 0 ? p * Math.log(p / levels.g[i]) : 0)))).toBeCloseTo(t.S, 9);
      }
    }
  });

  it('counts one state in the cold and all of them in the heat', () => {
    const levels = { e: [0.3, 1, 2], g: [1, 4, 5] };
    expect(thermal(levels, 0.01).Z).toBeCloseTo(1, 12);
    expect(thermal(levels, 1e6).Z).toBeCloseTo(10, 4);
    expect(thermal(levels, 0.01).S).toBeCloseTo(0, 12);
    expect(thermal(levels, 1e6).S).toBeCloseTo(Math.log(10), 6);
    expect(thermal({ e: [0, 1], g: [1, 1] }, 1e-3).C).toBe(0);
  });

  it('multiplies for independent parts', () => {
    const a = { e: [0, 1], g: [1, 1] };
    const b = { e: [0, 0.3, 1.7], g: [1, 2, 1] };
    const both: Levels = { e: [], g: [] };
    const pairs = a.e.flatMap((x, i) => b.e.map((y, j) => ({ e: x + y, g: a.g[i] * b.g[j] })));
    pairs.sort((x, y) => x.e - y.e);
    both.e = pairs.map((p) => p.e);
    both.g = pairs.map((p) => p.g);
    const T = 0.8;
    expect(thermal(both, T).Z).toBeCloseTo(thermal(a, T).Z * thermal(b, T).Z, 12);
    expect(thermal(both, T).C).toBeCloseTo(thermal(a, T).C + thermal(b, T).C, 12);
  });

  it('Schottky’s hump: height 0.4392 at 0.4168 of the gap', () => {
    let best = 0;
    let at = 0;
    for (let t = 0.3; t < 0.6; t += 1e-5) {
      if (schottkyCapacity(t) > best) {
        best = schottkyCapacity(t);
        at = t;
      }
    }
    expect(best).toBeCloseTo(0.4392, 4);
    expect(at).toBeCloseTo(0.4168, 3);
    expect(thermal({ e: [0, 2], g: [1, 1] }, 1).C).toBeCloseTo(schottkyCapacity(0.5), 12);
  });

  it('Einstein’s heat capacity: frozen when cold, k when hot, and the level sum agrees', () => {
    expect(einsteinCapacity(0.001)).toBe(0);
    expect(einsteinCapacity(0.05)).toBeCloseTo(400 * Math.exp(-20), 8);
    expect(einsteinCapacity(50)).toBeCloseTo(1, 4);
    for (const T of [0.1, 0.5, 2, 10]) expect(thermal(oscillatorLevels(1, 10), T).C).toBeCloseTo(einsteinCapacity(T), 8);
    expect(thermal(oscillatorLevels(1, 10), 2).U).toBeCloseTo(1 / Math.expm1(0.5), 9);
  });

  it('rotor and box reach their classical values', () => {
    expect(thermal(rotorLevels(0.05, 10), 10).C).toBeCloseTo(1, 3);
    // Z ≈ kT/unit + 1/3 for a hot rotor.
    expect(thermal(rotorLevels(0.05, 10), 10).Z).toBeCloseTo(200 + 1 / 3, 2);
    expect(Math.abs(thermal(boxLevels(0.02, 10), 10).C - 0.5)).toBeLessThan(0.03);
  });

  it('many high states against one low one cross at gap/ln g', () => {
    const T = crossingTemperature(1, 1000);
    const t = thermal({ e: [0, 1], g: [1, 1000] }, T);
    expect(t.p[0]).toBeCloseTo(0.5, 10);
    expect(crossingTemperature(1, 1)).toBe(Infinity);
  });

  it('hopping copies reach the predicted shares, energy, entropy and fluctuation', () => {
    for (const [levels, T] of [
      [{ e: [0, 0.4, 1, 1.5], g: [1, 2, 1, 30] }, 0.6],
      [oscillatorLevels(0.5, 2), 1.5],
      [{ e: [0, 1], g: [1, 1] }, 0.35],
    ] as [Levels, number][]) {
      const h = createHoppers(levels, 300, 4);
      hopLevels(h, T, 60_000);
      const counts = new Float64Array(levels.e.length);
      let totals = 0;
      let squares = 0;
      const rounds = 500;
      for (let r = 0; r < rounds; r++) {
        hopLevels(h, T, 1800);
        const o = occupation(h);
        let E = 0;
        for (let i = 0; i < o.length; i++) {
          counts[i] += o[i];
          E += o[i] * levels.e[i];
        }
        totals += E / rounds;
        squares += (E * E) / rounds;
      }
      const m = measuredThermal(levels, counts);
      const t = thermal(levels, T);
      expect(Math.abs(m.U - t.U)).toBeLessThan(0.03 * Math.sqrt(t.variance) + 1e-4);
      expect(Math.abs(m.S - t.S)).toBeLessThan(0.03);
      expect(Math.abs(m.variance / t.variance - 1)).toBeLessThan(0.07);
      // The whole crowd’s energy wobbles by √N, as a sum of independent parts does.
      expect(Math.abs((squares - totals * totals) / (300 * t.variance) - 1)).toBeLessThan(0.3);
    }
    expect(measuredThermal({ e: [0, 1], g: [1, 1] }, [0, 0]).U).toBeNaN();
  });
});

describe('a crowd at one temperature', () => {
  it('holds an energy given by ways times the Boltzmann factor, with variance T²C', () => {
    for (const kind of ['two', 'oscillator'] as const) {
      for (const [n, T] of [[1, 0.5], [10, 0.2], [100, 1], [1000, 3]] as const) {
        const one = thermal(kind === 'two' ? { e: [0, 1], g: [1, 1] } : oscillatorLevels(1, 5), T);
        let total = 0;
        let mean = 0;
        let square = 0;
        for (let q = 0; q <= (kind === 'two' ? n : 40 * n * Math.max(1, T)); q++) {
          const p = Math.exp(lnCrowdChance(kind, n, q, T));
          total += p;
          mean += p * q;
          square += p * q * q;
        }
        expect(total).toBeCloseTo(1, 7);
        expect(mean / (n * one.U)).toBeCloseTo(1, 6);
        expect((square - mean * mean) / (n * T * T * one.C)).toBeCloseTo(1, 4);
      }
    }
    expect(Math.exp(lnCrowdWays('two', 4, 2))).toBeCloseTo(6, 10);
    expect(Math.exp(lnCrowdWays('oscillator', 3, 2))).toBeCloseTo(6, 10);
    expect(lnCrowdWays('two', 3, 4)).toBe(-Infinity);
    expect(lnCrowdWays('oscillator', 3, -1)).toBe(-Infinity);
  });
});

describe('the most even spread', () => {
  it('is Boltzmann’s: any exchange that keeps the number and the energy lowers the entropy', () => {
    for (const u of [0.1, 0.7, 1.4]) {
      const p = boltzmannShares(4, betaForMean(4, u));
      expect(sum(p.map((x, i) => x * i))).toBeCloseTo(u, 9);
      const best = shareEntropy(p);
      for (const size of [0.002, 0.01]) {
        for (let k = 0; k < 24; k++) {
          const a = size * Math.cos((2 * Math.PI * k) / 24);
          const b = size * Math.sin((2 * Math.PI * k) / 24);
          const moved = exchange(p, a, b);
          expect(sum(moved)).toBeCloseTo(1, 12);
          expect(sum(moved.map((x, i) => x * i))).toBeCloseTo(u, 9);
          const s = shareEntropy(moved);
          if (Number.isFinite(s)) expect(s).toBeLessThan(best);
        }
      }
    }
    expect(shareEntropy([1.1, -0.1])).toBeNaN();
    expect(shareEntropy([1, 0])).toBe(0);
  });
});

describe('heat capacity of hydrogen', () => {
  const [h2, n2, cl2] = DIATOMICS;
  it('climbs 3/2 → 5/2 → 7/2', () => {
    expect(diatomicCapacity(h2, 15, 'normal').total).toBeCloseTo(1.5, 2);
    expect(Math.abs(diatomicCapacity(h2, 500, 'normal').total - 2.5)).toBeLessThan(0.02);
    expect(diatomicCapacity(h2, 3000, 'normal').total).toBeGreaterThan(3.1);
    expect(diatomicCapacity(h2, 60_000, 'normal').total).toBeCloseTo(3.5, 2);
    expect(diatomicCapacity(cl2, 3000, 'blind').total).toBeCloseTo(3.5, 1);
    expect(Math.abs(diatomicCapacity(n2, 300, 'blind').total - 2.5)).toBeLessThan(0.01);
  });

  it('is about 20.5 J/(mol K) for normal hydrogen near room temperature', () => {
    const cv = R_GAS * diatomicCapacity(h2, 300, 'normal').total;
    expect(Math.abs(cv / 20.5 - 1)).toBeLessThan(0.01);
  });

  it('depends on the nuclei in the cold: equilibrium and para hydrogen have humps, normal does not', () => {
    const top = (s: 'normal' | 'equilibrium' | 'para') => Math.max(...ladder(300).map((i) => rotationCapacity(85.3, 10 + i, s)));
    expect(top('normal')).toBeLessThan(1.01);
    expect(top('para')).toBeGreaterThan(1.3);
    expect(top('equilibrium')).toBeGreaterThan(2);
    for (const s of ['normal', 'equilibrium', 'para', 'blind'] as const) expect(rotationCapacity(85.3, 4000, s)).toBeCloseTo(1, 2);
    // The expansion used when hot meets the sum.
    expect(rotationCapacity(1, 59.9, 'blind')).toBeCloseTo(rotationCapacity(1, 60.1, 'blind'), 6);
  });

  it('shares sum to one, keep three to one, and go to J = 0 and 1 when cold', () => {
    for (const s of ['normal', 'equilibrium', 'para', 'blind'] as const) {
      for (const T of [10, 100, 1000]) expect(sum(rotorShares(85.3, T, s, 30))).toBeCloseTo(1, 10);
    }
    const p = rotorShares(85.3, 10, 'normal', 6);
    expect(p[0]).toBeCloseTo(0.25, 9);
    expect(p[1]).toBeCloseTo(0.75, 9);
    expect(rotorShares(85.3, 20, 'equilibrium', 6)[0]).toBeGreaterThan(0.99);
  });
});

describe('climbing a barrier', () => {
  it('10 °C doubles the rate for a barrier of about 53 kJ/mol', () => {
    expect(barrierFor(2, 298.15, 308.15) / 1000).toBeCloseTo(52.95, 1);
    expect(arrheniusFactor(barrierFor(2, 298.15, 308.15), 298.15, 308.15)).toBeCloseTo(2, 12);
    expect(arrheniusFactor(0, 100, 900)).toBe(1);
  });

  it('crossing times: the exact integral tends to Kramers’s estimate, and the simulation agrees with it', () => {
    expect(wellEnergy(0, 2.5)).toBe(2.5);
    expect(wellEnergy(-1, 2.5)).toBe(0);
    // Kramers's estimate approaches the exact answer as the barrier grows.
    const off = [4, 8, 16].map((b) => Math.abs(crossingTime(b, 1) * kramersRate(b, 1) - 1));
    expect(off[1]).toBeLessThan(off[0]);
    expect(off[2]).toBeLessThan(off[1]);
    expect(off[2]).toBeLessThan(0.06);
    for (const [B, T] of [[2, 1], [2, 0.5]]) {
      const s = createJostled(300, 6);
      jostle(s, B, T, 20 / 0.002);
      const rate = s.hops / s.time;
      const error = 1 / Math.sqrt(s.hops);
      expect(Math.abs(rate * crossingTime(B, T) - 1)).toBeLessThan(0.06 + 3.5 * error);
    }
  });
});

describe('hydrogen in stars', () => {
  it('has its Balmer lines strongest near 9 900 K at 20 Pa', () => {
    const T = balmerPeak(20);
    expect(T).toBeGreaterThan(9000);
    expect(T).toBeLessThan(10_500);
    // More electrons push the ionisation back, so the peak moves up.
    expect(balmerPeak(200)).toBeGreaterThan(T);
    expect(hydrogenStates(T, 20).ready).toBeLessThan(1e-5);
    expect(hydrogenStates(5772, 20).neutral).toBeGreaterThan(0.99);
    expect(hydrogenStates(15_000, 20).neutral).toBeLessThan(0.01);
    // Half ionised near 9 600 K at 20 Pa.
    expect(Math.abs(hydrogenStates(9600, 20).neutral - 0.5)).toBeLessThan(0.1);
  });

  it('puts the lines where they are, and almost all the Sun’s calcium in the state that absorbs', () => {
    [656.3, 486.1, 434.0, 410.1].forEach((w, i) => expect(Math.abs(balmerWavelength(i + 3) - w)).toBeLessThan(0.2));
    expect(calciumReady(5772, 1.5)).toBeGreaterThan(0.8);
    expect(calciumReady(20_000, 20)).toBeLessThan(0.01);
    expect(calciumReady(2500, 20)).toBeLessThan(0.05);
  });
});

describe('channels', () => {
  it('open by Boltzmann’s sigmoid, e-fold per kT/ze', () => {
    expect(openProbability(-40, -40, 6, 300)).toBe(0.5);
    expect(thermalVoltage(1, 293.15)).toBeCloseTo(25.26, 2);
    const p = openProbability(-40 + thermalVoltage(6, 300), -40, 6, 300);
    expect(p / (1 - p)).toBeCloseTo(Math.E, 10);
    expect((K_B * 300) / E_CHARGE).toBeCloseTo(0.025852, 6);
  });

  it('flicker with the right average, variance and relaxation', () => {
    for (const p of [0.02, 0.3, 0.9]) {
      const c = createChannels(50, 2);
      let total = 0;
      let square = 0;
      const rounds = 20_000;
      for (let i = 0; i < rounds; i++) {
        const n = flickerChannels(c, p, 4, 0.2);
        total += n / rounds;
        square += (n * n) / rounds;
      }
      expect(Math.abs(total / 50 - p)).toBeLessThan(0.01);
      expect(Math.abs((square - total * total) / (50 * p * (1 - p)) - 1)).toBeLessThan(0.12);
    }
    const c = createChannels(20, 1);
    expect(flickerChannels(c, 0, 5, 0.1)).toBe(0);
    expect(flickerChannels(c, 1, 5, 10)).toBe(20);
  });
});

describe('magnets', () => {
  it('follow tanh, with Curie’s law when hot', () => {
    expect(magnetisation(0.01) / 0.01).toBeCloseTo(1, 4);
    expect(magnetisation(20)).toBeCloseTo(1, 12);
    expect(spinRatio(1, 1)).toBeCloseTo(0.6717, 4);
    expect(MU_BOHR / K_B).toBeCloseTo(0.67171, 5);
    for (const x of [0, 0.5, 2, -2]) {
      const s = createSpins(400, 3);
      flipSpins(s, x, 4000);
      let mean = 0;
      for (let i = 0; i < 400; i++) mean += flipSpins(s, x, 400) / 400;
      expect(Math.abs(mean - magnetisation(x))).toBeLessThan(0.015);
    }
  });

  it('keep their entropy when insulated, so T follows B', () => {
    expect(spinEntropy(0)).toBeCloseTo(Math.LN2, 12);
    expect(spinEntropy(40)).toBeCloseTo(0, 12);
    expect(spinEntropy(-1)).toBe(spinEntropy(1));
    // S(x) = ln(2 cosh x) − x tanh x.
    expect(spinEntropy(0.8)).toBeCloseTo(Math.log(2 * Math.cosh(0.8)) - 0.8 * Math.tanh(0.8), 12);
    const T = demagnetised(1, 1, 0.01, 0);
    expect(T).toBeCloseTo(0.01, 12);
    expect(spinEntropy(spinRatio(0.01, T))).toBeCloseTo(spinEntropy(spinRatio(1, 1)), 12);
    // A residual field sets a floor.
    const floor = demagnetised(1, 1, 0, 0.02);
    expect(floor).toBeCloseTo(0.02, 4);
    expect(spinEntropy(spinRatio(feltField(0, 0.02), floor))).toBeCloseTo(spinEntropy(spinRatio(feltField(1, 0.02), 1)), 12);
  });
});
