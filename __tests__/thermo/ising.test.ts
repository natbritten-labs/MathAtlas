import { describe, expect, it, vi } from 'vitest';
import {
  FlipCounter,
  ISING_TC,
  Tally,
  type Rule,
  autocorrelationTime,
  correlation,
  correlationLength,
  createLattice,
  crossing,
  ellipticKE,
  energy,
  fill,
  flipCost,
  heatBathChance,
  loopArea,
  magnetisation,
  meanFieldFreeEnergy,
  meanFieldMagnetisation,
  metropolisChance,
  mixingEntropy,
  neighbourSum,
  onsagerEnergy,
  onsagerHeatCapacity,
  powerLaw,
  staggeredMagnetisation,
  sweep,
  tryFlip,
  uniform,
  wallTension,
  wolffStep,
  wolffSettle,
  wolffSteps,
  yangMagnetisation,
} from '@/lib/thermo/ising';
import {
  aroundBound,
  averages,
  barrierFactor,
  chainCorrelationLength,
  chainDomain,
  chainEnergy,
  chainHeatCapacity,
  chainWallShare,
  countPolygons,
  countStates,
  createStripSampler,
  densityOfStates,
  finiteEnergy,
  finiteHeatCapacity,
  kaufmanLogZ,
  logFactorial,
  magneticAverages,
  magnetisationDistribution,
  peierlsBound,
  rowSum,
  runLengths,
  StripMemory,
  stripLogZ,
  stripSpectrum,
  wallsFreeEnergy,
} from '@/lib/thermo/ising-counting';
import { integrate } from '@/lib/mechanics/numerics';

vi.setConfig({ testTimeout: 30_000 });

describe('the lattice', () => {
  it('knows its neighbours in one, two and three dimensions', () => {
    for (const [L, d] of [
      [7, 1],
      [5, 2],
      [4, 3],
    ]) {
      const lat = createLattice(L, 1, 'random', d);
      expect(lat.N).toBe(L ** d);
      // Neighbourhood is mutual.
      for (let i = 0; i < lat.N; i++) {
        const mine = Array.from(lat.nb.subarray(2 * d * i, 2 * d * (i + 1)));
        expect(new Set(mine).size).toBe(2 * d);
        for (const j of mine) expect(Array.from(lat.nb.subarray(2 * d * j, 2 * d * (j + 1)))).toContain(i);
      }
    }
  });

  it('measures the energy and magnetisation of known states', () => {
    const lat = createLattice(8, 1, 'up');
    expect(energy(lat)).toBe(-2);
    expect(energy(lat, 1, 0.5)).toBe(-2.5);
    expect(magnetisation(lat)).toBe(1);
    lat.s[9] = -1;
    expect(energy(lat) * 64).toBe(-128 + flipCost(1, 4));
    expect(neighbourSum(lat, 8)).toBe(2);
    fill(lat, 'down');
    expect(magnetisation(lat)).toBe(-1);
    for (let i = 0; i < 64; i++) lat.s[i] = ((i % 8) + Math.floor(i / 8)) & 1 ? -1 : 1;
    expect(energy(lat)).toBe(2);
    expect(energy(lat, -1)).toBe(-2);
    expect(staggeredMagnetisation(lat)).toBe(1);
    expect(Array.from(correlation(lat, 3))).toEqual([1, -1, 1, -1]);
  });

  it('draws uniform random numbers', () => {
    const lat = createLattice(4, 3);
    let sum = 0;
    let squares = 0;
    for (let i = 0; i < 1e5; i++) {
      const u = uniform(lat);
      sum += u;
      squares += u * u;
    }
    expect(Math.abs(sum / 1e5 - 0.5)).toBeLessThan(0.004);
    expect(Math.abs(squares / 1e5 - 1 / 3)).toBeLessThan(0.004);
  });
});

