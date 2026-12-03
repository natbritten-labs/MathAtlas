import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { ATM, R_GAS } from '@/lib/thermo/constants';
import { createGas, resetCounters, stepGas } from '@/lib/thermo/gas';
import {
  AIR_GAMMA,
  ENGINE_DISCS,
  ENGINE_RADIUS,
  adiabaticLength,
  adiabaticTemperature,
  advanceRunner,
  bestPowerAt,
  bestWorkingTemperatures,
  buildCycle,
  carnotEfficiency,
  clearAccounts,
  coupleEngines,
  crankTravel,
  createParticleEngine,
  createRunner,
  curzonAhlborn,
  dieselCutoff,
  dieselEfficiency,
  discPressure,
  drawnLoop,
  energyGained,
  entropyAbove,
  finiteTimeEngine,
  heatCapacityV,
  idealFourStroke,
  idealFridge,
  idealHeatPump,
  irreversibilityLedger,
  isothermalEntropy,
  kitchen,
  legStates,
  loadStrokes,
  loopWork,
  makeLeg,
  measureCycles,
  ottoEfficiency,
  planCycle,
  planOneReservoir,
  planPeriod,
  pressureFromImpulse,
  pressureOf,
  ratioLimits,
  refrigerator,
  roundedFourStroke,
  runnerPhase,
  setContact,
  stateAt,
  stepEngine,
  totals,
  wallImpulse,
  type CycleName,
  type FourStrokeOptions,
} from '@/lib/thermo/cycles';

vi.setConfig({ testTimeout: 30_000 });

const NAMES: CycleName[] = ['carnot', 'stirling', 'regenerated', 'otto', 'diesel', 'brayton'];

describe('legs', () => {
  it('obey the first law, and agree with a numerical ∫P dV', () => {
    const from = { V: 0.01, T: 400 };
    for (const gamma of [5 / 3, 1.4]) {
      for (const [kind, target] of [['isotherm', 0.025], ['adiabat', 0.025], ['isochore', 700], ['isobar', 700]] as const) {
        const leg = makeLeg(kind, from, target, gamma);
        expect(leg.heat - leg.work).toBeCloseTo(heatCapacityV(gamma) * (leg.to.T - leg.from.T), 8);
        const states = legStates(leg, gamma, 2000);
        let work = 0;
        for (let i = 1; i < states.length; i++) work += 0.5 * (pressureOf(states[i]) + pressureOf(states[i - 1])) * (states[i].V - states[i - 1].V);
        expect(work).toBeCloseTo(leg.work, 2);
        expect(states[2000].T).toBeCloseTo(leg.to.T, 8);
        expect(states[2000].V).toBeCloseTo(leg.to.V, 10);
        // Entropy from ∫dQ/T.
        let s = 0;
        for (let i = 1; i < states.length; i++) {
          const a = states[i - 1];
          const b = states[i];
          const dQ = heatCapacityV(gamma) * (b.T - a.T) + 0.5 * (pressureOf(a) + pressureOf(b)) * (b.V - a.V);
          s += dQ / (0.5 * (a.T + b.T));
        }
        expect(s).toBeCloseTo(leg.entropy, 4);
        if (kind === 'adiabat') expect(pressureOf(leg.to) * leg.to.V ** gamma).toBeCloseTo(pressureOf(from) * from.V ** gamma, 6);
      }
    }
  });

  it('entropy and temperature fix the state', () => {
    const zero = { V: 0.02, T: 300 };
    const s = stateAt(7, 520, zero, 1.4);
    expect(entropyAbove(s, zero, 1.4)).toBeCloseTo(7, 10);
  });
});

