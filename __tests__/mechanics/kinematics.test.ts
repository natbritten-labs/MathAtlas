import { describe, expect, it } from 'vitest';
import { G_EARTH, rk4 } from '@/lib/mechanics/integrators';
import {
  accumulate,
  aimAtFallingTarget,
  areaUnder,
  bestAngle,
  bestAngleNoAir,
  differentiate,
  distanceTravelled,
  dragConstant,
  fallTime,
  flightTime,
  greatestHeight,
  journeyFromPosition,
  journeyFromVelocity,
  positionAfterTime,
  projectileAcceleration,
  range,
  safetyParabola,
  sampleAt,
  simulateFall,
  simulateProjectile,
  simulateStop,
  smoothSamples,
  speedSquaredAfterDistance,
  stateAt,
  stoppingDistance,
  terminalSpeed,
  velocityAfterTime,
} from '@/lib/mechanics/kinematics';

const DEG = Math.PI / 180;
const grid = (n: number, dt: number, f: (t: number) => number) => Array.from({ length: n + 1 }, (_, i) => f(i * dt));

describe('a journey as samples', () => {
  it('finds velocity 6t and acceleration 6 for x = 3t²', () => {
    const dt = 0.01;
    const journey = journeyFromPosition(
      grid(500, dt, (t) => 3 * t * t),
      dt,
    );
    journey.v.forEach((v, i) => expect(Math.abs(v - 6 * i * dt)).toBeLessThan(1e-3));
    journey.a.forEach((a) => expect(Math.abs(a - 6)).toBeLessThan(1e-3));
  });

  it('differentiates a sine to a cosine with second-order error', () => {
    const dt = 0.01;
    const v = differentiate(grid(600, dt, Math.sin), dt);
    v.forEach((value, i) => expect(Math.abs(value - Math.cos(i * dt))).toBeLessThan(1e-4));
  });

  it('makes the area under the velocity curve equal the displacement', () => {
    const dt = 0.05;
    const x = grid(200, dt, (t) => 1 + 4 * (1 - Math.cos((2 * Math.PI * t) / 10)) + 0.3 * t);
    const journey = journeyFromPosition(x, dt);
    for (const t of [1.3, 2.5, 5, 7.77, 10]) {
      expect(Math.abs(areaUnder(journey.v, dt, t) - (sampleAt(x, dt, t) - x[0]))).toBeLessThan(2e-3);
    }
    // For a parabola both the slope and the trapezium rule are exact.
    const parabola = journeyFromPosition(
      grid(100, dt, (t) => 3 * t * t),
      dt,
    );
    expect(areaUnder(parabola.v, dt, 5)).toBeCloseTo(parabola.displacement, 9);
  });

  it('builds position from velocity as accumulated area, and back again', () => {
    const dt = 0.05;
    const v = grid(200, dt, (t) => 2 - 0.5 * t);
    const journey = journeyFromVelocity(v, dt, 3);
    journey.x.forEach((x, i) => expect(x).toBeCloseTo(3 + 2 * i * dt - 0.25 * (i * dt) ** 2, 9));
    journey.a.forEach((a) => expect(a).toBeCloseTo(-0.5, 9));
    expect(accumulate(v, dt, 3)[200]).toBeCloseTo(areaUnder(v, dt, 10) + 3, 9);
  });

  it('keeps distance at least |displacement|, with equality for one-way trips', () => {
    const dt = 0.05;
    const oneWay = journeyFromPosition(
      grid(200, dt, (t) => 1 + 0.8 * t),
      dt,
    );
    expect(oneWay.distance).toBeCloseTo(Math.abs(oneWay.displacement), 9);
    expect(oneWay.averageSpeed).toBeCloseTo(Math.abs(oneWay.averageVelocity), 9);

    const thereAndBack = journeyFromPosition(
      grid(200, dt, (t) => 1 + 4 * (1 - Math.cos((2 * Math.PI * t) / 10))),
      dt,
    );
    expect(thereAndBack.displacement).toBeCloseTo(0, 9);
    expect(thereAndBack.averageVelocity).toBeCloseTo(0, 9);
    expect(thereAndBack.distance).toBeCloseTo(16, 6);
    expect(distanceTravelled(thereAndBack.x, dt, 5)).toBeCloseTo(8, 6);

    const wiggly = journeyFromPosition(
      grid(200, dt, (t) => Math.sin(3 * t) + 0.2 * t),
      dt,
    );
    expect(wiggly.distance).toBeGreaterThan(Math.abs(wiggly.displacement));
  });

  it('smooths without moving the ends or bending a straight line', () => {
    const line = grid(50, 1, (t) => 2 + 0.5 * t);
    smoothSamples(line, 40).forEach((value, i) => expect(value).toBeCloseTo(line[i], 12));
    const jagged = grid(50, 1, (t) => (t % 2 ? 1 : -1));
    const smooth = smoothSamples(jagged, 40);
    expect(smooth[0]).toBe(jagged[0]);
    expect(smooth[50]).toBe(jagged[50]);
    // The zigzag is gone in one pass; what is left diffuses in slowly from the pinned ends.
    expect(Math.max(...smooth.slice(15, 36).map(Math.abs))).toBeLessThan(0.1);
    const roughness = (values: number[]) => Math.max(...values.slice(1).map((value, i) => Math.abs(value - values[i])));
    expect(roughness(smooth)).toBeLessThan(0.2);
    expect(roughness(jagged)).toBe(2);
  });
});