describe('the update rules', () => {
  it('obey detailed balance', () => {
    for (const T of [0.5, 1, 2.269, 5]) {
      for (const h of [0, 0.7]) {
        for (const sum of [-4, -2, 0, 2, 4]) {
          const cost = flipCost(1, sum, 1, h);
          for (const chance of [metropolisChance, heatBathChance]) {
            // Chance up → down over chance down → up is the ratio of the weights.
            expect(chance(cost, T) / chance(-cost, T)).toBeCloseTo(Math.exp(-cost / T), 12);
          }
        }
      }
    }
    expect(metropolisChance(0, 0)).toBe(1);
    expect(metropolisChance(4, 0)).toBe(0);
    expect(heatBathChance(0, 0)).toBe(0.5);
  });

  it('report a single trial in full', () => {
    const lat = createLattice(6, 4, 'up');
    let flips = 0;
    for (let k = 0; k < 20_000; k++) {
      fill(lat, 'up');
      const trial = tryFlip(lat, 8, { T: 4 });
      expect(trial.cost).toBe(8);
      expect(trial.flipped).toBe(trial.draw < trial.chance);
      expect(lat.s[8]).toBe(trial.flipped ? -1 : 1);
      if (trial.flipped) flips++;
    }
    expect(Math.abs(flips / 20_000 - Math.exp(-2))).toBeLessThan(0.01);
  });

  it('keep account of the energy', () => {
    const lat = createLattice(32, 5);
    for (const rule of ['metropolis', 'heat-bath'] as Rule[]) {
      const before = energy(lat, 1, 0.3) * lat.N;
      let heat = 0;
      for (let k = 0; k < 20; k++) heat += sweep(lat, { T: 2, h: 0.3 }, rule);
      expect(energy(lat, 1, 0.3) * lat.N - before).toBeCloseTo(heat, 6);
    }
  });

  it('agree with every state counted, on 2 × 2, 3 × 3 and 4 × 4', () => {
    for (const [L, T] of [
      [2, 3],
      [3, 2.5],
      [4, 2.269],
    ]) {
      const exact = averages(countStates(L), T);
      for (const rule of ['metropolis', 'heat-bath', 'wolff'] as const) {
        const lat = createLattice(L, 11 * L);
        const tally = new Tally(lat.N, T);
        for (let k = 0; k < 25_000; k++) {
          if (rule === 'wolff') wolffStep(lat, T);
          else sweep(lat, { T }, rule);
          tally.add(energy(lat), magnetisation(lat));
        }
        const got = tally.results();
        for (const key of ['e', 'm', 'C', 'chi', 'U'] as const) {
          expect(got[key].error).toBeGreaterThan(0);
          expect(got[key].error).toBeLessThan(0.05 * Math.abs(exact[key]) + 0.002);
          expect(Math.abs(got[key].value - exact[key])).toBeLessThan(4.5 * got[key].error);
        }
      }
    }
  });

  it('are not biased by taking several clusters between samples', () => {
    const T = 2.5;
    const exact = averages(countStates(4), T);
    const lat = createLattice(4, 2);
    const clusters = wolffSettle(lat, T, 200);
    expect(clusters).toBeGreaterThanOrEqual(1);
    const tally = new Tally(16, T);
    for (let k = 0; k < 60_000; k++) {
      wolffSteps(lat, T, clusters);
      tally.add(energy(lat), magnetisation(lat));
    }
    const got = tally.results();
    for (const key of ['e', 'm', 'U'] as const) {
      expect(Math.abs(got[key].value - exact[key])).toBeLessThan(4 * got[key].error);
      expect(got[key].error).toBeLessThan(0.01);
    }
  });

  it('agree with every state counted in a field and with the sign of J reversed', () => {
    const count = countStates(4);
    for (const conditions of [
      { T: 2, J: 1, h: 0.2 },
      { T: 2.5, J: -1, h: 1 },
    ]) {
      const exact = averages(count, conditions.T, conditions.J, conditions.h);
      const lat = createLattice(4, 8);
      const tally = new Tally(16, conditions.T);
      for (let k = 0; k < 30_000; k++) {
        sweep(lat, conditions);
        tally.add(energy(lat, conditions.J, conditions.h), magnetisation(lat));
      }
      const got = tally.results();
      for (const key of ['e', 'm', 'C'] as const) expect(Math.abs(got[key].value - exact[key])).toBeLessThan(4.5 * got[key].error);
    }
  });

  it('do nothing to the ground state at T = 0', () => {
    const lat = createLattice(16, 2, 'up');
    sweep(lat, { T: 0 });
    sweep(lat, { T: 0 }, 'heat-bath');
    expect(magnetisation(lat)).toBe(1);
    expect(wolffStep(lat, 0)).toBe(256);
  });

  it('let a droplet shrink, at a steady rate of area', () => {
    const lat = createLattice(96, 4, 'up');
    const area = () => ((1 - magnetisation(lat)) * lat.N) / 2;
    for (let i = 0; i < lat.N; i++) if (Math.hypot((i % 96) - 48, Math.floor(i / 96) - 48) < 30) lat.s[i] = -1;
    const areas = [area()];
    for (let k = 0; k < 4; k++) {
      for (let j = 0; j < 100; j++) sweep(lat, { T: 0.8 });
      areas.push(area());
    }
    const losses = areas.slice(1).map((a, k) => areas[k] - a);
    for (const loss of losses) expect(loss).toBeGreaterThan(0);
    expect(Math.max(...losses) / Math.min(...losses)).toBeLessThan(2);
  });

  it('order above and below T_c as Yang and Onsager say, with Wolff', () => {
    for (const T of [1.8, 2.1, 2.6, 3.2]) {
      const lat = createLattice(64, 3, 'up');
      const tally = new Tally(lat.N, T);
      const clusters = wolffSettle(lat, T, 400);
      for (let k = 0; k < 900; k++) {
        wolffSteps(lat, T, clusters);
        tally.add(energy(lat), magnetisation(lat));
      }
      const { e, m } = tally.results();
      expect(Math.abs(e.value - onsagerEnergy(T))).toBeLessThan(4 * e.error + 1e-3);
      if (T < ISING_TC) expect(Math.abs(m.value - yangMagnetisation(T))).toBeLessThan(4 * m.error + 1e-3);
      else expect(m.value).toBeLessThan(0.25);
    }
  });
});