describe('cycles', () => {
  it('close: the gas returns to its starting state, energy and entropy', () => {
    for (const name of NAMES) {
      const { legs } = buildCycle(name, { hot: 900, cold: 300, ratio: 3, gamma: 1.4 });
      const last = legs[legs.length - 1].to;
      expect(last.T / legs[0].from.T).toBeCloseTo(1, 10);
      expect(last.V / legs[0].from.V).toBeCloseTo(1, 10);
      const t = totals(legs);
      expect(t.heatIn - t.heatOut).toBeCloseTo(t.work, 7);
      expect(legs.reduce((s, l) => s + l.entropy, 0)).toBeCloseTo(0, 9);
      expect(t.entropyIn).toBeCloseTo(t.entropyOut, 9);
      expect(t.work).toBeGreaterThan(0);
    }
  });

  it('have the textbook efficiencies', () => {
    const o = { hot: 1800, cold: 300, ratio: 8, gamma: 1.4 };
    expect(totals(buildCycle('carnot', o).legs).efficiency).toBeCloseTo(1 - 300 / 1800, 10);
    expect(totals(buildCycle('regenerated', o).legs).efficiency).toBeCloseTo(1 - 300 / 1800, 10);
    expect(totals(buildCycle('otto', o).legs).efficiency).toBeCloseTo(ottoEfficiency(8, 1.4), 10);
    // Brayton: 1 − (pressure ratio)^((1−γ)/γ), which is 1 − r^(1−γ).
    expect(totals(buildCycle('brayton', o).legs).efficiency).toBeCloseTo(1 - (8 ** 1.4) ** (-0.4 / 1.4), 10);
    const diesel = buildCycle('diesel', { ...o, ratio: 16 });
    const cutoff = diesel.legs[1].to.V / diesel.legs[1].from.V;
    expect(cutoff).toBeGreaterThan(1);
    expect(totals(diesel.legs).efficiency).toBeCloseTo(dieselEfficiency(16, cutoff, 1.4), 10);
    const cv = heatCapacityV(1.4);
    const stirling = R_GAS * 1500 * Math.log(8) / (R_GAS * 1800 * Math.log(8) + cv * 1500);
    expect(totals(buildCycle('stirling', o).legs).efficiency).toBeCloseTo(stirling, 10);
    expect(ottoEfficiency(10, 1.4)).toBeCloseTo(0.6019, 4);
    // A very short burn makes Diesel's cycle Otto's.
    expect(dieselEfficiency(10, 1.0001, 1.4)).toBeCloseTo(ottoEfficiency(10, 1.4), 4);
  });

  it('never beat Carnot for their own extreme temperatures, over every setting', () => {
    const rng = makeRng(5);
    for (let k = 0; k < 4000; k++) {
      const name = NAMES[k % NAMES.length];
      const o = {
        hot: 450 + 1550 * rng.uniform(),
        cold: 250 + 150 * rng.uniform(),
        ratio: 1.2 + 19 * rng.uniform(),
        gamma: rng.uniform() < 0.5 ? 1.4 : 5 / 3,
      };
      const t = totals(buildCycle(name, o).legs);
      expect(t.work).toBeGreaterThan(0);
      expect(t.hottest).toBeLessThan(o.hot * (1 + 1e-9));
      expect(t.coldest).toBeGreaterThan(o.cold * (1 - 1e-9));
      expect(t.efficiency).toBeLessThan(t.carnot + 1e-9);
      // The average temperatures of heat in and out give the efficiency exactly.
      expect(1 - t.heatOut / t.entropyOut / (t.heatIn / t.entropyIn)).toBeCloseTo(t.efficiency, 8);
      if (name === 'carnot' || name === 'regenerated') expect(t.efficiency).toBeCloseTo(carnotEfficiency(o.hot, o.cold), 9);
    }
  });

  it('stay within the compression their temperatures allow, and reach Carnot as the loop shrinks away', () => {
    const [, most] = ratioLimits('otto', 600, 300, 1.4);
    const c = buildCycle('otto', { hot: 600, cold: 300, ratio: 20, gamma: 1.4 });
    expect(c.ratio).toBe(most);
    const t = totals(c.legs);
    expect(t.efficiency).toBeGreaterThan(0.95 * t.carnot);
    const d = buildCycle('diesel', { hot: 2000, cold: 250, ratio: 1.5, gamma: 1.4 });
    expect(d.ratio).toBeGreaterThan(1.5);
    expect(d.legs[1].to.V).toBeLessThan(d.legs[0].from.V);
  });
});

