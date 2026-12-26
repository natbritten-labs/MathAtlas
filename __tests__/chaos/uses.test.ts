import { describe, expect, it } from 'vitest';
import { firstDip, falseNear, guessError, lookalike, parting, slopeOver } from '@/lib/chaos/series';
import { drawnExponent, GROW, SHADOW_BOUND, shadowRun, ulam, visits } from '@/lib/chaos/measure';
import { aim, cleanMessage, fromBits, HOLDABLE, KEYS, planHold, receive, send, tap, toBits, waitFor } from '@/lib/chaos/taming';
import { agreement, agreementFor, localAgreement, newOscillators, newRing, newSwarm, stepOscillators, stepRing, stepSwarm } from '@/lib/chaos/together';
import { braidFacts, carryLine, lineLength, parseBraid, pour, stir, STIR, stroke, SWAP_STEPS, swapStep, unmixed, type Place, type Swap } from '@/lib/chaos/mixing';
import { dream, findRules, goodFor, level, newReservoir, recordSource, solvePositive, SOURCES, train } from '@/lib/chaos/learning';
import { GIANTS, newBelt, newSystem, orbitOf, resonance, stepBelt, stepSystem, systemEnergy } from '@/lib/chaos/solar';
import { CIRCUIT_PEAKS, CIRCUIT_SIGNALS } from '@/lib/chaos/data/circuit';
import { ASTEROID_COUNTS } from '@/lib/chaos/data/asteroids';
import { FORECAST_DAYS, FORECASTS } from '@/lib/chaos/data/forecasts';
import { unpack } from '@/lib/chaos/unpack';
import { makeRng } from '@/lib/mechanics/numerics';

describe('real data', () => {
  it('holds what the source files held', () => {
    expect(ASTEROID_COUNTS).toHaveLength(150);
    expect(ASTEROID_COUNTS.reduce((a, b) => a + b, 0)).toBe(62758);
    // The gap at 2.50 AU is really there.
    const near = (a: number) => ASTEROID_COUNTS[Math.round((a - 2) / 0.01)];
    expect(near(2.5)).toBeLessThan(0.2 * near(2.4));
    expect(unpack(CIRCUIT_PEAKS, 20000)).toHaveLength(4000);
    expect(FORECAST_DAYS).toBe(365);
    expect(Object.keys(FORECASTS)).toEqual(['ecmwf', 'aifs', 'gfs']);
  });
  const wire = unpack(CIRCUIT_SIGNALS[2], 2e6);
  it('unfolds the circuit in three dimensions', () => {
    const lag = firstDip(wire, 60);
    expect(lag).toBeGreaterThan(3);
    expect(lag).toBeLessThan(12);
    expect(falseNear(wire, 1, lag, 60, 200)).toBeGreaterThan(0.8);
    expect(falseNear(wire, 3, lag, 60, 200)).toBeLessThan(0.05);
  });
  it('gives the circuit a positive exponent', () => {
    const p = parting(wire, 3, 6, 60, 200, 300);
    expect(slopeOver(p, 20, 200).slope).toBeGreaterThan(0.002);
  });
  it('foretells the circuit better than its look-alikes', () => {
    const v = unpack(CIRCUIT_PEAKS, 20000).slice(0, 1024);
    const rng = makeRng(2);
    const real = guessError(v, 2, 1);
    const fake = Array.from({ length: 6 }, () => guessError(lookalike(v, rng), 2, 1));
    expect(real).toBeLessThan(0.4);
    expect(Math.min(...fake)).toBeGreaterThan(0.75);
  });
});

