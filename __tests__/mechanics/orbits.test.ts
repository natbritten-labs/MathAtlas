import { describe, expect, it, vi } from 'vitest';
import { verletStep } from '@/lib/mechanics/integrators';
import {
  AU_KM,
  AU_PER_YEAR_IN_KM_S,
  AU2_PER_YEAR2_IN_MJ,
  EARTH_RADIUS_KM,
  GM_EARTH,
  GM_SUN,
  HALLEY,
  MOON_DISTANCE_KM,
  MOON_MASS,
  PLANETS,
  SIDEREAL_DAY_S,
  VOYAGE_STEP,
  WEIGHINGS,
  YEAR_DAYS,
  asymptoticVelocities,
  centralAcceleration,
  circularLongitude,
  circularPlanetState,
  circularRadius,
  circularSpeed,
  conicPoints,
  effectivePotential,
  ellipseSector,
  ellipticalPlanetPosition,
  escapeSpeed,
  fitEllipse,
  flyby,
  flybyAt,
  flybyExitSpeed,
  flybyPeriapsis,
  flybyTurn,
  focalSum,
  hohmann,
  keplerRatio,
  launchWindows,
  leadAngle,
  massFromOrbit,
  measureOrbit,
  moonTest,
  nearestTimes,
  newOrbitClock,
  newVoyage,
  orbitAngularMomentum,
  orbitElements,
  orbitEnergy,
  orbitStep,
  planetByName,
  planetRecoil,
  planetSpeed,
  powerForce,
  radiusForPeriod,
  slope,
  solveKepler,
  springForce,
  stateOnEllipse,
  stepVoyage,
  sweptTriangle,
  symplecticStep,
  synodicPeriod,
  tickOrbitClock,
  turningPoints,
  visViva,
  wrapAngle,
} from '@/lib/mechanics/orbits';
import { type Vec2, length2, sub2, vec2 } from '@/lib/mechanics/vec';

vi.setConfig({ testTimeout: 30_000 });

const DEG = Math.PI / 180;
const earth = planetByName('Earth');
const mars = planetByName('Mars');
const jupiter = planetByName('Jupiter');

/** Relative difference. */
const off = (a: number, b: number) => Math.abs(a / b - 1);

/** State at periapsis (distance 1, μ = 1) of an orbit of eccentricity e. */
const atPeriapsis = (e: number) => ({ q: [1, 0], v: [0, Math.sqrt(1 + e)] });

describe('central forces', () => {
  it('gives the low-Earth-orbit speeds, with escape √2 times circular', () => {
    const force = powerForce(GM_EARTH);
    const r = EARTH_RADIUS_KM + 300;
    expect(off(circularSpeed(force, r), 7.73)).toBeLessThan(0.01);
    expect(off(escapeSpeed(force, r), 10.93)).toBeLessThan(0.01);
    expect(escapeSpeed(force, r) / circularSpeed(force, r)).toBeCloseTo(Math.SQRT2, 12);
    expect(off(circularSpeed(force, MOON_DISTANCE_KM), 1.018)).toBeLessThan(0.01);
  });

  it('keeps the same pull at r0 for any exponent, and the potential is its integral', () => {
    for (const n of [1.8, 2, 2.1, 2.4, 3]) {
      const force = powerForce(5, n, 2);
      expect(force.pull(2)).toBeCloseTo(5 / 4, 12);
      const slopeV = (force.potential(3.0001) - force.potential(2.9999)) / 0.0002;
      expect(slopeV).toBeCloseTo(force.pull(3), 6);
    }
    expect(springForce(3).pull(2)).toBe(6);
    expect(springForce(3).potential(2)).toBe(6);
  });

  it('passes the Moon test', () => {
    const test = moonTest();
    expect(off(test.measured, test.over3600)).toBeLessThan(0.02);
    expect(off(test.measured, test.predicted)).toBeLessThan(0.02);
    expect(test.ratio).toBeCloseTo(60.3, 1);
  });

  it('puts a geostationary satellite at 42 164 km', () => {
    expect(off(radiusForPeriod(GM_EARTH, SIDEREAL_DAY_S), 42164)).toBeLessThan(0.001);
  });
});