describe('drawn loops', () => {
  it('give work equal to the enclosed area, and never beat Carnot', () => {
    const rng = makeRng(2);
    for (let k = 0; k < 500; k++) {
      const points = Array.from({ length: 3 + rng.int(20) }, () => ({ S: 20 * rng.uniform(), T: 250 + 750 * rng.uniform() }));
      const t = drawnLoop(points);
      let area = 0;
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length];
        area += 0.5 * (a.T * b.S - b.T * a.S);
      });
      // Shoelace in the (S, T) plane, clockwise positive.
      expect(t.work).toBeCloseTo(area, 6);
      expect(t.heatIn - t.heatOut).toBeCloseTo(t.work, 9);
      expect(t.entropyIn).toBeCloseTo(t.entropyOut, 9);
      if (t.work > 0) expect(t.efficiency).toBeLessThan(t.carnot + 1e-12);
    }
    const box = drawnLoop([{ S: 1, T: 300 }, { S: 1, T: 600 }, { S: 5, T: 600 }, { S: 5, T: 300 }]);
    expect(box.efficiency).toBeCloseTo(0.5, 12);
    expect(box.work).toBeCloseTo(1200, 9);
    const back = drawnLoop([{ S: 5, T: 300 }, { S: 5, T: 600 }, { S: 1, T: 600 }, { S: 1, T: 300 }]);
    expect(back.work).toBeCloseTo(-1200, 9);
  });

  it('agree with the named cycles', () => {
    const zero = { V: (R_GAS * 300) / ATM, T: 300 };
    const { legs } = buildCycle('otto', { hot: 1500, cold: 300, ratio: 8, gamma: 1.4 });
    const points = legs.flatMap((l) => legStates(l, 1.4, 300).slice(0, -1)).map((s) => ({ S: entropyAbove(s, zero, 1.4), T: s.T }));
    expect(drawnLoop(points).work / totals(legs).work).toBeCloseTo(1, 4);
  });
});

describe('coupled engines', () => {
  it('break Clausius exactly when the forward engine is the better one, and always conserve energy', () => {
    for (let a = 0.1; a < 0.91; a += 0.05) {
      for (let b = 0.1; b < 0.91; b += 0.05) {
        const p = coupleEngines(a, b, 100);
        expect(p.forbidden).toBe(a > b + 1e-9);
        expect(p.forward.fromHot - p.forward.toCold).toBeCloseTo(p.work, 9);
        expect(p.backward.toHot - p.backward.fromCold).toBeCloseTo(p.work, 9);
        expect(p.backward.toHot - p.forward.fromHot).toBeCloseTo(p.backward.fromCold - p.forward.toCold, 9);
        expect(p.coldToHot).toBeCloseTo(100 * (a / b - 1), 9);
      }
    }
  });
});

describe('refrigerators', () => {
  it('have the ideal coefficients, with heat pump = refrigerator + 1', () => {
    expect(idealHeatPump(293.15, 268.15)).toBeCloseTo(11.726, 3);
    expect(idealFridge(293.15, 268.15) + 1).toBeCloseTo(idealHeatPump(293.15, 268.15), 10);
    const perfect = refrigerator({ hot: 293.15, cold: 268.15, gap: 0, quality: 1 });
    expect(perfect.heatPump).toBeCloseTo(idealHeatPump(293.15, 268.15), 10);
    const real = refrigerator({ hot: 293.15, cold: 268.15, gap: 10, quality: 0.5 });
    expect(real.heatPump).toBeCloseTo(real.fridge + 1, 12);
    expect(real.heatPump).toBeGreaterThan(3.5);
    expect(real.heatPump).toBeLessThan(4);
    // A Carnot engine run backwards is the ideal.
    const t = totals(buildCycle('carnot', { hot: 600, cold: 300, ratio: 2, gamma: 1.4 }).legs);
    expect(t.heatOut / t.work).toBeCloseTo(idealFridge(600, 300), 9);
  });

  it('warm the kitchen by exactly the electricity they use, door open or shut', () => {
    for (const open of [true, false]) {
      for (const motor of [50, 120, 250]) {
        for (const cop of [1, 2, 5]) {
          const k = kitchen(motor, cop, 60, open);
          expect(k.toRoom - k.fromRoom).toBeCloseTo(k.power, 9);
          expect(k.duty).toBeGreaterThan(0);
          expect(k.duty).toBeLessThanOrEqual(1);
          if (!open && k.duty < 1) expect(k.fromRoom).toBeCloseTo(60, 9);
        }
      }
    }
    expect(kitchen(120, 2, 60, true).power).toBeGreaterThan(kitchen(120, 2, 60, false).power);
  });
});

