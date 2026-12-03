import { describe, expect, it } from 'vitest';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { cross2, dot2, length2, sub2, unit2, vec2 } from '@/lib/mechanics/vec';
import {
  type LeverWeight,
  type RollerBody,
  type Skater,
  type SpinUpRig,
  type WheelRig,
  MOON_DISTANCE,
  M_SUN,
  M_EARTH,
  ROLLERS,
  R_EARTH,
  SHAPES,
  analyseSpinUp,
  angularMomentum,
  balancePoint,
  bankedBendSpeed,
  bendForces,
  bendRadius,
  bendSpeedLimits,
  centripetalAcceleration,
  centripetalForce,
  circlePeriod,
  circularOrbitPeriod,
  circularOrbitSpeed,
  collapsedSpinPeriod,
  flatBendMaxSpeed,
  gravityAt,
  leverAngularAcceleration,
  leverBalanced,
  leverTorques,
  measureSpinUp,
  minFrictionForRolling,
  minTopSpeed,
  netLeverTorque,
  parallelAxis,
  pointMassInertia,
  puckAngularMomentum,
  puckPosition,
  puckSpeed,
  puckTension,
  rollTime,
  rollerEnergy,
  rollingAcceleration,
  rollingFriction,
  shapeInertia,
  shapeInertiaNumeric,
  skaterInertia,
  skaterKinetic,
  spinUpInertia,
  startVerticalCircle,
  stepPuck,
  stepRoller,
  stepSkater,
  stepSpinUp,
  stepVerticalCircle,
  stepWheelRig,
  sweptArea,
  topSpeedFromBottom,
  torque,
  velocityChange,
  verticalCircleSpeed,
  verticalCircleTension,
  verticalCircleTensionNow,
  wheelVertical,
  whirledBall,
} from '@/lib/mechanics/rotation';

const DT = 1 / 240;
const DEG = Math.PI / 180;