describe('constant acceleration', () => {
  it('agrees with a stepped simulation in all three formulas to 1e-6', () => {
    const x0 = 1.5;
    const v0 = 4;
    const a = -G_EARTH;
    for (const t of [0.1, 0.4, 1, 2.5]) {
      const [x, v] = rk4((_t, y, out) => ((out[0] = y[1]), (out[1] = a)), 0, [x0, v0], t, 500);
      expect(Math.abs(v - velocityAfterTime(v0, a, t))).toBeLessThan(1e-6);
      expect(Math.abs(x - positionAfterTime(x0, v0, a, t))).toBeLessThan(1e-6);
      expect(Math.abs(v * v - speedSquaredAfterDistance(v0, a, x - x0))).toBeLessThan(1e-6);
    }
  });

  it('falls 1 : 3 : 5 : 7 in successive equal times (Galileo’s odd-number rule)', () => {
    const fall = simulateFall({ height: 5, g: G_EARTH }, 0.001);
    const heights = [0, 1, 2, 3, 4].map((k) => stateAt(fall, k * 0.1)[0]);
    const gaps = heights.slice(1).map((h, i) => heights[i] - h);
    expect(gaps[0]).toBeCloseTo(0.5 * G_EARTH * 0.01, 9);
    [1, 3, 5, 7].forEach((odd, i) => expect(Math.abs(gaps[i] / gaps[0] - odd)).toBeLessThan(1e-9));
  });

  it('lands a thrown ball when and as fast as the formulas say, and stops at the top with acceleration −g', () => {
    const g = 1.62;
    const fall = simulateFall({ height: 5, v0: 3, g }, 0.001);
    const expected = (3 + Math.sqrt(9 + 2 * g * 5)) / g;
    expect(Math.abs(fall.duration - expected)).toBeLessThan(1e-9);
    expect(Math.abs(fall.final[0])).toBeLessThan(1e-9);
    expect(fall.final[1] ** 2).toBeCloseTo(speedSquaredAfterDistance(3, -g, -5), 8);
    const top = 3 / g;
    expect(Math.abs(stateAt(fall, top)[1])).toBeLessThan(1e-3);
    // Just either side of the top the velocity is still changing at −g.
    const slope = (stateAt(fall, top + 0.05)[1] - stateAt(fall, top - 0.05)[1]) / 0.1;
    expect(slope).toBeCloseTo(-g, 6);
    expect(fallTime(5, g)).toBeCloseTo(Math.sqrt(10 / g), 12);
  });

  it('drops heavy and light together in a vacuum, and not in air', () => {
    const g = G_EARTH;
    const vacuum = simulateFall({ height: 10, g });
    expect(Math.abs(vacuum.duration - fallTime(10, g))).toBeLessThan(1e-9);
    // Mass never enters without air, so there is nothing to vary; with air it enters through k/m.
    const steel = simulateFall({ height: 10, g, dragPerMass: dragConstant(0.04) / 0.263 });
    const balloon = simulateFall({ height: 10, g, dragPerMass: dragConstant(0.25) / 0.003 });
    expect(steel.duration - vacuum.duration).toBeGreaterThan(0);
    expect(steel.duration - vacuum.duration).toBeLessThan(0.02);
    expect(balloon.duration).toBeGreaterThan(3 * vacuum.duration);
  });

  it('reaches the terminal speed √(mg/k) to 1e-4', () => {
    const mass = 0.0027;
    const k = dragConstant(0.04);
    expect(k).toBeCloseTo(0.5 * 1.225 * 0.47 * Math.PI * 0.0004, 12);
    const vt = terminalSpeed(mass, G_EARTH, k);
    const fall = simulateFall({ height: 400, g: G_EARTH, dragPerMass: k / mass });
    expect(Math.abs(-fall.final[1] - vt)).toBeLessThan(1e-4);
    // Dimensional sanity: four times the mass doubles the terminal speed.
    expect(terminalSpeed(4 * mass, G_EARTH, k)).toBeCloseTo(2 * vt, 10);
    expect(terminalSpeed(1, G_EARTH, 0)).toBe(Infinity);
  });

  it('scales thinking distance like v and braking distance like v²', () => {
    const one = stoppingDistance(15, 1, 7);
    const two = stoppingDistance(30, 1, 7);
    expect(two.thinking).toBeCloseTo(2 * one.thinking, 12);
    expect(two.braking).toBeCloseTo(4 * one.braking, 12);
    expect(one.thinking).toBeCloseTo(15, 12);
    expect(one.braking).toBeCloseTo(225 / 14, 12);
    expect(one.total).toBeCloseTo(one.thinking + one.braking, 12);
    expect(speedSquaredAfterDistance(15, -7, one.braking)).toBeCloseTo(0, 9);
  });

  it('simulates a stop that matches the formula to 1e-6', () => {
    for (const [speed, reaction, decel] of [
      [15, 1, 7],
      [31.3, 0.67, 6.4],
      [8, 1.234, 3.3],
    ]) {
      const formula = stoppingDistance(speed, reaction, decel);
      const run = simulateStop(speed, reaction, decel);
      expect(Math.abs(run.final[0] - formula.total)).toBeLessThan(1e-6);
      expect(Math.abs(run.duration - formula.time)).toBeLessThan(1e-6);
      expect(Math.abs(stateAt(run, reaction)[0] - formula.thinking)).toBeLessThan(1e-6);
      expect(Math.abs(run.final[1])).toBeLessThan(1e-9);
    }
  });
});