describe('the finite-time engine', () => {
  it('has its greatest power at the Curzon–Ahlborn efficiency, found by search', () => {
    for (const set of [
      { hot: 800, cold: 300, kHot: 1, kCold: 1 },
      { hot: 450, cold: 400, kHot: 0.2, kCold: 5 },
      { hot: 1500, cold: 250, kHot: 4, kCold: 0.7 },
    ]) {
      let best = { power: 0, efficiency: 0 };
      for (let i = 1; i < 400; i++) {
        for (let j = 1; i + j < 400; j++) {
          const r = finiteTimeEngine(set, set.hot - (i / 400) * (set.hot - set.cold), set.cold + (j / 400) * (set.hot - set.cold));
          if (r.power > best.power) best = r;
          // First and second laws inside: power is heat in minus heat out, and the gas's entropy balances.
          if (i % 97 === 0 && j % 89 === 0) expect(r.heatIn - r.heatOut).toBeCloseTo(r.power, 9);
        }
      }
      expect(best.efficiency).toBeCloseTo(curzonAhlborn(set.hot, set.cold), 2);
      const w = bestWorkingTemperatures(set);
      const r = finiteTimeEngine(set, w.warm, w.cool);
      expect(r.efficiency).toBeCloseTo(curzonAhlborn(set.hot, set.cold), 10);
      expect(r.power).toBeGreaterThanOrEqual(best.power * (1 - 1e-9));
      expect(r.power / best.power).toBeLessThan(1.001);
      expect(bestPowerAt(set, r.efficiency)).toBeCloseTo(r.power, 8);
    }
  });

  it('never exceeds its envelope, and has no power at either end', () => {
    const set = { hot: 800, cold: 300, kHot: 2, kCold: 0.5 };
    const rng = makeRng(4);
    for (let k = 0; k < 2000; k++) {
      const warm = 300 + 500 * rng.uniform();
      const cool = 300 + (warm - 300) * rng.uniform();
      const r = finiteTimeEngine(set, warm, cool);
      expect(r.power).toBeLessThanOrEqual(bestPowerAt(set, r.efficiency) * (1 + 1e-9) + 1e-9);
    }
    const reversible = finiteTimeEngine(set, 800, 300);
    expect(reversible.power).toBe(0);
    expect(reversible.efficiency).toBeCloseTo(carnotEfficiency(800, 300), 12);
    expect(finiteTimeEngine(set, 500, 500).power).toBe(0);
    expect(finiteTimeEngine(set, 800, 300).hotShare).toBe(0.5);
    expect(bestPowerAt(set, carnotEfficiency(800, 300))).toBeCloseTo(0, 9);
  });
});

describe('the ledger of lost work', () => {
  it('balances: ideal work = work + cold temperature × entropy generated', () => {
    const rng = makeRng(9);
    for (let k = 0; k < 1000; k++) {
      const o = {
        hot: 600 + 900 * rng.uniform(),
        cold: 300,
        heat: 1000,
        leak: 0.3 * rng.uniform(),
        hotGap: 150 * rng.uniform(),
        coldGap: 60 * rng.uniform(),
        throttledMoles: 0.1,
        throttleRatio: 1 + 1.5 * rng.uniform(),
        friction: 0.4 * rng.uniform(),
      };
      const l = irreversibilityLedger(o);
      expect(l.work + l.rows.reduce((s, r) => s + r.lost, 0)).toBeCloseTo(l.ideal, 7);
      expect(l.work + l.heatOut).toBeCloseTo(1000, 7);
      for (const row of l.rows) expect(row.entropy).toBeGreaterThanOrEqual(0);
    }
    const perfect = irreversibilityLedger({ hot: 800, cold: 300, heat: 1000, leak: 0, hotGap: 0, coldGap: 0, throttledMoles: 0.1, throttleRatio: 1, friction: 0 });
    expect(perfect.work).toBeCloseTo(625, 9);
  });
});

