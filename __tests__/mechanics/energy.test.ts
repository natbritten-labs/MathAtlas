import { describe, expect, it, vi } from 'vitest';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  BEAD_DT,
  EARTH_MASS,
  EARTH_RADIUS,
  HORSEPOWER,
  allowedRegionAt,
  allowedRegions,
  beadEnergy,
  beadSpeed,
  circularDip,
  climbingPower,
  dropSpeed,
  equilibria,
  escapeEnergy,
  escapeSpeed,
  gravityWell,
  kineticEnergy,
  liftByPulleys,
  liftByRamp,
  liftStraight,
  loopMinimumHeight,
  loopNormalForce,
  makeBead,
  makeCrate,
  makeParticle,
  makeProfile,
  normalForce,
  normalForceFromRelease,
  pendulumPeriod,
  pendulumPotential,
  periodInWell,
  power,
  profileForce,
  profileWork,
  simulateLoop,
  smallOscillationPeriod,
  splineCurve,
  springEnergy,
  springForce,
  springLaunchSpeed,
  stepBead,
  stepCrate,
  stepLauncher,
  stepParticle,
  travelTime,
  turningPoints,
  wattsToHorsepower,
  workAtAngle,
  type Curve,
  type ProfileKind,
} from '@/lib/mechanics/energy';

vi.setConfig({ testTimeout: 30_000 });

const DT = 1e-3;
const SECOND = Math.round(1 / BEAD_DT);

const VALLEY = splineCurve([
  { x: 0.5, y: 7.5 },
  { x: 4, y: 3.2 },
  { x: 8, y: 1 },
  { x: 12, y: 3.2 },
  { x: 15.5, y: 7.5 },
]);
const HILLS = splineCurve([
  { x: 0.5, y: 8 },
  { x: 3, y: 1.5 },
  { x: 6, y: 4.5 },
  { x: 9.5, y: 1.2 },
  { x: 13, y: 8.6 },
  { x: 15.5, y: 6 },
]);
const TRACKS: [string, Curve, number][] = [
  ['a valley', VALLEY, 1.2],
  ['two hills', HILLS, 1],
];

describe('splineCurve', () => {
  it('passes through its control points with matching derivatives', () => {
    expect(VALLEY.y(4)).toBeCloseTo(3.2, 12);
    expect(VALLEY.y(8)).toBeCloseTo(1, 12);
    const h = 1e-5;
    for (const x of [1.3, 4, 6.2, 11.9, 14]) {
      expect((VALLEY.y(x + h) - VALLEY.y(x - h)) / (2 * h)).toBeCloseTo(VALLEY.dy(x), 7);
      expect((VALLEY.dy(x + h) - VALLEY.dy(x - h)) / (2 * h)).toBeCloseTo(VALLEY.d2y(x), 6);
    }
  });

  it('reproduces a straight line exactly', () => {
    const line = splineCurve([
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 3, y: 7 },
    ]);
    expect(line.y(2.2)).toBeCloseTo(5.4, 12);
    expect(line.dy(0.4)).toBeCloseTo(2, 12);
    expect(line.d2y(1.7)).toBeCloseTo(0, 12);
  });
});