describe('going round in a circle', () => {
  it('has |Δv|/Δt → v²/r as the gap shrinks, with Δv pointing at the centre', () => {
    const r = 1.2;
    const v = 3;
    const exact = centripetalAcceleration(v, r);
    expect(exact).toBeCloseTo(7.5, 12);
    const coarse = velocityChange(r, v, 0.4, 0.5);
    expect(Math.abs(coarse.rate - exact) / exact).toBeGreaterThan(0.05);
    const fine = velocityChange(r, v, 0.4, 1e-3);
    expect(Math.abs(fine.rate - exact) / exact).toBeLessThan(1e-4);
    // Δv is antiparallel to the position at the middle of the gap.
    for (const gap of [0.5, 0.1, 1e-3]) {
      const change = velocityChange(r, v, 0.4, gap).change;
      const middle = whirledBall(r, v, 0.4 + gap / 2).position;
      expect(Math.abs(cross2(change, middle))).toBeLessThan(1e-12);
      expect(dot2(change, middle)).toBeLessThan(0);
    }
  });

  it('keeps the speed and stays on the circle while the string holds', () => {
    for (const t of [0, 0.3, 1.7, 12]) {
      const ball = whirledBall(0.8, 2.5, t);
      expect(length2(ball.position)).toBeCloseTo(0.8, 12);
      expect(length2(ball.velocity)).toBeCloseTo(2.5, 12);
      expect(dot2(ball.position, ball.velocity)).toBeCloseTo(0, 12);
      expect(cross2(ball.position, ball.velocity)).toBeGreaterThan(0);
    }
    expect(circlePeriod(2.5, 0.8)).toBeCloseTo((2 * Math.PI * 0.8) / 2.5, 12);
    expect(centripetalForce(2, 3, 1.5)).toBeCloseTo(12, 12);
    expect(centripetalForce(4, 3, 1.5)).toBeCloseTo(2 * centripetalForce(2, 3, 1.5), 12);
  });

  it('sends a released ball along the tangent in a straight line at constant speed', () => {
    const r = 1;
    const v = 4;
    const cut = 0.9;
    const atCut = whirledBall(r, v, cut);
    const tangent = unit2(atCut.velocity);
    let previous = atCut.position;
    for (const t of [1.0, 1.4, 2.5, 6]) {
      const ball = whirledBall(r, v, t, cut);
      expect(ball.attached).toBe(false);
      const moved = sub2(ball.position, atCut.position);
      // On the tangent line, not outward along the string and not curving.
      expect(Math.abs(cross2(moved, tangent))).toBeLessThan(1e-12);
      expect(length2(moved)).toBeCloseTo(v * (t - cut), 10);
      expect(ball.velocity).toEqual(atCut.velocity);
      expect(length2(ball.position)).toBeGreaterThan(length2(previous));
      previous = ball.position;
    }
    // The tangent is perpendicular to the string at the moment of release.
    expect(dot2(tangent, atCut.position)).toBeCloseTo(0, 12);
  });

  it('gives √(μgr) on a flat bend and √(rg tan θ) on a banked one', () => {
    const r = 50;
    expect(flatBendMaxSpeed(0.7, r)).toBeCloseTo(Math.sqrt(0.7 * G_EARTH * r), 12);
    expect(bendSpeedLimits(0.7, r, 0)).toEqual({ min: 0, max: flatBendMaxSpeed(0.7, r) });
    // At the flat-bend limit the friction needed is exactly μ.
    expect(bendForces(1200, flatBendMaxSpeed(0.7, r), r, 0).muNeeded).toBeCloseTo(0.7, 12);
    expect(bendForces(1200, 10, r, 0).normal).toBeCloseTo(1200 * G_EARTH, 9);
    expect(bendForces(1200, 10, r, 0).friction).toBeCloseTo(centripetalForce(1200, 10, r), 9);

    const bank = 20 * DEG;
    const ideal = bankedBendSpeed(r, bank);
    expect(ideal).toBeCloseTo(Math.sqrt(r * G_EARTH * Math.tan(bank)), 12);
    expect(Math.abs(bendForces(1200, ideal, r, bank).friction)).toBeLessThan(1e-9);
    // With no friction at all the only speed that works is the ideal one.
    const frictionless = bendSpeedLimits(0, r, bank);
    expect(frictionless.min).toBeCloseTo(ideal, 12);
    expect(frictionless.max).toBeCloseTo(ideal, 12);
    // With friction the limits are exactly where the friction needed reaches μ.
    const limits = bendSpeedLimits(0.3, r, bank);
    expect(limits.min).toBeLessThan(ideal);
    expect(limits.max).toBeGreaterThan(ideal);
    expect(bendForces(1, limits.max, r, bank).muNeeded).toBeCloseTo(0.3, 12);
    expect(bendForces(1, limits.min, r, bank).muNeeded).toBeCloseTo(0.3, 12);
    expect(bendForces(1, limits.min, r, bank).friction).toBeLessThan(0);
  });

  it('follows the bend when friction allows and a wider circle when it does not', () => {
    const r = 50;
    const limit = flatBendMaxSpeed(0.7, r);
    expect(bendRadius(0.9 * limit, r, 0.7, 0)).toBe(r);
    expect(bendRadius(limit, r, 0.7, 0)).toBeCloseTo(r, 9);
    // 20% too fast: the tightest circle is 1.44 times too wide.
    expect(bendRadius(1.2 * limit, r, 0.7, 0)).toBeCloseTo(1.44 * r, 9);
    const bank = 35 * DEG;
    const limits = bendSpeedLimits(0.2, r, bank);
    expect(bendRadius((limits.min + limits.max) / 2, r, 0.2, bank)).toBe(r);
    expect(bendRadius(1.1 * limits.max, r, 0.2, bank)).toBeGreaterThan(r);
    expect(bendRadius(0.8 * limits.min, r, 0.2, bank)).toBeLessThan(r);
  });

  it('has tensions m(v²/r ∓ g) at the top and bottom of a vertical circle', () => {
    const m = 0.5;
    const r = 0.8;
    const v = 5;
    expect(verticalCircleTension(m, v, r, 0)).toBeCloseTo(m * ((v * v) / r + G_EARTH), 12);
    expect(verticalCircleTension(m, v, r, Math.PI)).toBeCloseTo(m * ((v * v) / r - G_EARTH), 12);
    expect(verticalCircleTension(m, v, r, Math.PI / 2)).toBeCloseTo((m * v * v) / r, 12);
    expect(minTopSpeed(r)).toBeCloseTo(Math.sqrt(G_EARTH * r), 12);
    expect(verticalCircleTension(m, minTopSpeed(r), r, Math.PI)).toBeCloseTo(0, 12);
    // Slowest speed at the bottom that still gets over the top taut is √(5gr).
    expect(topSpeedFromBottom(Math.sqrt(5 * G_EARTH * r), r)).toBeCloseTo(minTopSpeed(r), 9);
    expect(topSpeedFromBottom(1, r)).toBe(0);
  });

  it('simulates the vertical circle with conserved energy, least tension at the top', () => {
    const r = 0.8;
    const bottom = 7;
    const s = startVerticalCircle(r, bottom);
    const energy = () => 0.5 * verticalCircleSpeed(s) ** 2 + G_EARTH * s.y;
    const e0 = energy();
    let least = Infinity;
    let greatest = 0;
    let leastAngle = 0;
    let greatestAngle = 0;
    let worst = 0;
    for (let i = 0; i < 60 * 480; i++) {
      stepVerticalCircle(s, r, 1 / 480);
      const tension = verticalCircleTensionNow(s, r);
      if (tension < least) [least, leastAngle] = [tension, s.angle];
      if (tension > greatest) [greatest, greatestAngle] = [tension, s.angle];
      worst = Math.max(worst, Math.abs(energy() - e0) / Math.abs(e0));
    }
    expect(s.taut).toBe(true);
    expect(s.angle).toBeGreaterThan(20 * Math.PI);
    expect(worst).toBeLessThan(1e-4);
    const top = topSpeedFromBottom(bottom, r);
    expect(least).toBeCloseTo(verticalCircleTension(1, top, r, Math.PI), 2);
    expect(greatest).toBeCloseTo(verticalCircleTension(1, bottom, r, 0), 2);
    expect(Math.abs(Math.cos(leastAngle) + 1)).toBeLessThan(1e-3);
    expect(Math.abs(Math.cos(greatestAngle) - 1)).toBeLessThan(1e-3);
    // The difference between bottom and top is 6g per kilogram, whatever the speed.
    expect(greatest - least).toBeCloseTo(6 * G_EARTH, 2);
  });

  it('lets the string go slack when the ball is too slow at the top', () => {
    const r = 0.8;
    // Fast enough to pass the horizontal, too slow to reach the top taut.
    const s = startVerticalCircle(r, 0.95 * Math.sqrt(5 * G_EARTH * r));
    let wentSlack = false;
    let slackAngle = 0;
    let inside = 0;
    for (let i = 0; i < 4 * 480; i++) {
      stepVerticalCircle(s, r, 1 / 480);
      if (!s.taut && !wentSlack) {
        wentSlack = true;
        slackAngle = s.angle;
      }
      if (!s.taut) inside = Math.max(inside, r - Math.hypot(s.x, s.y));
      expect(Math.hypot(s.x, s.y)).toBeLessThan(r + 1e-9);
    }
    expect(wentSlack).toBe(true);
    // It leaves the circle above the horizontal, before the top.
    expect(slackAngle).toBeGreaterThan(Math.PI / 2);
    expect(slackAngle).toBeLessThan(Math.PI);
    expect(inside).toBeGreaterThan(0.01);
    expect(verticalCircleTensionNow({ ...s, taut: false }, r)).toBe(0);
  });

  it('gets a 90-minute low Earth orbit and a 27.3-day Moon from G and the mass of the Earth', () => {
    const low = R_EARTH + 400e3;
    expect(circularOrbitSpeed(M_EARTH, low)).toBeGreaterThan(7600);
    expect(circularOrbitSpeed(M_EARTH, low)).toBeLessThan(7700);
    const lowMinutes = circularOrbitPeriod(M_EARTH, low) / 60;
    expect(Math.abs(lowMinutes - 92.5) / 92.5).toBeLessThan(0.02);
    const moonDays = circularOrbitPeriod(M_EARTH, MOON_DISTANCE) / 86400;
    expect(Math.abs(moonDays - 27.3) / 27.3).toBeLessThan(0.02);
    // Gravity is the string: v²/r equals GM/r².
    expect(centripetalAcceleration(circularOrbitSpeed(M_EARTH, low), low)).toBeCloseTo(gravityAt(M_EARTH, low), 9);
    expect(Math.abs(gravityAt(M_EARTH, R_EARTH) - G_EARTH) / G_EARTH).toBeLessThan(0.005);
  });
});