describe('hysteresis', () => {
  const cycle = (T: number) => {
    const lat = createLattice(48, 6, 'down');
    const steps = 160;
    const loop: [number, number][] = [];
    let heat = 0;
    // One cycle to forget the start, then one to measure.
    for (let c = 0; c < 2; c++) {
      loop.length = 0;
      heat = 0;
      for (let k = 0; k < steps; k++) {
        const h = -1.5 * Math.cos((2 * Math.PI * k) / steps);
        heat -= sweep(lat, { T, h }) + sweep(lat, { T, h });
        loop.push([h, magnetisation(lat)]);
      }
    }
    return { area: loopArea(loop), heat: heat / lat.N };
  };

  it('encloses an area below T_c, which is the heat given out, and less above it', () => {
    const cold = cycle(1.5);
    const hot = cycle(4);
    // m lags behind h, so the loop runs anticlockwise.
    expect(cold.area).toBeGreaterThan(1.5);
    expect(hot.area).toBeLessThan(0.3 * cold.area);
    expect(Math.abs(cold.heat - cold.area)).toBeLessThan(0.15 * cold.area);
  });

  it('measures the area of a square', () => {
    expect(
      loopArea([
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ]),
    ).toBe(4);
  });
});

describe('the infinite lattice', () => {
  it('has the critical temperature where sinh(2/T) = 1', () => {
    expect(ISING_TC).toBeCloseTo(2.269185, 6);
    expect(Math.sinh(2 / ISING_TC)).toBeCloseTo(1, 12);
  });

  it('computes elliptic integrals', () => {
    for (const kPrime of [0.05, 0.4, 0.9, 1]) {
      const k2 = 1 - kPrime * kPrime;
      const { K, E } = ellipticKE(kPrime);
      expect(K).toBeCloseTo(integrate((t) => 1 / Math.sqrt(1 - k2 * Math.sin(t) ** 2), 0, Math.PI / 2, 2000), 8);
      expect(E).toBeCloseTo(integrate((t) => Math.sqrt(1 - k2 * Math.sin(t) ** 2), 0, Math.PI / 2, 2000), 8);
    }
  });

  it('has Onsager’s energy and heat capacity', () => {
    expect(onsagerEnergy(ISING_TC)).toBeCloseTo(-Math.SQRT2, 8);
    expect(onsagerEnergy(0.1)).toBeCloseTo(-2, 10);
    expect(onsagerEnergy(1e4)).toBeCloseTo(-2 / 1e4, 6);
    for (const T of [1, 2, 2.2, 2.35, 3, 5]) {
      const d = 1e-4;
      expect(onsagerHeatCapacity(T)).toBeCloseTo((onsagerEnergy(T + d) - onsagerEnergy(T - d)) / (2 * d), 5);
    }
    // The logarithm: each tenfold approach adds the same amount, (8/π)K² ln 10 with K = 1/T_c.
    const step = onsagerHeatCapacity(ISING_TC + 1e-6) - onsagerHeatCapacity(ISING_TC + 1e-5);
    expect(step).toBeCloseTo(((8 / Math.PI) * Math.LN10) / ISING_TC ** 2, 3);
    for (const T of [0, 0.01, 0.06, 0.5, 100]) expect(Number.isFinite(onsagerHeatCapacity(T) + onsagerEnergy(T))).toBe(true);
  });

  it('has Yang’s magnetisation', () => {
    expect(yangMagnetisation(0)).toBe(1);
    expect(yangMagnetisation(1)).toBeCloseTo(0.99928, 4);
    expect(yangMagnetisation(2)).toBeCloseTo(0.91132, 4);
    expect(yangMagnetisation(ISING_TC)).toBe(0);
    expect(yangMagnetisation(3)).toBe(0);
    // Exponent one eighth.
    const t = 1e-6;
    expect(Math.log(yangMagnetisation(ISING_TC * (1 - t)) / yangMagnetisation(ISING_TC * (1 - 10 * t))) / Math.log(0.1)).toBeCloseTo(0.125, 4);
  });

  it('has walls whose tension vanishes at T_c, and correlations that reach further as T falls to it', () => {
    expect(wallTension(0)).toBe(2);
    expect(wallTension(ISING_TC - 1e-9)).toBeCloseTo(0, 7);
    expect(wallTension(1)).toBeCloseTo(2 + Math.log(Math.tanh(1)), 12);
    expect(correlationLength(ISING_TC)).toBe(Infinity);
    expect(correlationLength(3)).toBeCloseTo(1 / (Math.log(1 / Math.tanh(1 / 3)) - 2 / 3), 10);
    expect(correlationLength(2.3)).toBeGreaterThan(correlationLength(2.4));
  });

  it('has a mean-field approximation that orders at four', () => {
    expect(meanFieldMagnetisation(4)).toBe(0);
    expect(meanFieldMagnetisation(5)).toBe(0);
    expect(meanFieldMagnetisation(0)).toBe(1);
    for (const T of [0.5, 2, 3.9, 3.999]) {
      const m = meanFieldMagnetisation(T);
      expect(m).toBeGreaterThan(0);
      expect(Math.tanh((4 * m) / T)).toBeCloseTo(m, 9);
      // A minimum of the free energy.
      expect(meanFieldFreeEnergy(m, T)).toBeLessThan(meanFieldFreeEnergy(m - 0.01, T));
      expect(meanFieldFreeEnergy(m, T)).toBeLessThan(meanFieldFreeEnergy(Math.min(1, m + 0.01), T) + 1e-12);
    }
    // m → √(3(1 − T/4)) close to the critical point.
    expect(meanFieldMagnetisation(3.999)).toBeCloseTo(Math.sqrt(3 * 0.00025), 4);
    expect(meanFieldMagnetisation(5, 4, 0.5)).toBeGreaterThan(0.1);
    expect(mixingEntropy(0)).toBeCloseTo(Math.LN2, 12);
    expect(mixingEntropy(1)).toBe(0);
  });
});