describe('a frictionless bead on a track', () => {
  it.each(TRACKS)('keeps its total energy to 1e-6 over many passes and returns to its release height (%s)', (_n, track, x0) => {
    const params = { mass: 2, friction: 0 };
    const bead = makeBead(x0);
    const release = track.y(x0);
    const e0 = beadEnergy(track, bead, params).total;
    let worst = 0;
    const turns: number[] = [];
    for (let i = 0; i < 40 * SECOND; i++) {
      const before = bead.v;
      stepBead(track, bead, params, BEAD_DT);
      worst = Math.max(worst, Math.abs(beadEnergy(track, bead, params).total - e0) / e0);
      if (before !== 0 && before * bead.v <= 0) turns.push(track.y(bead.x));
    }
    expect(worst).toBeLessThan(1e-6);
    expect(turns.length).toBeGreaterThan(6);
    for (const height of turns) expect(Math.abs(height - release)).toBeLessThan(1e-4);
    expect(bead.heat).toBe(0);
  });

  it.each(TRACKS)('has speed √(2gΔh) wherever it is, whatever the shape (%s)', (_n, track, x0) => {
    const params = { mass: 1, friction: 0 };
    const bead = makeBead(x0);
    const release = track.y(x0);
    let fastest = 0;
    let worst = 0;
    for (let i = 0; i < 20 * SECOND; i++) {
      stepBead(track, bead, params, BEAD_DT);
      const predicted = dropSpeed(release - track.y(bead.x));
      // Near a turning point the square root magnifies any error, so compare where the bead is moving.
      if (predicted > 0.5) worst = Math.max(worst, Math.abs(beadSpeed(track, bead) - predicted));
      fastest = Math.max(fastest, predicted);
    }
    expect(worst).toBeLessThan(1e-4);
    expect(fastest).toBeGreaterThan(9);
  });

  it('cannot pass a hill taller than its release height', () => {
    const bead = makeBead(1); // released at about 6.3 m; the far hill is 8.6 m
    let furthest = 0;
    for (let i = 0; i < 30 * SECOND; i++) {
      stepBead(HILLS, bead, { mass: 1, friction: 0 }, BEAD_DT);
      furthest = Math.max(furthest, bead.x);
    }
    expect(furthest).toBeGreaterThan(9.5);
    expect(furthest).toBeLessThan(13);
    expect(HILLS.y(furthest)).toBeCloseTo(HILLS.y(1), 3);
  });

  it('moves the same way whatever its mass, with energies in proportion', () => {
    const light = makeBead(1.2);
    const heavy = makeBead(1.2);
    for (let i = 0; i < 8000; i++) {
      stepBead(VALLEY, light, { mass: 0.5, friction: 0.05 }, DT);
      stepBead(VALLEY, heavy, { mass: 5, friction: 0.05 }, DT);
    }
    expect(heavy.x).toBeCloseTo(light.x, 10);
    expect(heavy.v).toBeCloseTo(light.v, 10);
    expect(heavy.heat / light.heat).toBeCloseTo(10, 9);
    const a = beadEnergy(VALLEY, light, { mass: 0.5, friction: 0.05 });
    const b = beadEnergy(VALLEY, heavy, { mass: 5, friction: 0.05 });
    expect(b.kinetic / a.kinetic).toBeCloseTo(10, 9);
    expect(b.potential / a.potential).toBeCloseTo(10, 9);
  });

  it('shifts every potential energy by the same amount when the zero level moves', () => {
    const bead = makeBead(3, 1.5);
    const params = { mass: 2, friction: 0 };
    const ground = beadEnergy(VALLEY, bead, params, 0);
    const raised = beadEnergy(VALLEY, bead, params, 4);
    expect(ground.potential - raised.potential).toBeCloseTo(2 * G_EARTH * 4, 10);
    expect(raised.kinetic).toBe(ground.kinetic);
  });
});

describe('a bead with friction', () => {
  it('turns exactly the mechanical energy it loses into heat, and climbs less high each pass', () => {
    const params = { mass: 2, friction: 0.04 };
    const bead = makeBead(1.2);
    const e0 = beadEnergy(VALLEY, bead, params).total;
    const turns: number[] = [];
    let worst = 0;
    for (let i = 0; i < 60 * SECOND && !bead.atRest; i++) {
      const before = bead.v;
      stepBead(VALLEY, bead, params, BEAD_DT);
      const e = beadEnergy(VALLEY, bead, params);
      worst = Math.max(worst, Math.abs(e.total - e0) / e0);
      if (before !== 0 && before * bead.v <= 0) turns.push(VALLEY.y(bead.x));
    }
    expect(worst).toBeLessThan(1e-6);
    expect(bead.heat).toBeGreaterThan(0.5 * e0);
    expect(turns.length).toBeGreaterThan(4);
    for (let i = 1; i < turns.length; i++) expect(turns[i]).toBeLessThan(turns[i - 1]);
    expect(turns[0]).toBeLessThan(VALLEY.y(1.2));
  });

  it('comes to rest on a slope gentler than the friction coefficient and stays there', () => {
    const params = { mass: 1, friction: 0.3 };
    const bead = makeBead(1.2);
    for (let i = 0; i < 60_000; i++) stepBead(VALLEY, bead, params, DT);
    expect(bead.atRest).toBe(true);
    expect(bead.v).toBe(0);
    expect(Math.abs(VALLEY.dy(bead.x))).toBeLessThanOrEqual(0.3);
    const e = beadEnergy(VALLEY, bead, params);
    expect(e.total).toBeCloseTo(1 * G_EARTH * VALLEY.y(1.2), 4);
  });
});