describe('torque and the lever', () => {
  it('has torque rF sin θ: only the perpendicular part of the push turns', () => {
    expect(torque(0.25, 40, Math.PI / 2)).toBeCloseTo(10, 12);
    expect(torque(0.25, 40, 30 * DEG)).toBeCloseTo(5, 12);
    expect(torque(0.25, 40, 0)).toBe(0);
    expect(torque(0.5, 40, 1)).toBeCloseTo(2 * torque(0.25, 40, 1), 12);
    // The same as r × F for vectors.
    const arm = vec2(0.25, 0);
    const force = vec2(40 * Math.cos(1), 40 * Math.sin(1));
    expect(cross2(arm, force)).toBeCloseTo(torque(0.25, 40, 1), 12);
  });

  it('balances exactly when the torques sum to zero', () => {
    // 1 kg at 0.8 m balances 4 kg at 0.2 m on the other side.
    const weights: LeverWeight[] = [
      { x: -0.8, mass: 1 },
      { x: 0.2, mass: 4 },
    ];
    const torques = leverTorques(weights, 0);
    expect(torques[0]).toBeCloseTo(0.8 * G_EARTH, 12);
    expect(torques[1]).toBeCloseTo(-0.8 * G_EARTH, 12);
    expect(leverBalanced(weights, 0)).toBe(true);
    expect(leverAngularAcceleration(weights, 0, 0)).toBeCloseTo(0, 12);
    expect(leverBalanced(weights, 0.05)).toBe(false);
    // Pivot moved right: the left side now wins and the beam turns anticlockwise.
    expect(netLeverTorque(weights, 0.05)).toBeGreaterThan(0);
    expect(leverAngularAcceleration(weights, 0.05, 0)).toBeGreaterThan(0);
    expect(leverAngularAcceleration(weights, -0.05, 0)).toBeLessThan(0);
  });

  it('balances any set of weights at their centre of mass, and nowhere else', () => {
    const weights: LeverWeight[] = [
      { x: -0.9, mass: 2 },
      { x: -0.1, mass: 0.5 },
      { x: 0.4, mass: 3 },
      { x: 0.75, mass: 1.5 },
    ];
    const pivot = balancePoint(weights);
    expect(leverBalanced(weights, pivot)).toBe(true);
    for (const shift of [-0.3, -0.01, 0.01, 0.3]) {
      expect(leverBalanced(weights, pivot + shift)).toBe(false);
      expect(Math.sign(netLeverTorque(weights, pivot + shift))).toBe(Math.sign(shift));
    }
    expect(balancePoint([])).toBe(0);
  });
});