describe('counting small lattices', () => {
  it('finds every state', () => {
    for (const L of [2, 3, 4]) {
      const count = countStates(L);
      expect(count.counts.reduce((a, b) => a + b, 0)).toBe(2 ** (L * L));
      expect(densityOfStates(count)[0]).toBe(2);
    }
    // The 4 × 4 lattice’s levels from the bottom, at 0, 4, 6 and 8 broken bonds.
    const g = densityOfStates(countStates(4));
    expect([g[0], g[2], g[4], g[6], g[8]]).toEqual([2, 0, 32, 64, 424]);
  });

  it('agrees with Kaufman’s formula for Z, the energy and the heat capacity', () => {
    for (const L of [2, 3, 4]) {
      const count = countStates(L);
      for (const T of [0.8, 1.5, 2.2, ISING_TC, 2.5, 4]) {
        const exact = averages(count, T);
        expect(kaufmanLogZ(L, 1 / T)).toBeCloseTo(exact.logZ, 8);
        expect(finiteEnergy(L, T)).toBeCloseTo(exact.e, 6);
        expect(finiteHeatCapacity(L, T)).toBeCloseTo(exact.C, 5);
      }
    }
  });

  it('approaches Onsager as the lattice grows', () => {
    for (const T of [1.5, 1.9, 3, 4]) {
      expect(finiteEnergy(64, T)).toBeCloseTo(onsagerEnergy(T), 4);
      expect(finiteHeatCapacity(64, T)).toBeCloseTo(onsagerHeatCapacity(T), 2);
    }
    expect(finiteHeatCapacity(64, ISING_TC)).toBeGreaterThan(finiteHeatCapacity(32, ISING_TC) + 0.2);
    for (const L of [4, 64]) for (let T = 0.5; T <= 6; T += 0.05) expect(Number.isFinite(finiteEnergy(L, T) + finiteHeatCapacity(L, T))).toBe(true);
  });

  it('finds the distribution of the magnetisation, by building the lattice up', () => {
    for (const L of [2, 3, 4]) {
      for (const T of [0.5, 2, 5]) {
        const exact = averages(countStates(L), T);
        const got = magnetisationDistribution(L, T);
        got.forEach((p, u) => expect(p).toBeCloseTo(exact.byUp[u], 10));
        const { m, chi, U } = magneticAverages(got, T);
        expect(m).toBeCloseTo(exact.m, 10);
        expect(chi).toBeCloseTo(exact.chi, 8);
        expect(U).toBeCloseTo(exact.U, 8);
      }
    }
  });

  it('finds it for 6 × 6 and 8 × 8, where cluster runs agree', () => {
    for (const L of [6, 8]) {
      const T = 2.4;
      const { m, U } = magneticAverages(magnetisationDistribution(L, T), T);
      const lat = createLattice(L, 9);
      const tally = new Tally(lat.N, T);
      for (let k = 0; k < 30_000; k++) {
        wolffStep(lat, T);
        tally.add(0, magnetisation(lat));
      }
      const got = tally.results();
      expect(Math.abs(got.m.value - m)).toBeLessThan(4 * got.m.error);
      expect(Math.abs(got.U.value - U)).toBeLessThan(4 * got.U.error);
    }
  });

  it('shows one valley when hot and two when cold, with a pass that grows with the lattice', () => {
    expect(barrierFactor(magnetisationDistribution(6, 5))).toBeCloseTo(1, 6);
    const cold = [4, 6].map((L) => barrierFactor(magnetisationDistribution(L, 1.8)));
    expect(cold[0]).toBeGreaterThan(5);
    expect(cold[1]).toBeGreaterThan(2 * cold[0]);
    for (const T of [0.4, 8]) for (const p of magnetisationDistribution(6, T)) expect(Number.isFinite(p)).toBe(true);
  });

  it('has Binder curves that cross at T_c within one per cent', () => {
    // Exact, 6 against 8 (smaller lattices cross a little further off).
    const U = (L: number, T: number) => magneticAverages(magnetisationDistribution(L, T), T).U;
    let lo = 2.1;
    let hi = 2.4;
    for (let k = 0; k < 7; k++) {
      const T = (lo + hi) / 2;
      if (U(8, T) > U(6, T)) lo = T;
      else hi = T;
    }
    expect(Math.abs((lo + hi) / 2 / ISING_TC - 1)).toBeLessThan(0.01);
  });

  it('has Binder curves that cross at T_c within one per cent, measured on 8 and 16', () => {
    const measure = (L: number, T: number) => {
      const lat = createLattice(L, 31, 'up');
      const tally = new Tally(lat.N, T);
      const perSweep = wolffSettle(lat, T, 200);
      for (let k = 0; k < (L === 8 ? 60_000 : 20_000); k++) {
        wolffSteps(lat, T, perSweep);
        tally.add(0, magnetisation(lat));
      }
      return tally.results().U;
    };
    const Ts = [2.23, 2.25, 2.27, 2.29, 2.31];
    const found = crossing(Ts, Ts.map((T) => measure(16, T)), Ts.map((T) => measure(8, T)));
    expect(Math.abs(found.value / ISING_TC - 1)).toBeLessThan(0.01);
    expect(found.error).toBeLessThan(0.008);
  });
});