describe('the integrator', () => {
  it('conserves energy and angular momentum to 1e-8 over 100 orbits at e = 0.5', () => {
    const force = powerForce(1);
    const acc = centralAcceleration(force);
    const { q, v } = atPeriapsis(0.5);
    const e0 = orbitEnergy(force, q, v).total;
    const l0 = orbitAngularMomentum(q, v);
    const period = orbitElements(1, q, v).period;
    const h = orbitStep(1, 1, 1200);
    const steps = Math.round((100 * period) / h);
    let worst = 0;
    for (let i = 0; i < steps; i++) {
      symplecticStep(acc, q, v, h);
      if (i % 37 === 0) worst = Math.max(worst, off(orbitEnergy(force, q, v).total, e0));
    }
    expect(worst).toBeLessThan(1e-8);
    expect(off(orbitAngularMomentum(q, v), l0)).toBeLessThan(1e-8);
  });

  it('agrees with Kepler’s equation', () => {
    const acc = centralAcceleration(powerForce(1));
    for (const e of [0.1, 0.5, 0.8]) {
      const { q, v } = atPeriapsis(e);
      const el = orbitElements(1, q, v);
      const h = el.period / 20000;
      for (let i = 0; i < 7000; i++) symplecticStep(acc, q, v, h);
      const exact = stateOnEllipse(1, el.a, e, 0, (2 * Math.PI * 7000) / 20000);
      expect(Math.hypot(q[0] - exact.q.x, q[1] - exact.q.y)).toBeLessThan(1e-7);
      expect(Math.hypot(v[0] - exact.v.x, v[1] - exact.v.y)).toBeLessThan(1e-7);
    }
  });

  it('times the period and measures the axis without being told either', () => {
    for (const e of [0.05, 0.3, 0.7]) {
      const { q, v } = atPeriapsis(e);
      const el = orbitElements(1, q, v);
      const m = measureOrbit(1, q, v);
      expect(off(m.period, el.period)).toBeLessThan(2e-6);
      expect(off(m.a, el.a)).toBeLessThan(2e-5);
    }
  });
});