describe('moment of inertia', () => {
  it('is Σmr² for point masses: doubling the distance quadruples it', () => {
    expect(pointMassInertia([{ mass: 2, r: 0.5 }, { mass: 2, r: 0.5 }])).toBeCloseTo(1, 12);
    expect(pointMassInertia([{ mass: 2, r: 1 }, { mass: 2, r: 1 }])).toBeCloseTo(4, 12);
    expect(pointMassInertia([{ mass: 4, r: 0.5 }, { mass: 4, r: 0.5 }])).toBeCloseTo(2, 12);
  });

  it('matches the standard formulas by numerical integration', () => {
    const expected: Record<string, number> = {
      hoop: 1,
      disc: 1 / 2,
      solidSphere: 2 / 5,
      hollowSphere: 2 / 3,
      rodCentre: 1 / 12,
      rodEnd: 1 / 3,
    };
    const mass = 3;
    const size = 0.7;
    expect(SHAPES).toHaveLength(6);
    for (const shape of SHAPES) {
      const formula = shapeInertia(shape.id, mass, size);
      expect(formula).toBeCloseTo(expected[shape.id] * mass * size * size, 12);
      const numeric = shapeInertiaNumeric(shape.id, mass, size);
      expect(Math.abs(numeric - formula) / formula).toBeLessThan(1e-4);
    }
  });

  it('obeys the parallel-axis theorem I = I_cm + Md²', () => {
    const mass = 3;
    const size = 0.7;
    for (const shape of SHAPES) {
      const centre = shapeInertia(shape.id, mass, size) - mass * (shape.axisOffset * size) ** 2;
      for (const shift of [0.1, 0.35, 1.2]) {
        const numeric = shapeInertiaNumeric(shape.id, mass, size, shift);
        const theorem = parallelAxis(centre, mass, shape.axisOffset * size + shift);
        expect(Math.abs(numeric - theorem) / theorem).toBeLessThan(1e-4);
      }
    }
    // A rod about its end is a rod about its centre moved by L/2.
    expect(parallelAxis(shapeInertia('rodCentre', 2, 1.5), 2, 0.75)).toBeCloseTo(shapeInertia('rodEnd', 2, 1.5), 12);
  });
});