describe('measuring a run', () => {
  it('finds the autocorrelation time of a series that forgets at a known rate', () => {
    const lat = createLattice(4, 77);
    // x → ρx + noise has integrated time ½(1 + ρ)/(1 − ρ).
    for (const rho of [0, 0.8, 0.95]) {
      const series: number[] = [];
      let x = 0;
      for (let i = 0; i < 60_000; i++) {
        x = rho * x + uniform(lat) - 0.5;
        series.push(x);
      }
      const exact = (0.5 * (1 + rho)) / (1 - rho);
      expect(Math.abs(autocorrelationTime(series).value / exact - 1)).toBeLessThan(0.12);
    }
    expect(autocorrelationTime([1, 1, 1, 1]).value).toBeNaN();
  });

  it('finds clusters faster than single spins at T_c', () => {
    const run = (clusters: boolean) => {
      const lat = createLattice(24, 5);
      const series: number[] = [];
      const perSweep = wolffSettle(lat, ISING_TC, 100);
      for (let k = 0; k < 6000; k++) {
        if (clusters) wolffSteps(lat, ISING_TC, perSweep);
        else sweep(lat, { T: ISING_TC });
        if (k > 500) series.push(Math.abs(magnetisation(lat)));
      }
      return autocorrelationTime(series).value;
    };
    expect(run(false)).toBeGreaterThan(10 * run(true));
  });

  it('finds where two curves cross', () => {
    const Ts = [1, 1.5, 2, 2.5, 3];
    const at = (f: (T: number) => number) => Ts.map((T) => ({ value: f(T), error: 0.01 }));
    expect(crossing(Ts, at((T) => T * T), at(() => 4.5)).value).toBeCloseTo(Math.sqrt(4.5), 10);
    expect(crossing(Ts, at((T) => T), at(() => 9)).value).toBeNaN();
    expect(crossing([1], at(() => 1).slice(0, 1), at(() => 0).slice(0, 1)).value).toBeNaN();
    // The error it claims is the scatter it has.
    const lat = createLattice(4, 12);
    const noisy = (f: (T: number) => number) => at(f).map((p) => ({ ...p, value: p.value + 0.01 * Math.sqrt(12) * (uniform(lat) - 0.5) }));
    let sum = 0;
    let claimed = 0;
    for (let k = 0; k < 2000; k++) {
      const { value, error } = crossing(Ts, noisy((T) => 0.3 * T * T), noisy(() => 1));
      sum += (value - Math.sqrt(1 / 0.3)) ** 2 / 2000;
      claimed += error / 2000;
    }
    expect(Math.sqrt(sum) / claimed).toBeGreaterThan(0.9);
    expect(Math.sqrt(sum) / claimed).toBeLessThan(1.1);
  });

  it('fits a power', () => {
    const xs = [2, 4, 8, 16];
    const { amplitude, exponent } = powerLaw(
      xs,
      xs.map((x) => ({ value: 3 * x ** 2.17, error: 0.1 * x })),
    );
    expect(amplitude).toBeCloseTo(3, 8);
    expect(exponent.value).toBeCloseTo(2.17, 8);
    expect(exponent.error).toBeGreaterThan(0);
  });

  it('counts flips from one side to the other only', () => {
    const counter = new FlipCounter(0.5);
    for (const m of [0.9, 0.4, 0.8, -0.2, -0.7, -0.3, 0.1, -0.9, 0.6]) counter.add(m);
    expect(counter.flips).toBe(2);
    expect(counter.wait.value).toBe(4.5);
    expect(new FlipCounter(0.5).wait.value).toBeNaN();
  });

  it('waits longer between flips on a larger lattice, like the barrier', () => {
    const T = 1.9;
    const wait = [4, 6].map((L) => {
      const lat = createLattice(L, 3);
      const counter = new FlipCounter(0.5);
      for (let k = 0; k < 120_000; k++) {
        sweep(lat, { T });
        counter.add(magnetisation(lat));
      }
      return counter.wait.value;
    });
    const barrier = [4, 6].map((L) => barrierFactor(magnetisationDistribution(L, T)));
    expect(wait[1] / wait[0]).toBeGreaterThan(1.5);
    expect(wait[1] / wait[0] / (barrier[1] / barrier[0])).toBeGreaterThan(0.4);
    expect(wait[1] / wait[0] / (barrier[1] / barrier[0])).toBeLessThan(2.5);
  });
});

