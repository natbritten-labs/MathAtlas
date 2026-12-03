import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { R_GAS, ZERO_C } from '@/lib/thermo/constants';
import { createGas, kineticEnergy, stepGas, temperatureOf } from '@/lib/thermo/gas';
import {
  G_STANDARD,
  JOULE_1850,
  REAL_GASES,
  RUN_TIME,
  SUBSTANCES,
  WARMING_STAGES,
  WARMING_TOTAL,
  WATER_C,
  classicalCv,
  createDumbbells,
  createHeatingRun,
  curvePressure,
  drivePiston,
  dryLapseRate,
  dumbbellEnergies,
  energyAccount,
  gammaOf,
  heatFlight,
  heatIn,
  heaterTemperature,
  internalEnergy,
  legAccount,
  legEnd,
  legPoints,
  measuredCapacity,
  mixedTemperature,
  mixingTemperatures,
  openAccount,
  paddleRise,
  pathAccount,
  pistonForce,
  reboundSpeed,
  rigidFreedom,
  runningAccount,
  slowAdiabatTemperature,
  slowAdiabatWork,
  slowIsothermWork,
  soundSpeed,
  squeezedTemperature,
  stepDumbbells,
  stepHeatingRun,
  temperature,
  warmedWater,
  type Domain,
  type Leg,
  type State,
} from '@/lib/thermo/first-law';

vi.setConfig({ testTimeout: 30_000 });

const spec = { n: 150, radius: 0.008, height: 1 };
const box = (width: number, seed = 1) => createGas({ ...spec, width, temperature: 1, seed });

describe('one bounce off a moving wall', () => {
  it('adds twice the speed of the wall, and the simulated gas agrees', () => {
    expect(reboundSpeed(500, 150)).toBe(800);
    expect(reboundSpeed(500, -150)).toBe(200);
    expect(reboundSpeed(500, 0)).toBe(500);
    expect(reboundSpeed(300, -300)).toBeNull();
    const gas = createGas({ n: 1, width: 1, height: 1, radius: 0.01, temperature: 1 });
    gas.x[0] = 0.5;
    gas.y[0] = 0.5;
    gas.vx[0] = 1.2;
    gas.vy[0] = 0;
    gas.piston.v = -0.3;
    stepGas(gas, 0.5);
    expect(-gas.vx[0]).toBeCloseTo(reboundSpeed(1.2, 0.3)!, 12);
    // Energy gained, 2mu(v + u).
    expect(-gas.work).toBeCloseTo(2 * 0.3 * (1.2 + 0.3), 12);
  });
});