describe('statistics', () => {
  it('agrees with Ulam’s method', () => {
    const h = [0, 0.9, 0.2, 1, 0];
    const d = ulam(h);
    const v = visits(h, 100000, 200, makeRng(1).uniform);
    expect(d.reduce((s, x, i) => s + Math.abs(x - v[i]) / 200, 0)).toBeLessThan(0.06);
    expect(drawnExponent([0, 1, 0], ulam([0, 1, 0]))).toBeCloseTo(Math.LN2, 9);
    expect(ulam([0.5, 0.5]).every(Number.isFinite)).toBe(true);
  });
  it('finds a true orbit inside the proved bound', () => {
    const s = shadowRun([0.3, 0.4], 1e-3, 60, makeRng(6).uniform);
    expect(Math.max(...s.near)).toBeLessThan(SHADOW_BOUND * 1e-3);
    expect(s.slip).toBeLessThan(1e-12);
    expect(Math.max(...s.far)).toBeGreaterThan(0.1);
    expect(GROW * (3 - GROW)).toBeCloseTo(1, 12);
  });
});

describe('taming', () => {
  it('holds every cycle once it has come near', () => {
    for (const { word } of HOLDABLE) expect(waitFor(planHold(word)!, 0.1, [0.2, 0.1])).not.toBeNull();
    expect(waitFor(planHold('1')!, 0, [0.2, 0.1])).toBeNull();
  });
  it('carries a message to the holder of the keys, and leaks it to others', () => {
    const text = cleanMessage('Meet me at noon!');
    expect(fromBits(toBits(text))).toBe(text);
    const bits = toBits(text);
    const wire = send(bits);
    expect(fromBits(receive(wire, KEYS).bits)).toBe(text);
    expect(fromBits(receive(wire, { ...KEYS, sigma: 24 }).bits)).not.toBe(text);
    const wrong = tap(wire).bits.filter((b, i) => b !== bits[i]).length;
    expect(Math.min(wrong, bits.length - wrong)).toBeLessThan(0.15 * bits.length);
    expect(send([]).length).toBe(1);
  });
  it('steers sooner than it drifts', () => {
    const a = aim([0.02, 0.02], [0.5, 0.3], 3, 0.001, 0.01);
    expect(a.steered).not.toBeNull();
    expect(a.steered!.path.length - 1).toBeLessThan(a.drift ?? Infinity);
  });
});

describe('falling into step', () => {
  it('brings equal fireflies together', () => {
    const s = newSwarm(12, 8, 0, makeRng(3));
    for (let i = 0; i < 60 * 40; i++) stepSwarm(s, 1 / 60, 0.3, 4);
    expect(agreement(s.phase)).toBeGreaterThan(0.95);
  });
  it('matches Kuramoto’s formula', () => {
    for (const k of [1.5, 3]) {
      const c = newOscillators(400, makeRng(2));
      let m = 0;
      for (let i = 0; i < 3000; i++) {
        const r = stepOscillators(c, k, 0.03);
        if (i >= 1500) m += r / 1500;
      }
      expect(m).toBeCloseTo(agreementFor(k), 1);
    }
  });
  it('keeps a ring half in step', () => {
    const a = newRing(128, makeRng(5));
    for (let i = 0; i < 2500; i++) stepRing(a, 0.1, 0.1);
    const l = localAgreement(a);
    expect(l.filter((v) => v > 0.98).length).toBeGreaterThan(8);
    expect(l.filter((v) => v < 0.8).length).toBeGreaterThan(20);
  });
});