describe('the chain', () => {
  it('has the exact energy, heat capacity and domains', () => {
    const T = 0.9;
    const lat = createLattice(600, 21, 'random', 1);
    for (let k = 0; k < 400; k++) sweep(lat, { T }, 'heat-bath');
    let e = 0;
    let walls = 0;
    const corr = new Float64Array(6);
    const runs = 1500;
    for (let k = 0; k < runs; k++) {
      for (let j = 0; j < 4; j++) sweep(lat, { T }, 'heat-bath');
      e += energy(lat) / runs;
      for (let i = 0; i < lat.N; i++) {
        if (lat.s[i] !== lat.s[(i + 1) % lat.N]) walls++;
        for (let r = 0; r < 6; r++) corr[r] += (lat.s[i] * lat.s[(i + r) % lat.N]) / (lat.N * runs);
      }
    }
    expect(e).toBeCloseTo(chainEnergy(T), 2);
    expect(walls / (lat.N * runs)).toBeCloseTo(chainWallShare(T), 2);
    expect(Math.abs((lat.N * runs) / walls / chainDomain(T) - 1)).toBeLessThan(0.03);
    for (let r = 0; r < 6; r++) expect(Math.abs(corr[r] - Math.tanh(1 / T) ** r)).toBeLessThan(0.02);
    expect(Math.exp(-1 / chainCorrelationLength(T))).toBeCloseTo(Math.tanh(1 / T), 12);
    const d = 1e-5;
    expect(chainHeatCapacity(T)).toBeCloseTo((chainEnergy(T + d) - chainEnergy(T - d)) / (2 * d), 6);
    expect(chainEnergy(T)).toBeCloseTo(2 * chainWallShare(T) - 1, 12);
  });

  it('is cut into runs', () => {
    expect(runLengths([1, 1, -1, -1, -1, 1])).toEqual([3, 3]);
    expect(runLengths([1, -1, 1, -1])).toEqual([1, 1, 1, 1]);
    expect(runLengths([1, 1, 1])).toEqual([3]);
    const lat = createLattice(500, 3, 'random', 1);
    expect(runLengths(lat.s).reduce((a, b) => a + b, 0)).toBe(500);
  });

  it('has least free energy at the exact number of walls, never zero', () => {
    expect(logFactorial(5)).toBeCloseTo(Math.log(120), 12);
    expect(logFactorial(25)).toBeCloseTo(58.00360522298052, 9);
    for (const T of [0.4, 1, 3]) {
      const N = 4000;
      let best = 0;
      for (let n = 0; n <= N / 2; n++) if (wallsFreeEnergy(n, N, T) < wallsFreeEnergy(best, N, T)) best = n;
      expect(Math.abs(best - N * chainWallShare(T))).toBeLessThan(1.5);
      expect(best).toBeGreaterThan(0);
    }
  });
});