describe('the piston', () => {
  it('goes where it is sent, waits there, and the account balances to rounding', () => {
    const gas = box(1.6);
    const start = openAccount(gas);
    for (let k = 0; k < 400; k++) drivePiston(gas, 1.2, 1, 0.004);
    expect(gas.width).toBeCloseTo(1.2, 12);
    expect(gas.piston.v).toBe(0);
    expect(gas.t).toBeCloseTo(1.6, 9);
    const a = energyAccount(gas, start);
    expect(a.heat).toBe(0);
    expect(a.work).toBeGreaterThan(0);
    expect(Math.abs(a.residual)).toBeLessThan(1e-9);
    drivePiston(gas, 1.2, 1, 0.1);
    expect(gas.width).toBeCloseTo(1.2, 12);
  });

  it('squeezing slowly with insulated walls follows the adiabat: T × area constant, corrected for the discs', () => {
    const gas = box(1.6);
    openAccount(gas);
    drivePiston(gas, 0.8, 0.06, 0.8 / 0.06 + 0.5);
    const predicted = slowAdiabatTemperature(spec, 1, 1.6, 0.8);
    expect(Math.abs(temperatureOf(gas) / predicted - 1)).toBeLessThan(0.04);
    expect(Math.abs(-gas.work / slowAdiabatWork(spec, 1, 1.6, 0.8) - 1)).toBeLessThan(0.07);
    // Discs of no size: exactly doubled, and T × A constant everywhere.
    const ideal = { ...spec, radius: 0 };
    expect(slowAdiabatTemperature(ideal, 1, 1.6, 0.8)).toBeCloseTo(2, 6);
    expect(slowAdiabatTemperature(ideal, 1, 0.7, 1.9) * 1.9).toBeCloseTo(0.7, 6);
    expect(slowIsothermWork(ideal, 1.5, 1.6, 0.8)).toBeCloseTo(150 * 1.5 * Math.LN2, 4);
    expect(pistonForce(ideal, 0.8, 2)).toBeCloseTo((150 * 2) / 0.8, 9);
  });

  it('squeezing slowly with heat-bath walls gives out as heat what goes in as work', () => {
    let work = 0;
    let heat = 0;
    let predicted = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const gas = box(1.6, seed);
      gas.bath = { left: 1, right: 1, top: 1, bottom: 1 };
      const start = openAccount(gas);
      drivePiston(gas, 0.8, 0.08, 10);
      // The gas flickers about the walls' temperature, so average the heat over a while.
      let mean = 0;
      for (let k = 0; k < 20; k++) {
        stepGas(gas, 0.1);
        mean += heatIn(gas) / 20;
      }
      const a = energyAccount(gas, start);
      expect(Math.abs(a.residual)).toBeLessThan(1e-9);
      work += a.work;
      heat += mean;
      predicted += slowIsothermWork(spec, 1, 1.6, 0.8);
    }
    expect(Math.abs(-heat / work - 1)).toBeLessThan(0.05);
    expect(Math.abs(work / predicted - 1)).toBeLessThan(0.08);
  });

  it('a fast squeeze needs more work than a slow one, and a faster one more still', () => {
    const work = (speed: number) => {
      const gas = box(1.6);
      openAccount(gas);
      drivePiston(gas, 0.8, speed, 0.8 / speed + 0.2);
      return -gas.work;
    };
    const slow = slowAdiabatWork(spec, 1, 1.6, 0.8);
    expect(work(0.5)).toBeGreaterThan(1.05 * slow);
    expect(work(1.5)).toBeGreaterThan(2 * slow);
    expect(work(4)).toBeGreaterThan(8 * slow);
  });

  it('a piston faster than the molecules gets almost no work from them', () => {
    const gas = box(0.8);
    openAccount(gas);
    drivePiston(gas, 1.6, 4, 0.2);
    const slow = -slowAdiabatWork(spec, 1, 0.8, 1.6);
    expect(slow).toBeGreaterThan(60);
    expect(gas.work).toBeLessThan(0.02 * slow);
  });

  it('free expansion leaves the temperature alone', () => {
    const gas = createGas({ ...spec, width: 1.6, temperature: 1, seed: 3, within: [0, 0.8] });
    gas.partition = { x: 0.8, gapFrom: 0, gapTo: 0 };
    const start = openAccount(gas);
    stepGas(gas, 1);
    gas.partition = null;
    stepGas(gas, 6);
    expect(Math.abs(temperatureOf(gas) - 1)).toBeLessThan(1e-9);
    const a = energyAccount(gas, start);
    expect(a.work).toBeCloseTo(0, 12);
    expect(a.heat).toBe(0);
    let right = 0;
    for (let i = 0; i < gas.n; i++) if (gas.x[i] > 0.8) right++;
    expect(right).toBeGreaterThan(50);
    expect(right).toBeLessThan(100);
  });
});

describe('heat capacities of the simulated gas', () => {
  it('are 1 per disc at constant area and 2 at constant pressure', () => {
    const fixedArea = createHeatingRun(false, 1);
    stepHeatingRun(fixedArea, RUN_TIME);
    expect(measuredCapacity(fixedArea)).toBeCloseTo(1, 9);
    let mean = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const run = createHeatingRun(true, seed);
      expect(measuredCapacity(run)).toBeNaN();
      stepHeatingRun(run, RUN_TIME + 1);
      expect(run.done).toBe(true);
      const c = measuredCapacity(run);
      expect(Math.abs(c / 2 - 1)).toBeLessThan(0.1);
      mean += c / 3;
      // The heat goes into warming the gas, lifting the weight, and the piston's own motion and friction.
      const g = run.gas;
      const books = kineticEnergy(g) - g.n - g.piston.force * (g.width - 0.6) + 0.5 * g.piston.mass * g.piston.v ** 2 + g.dissipated;
      expect(Math.abs(books / heatIn(g) - 1)).toBeLessThan(0.01);
    }
    expect(Math.abs(mean / 2 - 1)).toBeLessThan(0.05);
    expect(heaterTemperature(0)).toBe(1);
    expect(heaterTemperature(RUN_TIME)).toBeCloseTo(2.4, 12);
  });
});