describe('orbital elements', () => {
  it('reads the conic off the sign of the energy', () => {
    const at = (v: number) => orbitElements(1, [1, 0], [0, v]);
    expect(at(1).kind).toBe('circle');
    expect(at(1).eccentricity).toBeCloseTo(0, 12);
    const ellipse = at(1.2);
    expect(ellipse.energy).toBeLessThan(0);
    expect(ellipse.kind).toBe('ellipse');
    expect(ellipse.eccentricity).toBeLessThan(1);
    const parabola = at(Math.SQRT2);
    expect(parabola.kind).toBe('parabola');
    expect(parabola.eccentricity).toBeCloseTo(1, 12);
    expect(parabola.apoapsis).toBe(Infinity);
    const hyperbola = at(1.6);
    expect(hyperbola.energy).toBeGreaterThan(0);
    expect(hyperbola.kind).toBe('hyperbola');
    expect(hyperbola.eccentricity).toBeGreaterThan(1);
    // Scaling μ and lengths together changes nothing about the shape.
    const scaled = orbitElements(8, [2, 0], [0, 1.2 * Math.sqrt(4)]);
    expect(scaled.eccentricity).toBeCloseTo(ellipse.eccentricity, 12);
  });

  it('round-trips through a state', () => {
    for (const e of [0.01, 0.3, 0.9]) {
      for (const M of [-2.5, -0.4, 0.2, 3]) {
        const s = stateOnEllipse(2, 1.7, e, 0.8, M);
        const el = orbitElements(2, [s.q.x, s.q.y], [s.v.x, s.v.y]);
        expect(el.a).toBeCloseTo(1.7, 10);
        expect(el.eccentricity).toBeCloseTo(e, 10);
        expect(el.argument).toBeCloseTo(0.8, 8);
        expect(el.periapsis).toBeCloseTo(1.7 * (1 - e), 9);
        expect(el.apoapsis).toBeCloseTo(1.7 * (1 + e), 9);
        expect(length2(s.q)).toBeCloseTo(el.p / (1 + e * Math.cos(el.anomaly)), 9);
        expect(Math.sign(el.anomaly)).toBe(Math.sign(M));
      }
    }
  });

  it('draws the conic the body is on, clockwise orbits included', () => {
    for (const v of [
      [0.2, -1.3],
      [0.1, 1.7],
    ]) {
      const el = orbitElements(1, [1, 0], v);
      const points = conicPoints(el, 6);
      expect(points.length).toBeGreaterThan(100);
      for (const p of points) {
        expect(length2(p)).toBeLessThan(6.001);
        const dot = p.x * Math.cos(el.argument) + p.y * Math.sin(el.argument);
        expect(length2(p) + el.eccentricity * dot).toBeCloseTo(el.p, 9);
      }
    }
  });

  it('solves Kepler’s equation to 1e-12', () => {
    for (const e of [0, 0.2, 0.6, 0.9, 0.967, 0.999]) {
      for (let M = -7; M <= 7; M += 0.37) {
        const E = solveKepler(M, e);
        expect(Math.abs(E - e * Math.sin(E) - M)).toBeLessThan(1e-12);
      }
    }
  });

  it('finds turning points on the effective potential', () => {
    const force = powerForce(1);
    const el = orbitElements(1, [1, 0], [0.3, 1.1]);
    const t = turningPoints(force, el.energy, el.L, 1);
    expect(t.inner).toBeCloseTo(el.periapsis, 9);
    expect(t.outer).toBeCloseTo(el.apoapsis, 8);
    expect(effectivePotential(force, el.L, t.inner)).toBeCloseTo(el.energy, 9);
    const open = orbitElements(1, [1, 0], [0.3, 1.6]);
    const u = turningPoints(force, open.energy, open.L, 1);
    expect(u.inner).toBeCloseTo(open.periapsis, 9);
    expect(u.outer).toBe(Infinity);
    expect(circularRadius(force, 1.3, 0.5)).toBeCloseTo(1.69, 9);
    // Another exponent: launched sideways, the launch point is itself a turning point.
    const steep = powerForce(1, 2.1, 1);
    const E = orbitEnergy(steep, [1, 0], [0, 1.1]).total;
    expect(turningPoints(steep, E, 1.1, 1).inner).toBeCloseTo(1, 8);
  });

  it('closes for an inverse square, and advances for a steeper force by the Bertrand angle', () => {
    const run = (n: number, speed: number) => {
      const acc = centralAcceleration(powerForce(1, n, 1));
      const q = [1, 0];
      const v = [0, speed];
      const clock = newOrbitClock(q, v);
      while (clock.periapses.length < 3 && clock.t < 200) {
        symplecticStep(acc, q, v, 0.004);
        tickOrbitClock(clock, q, v, 0.004);
      }
      return clock.periapses[2].angle - clock.periapses[1].angle;
    };
    expect(run(2, 1.15)).toBeCloseTo(2 * Math.PI, 5);
    expect(run(2.1, 1.15)).toBeGreaterThan(2 * Math.PI + 0.1);
    expect(run(1.9, 1.15)).toBeLessThan(2 * Math.PI - 0.1);
    // Nearly circular orbits: 2π/√(3 − n).
    expect(off(run(2.1, 1.01), (2 * Math.PI) / Math.sqrt(0.9))).toBeLessThan(1e-3);
  });
});