describe('the rotational second law', () => {
  const rig: SpinUpRig = { rodMass: 0.2, rodLength: 1, sliderMass: 0.5, distance: 0.3, axleRadius: 0.02, hangingMass: 0.2 };

  it('simulates an angular acceleration equal to τ/I', () => {
    const analysis = analyseSpinUp(rig);
    expect(analysis.inertia).toBeCloseTo(0.2 / 12 + 2 * 0.5 * 0.09, 12);
    expect(analysis.inertia).toBe(spinUpInertia(rig));
    const measured = measureSpinUp(rig, 5);
    expect(Math.abs(measured.alpha - analysis.torque / analysis.inertia) / measured.alpha).toBeLessThan(1e-6);
    expect(measured.omega).toBeCloseTo(analysis.alpha * 5, 9);
    // The string is a little slacker than the weight, because the weight accelerates.
    expect(analysis.tension).toBeLessThan(rig.hangingMass * G_EARTH);
    expect(analysis.tension).toBeGreaterThan(0.99 * rig.hangingMass * G_EARTH);
    // The falling weight obeys F = ma with the same tension.
    const fall = rig.axleRadius * analysis.alpha;
    expect(rig.hangingMass * G_EARTH - analysis.tension).toBeCloseTo(rig.hangingMass * fall, 12);
    expect(stepSpinUp(rig, [0, 0], DT)[1]).toBeCloseTo(analysis.alpha * DT, 12);
  });

  it('gives a smaller angular acceleration for the same torque when the masses move out', () => {
    const near = analyseSpinUp({ ...rig, distance: 0.1 });
    const far = analyseSpinUp({ ...rig, distance: 0.45 });
    expect(Math.abs(near.torque - far.torque) / far.torque).toBeLessThan(0.01);
    expect(near.alpha / far.alpha).toBeGreaterThan(5);
    expect(near.alpha * near.inertia).toBeCloseTo(near.torque, 12);
    expect(far.alpha * far.inertia).toBeCloseTo(far.torque, 12);
  });
});