describe('dumbbells', () => {
  it('conserve energy, stay in the box, and share it equally among three ways of moving', () => {
    const d = createDumbbells(100, 1, 4);
    expect(dumbbellEnergies(d).spin).toBe(0);
    expect(dumbbellEnergies(d).total).toBeCloseTo(1, 12);
    stepDumbbells(d, 2);
    const sums = { across: 0, up: 0, spin: 0 };
    for (let k = 0; k < 300; k++) {
      stepDumbbells(d, 0.1);
      const e = dumbbellEnergies(d);
      sums.across += e.across / 300;
      sums.up += e.up / 300;
      sums.spin += e.spin / 300;
    }
    expect(d.collisions).toBeGreaterThan(10_000);
    expect(dumbbellEnergies(d).total).toBeCloseTo(1, 10);
    for (const share of [sums.across, sums.up, sums.spin]) expect(Math.abs(3 * share - 1)).toBeLessThan(0.05);
    for (let i = 0; i < d.n; i++) {
      expect(d.x[i]).toBeGreaterThan(0);
      expect(d.x[i]).toBeLessThan(1);
      expect(d.y[i]).toBeGreaterThan(0);
      expect(d.y[i]).toBeLessThan(1);
    }
  });

  it('conserve momentum, energy and angular momentum in one collision away from the walls', () => {
    const d = createDumbbells(2, 1, 1);
    d.x.set([0.45, 0.55]);
    d.y.set([0.5, 0.51]);
    d.vx.set([1, -0.5]);
    d.vy.set([0.1, 0.2]);
    d.spin.set([3, -7]);
    d.angle.set([0.4, 1.9]);
    const totals = () => {
      let px = 0;
      let py = 0;
      let l = 0;
      for (let i = 0; i < 2; i++) {
        px += d.vx[i];
        py += d.vy[i];
        l += d.x[i] * d.vy[i] - d.y[i] * d.vx[i] + d.inertia * d.spin[i];
      }
      return [px, py, l, dumbbellEnergies(d).total];
    };
    const before = totals();
    for (let k = 0; k < 200 && d.collisions === 0; k++) stepDumbbells(d, 0.001);
    expect(d.collisions).toBeGreaterThan(0);
    const after = totals();
    expect(after[0]).toBeCloseTo(before[0], 12);
    expect(after[1]).toBeCloseTo(before[1], 12);
    // The impulse acts along the line between two disc centres, so angular momentum is kept too.
    expect(after[2]).toBeCloseTo(before[2], 12);
    expect(after[3]).toBeCloseTo(before[3], 12);
  });

  it('take the heat they are given, and end at two thirds of it as temperature', () => {
    const d = createDumbbells(100, 1, 5);
    heatFlight(d.vx, d.vy, d.n, 0.5);
    expect(dumbbellEnergies(d).total).toBeCloseTo(1.5, 12);
    stepDumbbells(d, 2);
    let T = 0;
    for (let k = 0; k < 120; k++) {
      stepDumbbells(d, 0.1);
      const e = dumbbellEnergies(d);
      T += (e.across + e.up) / 120;
    }
    expect(Math.abs(T - 1)).toBeLessThan(0.04);
  });
});

const domain: Domain = { V: [4, 40], P: [20, 400] };
const A: State = { V: 10, P: 300 };