describe('Kepler’s laws', () => {
  it('first: fits an ellipse with a focus at the Sun, and the string length stays constant', () => {
    const acc = centralAcceleration(powerForce(GM_SUN));
    const a = 1.5;
    for (const e of [0.1, 0.6]) {
      const start = stateOnEllipse(GM_SUN, a, e, 0.3, 0);
      const q = [start.q.x, start.q.y];
      const v = [start.v.x, start.v.y];
      const h = orbitStep(GM_SUN, a * (1 - e));
      const points: Vec2[] = [];
      const steps = Math.round(orbitElements(GM_SUN, q, v).period / h);
      for (let i = 0; i < steps; i++) {
        symplecticStep(acc, q, v, h);
        if (i % 10 === 0) points.push(vec2(q[0], q[1]));
      }
      const fit = fitEllipse(points);
      if (!fit) throw new Error('no fit');
      expect(fit.misfit).toBeLessThan(1e-7);
      expect(fit.a).toBeCloseTo(a, 6);
      expect(fit.eccentricity).toBeCloseTo(e, 6);
      for (const p of points) expect(off(focalSum(p, fit.otherFocus), 2 * a)).toBeLessThan(1e-6);
    }
    expect(fitEllipse([vec2(1, 0)])).toBeNull();
  });

  it('second: equal areas in equal times, for gravity, a spring and others', () => {
    const forces = [powerForce(1), powerForce(1, 2.4), powerForce(1, 3), springForce(1)];
    for (const force of forces) {
      const acc = centralAcceleration(force);
      const q = [1, 0];
      const v = [0, 1.05];
      const L = orbitAngularMomentum(q, v);
      const h = 0.001;
      for (let k = 0; k < 8; k++) {
        let area = 0;
        for (let i = 0; i < 400; i++) {
          const before = q.slice();
          verletStep(acc, q, v, h);
          area += sweptTriangle(before, q);
        }
        expect(off(area, (L / 2) * 0.4)).toBeLessThan(1e-8);
      }
    }
  });

  it('second: the swept area matches the exact sector of the ellipse', () => {
    const acc = centralAcceleration(powerForce(1));
    const { q, v } = atPeriapsis(0.6);
    const el = orbitElements(1, q, v);
    const h = el.period / 40000;
    let area = 0;
    for (let i = 0; i < 9000; i++) {
      const before = q.slice();
      verletStep(acc, q, v, h);
      area += sweptTriangle(before, q);
    }
    expect(off(area, ellipseSector(el.a, 0.6, (2 * Math.PI * 9000) / 40000))).toBeLessThan(1e-8);
  });

  it('third: T²/a³ = 1 for every planet and Halley’s comet, and the slope is 3/2', () => {
    for (const p of PLANETS) expect(Math.abs(keplerRatio(p.a, p.period) - 1)).toBeLessThan(0.005);
    expect(Math.abs(keplerRatio(HALLEY.a, HALLEY.period) - 1)).toBeLessThan(0.005);
    const real = [...PLANETS, HALLEY].map((p): [number, number] => [Math.log(p.a), Math.log(p.period)]);
    expect(slope(real)).toBeCloseTo(1.5, 2);
    // Jupiter is heavy enough to show the corrected law, T² = a³/(1 + m/M).
    expect(keplerRatio(jupiter.a, jupiter.period)).toBeCloseTo(1 / (1 + jupiter.mass / WEIGHINGS[0].accepted), 3);
  });

  it('weighs the Sun, the Earth and Jupiter to 1%', () => {
    for (const w of WEIGHINGS) expect(off(massFromOrbit(w.aKm * 1000, w.periodDays * 86400), w.accepted)).toBeLessThan(0.01);
    // The Moon's orbit really weighs Earth and Moon together.
    const both = massFromOrbit(WEIGHINGS[1].aKm * 1000, WEIGHINGS[1].periodDays * 86400);
    expect(off(both, WEIGHINGS[1].accepted + MOON_MASS)).toBeLessThan(0.004);
    expect(massFromOrbit(2e8, 1e6) / massFromOrbit(1e8, 1e6)).toBeCloseTo(8, 10);
  });

  it('has a consistent table', () => {
    for (const p of PLANETS) expect(off(p.gm * 1e9, 6.6743e-11 * p.mass)).toBeLessThan(0.002);
    const speeds = { Earth: 29.78, Mars: 24.08, Jupiter: 13.06, Venus: 35.02 };
    for (const [name, v] of Object.entries(speeds)) expect(off(planetSpeed(planetByName(name)), v)).toBeLessThan(0.003);
    expect(AU2_PER_YEAR2_IN_MJ).toBeCloseTo(AU_PER_YEAR_IN_KM_S ** 2, 12);
    expect(off((GM_SUN * AU_KM ** 3) / (YEAR_DAYS * 86400) ** 2, 1.32712e11)).toBeLessThan(1e-4);
  });
});