describe('the normal force', () => {
  it('is m(g + v²/r) at the bottom of a circular dip', () => {
    const r = 4;
    const dip = circularDip(r, 3);
    const params = { mass: 3, friction: 0 };
    const bead = makeBead(-2.5);
    const drop = dip.y(-2.5);
    while (bead.x < 0) stepBead(dip, bead, params, 1e-4);
    const v2 = 2 * G_EARTH * drop;
    expect(beadSpeed(dip, bead) ** 2).toBeCloseTo(v2, 3);
    expect(normalForce(dip, 0, Math.sqrt(v2), 3)).toBeCloseTo(3 * (G_EARTH + v2 / r), 9);
    expect(normalForce(dip, bead.x, bead.v, 3)).toBeCloseTo(3 * (G_EARTH + v2 / r), 2);
    expect(normalForceFromRelease(dip, 0, drop, 3)).toBeCloseTo(3 * (G_EARTH + v2 / r), 9);
  });

  it('is the weight on level track, less on a slope, and agrees with the energy shortcut during a run', () => {
    const flat = splineCurve([
      { x: 0, y: 2 },
      { x: 5, y: 2 },
      { x: 10, y: 2 },
    ]);
    expect(normalForce(flat, 4, 3, 2)).toBeCloseTo(2 * G_EARTH, 10);
    const slope = splineCurve([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ]);
    expect(normalForce(slope, 4, 0, 2)).toBeCloseTo(2 * G_EARTH * Math.SQRT1_2, 10);
    const bead = makeBead(1);
    for (let i = 0; i < 3000; i++) {
      stepBead(HILLS, bead, { mass: 2, friction: 0 }, DT);
      const live = normalForce(HILLS, bead.x, bead.v, 2);
      expect(Math.abs(live - normalForceFromRelease(HILLS, bead.x, HILLS.y(1), 2))).toBeLessThan(1e-2);
    }
    expect(normalForceFromRelease(HILLS, 13, HILLS.y(1), 2)).toBeNaN();
  });

  it('goes negative over a sharp crest taken fast', () => {
    const crest = splineCurve([
      { x: 0, y: 6 },
      { x: 3, y: 1 },
      { x: 5, y: 2.5 },
      { x: 7, y: 1 },
      { x: 10, y: 6 },
    ]);
    expect(crest.d2y(5)).toBeLessThan(0);
    expect(normalForceFromRelease(crest, 5, 6, 1)).toBeLessThan(0);
    expect(normalForceFromRelease(crest, 5, 2.6, 1)).toBeGreaterThan(0);
  });
});