describe('rolling down a ramp', () => {
  const slope = 20 * DEG;
  const run = (body: RollerBody, time: number, angle = slope) => {
    let y = [0, 0, 0, 0];
    const steps = Math.round(time / DT);
    for (let i = 0; i < steps; i++) y = stepRoller(body, angle, y, DT);
    return y;
  };

  it('accelerates at g sin θ/(1 + β) for each shape, without slipping', () => {
    for (const kind of ROLLERS) {
      const body: RollerBody = { mass: 1.5, radius: 0.12, beta: kind.beta };
      const y = run(body, 2);
      const predicted = rollingAcceleration(kind.beta, slope);
      expect(y[1] / 2).toBeCloseTo(predicted, 9);
      expect((2 * y[0]) / 4).toBeCloseTo(predicted, 9);
      if (kind.beta > 0) expect(y[1]).toBeCloseTo(y[3] * body.radius, 9);
      else expect(y[3]).toBe(0);
    }
    expect(rollingAcceleration(0, slope)).toBeCloseTo(G_EARTH * Math.sin(slope), 12);
    expect(rollingAcceleration(1, slope)).toBeCloseTo((G_EARTH * Math.sin(slope)) / 2, 12);
  });

  it('arrives in the order block, solid sphere, disc, hollow sphere, hoop', () => {
    expect(ROLLERS.map((r) => r.id)).toEqual(['block', 'solidSphere', 'disc', 'hollowSphere', 'hoop']);
    const times = ROLLERS.map((r) => rollTime(3, r.beta, slope));
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]);
    // The simulation reaches the bottom at the predicted time.
    for (const kind of ROLLERS) {
      const y = run({ mass: 1, radius: 0.1, beta: kind.beta }, rollTime(3, kind.beta, slope));
      expect(Math.abs(y[0] - 3)).toBeLessThan(0.05);
    }
  });

  it('does not depend on mass or radius', () => {
    for (const kind of ROLLERS) {
      const light = run({ mass: 0.2, radius: 0.05, beta: kind.beta }, 1.5);
      const heavy = run({ mass: 20, radius: 0.4, beta: kind.beta }, 1.5);
      expect(heavy[0]).toBeCloseTo(light[0], 10);
      expect(heavy[1]).toBeCloseTo(light[1], 10);
    }
  });

  it('splits the kinetic energy between moving and spinning in the ratio 1 : β, and conserves the total', () => {
    for (const kind of ROLLERS) {
      const body: RollerBody = { mass: 1.5, radius: 0.12, beta: kind.beta };
      const energy = rollerEnergy(body, slope, run(body, 2));
      expect(energy.rotational / energy.translational).toBeCloseTo(kind.beta, 9);
      expect(Math.abs(energy.total) / -energy.potential).toBeLessThan(1e-9);
    }
    const hoop: RollerBody = { mass: 2, radius: 0.2, beta: 1 };
    const e = rollerEnergy(hoop, slope, run(hoop, 1));
    expect(e.rotational).toBeCloseTo(e.translational, 9);
  });

  it('needs friction tan θ · β/(1 + β), which does no work', () => {
    expect(minFrictionForRolling(1, slope)).toBeCloseTo(Math.tan(slope) / 2, 12);
    expect(minFrictionForRolling(0, slope)).toBe(0);
    const m = 1.5;
    // friction / normal force is the coefficient needed.
    expect(rollingFriction(m, 0.5, slope) / (m * G_EARTH * Math.cos(slope))).toBeCloseTo(minFrictionForRolling(0.5, slope), 12);
  });
});