describe('transfers', () => {
  const t = hohmann(GM_SUN, earth.a, mars.a);

  it('reproduces the Earth to Mars figures', () => {
    expect(off(t.dv1 * AU_PER_YEAR_IN_KM_S, 2.94)).toBeLessThan(0.01);
    expect(off(t.dv2 * AU_PER_YEAR_IN_KM_S, 2.65)).toBeLessThan(0.01);
    expect(off(t.time * YEAR_DAYS, 259)).toBeLessThan(0.01);
    expect(off(t.lead / DEG, 44.3)).toBeLessThan(0.01);
    expect(off(synodicPeriod(earth.period, mars.period) * YEAR_DAYS, 780)).toBeLessThan(0.01);
    expect(off(t.departSpeed * AU_PER_YEAR_IN_KM_S, 32.7)).toBeLessThan(0.01);
    expect(visViva(1, 2, 2)).toBeCloseTo(Math.sqrt(0.5), 12);
  });

  it('slows down to go inwards', () => {
    const venus = hohmann(GM_SUN, earth.a, planetByName('Venus').a);
    expect(venus.dv1).toBeLessThan(0);
    expect(venus.dv2).toBeLessThan(0);
    expect(venus.lead).toBeLessThan(0);
  });

  it('is cheaper than other ellipses reaching the same circle', () => {
    // A larger first burn crosses the target orbit at an angle; the total is always more.
    for (const extra of [1.05, 1.2, 1.5]) {
      const v = t.v1 + t.dv1 * extra;
      const energy = (v * v) / 2 - GM_SUN / earth.a;
      const speed = Math.sqrt(2 * (energy + GM_SUN / mars.a));
      const along = (earth.a * v) / mars.a;
      const dv2 = Math.hypot(Math.sqrt(Math.max(0, speed ** 2 - along ** 2)), t.v2 - along);
      expect(t.dv1 * extra + dv2).toBeGreaterThan(t.dv1 + t.dv2);
    }
  });

  const fly = (target: typeof mars, launch: number, dv: number, aim: 'along' | 'target', years: number) => {
    const voyage = newVoyage(target, launch, dv, aim);
    while (voyage.t < years) stepVoyage(voyage, VOYAGE_STEP);
    return voyage;
  };

  it('meets the target when launched at a window and misses 60 days late', () => {
    for (const name of ['Venus', 'Mars', 'Jupiter']) {
      const target = planetByName(name);
      const transfer = hohmann(GM_SUN, earth.a, target.a);
      const windows = launchWindows(target, 0, 5);
      expect(windows.length).toBeGreaterThan(0);
      expect(wrapAngle(leadAngle(target, windows[0]) - transfer.lead)).toBeCloseTo(0, 9);
      expect(fly(target, windows[0], transfer.dv1, 'along', transfer.time * 1.05).closest).toBeLessThan(0.01);
      expect(fly(target, windows[0] + 60 / YEAR_DAYS, transfer.dv1, 'along', transfer.time * 1.05).closest).toBeGreaterThan(0.1);
    }
    const windows = launchWindows(mars, 0, 8);
    expect(off((windows[1] - windows[0]) * YEAR_DAYS, 780)).toBeLessThan(0.01);
  });

  it('does not work by pointing straight at Mars', () => {
    // At Mars's nearest, when it lies straight out from the Sun, the Earth's sideways speed carries the craft past it.
    const nearest = nearestTimes(mars, 0, 3)[0];
    expect(Math.abs(leadAngle(mars, nearest))).toBeLessThan(1e-9);
    expect(fly(mars, nearest, t.dv1, 'target', 1.5 * t.time).closest).toBeGreaterThan(0.1);
    // At the Hohmann window Mars happens to lie almost straight along the Earth's motion, so there it nearly does.
    const window = launchWindows(mars, 0, 3)[0];
    expect(fly(mars, window, t.dv1, 'target', 1.5 * t.time).closest).toBeLessThan(0.02);
  });

  it('puts the planets where they are', () => {
    // Earth's longitude seen from the Sun is close to 100° at the start of each January.
    expect(Math.abs(wrapAngle(circularLongitude(earth, 0) - 100 * DEG))).toBeLessThan(2 * DEG);
    const state = circularPlanetState(mars, 0.4);
    expect(length2(state.q)).toBeCloseTo(mars.a, 12);
    // The eccentric Mars strays from the circle by up to about 2e radians.
    const gap = length2(sub2(ellipticalPlanetPosition(mars, 0.4), state.q));
    expect(gap).toBeLessThan(0.35);
    // Mars was at opposition on 19 February 2027: the real positions line up within a few days' motion.
    const opposition = (31 + 365 + 18) / YEAR_DAYS;
    const m = ellipticalPlanetPosition(mars, opposition);
    const e = ellipticalPlanetPosition(earth, opposition);
    expect(Math.abs(wrapAngle(Math.atan2(m.y, m.x) - Math.atan2(e.y, e.x)))).toBeLessThan(3 * DEG);
  });
});

