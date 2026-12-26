import { describe, expect, it } from 'vitest';
import { doublingOrbit, exactCycle, examine, parseStart, SUSPECTS, toNumber } from '@/lib/chaos/exact';
import { crossing, edgeTurns, oneWayBars, restPoints, roomLeft, turnsOf } from '@/lib/chaos/plane';
import { bandsOk } from './helpers';
import { iceLatitude, lakeFolds, meanTemperature, nerveThresholds, restingPlanet, sunLoop } from '@/lib/chaos/tipping';
import { energyDrift, foretell, holdsFor, partedBy, partsAt, precisionRun, realRuns, realState } from '@/lib/chaos/pendulums';
import { assimilate, meanOf, newEnsemble, rmse, someWeather, stepEnsemble, stepWeather, weatherExponent, type Reading } from '@/lib/chaos/weather';
import { copyPlanet, DAY, flap, mapGap, newPlanet, PLANET_STEP, stepPlanet } from '@/lib/chaos/planet';
import { makeRng } from '@/lib/mechanics/numerics';

describe('exact doubling', () => {
  it('reads decimals and fractions exactly, and refuses the rest', () => {
    const tenth = parseStart('0.1');
    expect(typeof tenth).toBe('object');
    if (typeof tenth === 'object') {
      expect(toNumber(tenth)).toBeCloseTo(0.1, 15);
      expect(exactCycle(tenth)).toEqual({ lead: 1, period: 4 });
      const rows = doublingOrbit(tenth, 80);
      expect(rows).toHaveLength(81);
    }
    expect(typeof parseStart('hello')).toBe('string');
    expect(typeof parseStart('')).toBe('string');
    expect(typeof parseStart('1/0')).toBe('string');
  });
  it('calls only the stretching, bounded, deterministic suspects chaotic', () => {
    expect(SUSPECTS.filter((s) => examine(s).chaotic).map((s) => s.id).sort()).toEqual(['doubling', 'tent']);
  });
});

describe('flows in the plane', () => {
  it('finds rest points whose turns add up to the turns round the edge', () => {
    const pieces = [{ kind: 'whirl' as const, x: -1, y: 0 }, { kind: 'saddle' as const, x: 1, y: 0.5 }, { kind: 'sink' as const, x: 1.6, y: -0.8 }];
    const rests = restPoints(pieces as never);
    expect(rests.length).toBeGreaterThan(0);
    const sum = rests.reduce((s, r) => s + (r.kind === 'saddle' ? -1 : 1), 0);
    expect(sum).toBe(edgeTurns(pieces as never));
  });
  it('catches a path that crosses itself and measures the room left', () => {
    const path: [number, number][] = [[0, 0], [1, 0], [1, 1], [0.5, 1]];
    expect(crossing(path, [0.5, -1])).not.toBeNull();
    expect(crossing(path, [0.5, 1.5])).toBeNull();
    // A spiral that winds inwards is shut in as soon as the lane behind it is barred.
    const spiral = Array.from({ length: 144 }, (_, i): [number, number] => [0.5 + (0.4 - 0.0015 * i) * Math.cos(i / 8), 0.5 + (0.4 - 0.0015 * i) * Math.sin(i / 8)]);
    expect(roomLeft(spiral).share).toBeGreaterThan(0.8);
    expect(roomLeft(spiral, oneWayBars(spiral, 0.15)).share).toBeLessThan(0.3);
    expect(Number.isFinite(turnsOf(path))).toBe(true);
  });
});