describe('the four-stroke engine', () => {
  const base: FourStrokeOptions = { kind: 'otto', ratio: 10, heatPerKg: 1.8e6, swept: 5e-4, rod: 0.28, intakeT: 293.15, intakeP: 1e5 };

  it('travels the stroke', () => {
    expect(crankTravel(0, 0.28)).toBeCloseTo(0, 12);
    expect(crankTravel(180, 0.28)).toBeCloseTo(1, 12);
    expect(crankTravel(90, 0.28)).toBeGreaterThan(0.5);
    expect(crankTravel(450, 0.28)).toBeCloseTo(crankTravel(90, 0.28), 12);
  });

  it('the ideal loop does the work its efficiency says', () => {
    for (const kind of ['otto', 'diesel'] as const) {
      const o = { ...base, kind, ratio: kind === 'otto' ? 10 : 18, heatPerKg: 1.2e6 };
      const run = idealFourStroke(o, 2000);
      expect(loopWork(run.samples) / run.work).toBeCloseTo(1, 2);
      expect(run.compressed).toBeCloseTo(293.15 * o.ratio ** (AIR_GAMMA - 1), 6);
    }
    const c = dieselCutoff(18, 1.2e6, 293.15);
    expect(idealFourStroke({ ...base, kind: 'diesel', ratio: 18, heatPerKg: 1.2e6 }).efficiency).toBeCloseTo(dieselEfficiency(18, c, 1.4), 10);
  });

  it('the rounded loop is finite, poorer than the ideal and steady in its step size, over every setting', () => {
    for (const kind of ['otto', 'diesel'] as const) {
      for (const ratio of kind === 'otto' ? [4, 10, 18] : [14, 18, 26]) {
        for (const heatPerKg of [0.6e6, 2e6]) {
          const o = { ...base, kind, ratio, heatPerKg };
          const run = roundedFourStroke(o);
          for (const s of run.samples) expect(Number.isFinite(s.P) && s.P > 0 && s.V > 0).toBe(true);
          expect(run.efficiency).toBeGreaterThan(0.1);
          expect(run.efficiency).toBeLessThan(idealFourStroke(o).efficiency);
          expect(Math.abs(roundedFourStroke(o, 720).efficiency - run.efficiency)).toBeLessThan(0.004);
        }
      }
    }
  });
});

describe('the gas of discs in the slow limit', () => {
  const g = { n: ENGINE_DISCS, radius: ENGINE_RADIUS };

  it('is nearly ideal, with γ = 2', () => {
    const tiny = { n: 150, radius: 1e-5 };
    expect(adiabaticTemperature(tiny, 1, 2, 1)).toBeCloseTo(0.5, 3);
    expect(isothermalEntropy(tiny, 1, 2)).toBeCloseTo(Math.LN2, 3);
    expect(discPressure(tiny, 1, 1)).toBeCloseTo(150, 1);
    const length = adiabaticLength(g, 0.8, 2, 1);
    expect(adiabaticTemperature(g, 0.8, length, 2)).toBeCloseTo(1, 10);
  });

  it('entropy is ∫P dL/T, and an insulated change costs the energy it should', () => {
    let s = 0;
    let w = 0;
    const steps = 4000;
    for (let i = 0; i < steps; i++) {
      const L = 0.6 + (0.9 * (i + 0.5)) / steps;
      s += (discPressure(g, L, 1.3) / 1.3) * (0.9 / steps);
      w += discPressure(g, L, adiabaticTemperature(g, 0.6, L, 2)) * (0.9 / steps);
    }
    expect(s / g.n).toBeCloseTo(isothermalEntropy(g, 0.6, 1.5), 5);
    expect(w).toBeCloseTo(g.n * (2 - adiabaticTemperature(g, 0.6, 1.5, 2)), 3);
  });

  it('matches the measured pressure', () => {
    const gas = createGas({ n: g.n, radius: g.radius, width: 0.8, height: 1, temperature: 1.5, seed: 3 });
    stepGas(gas, 1);
    resetCounters(gas);
    const before = wallImpulse(gas);
    stepGas(gas, 15);
    const measured = pressureFromImpulse(gas, wallImpulse(gas) - before, 15);
    expect(Math.abs(measured / discPressure(g, 0.8, 1.5) - 1)).toBeLessThan(0.03);
  });

  it('its planned loops close and enclose the predicted work', () => {
    for (const kind of ['carnot', 'stirling', 'fridge'] as const) {
      for (const hot of [1.2, 2, 2.4]) {
        const plan = planCycle(kind, { ...g, hot, cold: 1, speed: 0.1 });
        expect(plan.strokes[3].to).toBeCloseTo(plan.width, 9);
        expect(Math.max(...plan.strokes.map((s) => s.to))).toBeLessThan(2.6);
        const area = loopWork(plan.loop.map((p) => ({ V: p.width, P: p.pressure })));
        expect(Math.abs(Math.abs(area) / plan.work - 1)).toBeLessThan(0.03);
        expect(area > 0).toBe(kind !== 'fridge');
        expect(plan.heatHot - plan.heatCold).toBeCloseTo(plan.work, 9);
        if (kind === 'carnot') expect(plan.work / plan.heatHot).toBeCloseTo(1 - 1 / hot, 12);
        if (kind === 'stirling') expect(plan.work / plan.heatHot).toBeLessThan(1 - 1 / hot);
      }
    }
  });
});