describe('loop-the-loop', () => {
  it('needs a release height of at least 2.5 r', () => {
    const r = 3;
    expect(loopMinimumHeight(r)).toBe(7.5);
    expect(simulateLoop(2.51 * r, r).outcome).toBe('completes');
    expect(simulateLoop(2.49 * r, r).outcome).toBe('falls');
    expect(simulateLoop(4 * r, r).outcome).toBe('completes');
    expect(simulateLoop(0.8 * r, r).outcome).toBe('swings-back');
  });

  it('leaves the rails where the formula says the normal force vanishes', () => {
    const r = 2;
    const h = 2 * r;
    const predicted = Math.acos((-2 * (h - r)) / (3 * r));
    const run = simulateLoop(h, r);
    expect(run.outcome).toBe('falls');
    expect(run.angle).toBeCloseTo(predicted, 3);
    expect(loopNormalForce(1, h, r, predicted)).toBeCloseTo(0, 9);
    expect(loopNormalForce(1, 2.5 * r, r, Math.PI)).toBeCloseTo(0, 9);
    // At the bottom, from the least height, the cart weighs six times its weight.
    expect(loopNormalForce(1, 2.5 * r, r, 0)).toBeCloseTo(6 * G_EARTH, 9);
  });
});

describe('work as the area under the force–distance graph', () => {
  it('gives the textbook areas for the presets', () => {
    expect(profileWork(makeProfile('constant', 10, 30), 10)).toBeCloseTo(300, 10);
    expect(profileWork(makeProfile('spring', 10, 30), 10)).toBeCloseTo(150, 10);
    expect(profileWork(makeProfile('spring', 10, 30), 4)).toBeCloseTo(0.5 * 3 * 16, 10);
    expect(profileWork(makeProfile('ramp', 10, 30), 10)).toBeCloseTo(180, 10);
    expect(profileForce(makeProfile('spring', 10, 30), 2.5)).toBeCloseTo(7.5, 12);
    expect(profileForce(makeProfile('fading', 10, 30), 10)).toBeCloseTo(3, 12);
  });

  const kinds: ProfileKind[] = ['constant', 'ramp', 'spring', 'fading'];
  it.each(kinds)('equals the change in kinetic energy to 1e-6 (%s force)', (kind) => {
    const profile = makeProfile(kind, 10, 30);
    const params = { mass: 12, profile, angle: 0, friction: 0 };
    const v0 = kind === 'spring' ? 0.5 : 0;
    const crate = makeCrate(v0);
    while (!crate.done) stepCrate(crate, params, DT);
    expect(crate.stuck).toBe(false);
    expect(crate.x).toBeCloseTo(10, 6);
    const gained = kineticEnergy(12, crate.v) - kineticEnergy(12, v0);
    const area = profileWork(profile, crate.x);
    expect(Math.abs(gained - area) / area).toBeLessThan(1e-6);
    expect(Math.abs(crate.workPush - area) / area).toBeLessThan(1e-6);
  });

  it('counts only the component of the force along the motion: W = Fd cos θ', () => {
    expect(workAtAngle(30, 10, 0)).toBe(300);
    expect(workAtAngle(30, 10, Math.PI / 3)).toBeCloseTo(150, 10);
    expect(workAtAngle(30, 10, Math.PI / 2)).toBeCloseTo(0, 10);
    const angle = (40 * Math.PI) / 180;
    const crate = makeCrate();
    const params = { mass: 12, profile: makeProfile('constant', 10, 30), angle, friction: 0 };
    while (!crate.done) stepCrate(crate, params, DT);
    expect(kineticEnergy(12, crate.v)).toBeCloseTo(workAtAngle(30, crate.x, angle), 4);
  });

  it('does nothing to the speed when the push is at right angles to the motion', () => {
    const crate = makeCrate(2);
    const params = { mass: 12, profile: makeProfile('constant', 10, 30), angle: Math.PI / 2, friction: 0 };
    while (!crate.done) stepCrate(crate, params, DT);
    expect(crate.v).toBeCloseTo(2, 9);
    expect(Math.abs(crate.workPush)).toBeLessThan(1e-9);
  });

  it('with friction, the net work changes the kinetic energy and the rest is heat', () => {
    const angle = (25 * Math.PI) / 180;
    const profile = makeProfile('ramp', 10, 40);
    const params = { mass: 8, profile, angle, friction: 0.1 };
    const crate = makeCrate(2);
    while (!crate.done) stepCrate(crate, params, DT);
    const gained = kineticEnergy(8, crate.v) - kineticEnergy(8, 2);
    expect(crate.heat).toBeGreaterThan(50);
    expect(Math.abs(gained - (crate.workPush - crate.heat)) / gained).toBeLessThan(1e-6);
    expect(crate.workPush).toBeCloseTo(profileWork(profile, crate.x) * Math.cos(angle), 4);
  });

  it('a push too weak for the friction leaves the crate where it is; one that fades lets friction stop it', () => {
    const weak = makeCrate();
    stepCrate(weak, { mass: 20, profile: makeProfile('constant', 10, 30), angle: 0, friction: 0.3 }, DT);
    expect(weak.stuck).toBe(true);
    expect(weak.x).toBe(0);
    const fading = makeCrate(1);
    const params = { mass: 10, profile: makeProfile('fading', 10, 30), angle: 0, friction: 0.25 };
    while (!fading.done) stepCrate(fading, params, DT);
    expect(fading.stuck).toBe(true);
    expect(fading.v).toBe(0);
    expect(fading.x).toBeLessThan(10);
    // All the work put in, and the kinetic energy it started with, is now heat.
    expect(fading.heat).toBeCloseTo(fading.workPush + kineticEnergy(10, 1), 5);
  });
});