/** Mean of s s′ on a bond along a ring strip with equal couplings, by summing over pairs of rows. */
function bondAlong(W: number, T: number): number {
  const rows = 1 << W;
  const v = new Float64Array(rows).fill(1);
  const bonds = (r: number) => rowSum(~(r ^ ((r >> 1) | ((r & 1) << (W - 1)))) & (rows - 1), W);
  const V = (r: number, q: number) => Math.exp((0.5 * bonds(r) + 0.5 * bonds(q) + rowSum(~(r ^ q) & (rows - 1), W)) / T);
  for (let k = 0; k < 300; k++) {
    const next = new Float64Array(rows);
    let norm = 0;
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < rows; q++) next[r] += V(r, q) * v[q];
      norm += next[r] ** 2;
    }
    for (let r = 0; r < rows; r++) v[r] = next[r] / Math.sqrt(norm);
  }
  let total = 0;
  let sum = 0;
  for (let r = 0; r < rows; r++) {
    for (let q = 0; q < rows; q++) {
      const p = v[r] * V(r, q) * v[q];
      total += p;
      sum += (p * rowSum(~(r ^ q) & (rows - 1), W)) / W;
    }
  }
  return sum / total;
}

describe('strips', () => {
  /** ln Z by visiting every state of a strip with its ends joined. */
  const brute = (W: number, length: number, T: number, ring: boolean) => {
    const N = W * length;
    let Z = 0;
    for (let state = 0; state < 2 ** N; state++) {
      const s = (x: number, y: number) => ((state >> (x + W * y)) & 1 ? 1 : -1);
      let E = 0;
      for (let y = 0; y < length; y++) {
        for (let x = 0; x < W; x++) {
          E -= s(x, y) * s(x, (y + 1) % length);
          if (x < W - 1 || ring) E -= s(x, y) * s((x + 1) % W, y);
        }
      }
      Z += Math.exp(-E / T);
    }
    return Math.log(Z);
  };

  it('agree with every state counted, for widths one to six', () => {
    for (const [W, length] of [
      [1, 8],
      [2, 5],
      [3, 4],
      [4, 3],
      [5, 2],
      [6, 2],
    ]) {
      for (const ring of [false, true]) {
        for (const T of [1.2, 2.5]) expect(stripLogZ(W, length, T, ring)).toBeCloseTo(brute(W, length, T, ring), 8);
      }
    }
  });

  it('have the chain’s correlation length at width one, and the fermion formula’s on a ring', () => {
    for (const T of [1, 2, 4]) expect(stripSpectrum(1, T).xi / chainCorrelationLength(T)).toBeCloseTo(1, 9);
    for (const W of [3, 4, 6]) {
      for (const T of [1.6, ISING_TC, 3.5]) {
        const K = 1 / T;
        const gamma = (l: number) => {
          if (l === 0) return 2 * K + Math.log(Math.tanh(K));
          return Math.acosh(Math.cosh(2 * K) ** 2 / Math.sinh(2 * K) - Math.cos((l * Math.PI) / W));
        };
        let inverse = 0;
        for (let r = 0; r < W; r++) inverse += (gamma(2 * r + 1) - gamma(2 * r)) / 2;
        expect(stripSpectrum(W, T, true).xi * inverse).toBeCloseTo(1, 6);
      }
    }
  });

  it('can be drawn row by row in equilibrium, and their memory measured', () => {
    for (const [W, T, ring] of [
      [1, 1, false],
      [3, 1.8, false],
      [4, 2.269, true],
      [6, 3, false],
    ] as [number, number, boolean][]) {
      const { xi } = stripSpectrum(W, T, ring);
      const sampler = createStripSampler(W, T, ring, 13);
      const memory = new StripMemory(xi);
      let along = 0;
      const rows = 60_000;
      for (let k = 0; k < rows; k++) {
        const before = sampler.row;
        memory.add(rowSum(sampler.next(), W));
        along += rowSum(~(before ^ sampler.row) & ((1 << W) - 1), W) / W / rows;
      }
      const { value, error } = memory.length;
      expect(error).toBeLessThan(0.12 * xi);
      expect(Math.abs(value - xi)).toBeLessThan(4 * error);
      if (W === 1) expect(along).toBeCloseTo(Math.tanh(1 / T), 1);
      // The energy of the bonds along the strip, from the same distribution by another road.
      if (ring) expect(Math.abs(along - bondAlong(W, T))).toBeLessThan(0.01);
    }
  });

  it('remember further the wider they are, and much further below T_c', () => {
    const growth = (T: number) => stripSpectrum(6, T).xi / stripSpectrum(5, T).xi;
    for (const T of [1.4, 2, ISING_TC, 3, 5]) for (let W = 1; W < 6; W++) expect(stripSpectrum(W + 1, T).xi).toBeGreaterThan(stripSpectrum(W, T).xi);
    // Below T_c each row of width multiplies ξ by about e to the wall tension over T; above, it levels off.
    expect(growth(1.4) / Math.exp(wallTension(1.4) / 1.4)).toBeGreaterThan(0.85);
    expect(growth(1.4) / Math.exp(wallTension(1.4) / 1.4)).toBeLessThan(1.15);
    expect(growth(5)).toBeLessThan(1.02);
    expect(stripSpectrum(6, 5, true).xi / correlationLength(5)).toBeCloseTo(1, 1);
    // At T_c on a ring ξ tends to 4W/π.
    expect((stripSpectrum(8, ISING_TC, true).xi * Math.PI) / 32).toBeCloseTo(1, 1);
  });
});