describe('tipping points', () => {
  it('gives today’s planet an ice cap, and freezes and thaws at different brightness', () => {
    const now = restingPlanet(1, 15);
    expect(meanTemperature(now)).toBeGreaterThan(8);
    expect(meanTemperature(now)).toBeLessThan(16);
    expect(iceLatitude(now)).toBeGreaterThan(60);
    expect(iceLatitude(now)).toBeLessThan(80);
    expect(bandsOk(now)).toBe(true);
    const { down, up } = sunLoop(0.8, 1.5, 70);
    const jump = (p: [number, number][]) => p[p.findIndex((v, i) => i > 0 && Math.abs(v[1] - p[i - 1][1]) > 20)][0];
    expect(jump(down)).toBeLessThan(0.97);
    expect(jump(up)).toBeGreaterThan(1.25);
  });
  it('lets the lake recover only at a lower load than the one that tipped it', () => {
    const { tip, recover } = lakeFolds();
    expect(recover).toBeGreaterThan(0);
    expect(recover).toBeLessThan(tip);
  });
  it('makes the nerve fire steadily only between two currents', () => {
    const [a, b] = nerveThresholds();
    expect(a).toBeCloseTo(0.331, 2);
    expect(b).toBeCloseTo(1.419, 2);
  });
});

describe('pendulums', () => {
  it('foretells the real recording for a while and no longer', () => {
    const runs = realRuns();
    expect(runs).toHaveLength(4);
    const held = runs.map((r) => holdsFor(r, 0, foretell(realState(r, 0), 500), 0.35));
    expect(held.filter((h) => h !== null).length).toBeGreaterThanOrEqual(3);
    for (const h of held) if (h !== null) expect(h).toBeGreaterThan(0.2);
  });
  it('lets coarser arithmetic part sooner', () => {
    const start = [2.4, 2, 0, 0];
    const [d, s, h] = (['double', 'single', 'half'] as const).map((p) => precisionRun(start, 25, p));
    const [ts, th] = [partsAt(d, s, 0.5), partsAt(d, h, 0.5)];
    expect(th).not.toBeNull();
    expect(ts).not.toBeNull();
    expect(th!).toBeLessThan(ts!);
    expect(energyDrift(d)).toBeLessThan(1e-9);
  });
  it('parts neighbours by a finite amount', () => {
    expect(Number.isFinite(partedBy(2.5, 2.5, 1e-6, 10))).toBe(true);
  });
});

describe('forecasts', () => {
  it('has the published growth rate of Lorenz’s 1996 weather', () => {
    // Lorenz and Emanuel (1998): errors double in about 2.1 days with forty places and a push of 8.
    const rate = weatherExponent();
    expect(Math.LN2 / rate).toBeGreaterThan(1.8);
    expect(Math.LN2 / rate).toBeLessThan(2.3);
  });
  it('keeps closer to the truth with more stations', () => {
    const run = (every: number) => {
      const rng = makeRng(8);
      const truth = someWeather(3);
      const e = newEnsemble(truth.map((v) => v + 2 * rng.gaussian()), 30, 2, 4);
      let sum = 0;
      for (let t = 0; t < 240; t++) {
        stepWeather(truth);
        stepEnsemble(e);
        if (every) assimilate(e, Array.from({ length: 40 / every }, (_, i): Reading => ({ place: i * every, value: truth[i * every] + rng.gaussian() })), 1);
        if (t >= 120) sum += rmse(meanOf(e), truth) / 120;
      }
      return sum;
    };
    const [none, some, all] = [run(0), run(4), run(1)];
    expect(all).toBeLessThan(0.6);
    expect(some).toBeLessThan(none);
    expect(all).toBeLessThan(some);
  });
  it('grows a flap of wings on the planet and stays finite', () => {
    const a = newPlanet(1);
    const day = Math.round(DAY / PLANET_STEP);
    for (let i = 0; i < 10 * day; i++) stepPlanet(a);
    const b = copyPlanet(a);
    expect(mapGap(a, b)).toBe(0);
    flap(b, 40, 30, 1e-3);
    const first = mapGap(a, b);
    for (let i = 0; i < 20 * day; i++) {
      stepPlanet(a);
      stepPlanet(b);
    }
    expect(first).toBeGreaterThan(0);
    expect(mapGap(a, b)).toBeGreaterThan(3 * first);
    expect(bandsOk(a.hat[0])).toBe(true);
  });
});