describe('mixing', () => {
  it('mixes better by turns than with both rods at once', () => {
    const run = (how: 'both' | 'turns') => {
      const d = pour(5000, makeRng(1), (x, y) => x * x + (y - 0.45) ** 2 < 0.0625);
      for (let i = 0; i < 1000; i++) stir(d, i * STIR, how, 2.4);
      return unmixed(d);
    };
    expect(run('turns')).toBeLessThan(0.5 * run('both'));
  });
  it('gives the dye back when the strokes are undone', () => {
    const d = pour(500, makeRng(1));
    const x = d.x.slice();
    const path: Place[] = [[-0.6, 0], [0.6, 0.2], [0.1, -0.6]];
    for (let i = 1; i < path.length; i++) stroke(d, path[i - 1], path[i]);
    for (let i = path.length - 1; i > 0; i--) stroke(d, path[i], path[i - 1]);
    expect(Math.max(...d.x.map((v, i) => Math.abs(v - x[i])))).toBeLessThan(1e-5);
  });
  it('knows which braids must stretch, and the fluid obeys', () => {
    expect(braidFacts(['L', 'r']).growth).toBeCloseTo((3 + Math.sqrt(5)) / 2, 12);
    expect(braidFacts(['L', 'R']).kind).toBe('returns');
    expect(braidFacts(['L', 'l']).kind).toBe('returns');
    expect(braidFacts(['L', 'L']).kind).toBe('shears');
    expect(Array.isArray(parseBraid('Lx'))).toBe(false);
    let rod: Place = [-0.5, 0];
    let line: Place[] = [[-0.95, 0], [0.95, 0]];
    const lengths: number[] = [];
    for (let c = 0; c < 3; c++) {
      for (const m of ['L', 'r'] as Swap[]) for (let k = 0; k < SWAP_STEPS; k++) line = carryLine(line, (p) => swapStep(p, m, k), 0.05).line;
      lengths.push(lineLength(line));
    }
    for (let k = 0; k < SWAP_STEPS; k++) rod = swapStep(rod, 'L', k);
    expect(Math.hypot(...rod)).toBeLessThan(1e-3);
    expect(lengths[2] / lengths[1]).toBeGreaterThan(2.4);
  });
});

describe('learning', () => {
  it('solves positive systems', () => {
    const x = solvePositive(new Float64Array([4, 2, 2, 3]), new Float64Array([10, 8]), 2, 1);
    expect(x[0]).toBeCloseTo(1.75, 12);
    expect(x[1]).toBeCloseTo(1.5, 12);
  });
  it('foretells Lorenz for more than one Lyapunov time', () => {
    const s = SOURCES.lorenz;
    const { data } = level(recordSource(s, s.start, 3600), 3);
    const r = newReservoir(3, { nodes: 100, echo: 0.6, input: 0.4, ridge: 1e-7 }, makeRng(1));
    train(r, data.slice(0, 9000));
    const good = goodFor(dream(r, data.slice(8400, 9000), 500), data.slice(9000, 10500), 3) ?? 500;
    expect(good * s.every * s.exponent).toBeGreaterThan(1);
  });
  it('writes down the equations it was shown', () => {
    for (const s of Object.values(SOURCES)) {
      const found = findRules(recordSource(s, s.start, 3000), s.every, 0.08);
      found.forEach((row, i) => row.forEach((v, k) => {
        expect(v !== 0).toBe(s.truth[i][k] !== 0);
        expect(Math.abs(v - s.truth[i][k])).toBeLessThan(0.02 + 0.02 * Math.abs(s.truth[i][k]));
      }));
    }
  });
});

describe('the solar system', () => {
  it('keeps the energy of the giant planets', () => {
    const s = newSystem(GIANTS);
    const e = systemEnergy(s);
    for (let i = 0; i < 20000; i++) stepSystem(s, 0.5);
    expect(s.broken).toBeNull();
    expect(Math.abs(systemEnergy(s) / e - 1)).toBeLessThan(1e-5);
    expect(orbitOf(s.r, s.v, 0).a).toBeCloseTo(5.2, 1);
  });
  it('breaks when the planets are forty times as heavy', () => {
    const s = newSystem(GIANTS.map((g) => ({ ...g, mass: 40 * g.mass })));
    for (let i = 0; i < 20000 && !s.broken; i++) stepSystem(s, 0.25);
    expect(s.broken).not.toBeNull();
  });
  it('stirs the asteroids at 3 : 1 and not beside it', () => {
    expect(resonance(3, 1)).toBeCloseTo(2.5, 2);
    const top = (a: number) => {
      const b = newBelt(12, a - 0.004, a + 0.004, makeRng(1).uniform);
      stepBelt(b, 3000);
      return Math.max(...b.top);
    };
    expect(top(2.5)).toBeGreaterThan(top(2.6) + 0.05);
  });
});