describe('Peierls’s curves', () => {
  it('counts closed curves', () => {
    let drawn = 0;
    const counted = countPolygons(16, (points) => {
      drawn++;
      const [x, y] = points[points.length - 1];
      expect(Math.abs(x) + Math.abs(y)).toBe(1);
    });
    expect(drawn).toBe(1 + 2 + 7 + 28 + 124 + 588 + 2938);
    expect([...counted.values()].map((c) => c.polygons)).toEqual([1, 2, 7, 28, 124, 588, 2938]);
    expect([...counted.values()].slice(0, 3).map((c) => c.around)).toEqual([1, 4, 22]);
    for (const [l, { around }] of counted) expect(around).toBeLessThanOrEqual(aroundBound(l));
  });

  it('bounds the magnetisation from below when cold', () => {
    const counted = countPolygons(14);
    for (const T of [0.8, 1.2, 1.4]) {
      const { counted: a, rest } = peierlsBound(counted, T);
      // The chance that a spin points the wrong way is (1 − m)/2.
      expect(a + rest).toBeGreaterThan((1 - yangMagnetisation(T)) / 2);
      expect(a + rest).toBeLessThan(0.5);
    }
    expect(peierlsBound(counted, 2 / Math.log(3) + 0.01).rest).toBe(Infinity);
    // The closed form of the tail against adding it up.
    const T = 1.5;
    let sum = 0;
    for (let l = 16; l < 500; l += 2) sum += aroundBound(l) * Math.exp((-2 * l) / T);
    expect(peierlsBound(counted, T).rest).toBeCloseTo(sum, 10);
  });
});