describe('a spring', () => {
  it('stores ½kx² and needs a force kx', () => {
    expect(springForce(200, 0.15)).toBeCloseTo(30, 12);
    expect(springEnergy(200, 0.15)).toBeCloseTo(2.25, 12);
    // The triangle under the force graph.
    expect(springEnergy(200, 0.15)).toBeCloseTo(0.5 * 0.15 * springForce(200, 0.15), 12);
  });

  it('launches a ball at √(k/m)·x', () => {
    for (const [k, m, x] of [
      [200, 0.5, 0.15],
      [450, 0.2, 0.3],
      [60, 2, 0.1],
    ]) {
      const ball = { x: -x, v: 0, t: 0 };
      while (ball.x < 0.05) stepLauncher(ball, k, m, 1e-4);
      const predicted = springLaunchSpeed(k, m, x);
      expect(Math.abs(ball.v - predicted) / predicted).toBeLessThan(1e-6);
      expect(kineticEnergy(m, ball.v) / springEnergy(k, x)).toBeCloseTo(1, 5);
    }
  });
});

describe('machines and power', () => {
  it('trade force for distance and leave the work alone', () => {
    const direct = liftStraight(50, 2);
    expect(direct.force).toBeCloseTo(50 * G_EARTH, 10);
    expect(direct.work).toBeCloseTo(50 * G_EARTH * 2, 10);
    for (const degrees of [10, 30, 60]) {
      const ramp = liftByRamp(50, 2, (degrees * Math.PI) / 180);
      expect(ramp.force).toBeLessThan(direct.force);
      expect(ramp.distance).toBeGreaterThan(direct.distance);
      expect(ramp.work).toBeCloseTo(direct.work, 9);
      expect(ramp.heat).toBe(0);
    }
    for (const strands of [1, 2, 4]) {
      const pulleys = liftByPulleys(50, 2, strands);
      expect(pulleys.force).toBeCloseTo(direct.force / strands, 10);
      expect(pulleys.distance).toBe(2 * strands);
      expect(pulleys.work).toBeCloseTo(direct.work, 9);
    }
  });

  it('charge extra for friction on a ramp, and the extra is the heat', () => {
    const ramp = liftByRamp(50, 2, Math.PI / 6, 0.2);
    expect(ramp.work - ramp.useful).toBeCloseTo(ramp.heat, 9);
    expect(ramp.heat).toBeCloseTo(0.2 * 50 * G_EARTH * Math.cos(Math.PI / 6) * 4, 9);
    expect(ramp.useful).toBeCloseTo(liftStraight(50, 2).work, 10);
  });

  it('power is work over time; one horsepower is 745.7 W', () => {
    expect(HORSEPOWER).toBe(745.7);
    expect(wattsToHorsepower(745.7)).toBe(1);
    expect(power(1200, 4)).toBe(300);
    expect(climbingPower(70, 3, 5)).toBeCloseTo((70 * G_EARTH * 3) / 5, 10);
    expect(climbingPower(70, 3, 10)).toBeCloseTo(climbingPower(70, 3, 5) / 2, 10);
    // P = Fv: the weight times the vertical speed.
    expect(climbingPower(70, 3, 5)).toBeCloseTo(70 * G_EARTH * (3 / 5), 10);
  });
});