describe('a mole of ideal gas', () => {
  it('has temperature PV/R, energy ½fRT and γ = 1 + 2/f', () => {
    expect(temperature({ V: 24.465, P: 101.325 })).toBeCloseTo(298.15, 1);
    expect(internalEnergy(A, 3)).toBeCloseTo(1.5 * R_GAS * temperature(A), 9);
    expect(gammaOf(3)).toBeCloseTo(5 / 3, 12);
    expect(gammaOf(5)).toBeCloseTo(1.4, 12);
  });

  it('obeys ΔU = Q − W along every kind of leg, and the drawn leg agrees with the closed form', () => {
    for (const f of [3, 5, 6]) {
      for (const kind of ['isotherm', 'adiabat', 'isobar', 'isochore', 'straight'] as Leg[]) {
        for (const pointer of [{ V: 25, P: 90 }, { V: 5, P: 380 }]) {
          const to = legEnd(kind, A, pointer, f, domain);
          const exact = legAccount(kind, A, to, f);
          expect(exact.change).toBeCloseTo(exact.heat - exact.workBy, 8);
          const drawn = pathAccount(legPoints(kind, A, to, f, 800), f);
          expect(drawn.workBy / 1000).toBeCloseTo(exact.workBy / 1000, 4);
          expect(drawn.heat / 1000).toBeCloseTo(exact.heat / 1000, 4);
          expect(drawn.change).toBeCloseTo(exact.change, 8);
          if (kind === 'isotherm') expect(Math.abs(exact.change)).toBeLessThan(1e-8);
          if (kind === 'adiabat') {
            expect(exact.heat).toBe(0);
            for (const q of legPoints(kind, A, to, f)) expect((q.P * q.V ** gammaOf(f)) / (A.P * A.V ** gammaOf(f))).toBeCloseTo(1, 10);
          }
        }
      }
      // The adiabat is γ times as steep as the isotherm.
      const slope = (kind: 'isotherm' | 'adiabat') => (curvePressure(kind, A, 10.001, f) - curvePressure(kind, A, 9.999, f)) / 0.002;
      expect(slope('adiabat') / slope('isotherm')).toBeCloseTo(gammaOf(f), 4);
    }
  });

  it('keeps every leg inside the chart, wherever the pointer is', () => {
    const inside = (v: number, [lo, hi]: [number, number]) => v >= lo - 1e-9 && v <= hi + 1e-9;
    const rng = makeRng(8);
    for (let k = 0; k < 500; k++) {
      const from = { V: 4 + 36 * rng.uniform(), P: 20 + 380 * rng.uniform() };
      const pointer = { V: -20 + 100 * rng.uniform(), P: -200 + 900 * rng.uniform() };
      for (const kind of ['isotherm', 'adiabat', 'isobar', 'isochore', 'straight'] as Leg[]) {
        const to = legEnd(kind, from, pointer, 3 + (k % 4), domain);
        expect(inside(to.V, domain.V) && inside(to.P, domain.P)).toBe(true);
      }
    }
  });

  it('gains the same energy along any drawn path between the same points, for different heat and work', () => {
    const rng = makeRng(3);
    const B: State = { V: 32, P: 150 };
    const works = new Set<string>();
    for (let k = 0; k < 20; k++) {
      const path: State[] = [A];
      for (let i = 0; i < 40; i++) path.push({ V: 4 + 36 * rng.uniform(), P: 20 + 380 * rng.uniform() });
      path.push(B);
      const a = pathAccount(path, 5);
      expect(a.change).toBeCloseTo(internalEnergy(B, 5) - internalEnergy(A, 5), 8);
      expect(a.change).toBeCloseTo(a.heat - a.workBy, 6);
      expect(a.heat).toBeCloseTo(a.heatIn - a.heatOut, 6);
      works.add(a.workBy.toFixed(0));
    }
    expect(works.size).toBe(20);
  });

  it('does net work equal to the area of a closed loop, all of it paid for in heat', () => {
    const corner: State[] = [A, { V: 30, P: 300 }, { V: 30, P: 100 }, { V: 10, P: 100 }, A];
    const loop = pathAccount(corner, 5);
    expect(loop.workBy).toBeCloseTo(20 * 200, 9);
    expect(loop.heat).toBeCloseTo(20 * 200, 9);
    expect(loop.change).toBeCloseTo(0, 9);
    expect(pathAccount([...corner].reverse(), 5).workBy).toBeCloseTo(-4000, 9);
    expect(runningAccount([A], 5)).toHaveLength(1);
    // There and back along the same curve: nothing.
    const out = legPoints('isotherm', A, legEnd('isotherm', A, { V: 30, P: 0 }, 5, domain), 5);
    expect(pathAccount([...out, ...[...out].reverse()], 5).workBy).toBeCloseTo(0, 8);
  });
});

describe('air', () => {
  it('carries sound at 343 m/s at 20 °C, where Newton’s isothermal formula gives 290', () => {
    const right = soundSpeed(gammaOf(5), ZERO_C + 20);
    const newton = soundSpeed(1, ZERO_C + 20);
    expect(Math.abs(right / 343 - 1)).toBeLessThan(0.01);
    expect(Math.abs(newton / 290 - 1)).toBeLessThan(0.01);
    expect(1 - newton / right).toBeCloseTo(0.155, 3);
  });

  it('cools by 9.8 K per kilometre as it rises, and passes 900 K in a diesel cylinder', () => {
    expect(1000 * dryLapseRate()).toBeCloseTo(9.8, 1);
    expect(squeezedTemperature(ZERO_C + 20, 18, 5)).toBeGreaterThan(925);
    expect(squeezedTemperature(ZERO_C + 20, 18, 5)).toBeLessThan(935);
    // Halving the volume: argon and nitrogen.
    expect(squeezedTemperature(1, 2, 3)).toBeCloseTo(1.59, 2);
    expect(squeezedTemperature(1, 2, 5)).toBeCloseTo(1.32, 2);
  });
});