describe('projectiles without air', () => {
  const g = G_EARTH;

  it('matches the level-ground formulas', () => {
    const v = 20;
    const angle = 35 * DEG;
    expect(flightTime(v, angle, g)).toBeCloseTo((2 * v * Math.sin(angle)) / g, 12);
    expect(range(v, angle, g)).toBeCloseTo((v * v * Math.sin(2 * angle)) / g, 10);
    expect(greatestHeight(v, angle, g)).toBeCloseTo((v * Math.sin(angle)) ** 2 / (2 * g), 12);
  });

  it('agrees with the integrator in range, height and flight time to 1e-6', () => {
    for (const [v, degrees, h] of [
      [20, 45, 0],
      [20, 30, 0],
      [12, 70, 8],
      [25, 0, 15],
      [9, 55, 2.5],
    ]) {
      const flight = simulateProjectile({ speed: v, angle: degrees * DEG, height: h, g });
      expect(Math.abs(flight.duration - flightTime(v, degrees * DEG, g, h))).toBeLessThan(1e-6);
      expect(Math.abs(flight.range - range(v, degrees * DEG, g, h))).toBeLessThan(1e-6);
      expect(Math.abs(flight.apex - greatestHeight(v, degrees * DEG, g, h))).toBeLessThan(1e-6);
      expect(Math.abs(flight.final[1])).toBeLessThan(1e-9);
    }
  });

  it('keeps the horizontal velocity constant and the vertical one falling at g', () => {
    const flight = simulateProjectile({ speed: 20, angle: 50 * DEG, height: 0, g });
    for (const t of [0.3, 1.1, 2.6]) {
      const [x, y, vx, vy] = stateAt(flight, t);
      expect(vx).toBeCloseTo(20 * Math.cos(50 * DEG), 9);
      expect(vy).toBeCloseTo(20 * Math.sin(50 * DEG) - g * t, 6);
      expect(x).toBeCloseTo(20 * Math.cos(50 * DEG) * t, 6);
      expect(y).toBeCloseTo(positionAfterTime(0, 20 * Math.sin(50 * DEG), -g, t), 4);
    }
  });

  it('gives equal ranges at complementary angles', () => {
    for (const degrees of [15, 30, 40]) {
      expect(range(20, degrees * DEG, g)).toBeCloseTo(range(20, (90 - degrees) * DEG, g), 9);
      const low = simulateProjectile({ speed: 20, angle: degrees * DEG, height: 0, g });
      const high = simulateProjectile({ speed: 20, angle: (90 - degrees) * DEG, height: 0, g });
      expect(Math.abs(low.range - high.range)).toBeLessThan(1e-6);
    }
  });

  it('finds the best angle: 45° on level ground, lower from a raised launch point', () => {
    expect(bestAngleNoAir(20, g)).toBeCloseTo(45 * DEG, 12);
    expect(Math.abs(bestAngle({ speed: 20, height: 0, g }) - 45 * DEG)).toBeLessThan(1e-4);
    const raised = bestAngle({ speed: 20, height: 10, g });
    expect(raised).toBeLessThan(45 * DEG);
    expect(Math.abs(raised - Math.atan(20 / Math.sqrt(400 + 2 * g * 10)))).toBeLessThan(1e-4);
    expect(Math.abs(raised - bestAngleNoAir(20, g, 10))).toBeLessThan(1e-4);
  });

  it('touches the parabola of safety at the greatest range and never crosses it', () => {
    const v = 20;
    const h = 10;
    const furthest = range(v, bestAngleNoAir(v, g, h), g, h);
    expect(furthest).toBeCloseTo((v / g) * Math.sqrt(v * v + 2 * g * h), 9);
    expect(safetyParabola(v, g, furthest, h)).toBeCloseTo(0, 9);
    for (const degrees of [10, 35, 60, 85]) {
      const flight = simulateProjectile({ speed: v, angle: degrees * DEG, height: h, g }, 0.01);
      for (const [x, y] of flight.states) expect(y).toBeLessThanOrEqual(safetyParabola(v, g, x, h) + 1e-9);
    }
  });

  it('lands a dropped ball and a horizontally fired ball at the same time', () => {
    const fired = simulateProjectile({ speed: 18, angle: 0, height: 12, g });
    const dropped = simulateProjectile({ speed: 0, angle: 0, height: 12, g });
    const fall = simulateFall({ height: 12, g });
    expect(Math.abs(fired.duration - dropped.duration)).toBeLessThan(1e-9);
    expect(Math.abs(fired.duration - fall.duration)).toBeLessThan(1e-9);
    expect(fired.range).toBeCloseTo(18 * fallTime(12, g), 6);
    expect(dropped.range).toBe(0);
    // All the way down they are level with each other.
    for (const t of [0.2, 0.7, 1.3]) expect(stateAt(fired, t)[1]).toBeCloseTo(stateAt(dropped, t)[1], 9);
  });

  it('hits a target that drops at the instant of firing, whatever the speed', () => {
    for (const speed of [22, 30, 60]) {
      const meeting = aimAtFallingTarget(speed, 1, 40, 26, g);
      expect(meeting.angle).toBeCloseTo(Math.atan2(25, 40), 12);
      const flight = simulateProjectile({ speed, angle: meeting.angle, height: 1, g });
      const target = simulateFall({ height: 26, g });
      expect(meeting.time).toBeLessThan(flight.duration);
      const [x, y] = stateAt(flight, meeting.time);
      expect(x).toBeCloseTo(40, 4);
      expect(y).toBeCloseTo(stateAt(target, meeting.time)[0], 4);
      expect(y).toBeCloseTo(meeting.height, 4);
    }
    // Too slow, and the meeting point is below the ground.
    expect(aimAtFallingTarget(10, 1, 40, 26, g).height).toBeLessThan(0);
  });
});