describe('angular momentum', () => {
  it('is m r × v for a particle, and zero for motion straight at the origin', () => {
    expect(angularMomentum(2, vec2(3, 0), vec2(0, 4))).toBeCloseTo(24, 12);
    expect(angularMomentum(2, vec2(3, 0), vec2(0, -4))).toBeCloseTo(-24, 12);
    expect(angularMomentum(2, vec2(3, 0), vec2(-5, 0))).toBeCloseTo(0, 12);
    expect(angularMomentum(4, vec2(3, 0), vec2(0, 4))).toBeCloseTo(2 * angularMomentum(2, vec2(3, 0), vec2(0, 4)), 12);
    // A free particle in a straight line keeps the same angular momentum about any point.
    const v = vec2(1.5, 0.5);
    const at = (t: number) => vec2(-2 + v.x * t, 1 + v.y * t);
    expect(angularMomentum(1, at(7), v)).toBeCloseTo(angularMomentum(1, at(0), v), 12);
  });

  it('keeps Iω constant while a skater pulls in, with the energy gained equal to the work done', () => {
    const skater: Skater = { bodyInertia: 1.6, weightMass: 2 };
    let y = [0, 2, 0.9, 0];
    const l0 = skaterInertia(skater, y[2]) * y[1];
    const k0 = skaterKinetic(skater, y);
    let worst = 0;
    // Pull in from 0.9 m to 0.2 m at 0.35 m/s, then push back out.
    for (const rate of [-0.35, 0.35]) {
      for (let i = 0; i < 2 * 240; i++) {
        y = stepSkater(skater, y, rate, DT);
        worst = Math.max(worst, Math.abs(skaterInertia(skater, y[2]) * y[1] - l0) / l0);
        expect(Math.abs(skaterKinetic(skater, y) - k0 - y[3])).toBeLessThan(1e-9);
      }
      if (rate < 0) {
        expect(y[2]).toBeCloseTo(0.2, 9);
        // I fell from 4.84 to 1.76, so ω rose by the same factor and so did the energy.
        expect(y[1] / 2).toBeCloseTo(4.84 / 1.76, 8);
        expect(skaterKinetic(skater, y) / k0).toBeCloseTo(4.84 / 1.76, 8);
        expect(y[3]).toBeGreaterThan(0);
      }
    }
    expect(worst).toBeLessThan(1e-9);
    // Back where it started: the work is returned.
    expect(y[1]).toBeCloseTo(2, 8);
    expect(Math.abs(y[3])).toBeLessThan(1e-8);
  });

  it('loses a skater’s angular momentum only through an outside torque, with the energy accounted for', () => {
    const skater: Skater = { bodyInertia: 1.2, weightMass: 3 };
    const c = 0.15;
    // Arms held still: ω decays as exp(−ct/I).
    let y = [0, 2, 0.8, 0, 0];
    const inertia = skaterInertia(skater, 0.8);
    const k0 = skaterKinetic(skater, y);
    for (let i = 0; i < 5 * 240; i++) y = stepSkater(skater, y, 0, DT, c);
    expect(y[1]).toBeCloseTo(2 * Math.exp((-c * 5) / inertia), 9);
    expect(k0 - skaterKinetic(skater, y)).toBeCloseTo(y[4], 9);
    expect(y[3]).toBe(0);
    // Pulling in as well: kinetic energy = start + work − heat, and L = L₀ − c × angle turned.
    y = [0, 2, 0.8, 0, 0];
    const l0 = inertia * 2;
    for (let i = 0; i < 480; i++) y = stepSkater(skater, y, -0.3, DT, c);
    expect(skaterKinetic(skater, y)).toBeCloseTo(k0 + y[3] - y[4], 8);
    expect(skaterInertia(skater, y[2]) * y[1]).toBeCloseTo(l0 - c * y[0], 8);
    // With no friction the fifth entry stays at zero and L is constant.
    y = [0, 2, 0.8, 0, 0];
    for (let i = 0; i < 480; i++) y = stepSkater(skater, y, -0.3, DT);
    expect(y[4]).toBe(0);
    expect(skaterInertia(skater, y[2]) * y[1]).toBeCloseTo(l0, 9);
  });

  it('keeps mvr constant for a puck on a string and sweeps equal areas in equal times', () => {
    const m = 0.3;
    let y = [0.8, 0, 2.5, 0];
    const l0 = puckAngularMomentum(m, y);
    expect(l0).toBeCloseTo(m * 0.8 * 0.8 * 2.5, 12);
    const k0 = 0.5 * m * puckSpeed(y) ** 2;
    const areas: number[] = [];
    let fan = [puckPosition(y)];
    let worst = 0;
    // A finer step than elsewhere: the area is measured as a fan of thin triangles
    // from the hole, which falls short of the true sector by (Δθ)²/6.
    const h = 1 / 960;
    for (let i = 1; i <= 3 * 960; i++) {
      // Pulled in at 0.2 m/s for the first two seconds, then held.
      y = stepPuck(m, y, i <= 2 * 960 ? -0.2 : 0, h);
      fan.push(puckPosition(y));
      worst = Math.max(worst, Math.abs(puckAngularMomentum(m, y) - l0) / l0);
      if (i % 240 === 0) {
        areas.push(sweptArea(fan));
        fan = [puckPosition(y)];
      }
    }
    expect(worst).toBeLessThan(1e-9);
    expect(y[0]).toBeCloseTo(0.4, 9);
    // Half the radius: twice the speed, four times the angular velocity.
    expect(puckSpeed(y)).toBeCloseTo(2 * 0.8 * 2.5, 7);
    expect(puckTension(m, y)).toBeCloseTo((m * puckSpeed(y) ** 2) / 0.4, 9);
    // Area per quarter second is L/2m × 0.25 in every interval.
    expect(areas).toHaveLength(12);
    for (const area of areas) expect(Math.abs(area - (l0 / (2 * m)) * 0.25) / area).toBeLessThan(1e-3);
    expect(Math.max(...areas) - Math.min(...areas)).toBeLessThan(1e-4 * areas[0]);
    // The pull's work is the kinetic energy gained.
    expect(0.5 * m * puckSpeed(y) ** 2 - k0).toBeCloseTo(y[3], 8);
  });

  it('turns the platform with twice the wheel’s vertical angular momentum when the wheel is flipped', () => {
    const rig: WheelRig = { platformInertia: 3, wheelSpin: 5.6 };
    let y = [0, 0, 0];
    const rate = Math.PI / 1.5;
    for (let i = 0; i < 1.5 * 240; i++) y = stepWheelRig(rig, y, rate, DT);
    expect(y[2]).toBeCloseTo(Math.PI, 9);
    expect(rig.platformInertia * y[1]).toBeCloseTo(2 * wheelVertical(rig, 0), 8);
    // The total vertical angular momentum is what it was.
    expect(rig.platformInertia * y[1] + wheelVertical(rig, y[2])).toBeCloseTo(wheelVertical(rig, 0), 8);
    // From a horizontal axle, tilting up gives the platform −L and tilting down +L.
    let up = [0, 0, Math.PI / 2];
    let down = [0, 0, Math.PI / 2];
    for (let i = 0; i < 240; i++) {
      up = stepWheelRig(rig, up, -Math.PI / 2, DT);
      down = stepWheelRig(rig, down, Math.PI / 2, DT);
    }
    expect(rig.platformInertia * up[1]).toBeCloseTo(-rig.wheelSpin, 8);
    expect(rig.platformInertia * down[1]).toBeCloseTo(rig.wheelSpin, 8);
    // Held still, nothing changes.
    expect(stepWheelRig(rig, [1, 0.5, 1], 0, DT)[1]).toBe(0.5);
  });

  it('spins a collapsed star up by (R₁/R₂)²', () => {
    const before = 25 * 86400;
    const after = collapsedSpinPeriod(before, 7e8, 1e4);
    expect(before / after).toBeCloseTo((7e8 / 1e4) ** 2, 3);
    const perSecond = 1 / after;
    expect(perSecond).toBeGreaterThan(2000);
    expect(perSecond).toBeLessThan(2500);
    expect(collapsedSpinPeriod(10, 2, 1)).toBeCloseTo(2.5, 12);
    // It is only an estimate: that is faster than gravity could hold a star of the Sun's mass together.
    expect(perSecond).toBeGreaterThan(1 / circularOrbitPeriod(M_SUN, 1e4));
    // Same orbit formula, Sun's mass, Earth's distance: one year.
    expect(circularOrbitPeriod(M_SUN, 1.495979e11) / 86400).toBeCloseTo(365.25, 0);
  });
});