describe('real heat capacities', () => {
  it('match equal shares for single atoms and for stiff pairs, and not for carbon dioxide', () => {
    const cv = (formula: string) => REAL_GASES.find((g) => g.formula === formula)!;
    expect(cv('He').cv).toBe(12.5);
    expect(cv('N₂').cv).toBe(20.8);
    expect(cv('O₂').cv).toBe(21.1);
    for (const g of REAL_GASES) {
      const ratio = g.cv / classicalCv(rigidFreedom(g.shape));
      expect(ratio).toBeGreaterThan(0.98);
      if (['He', 'Ar', 'H₂', 'N₂', 'O₂', 'H₂O'].includes(g.formula)) expect(ratio).toBeLessThan(1.02);
      if (g.formula === 'CO₂') expect(ratio).toBeGreaterThan(1.3);
    }
    expect(3 * R_GAS).toBeCloseTo(24.9, 1);
  });
});

describe('warming water', () => {
  it('adds up, with boiling the largest share', () => {
    expect(WARMING_TOTAL).toBeCloseTo(2.1 * 20 + 334 + 418 + 2257 + 40, 9);
    expect(WARMING_STAGES[3].heat / WARMING_TOTAL).toBeGreaterThan(0.7);
    expect(warmedWater(0)).toMatchObject({ celsius: -20, stage: 0, ice: 1 });
    expect(warmedWater(WARMING_TOTAL)).toMatchObject({ celsius: 120, stage: 4, steam: 1 });
    expect(warmedWater(1e9).celsius).toBe(120);
    expect(warmedWater(-5).celsius).toBe(-20);
    expect(warmedWater(42 + 167)).toMatchObject({ celsius: 0, stage: 1 });
    expect(warmedWater(42 + 167).ice).toBeCloseTo(0.5, 9);
    let last = -20;
    for (let q = 0; q <= WARMING_TOTAL; q += 1) {
      const w = warmedWater(q);
      expect(w.celsius).toBeGreaterThanOrEqual(last - 1e-9);
      expect(w.ice + w.liquid + w.steam).toBeCloseTo(1, 12);
      last = w.celsius;
    }
  });
});

describe('mixing and stirring', () => {
  it('a mixture keeps its energy all the way to the common temperature', () => {
    for (const s of SUBSTANCES) {
      for (const [m, t] of [[0.05, 99], [1, 1], [1, 99]]) {
        const a = { mass: m, c: s.c, celsius: t };
        const b = { mass: 0.1, c: WATER_C, celsius: 20 };
        const energy = (x: number, y: number) => a.mass * a.c * x + b.mass * b.c * y;
        for (const seconds of [0, 0.5, 20, 1e6]) {
          const [x, y] = mixingTemperatures(a, b, 40, seconds);
          expect(energy(x, y) / energy(a.celsius, b.celsius)).toBeCloseTo(1, 10);
        }
        const [x, y] = mixingTemperatures(a, b, 40, 1e6);
        expect(x).toBeCloseTo(mixedTemperature(a, b), 9);
        expect(y).toBeCloseTo(mixedTemperature(a, b), 9);
      }
    }
    expect(mixedTemperature({ mass: 1, c: WATER_C, celsius: 80 }, { mass: 1, c: WATER_C, celsius: 20 })).toBe(50);
  });

  it('a 10 kg weight falling 42.7 m warms a kilogram of water by one degree', () => {
    expect(paddleRise(10, 42.7, 1)).toBeCloseTo(1, 2);
    expect(paddleRise(20, 42.7, 1)).toBeCloseTo(2 * paddleRise(10, 42.7, 1), 12);
    expect(WATER_C / G_STANDARD / 10).toBeCloseTo(42.7, 1);
    // Joule's 772 foot-pounds, within 1% of the modern figure.
    expect(JOULE_1850).toBeCloseTo(4154, 0);
    expect(Math.abs(JOULE_1850 / WATER_C - 1)).toBeLessThan(0.01);
  });
});