describe('projectiles with air', () => {
  const g = G_EARTH;
  const dragPerMass = 0.02;

  it('shortens the range, lowers the top and makes the fall steeper than the rise', () => {
    const launch = { speed: 20, angle: 45 * DEG, height: 0, g };
    const air = simulateProjectile({ ...launch, dragPerMass });
    const none = simulateProjectile(launch);
    expect(air.range).toBeLessThan(none.range);
    expect(air.apex).toBeLessThan(none.apex);
    const landing = Math.atan2(-air.final[3], air.final[2]);
    expect(landing).toBeGreaterThan(45 * DEG);
    expect(Math.hypot(air.final[2], air.final[3])).toBeLessThan(20);
    // The horizontal velocity is no longer constant.
    expect(air.final[2]).toBeLessThan(0.8 * 20 * Math.cos(45 * DEG));
  });

  it('accelerates straight down at g without air, and against the velocity as well with it', () => {
    expect(projectileAcceleration(12, -7, g)).toEqual([-0, -g]);
    const [ax, ay] = projectileAcceleration(12, 5, g, dragPerMass);
    // Drag has size (k/m) v² and points against the velocity.
    expect(Math.hypot(ax, ay + g)).toBeCloseTo(dragPerMass * 169, 10);
    expect(ax * 5 - (ay + g) * 12).toBeCloseTo(0, 10);
    expect(ax).toBeLessThan(0);
    // At the terminal speed, straight down, it vanishes.
    const [, atTerminal] = projectileAcceleration(0, -terminalSpeed(1, g, dragPerMass), g, dragPerMass);
    expect(atTerminal).toBeCloseTo(0, 10);
  });

  it('has a best angle below 45°', () => {
    const best = bestAngle({ speed: 20, height: 0, g, dragPerMass });
    expect(best).toBeLessThan(44 * DEG);
    expect(best).toBeGreaterThan(30 * DEG);
    const reach = (angle: number) => simulateProjectile({ speed: 20, angle, height: 0, g, dragPerMass }).range;
    expect(reach(best)).toBeGreaterThan(reach(45 * DEG));
    expect(reach(best)).toBeGreaterThan(reach(best - 2 * DEG));
  });

  it('settles to the terminal speed √(g ÷ (k/m)) straight down', () => {
    const flight = simulateProjectile({ speed: 5, angle: 0, height: 2000, g, dragPerMass });
    expect(Math.abs(-flight.final[3] - terminalSpeed(1, g, dragPerMass))).toBeLessThan(1e-4);
    expect(Math.abs(flight.final[2])).toBeLessThan(1e-4);
  });

  it('converges: halving the step changes the range by less than 1e-7', () => {
    const launch = { speed: 25, angle: 40 * DEG, height: 5, g, dragPerMass: 0.05 };
    expect(Math.abs(simulateProjectile(launch, 0.0025).range - simulateProjectile(launch, 0.00125).range)).toBeLessThan(1e-7);
  });
});