describe('the particle engine', () => {
  const run = (kind: 'carnot' | 'stirling' | 'fridge', speed: number, cycles: number, hot = 2, seed = 3) => {
    const n = 100;
    const plan = planCycle(kind, { n, radius: ENGINE_RADIUS, hot, cold: 1, speed });
    const engine = createParticleEngine({ n, hot, cold: 1, width: plan.width, temperature: plan.temperature, seed });
    const runner = createRunner(engine, plan.strokes);
    const period = planPeriod(plan.strokes);
    for (let i = 0; i <= cycles; i++) advanceRunner(runner, period);
    return { plan, engine, runner, m: measureCycles(runner.records.slice(1)) };
  };

  it('keeps exact books: energy gained = heat in − heat out − work, stroke after stroke', () => {
    const { engine, runner } = run('stirling', 0.4, 6);
    expect(runner.records.length).toBe(7);
    expect(energyGained(engine)).toBeCloseTo(engine.fromHot - engine.toCold - engine.work, 7);
    expect(runnerPhase(runner)).toBeLessThan(1e-6);
    clearAccounts(engine);
    setContact(engine, 'insulated');
    stepEngine(engine, 0.5, -0.2);
    expect(engine.fromHot).toBe(0);
    expect(energyGained(engine)).toBeCloseTo(-engine.work, 9);
    expect(engine.work).toBeLessThan(0);
  });

  it('at slow speed comes near the slow-limit work and never shows more than Carnot’s efficiency beyond its scatter', () => {
    const { plan, m } = run('carnot', 0.08, 3);
    expect(m.work).toBeGreaterThan(0.35 * plan.work);
    expect(m.work).toBeLessThan(1.4 * plan.work);
    expect(m.efficiency).toBeGreaterThan(0.2);
    expect(m.efficiency).toBeLessThan(carnotEfficiency(2, 1) + Math.max(0.1, 3 * m.error));
  });

  it('does worse in a hurry, until it takes work in instead of giving it', () => {
    const slow = run('carnot', 0.12, 2);
    const quick = run('carnot', 0.6, 8);
    expect(slow.m.work).toBeGreaterThan(0);
    expect(quick.m.work).toBeLessThan(0);
  });

  it('run backwards and slowly, lifts heat from cold to hot at no better than the ideal price', () => {
    const { m } = run('fridge', 0.1, 2, 1.5);
    const lifted = -m.heatOut;
    expect(lifted).toBeGreaterThan(0);
    expect(lifted / -m.work).toBeLessThan(idealFridge(1.5, 1));
  });

  it('with one reservoir, random loops give no net work on average', () => {
    const work: number[] = [];
    const engine = createParticleEngine({ hot: 2, cold: 1, width: 0.8, temperature: 2, seed: 8, n: 80 });
    const runner = createRunner(engine, planOneReservoir(1, 0.8, 0.5, 1));
    for (let k = 0; k < 12; k++) {
      advanceRunner(runner, planPeriod(runner.strokes));
      loadStrokes(runner, planOneReservoir(k + 2, 0.8, 0.5, 1));
    }
    for (const r of runner.records) {
      work.push(r.work);
      expect(r.toCold).toBe(0);
    }
    expect(work.length).toBe(12);
    const mean = work.reduce((a, b) => a + b, 0) / work.length;
    const error = Math.sqrt(work.reduce((a, b) => a + (b - mean) ** 2, 0) / 11 / 12);
    expect(mean).toBeLessThan(0);
    expect(mean + 2 * error).toBeLessThan(0);
  });

  it('can be made with few discs or many, at every temperature offered', () => {
    for (const n of [40, 400]) {
      for (const hot of [1.2, 2.4]) {
        const plan = planCycle('carnot', { n, radius: ENGINE_RADIUS, hot, cold: 1, speed: 0.6 });
        const engine = createParticleEngine({ n, hot, cold: 1, width: plan.width, temperature: hot });
        const runner = createRunner(engine, plan.strokes);
        advanceRunner(runner, 0.5);
        expect(Number.isFinite(engine.work)).toBe(true);
        for (const p of plan.loop) expect(Number.isFinite(p.pressure)).toBe(true);
      }
    }
  });
});