describe('gravity assist', () => {
  const V = planetSpeed(jupiter);
  const approach = vec2(13 * Math.sin(35 * DEG), 13 * Math.cos(35 * DEG));
  const setup = { planet: jupiter, approach, b: -1.5e6, start: 3e7, sun: false };

  it('leaves the planet’s frame exactly as fast as it arrived, and the Sun’s frame faster', () => {
    const f = flyby(setup);
    expect(off(f.relativeAfter, f.relativeBefore)).toBeLessThan(1e-6);
    const first = f.samples[0];
    const last = f.samples[f.samples.length - 1];
    const atSameDistance = flybyAt(f, last.t - (length2(last.q) - length2(first.q)) / length2(last.v));
    expect(off(length2(atSameDistance.v), length2(first.v))).toBeLessThan(1e-4);
    expect(f.sunBefore).toBeCloseTo(13, 9);
    expect(f.sunAfter).toBeGreaterThan(f.sunBefore + 2);
    expect(off(f.sunAfter, flybyExitSpeed(jupiter, approach, setup.b))).toBeLessThan(1e-6);
    expect(off(f.nearest, flybyPeriapsis(jupiter.gm, setup.b, f.relativeBefore))).toBeLessThan(1e-3);
    expect(f.hits).toBe(false);
    const el = asymptoticVelocities(jupiter.gm, last.q, last.v);
    expect(length2(el.outgoing)).toBeCloseTo(f.relativeAfter, 12);
  });

  it('turns by the two-body angle', () => {
    const f = flyby(setup);
    const { incoming, outgoing } = asymptoticVelocities(jupiter.gm, f.samples[0].q, f.samples[0].v);
    const turned = Math.abs(wrapAngle(Math.atan2(outgoing.y, outgoing.x) - Math.atan2(incoming.y, incoming.x)));
    expect(turned).toBeCloseTo(flybyTurn(jupiter.gm, setup.b, f.relativeBefore), 9);
  });

  it('slows the craft if it passes on the other side', () => {
    const f = flyby({ ...setup, b: 1.5e6 });
    expect(f.sunAfter).toBeLessThan(f.sunBefore);
    expect(off(f.sunAfter, flybyExitSpeed(jupiter, approach, 1.5e6))).toBeLessThan(1e-6);
  });

  it('gains at most twice the planet’s speed, reached by a head-on reversal', () => {
    const headOn = flyby({ ...setup, approach: vec2(0, -10), b: 200 });
    const gain = headOn.sunAfter - headOn.sunBefore;
    expect(gain).toBeLessThanOrEqual(2 * V * (1 + 1e-6));
    expect(gain).toBeGreaterThan(1.999 * V);
    for (const b of [-4e6, -1e6, -2e5, 2e5, 1e6, 4e6]) {
      const f = flyby({ ...setup, b });
      expect(Math.abs(f.sunAfter - f.sunBefore)).toBeLessThanOrEqual(2 * V);
    }
  });

  it('is little changed by the Sun over the days of a close encounter', () => {
    const f = flyby({ ...setup, start: 8e6, sun: true });
    const g = flyby({ ...setup, start: 8e6 });
    expect(off(f.relativeAfter, f.relativeBefore)).toBeLessThan(0.02);
    expect(Math.abs(f.relativeAfter - f.relativeBefore)).toBeGreaterThan(1e-4);
    expect(off(f.sunAfter, g.sunAfter)).toBeLessThan(0.05);
  });

  it('flags a hit, and barely moves the planet', () => {
    expect(flyby({ ...setup, b: -3e5 }).hits).toBe(true);
    const f = flyby(setup);
    const recoil = planetRecoil(jupiter, 1000, f.kick);
    expect(recoil * jupiter.mass).toBeCloseTo(1000 * length2(f.kick), 6);
    expect(recoil).toBeLessThan(1e-22);
  });
});