describe('motion in a potential', () => {
  const k = 8;
  const parabola: Curve = { xMin: -4, xMax: 4, y: (x) => 0.5 * k * x * x, dy: (x) => k * x, d2y: () => k };
  const doubleWell: Curve = {
    xMin: -3,
    xMax: 3,
    y: (x) => (x * x - 2) ** 2 + 0.5 * x,
    dy: (x) => 4 * x * (x * x - 2) + 0.5,
    d2y: (x) => 12 * x * x - 8,
  };

  it('finds turning points where U = E', () => {
    expect(turningPoints(parabola, 9)).toHaveLength(2);
    expect(turningPoints(parabola, 9)[0]).toBeCloseTo(-1.5, 10);
    expect(turningPoints(parabola, 9)[1]).toBeCloseTo(1.5, 10);
    for (const energy of [1, 2, 3.9, 6]) {
      const points = turningPoints(doubleWell, energy);
      expect(points.length).toBe(energy < 4 ? 4 : 2);
      for (const x of points) expect(doubleWell.y(x)).toBeCloseTo(energy, 9);
    }
    expect(allowedRegions(doubleWell, 2)).toHaveLength(2);
    expect(allowedRegionAt(doubleWell, 2, 0)).toBeNull();
    expect(allowedRegionAt(doubleWell, 2, 1.4)?.from).toBeGreaterThan(0);
    const open = allowedRegions(parabola, 100);
    expect(open).toHaveLength(1);
    expect(open[0].openLeft && open[0].openRight).toBe(true);
  });

  it('classifies equilibria by the curvature', () => {
    const points = equilibria(doubleWell);
    expect(points.map((p) => p.stable)).toEqual([true, false, true]);
    for (const p of points) expect(Math.abs(doubleWell.dy(p.x))).toBeLessThan(1e-9);
    expect(points[1].x).toBeCloseTo(0.0626, 3);
    const pendulum = pendulumPotential(1, 2);
    expect(equilibria(pendulum).map((p) => [Math.round(p.x * 1000) / 1000 + 0, p.stable])).toEqual([
      [-3.142, false],
      [0, true],
      [3.142, false],
    ]);
  });

  it('gives the period 2π√(m/k) in a harmonic well at every amplitude', () => {
    const exact = 2 * Math.PI * Math.sqrt(1.5 / k);
    for (const energy of [0.01, 1, 20, 60]) expect(periodInWell(parabola, energy, 0, 1.5)).toBeCloseTo(exact, 9);
    expect(smallOscillationPeriod(parabola, 0, 1.5)).toBeCloseTo(exact, 12);
    expect(periodInWell(parabola, 100, 0, 1.5)).toBeNaN();
  });

  it('gives a pendulum a longer period at large amplitude, matching the exact value', () => {
    const m = 1;
    const l = 2;
    const well = pendulumPotential(m, l);
    const inertia = m * l * l;
    const small = 2 * Math.PI * Math.sqrt(l / G_EARTH);
    expect(smallOscillationPeriod(well, 0, inertia)).toBeCloseTo(small, 12);
    let last = small;
    for (const degrees of [5, 45, 90, 150, 175]) {
      const amplitude = (degrees * Math.PI) / 180;
      const quadrature = periodInWell(well, well.y(amplitude), 0, inertia);
      const exact = pendulumPeriod(l, amplitude);
      expect(Math.abs(quadrature - exact) / exact).toBeLessThan(1e-6);
      expect(quadrature).toBeGreaterThan(last);
      last = quadrature;
    }
    expect(pendulumPeriod(l, (5 * Math.PI) / 180) / small).toBeCloseTo(1.000476, 5);
    expect(pendulumPeriod(l, Math.PI / 2) / small).toBeCloseTo(1.18034, 5);
  });

  it('measures the same period by running the motion, and keeps the energy', () => {
    const m = 1;
    const l = 2;
    const well = pendulumPotential(m, l);
    const inertia = m * l * l;
    const amplitude = (120 * Math.PI) / 180;
    const particle = makeParticle(amplitude);
    const e0 = well.y(amplitude);
    let worst = 0;
    for (let i = 0; i < 40_000; i++) {
      stepParticle(well, particle, inertia, 5e-4);
      worst = Math.max(worst, Math.abs(0.5 * inertia * particle.v ** 2 + well.y(particle.x) - e0) / e0);
    }
    expect(worst).toBeLessThan(1e-6);
    expect(particle.period).not.toBeNull();
    expect(particle.period as number).toBeCloseTo(pendulumPeriod(l, amplitude), 4);
    expect(particle.period as number).toBeCloseTo(periodInWell(well, e0, 0, inertia), 4);
  });

  it('times a pendulum going over the top by the same quadrature', () => {
    const well = pendulumPotential(1, 2);
    const inertia = 4;
    const energy = 1.2 * well.y(Math.PI);
    const predicted = travelTime(well, energy, -Math.PI, Math.PI, inertia);
    const particle = makeParticle(0, Math.sqrt((2 * energy) / inertia));
    for (let i = 0; i < 30_000; i++) stepParticle(well, particle, inertia, 5e-4, true);
    expect(particle.x).toBeGreaterThanOrEqual(-Math.PI);
    expect(particle.x).toBeLessThanOrEqual(Math.PI);
    expect(particle.period as number).toBeCloseTo(predicted, 4);
    // Just below the top the swing takes far longer than a small one: it lingers there.
    expect(periodInWell(well, 0.9999 * well.y(Math.PI), 0, inertia)).toBeGreaterThan(
      3 * smallOscillationPeriod(well, 0, inertia),
    );
  });

  it('finds the escape energy as the lowest barrier top beside the well', () => {
    const escape = escapeEnergy(doubleWell, 1.4);
    expect(escape?.side).toBe('left');
    expect(escape?.at).toBeCloseTo(0.0626, 3);
    const top = escape?.energy as number;
    expect(top).toBeCloseTo(doubleWell.y(0.0626), 4);
    expect(turningPoints(doubleWell, top - 0.01)).toHaveLength(4);
    expect(turningPoints(doubleWell, top + 0.01)).toHaveLength(2);
    expect(escapeEnergy(doubleWell, -1.4)?.side).toBe('right');
    expect(escapeEnergy(parabola, 0)).toBeNull();
    // A pendulum gets out of its well by going over the top, at 2mgl.
    expect(escapeEnergy(pendulumPotential(1, 2), 0)?.energy).toBeCloseTo(2 * G_EARTH * 2, 10);
  });

  it('gives 11.2 km/s for escape from Earth, where the kinetic energy fills the well', () => {
    const v = escapeSpeed(EARTH_MASS, EARTH_RADIUS);
    expect(Math.abs(v - 11_200) / 11_200).toBeLessThan(0.01);
    const well = gravityWell(EARTH_MASS, EARTH_RADIUS, 1, 6 * EARTH_RADIUS);
    expect(kineticEnergy(1, v) + well.y(EARTH_RADIUS)).toBeCloseTo(0, 3);
    expect(well.dy(EARTH_RADIUS)).toBeCloseTo(9.82, 2); // the weight of 1 kg at the surface
    // Thrown up at half the escape speed, it turns round at 4R/3.
    const energy = kineticEnergy(1, v / 2) + well.y(EARTH_RADIUS);
    expect(turningPoints(well, energy)[0] / EARTH_RADIUS).toBeCloseTo(4 / 3, 9);
  });
});
