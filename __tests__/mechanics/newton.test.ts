import { describe, expect, it } from 'vitest';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  type Motion1D,
  type Skaters,
  advanceUniform,
  atwood,
  blocksInARow,
  cartAndHangingMass,
  contactForces,
  criticalAngle,
  frictionCurve,
  gFromAtwood,
  gravityAtAltitude,
  horseAndCart,
  levelContact,
  pushForce,
  pushImpulse,
  rampAcceleration,
  rampContact,
  rampForces,
  scaleReading,
  solveString,
  stepContact,
  stepHorseAndCart,
  stepSkaters,
  timeFromRest,
} from '@/lib/mechanics/newton';

const DT = 1 / 240;
const rest = (): Motion1D => ({ x: 0, v: 0, t: 0 });

function run(contact: ReturnType<typeof levelContact>, state: Motion1D, drive: number, seconds: number) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) stepContact(contact, state, drive, DT);
}

describe('a puck on a level surface', () => {
  it('keeps its velocity after the push ends when there is no friction (first law)', () => {
    const air = levelContact({ mass: 1.3, muS: 0, muK: 0 });
    const state = rest();
    run(air, state, 4, 1.5);
    const released = state.v;
    expect(released).toBeGreaterThan(4);
    const x0 = state.x;
    run(air, state, 0, 60);
    expect(Math.abs(state.v - released)).toBeLessThan(1e-12);
    expect(state.x - x0).toBeCloseTo(released * 60, 8);
  });

  it('accelerates at F/m for a grid of forces and masses (second law)', () => {
    for (const force of [0.5, 2, 5, 12, 20]) {
      for (const mass of [0.5, 1, 2.5, 10]) {
        const state = rest();
        run(levelContact({ mass, muS: 0, muK: 0 }), state, force, 2);
        expect(Math.abs(state.v / state.t - force / mass)).toBeLessThan(1e-9);
        expect(Math.abs((2 * state.x) / (state.t * state.t) - force / mass)).toBeLessThan(1e-9);
      }
    }
  });

  it('doubling the mass halves the acceleration; doubling the force doubles it', () => {
    const a = (force: number, mass: number) => contactForces(levelContact({ mass, muS: 0, muK: 0 }), 0, force).acceleration;
    expect(a(6, 2)).toBeCloseTo(a(6, 1) / 2, 14);
    expect(a(12, 1)).toBeCloseTo(2 * a(6, 1), 14);
  });

  it('static friction matches the push below μ_s N and the block does not move', () => {
    const surface = { mass: 2, muS: 0.4, muK: 0.3 };
    const wood = levelContact(surface);
    const limit = 0.4 * 2 * G_EARTH;
    for (const push of [0, 1, 3, limit - 1e-9, -5]) {
      const forces = contactForces(wood, 0, push);
      expect(forces.friction).toBe(0 - push);
      expect(forces.net).toBe(0);
      expect(forces.sliding).toBe(false);
      const state = rest();
      run(wood, state, push, 3);
      expect(state.x).toBe(0);
      expect(state.v).toBe(0);
      expect(frictionCurve(surface, push)).toBe(Math.abs(push));
    }
  });

  it('above μ_s N the block breaks free and accelerates at (F − μ_k N)/m', () => {
    const surface = { mass: 2, muS: 0.4, muK: 0.3 };
    const wood = levelContact(surface);
    const normal = 2 * G_EARTH;
    const push = 0.4 * normal + 0.5;
    const forces = contactForces(wood, 0, push);
    expect(forces.sliding).toBe(true);
    expect(forces.friction).toBeCloseTo(-0.3 * normal, 12);
    expect(forces.acceleration).toBeCloseTo((push - 0.3 * normal) / 2, 12);
    expect(frictionCurve(surface, push)).toBeCloseTo(0.3 * normal, 12);
    const state = rest();
    run(wood, state, push, 2);
    expect(state.v / state.t).toBeCloseTo((push - 0.3 * normal) / 2, 9);
  });

  it('a sliding block stops at the right place and then stays stopped', () => {
    const carpet = levelContact({ mass: 1, muS: 0.7, muK: 0.5 });
    const state: Motion1D = { x: 0, v: 3, t: 0 };
    run(carpet, state, 0, 5);
    expect(state.v).toBe(0);
    // v² = 2 μ_k g d
    expect(state.x).toBeCloseTo(9 / (2 * 0.5 * G_EARTH), 10);
    // Pushing against the motion: it stops, and a push below μ_s N cannot restart it.
    const back: Motion1D = { x: 0, v: 3, t: 0 };
    run(carpet, back, -2, 5);
    expect(back.v).toBe(0);
    expect(back.x).toBeCloseTo(9 / (2 * (0.5 * G_EARTH + 2)), 10);
    // A push above μ_s N reverses it instead.
    const reversed: Motion1D = { x: 0, v: 3, t: 0 };
    run(carpet, reversed, -10, 5);
    expect(reversed.v).toBeLessThan(0);
  });
});

describe('a block on a ramp', () => {
  const surface = { mass: 1.5, muS: 0.4, muK: 0.3 };

  it('slips exactly when tan θ exceeds μ_s', () => {
    const critical = criticalAngle(0.4);
    expect(Math.tan(critical)).toBeCloseTo(0.4, 14);
    for (const delta of [-0.3, -0.01, -1e-6]) {
      const forces = rampForces(surface, critical + delta, 0);
      expect(forces.sliding).toBe(false);
      expect(forces.friction).toBeCloseTo(-forces.alongSlope, 14);
      expect(forces.acceleration).toBe(0);
    }
    for (const delta of [1e-6, 0.01, 0.4]) {
      const theta = critical + delta;
      const forces = rampForces(surface, theta, 0);
      expect(forces.sliding).toBe(true);
      expect(forces.acceleration).toBeCloseTo(G_EARTH * (Math.sin(theta) - 0.3 * Math.cos(theta)), 12);
      expect(forces.acceleration).toBeCloseTo(rampAcceleration(theta, 0.3), 12);
    }
  });

  it('reaches the bottom of a ramp of length L after √(2L/a)', () => {
    for (const degrees of [25, 35, 50]) {
      const theta = (degrees * Math.PI) / 180;
      const { contact, drive } = rampContact(surface, theta);
      const state = rest();
      let arrived = false;
      for (let i = 0; i < 100000 && !arrived; i++) arrived = stepContact(contact, state, drive, DT, 2).reachedLimit;
      expect(arrived).toBe(true);
      expect(state.x).toBe(2);
      const a = rampAcceleration(theta, 0.3);
      expect(Math.abs(state.t - Math.sqrt(4 / a))).toBeLessThan(1e-6);
      expect(Math.abs(state.t - timeFromRest(2, a))).toBeLessThan(1e-6);
      expect(state.v).toBeCloseTo(Math.sqrt(2 * a * 2), 9);
    }
  });

  it('critical angle and acceleration do not depend on the mass, though every force does', () => {
    const theta = 0.6;
    const light = rampForces({ ...surface, mass: 0.5 }, theta, 0);
    const heavy = rampForces({ ...surface, mass: 5 }, theta, 0);
    expect(heavy.acceleration).toBeCloseTo(light.acceleration, 12);
    expect(heavy.normal).toBeCloseTo(10 * light.normal, 12);
    expect(heavy.friction).toBeCloseTo(10 * light.friction, 12);
    for (const mass of [0.5, 5]) {
      expect(rampForces({ ...surface, mass }, criticalAngle(0.4) - 1e-6, 0).sliding).toBe(false);
      expect(rampForces({ ...surface, mass }, criticalAngle(0.4) + 1e-6, 0).sliding).toBe(true);
    }
  });

  it('gives the same net force in horizontal and vertical axes as along the slope', () => {
    for (const theta of [0.1, 0.5, 0.9]) {
      for (const v of [0, 1.2]) {
        const forces = rampForces(surface, theta, v);
        const { net, normal, weight } = forces.vectors;
        // Along the slope (downhill) and perpendicular to it.
        const along = net.x * Math.cos(theta) - net.y * Math.sin(theta);
        const across = net.x * Math.sin(theta) + net.y * Math.cos(theta);
        expect(along).toBeCloseTo(forces.net, 12);
        expect(across).toBeCloseTo(0, 12);
        expect(Math.hypot(net.x, net.y) / surface.mass).toBeCloseTo(Math.abs(forces.acceleration), 12);
        expect(Math.hypot(normal.x, normal.y)).toBeCloseTo(surface.mass * G_EARTH * Math.cos(theta), 12);
        expect(weight.y).toBeCloseTo(-surface.mass * G_EARTH, 12);
      }
    }
  });

  it('the normal force is mg cos θ, not mg', () => {
    expect(rampForces(surface, 0, 0).normal).toBeCloseTo(1.5 * G_EARTH, 12);
    expect(rampForces(surface, Math.PI / 3, 0).normal).toBeCloseTo(0.75 * G_EARTH, 12);
  });
});

describe('bodies joined by a string', () => {
  it('Atwood machine: acceleration and tension match the formulas', () => {
    for (const [m1, m2] of [[1.1, 1], [3, 1], [0.7, 2.4]]) {
      const solved = solveString(m1, m1 * G_EARTH, m2, -m2 * G_EARTH);
      const formula = atwood(m1, m2);
      expect(solved.acceleration).toBeCloseTo(formula.acceleration, 12);
      expect(solved.tension).toBeCloseTo(formula.tension, 12);
      expect(formula.acceleration).toBeCloseTo((G_EARTH * (m1 - m2)) / (m1 + m2), 14);
      // Each body obeys the second law on its own.
      expect(m1 * solved.acceleration).toBeCloseTo(m1 * G_EARTH - solved.tension, 12);
      expect(m2 * solved.acceleration).toBeCloseTo(solved.tension - m2 * G_EARTH, 12);
      // The tension lies strictly between the two weights.
      expect(solved.tension).toBeGreaterThan(Math.min(m1, m2) * G_EARTH);
      expect(solved.tension).toBeLessThan(Math.max(m1, m2) * G_EARTH);
    }
  });

  it('equal masses: no acceleration, and the tension equals both weights', () => {
    const solved = solveString(2, 2 * G_EARTH, 2, -2 * G_EARTH);
    expect(solved.acceleration).toBeCloseTo(0, 14);
    expect(solved.tension).toBeCloseTo(2 * G_EARTH, 12);
    expect(atwood(2, 2).tension).toBeCloseTo(2 * G_EARTH, 12);
  });

  it('a timed fall on the Atwood machine gives back g', () => {
    const { acceleration } = atwood(1.1, 1);
    const state = rest();
    let landed = false;
    for (let i = 0; i < 100000 && !landed; i++) landed = advanceUniform(state, acceleration, DT, 1);
    expect(landed).toBe(true);
    expect(Math.abs(state.t - timeFromRest(1, acceleration))).toBeLessThan(1e-9);
    expect(state.t).toBeGreaterThan(2);
    expect(gFromAtwood(1.1, 1, 1, state.t)).toBeCloseTo(G_EARTH, 8);
  });

  it('cart and hanging mass: the tension is less than the hanging weight', () => {
    for (const [cart, hanging] of [[1, 0.2], [0.5, 2], [3, 3]]) {
      const solved = solveString(hanging, hanging * G_EARTH, cart, 0);
      const formula = cartAndHangingMass(cart, hanging);
      expect(solved.acceleration).toBeCloseTo(formula.acceleration, 12);
      expect(solved.tension).toBeCloseTo(formula.tension, 12);
      expect(solved.tension).toBeLessThan(hanging * G_EARTH);
      expect(solved.tension).toBeCloseTo(cart * solved.acceleration, 12);
      expect(solved.acceleration).toBeLessThan(G_EARTH);
    }
  });
});

describe('the third law', () => {
  it('contact forces among three blocks give each its share, and reverse when pushed from the other end', () => {
    const masses = [1, 2, 3];
    const left = blocksInARow(masses, 12, 'left');
    expect(left.acceleration).toBeCloseTo(2, 14);
    expect(left.contacts).toEqual([10, 6]);
    left.net.forEach((net, i) => expect(net).toBeCloseTo(masses[i] * 2, 12));
    expect(left.net.reduce((s, f) => s + f, 0)).toBeCloseTo(12, 12);

    const right = blocksInARow(masses, 12, 'right');
    expect(right.acceleration).toBeCloseTo(-2, 14);
    expect(right.contacts).toEqual([2, 6]);
    right.net.forEach((net, i) => expect(net).toBeCloseTo(-masses[i] * 2, 12));
    expect(Math.abs(right.acceleration)).toBe(Math.abs(left.acceleration));

    // Reordering the blocks changes the contact forces but not the acceleration.
    const reordered = blocksInARow([3, 2, 1], 12, 'left');
    expect(reordered.acceleration).toBeCloseTo(2, 14);
    expect(reordered.contacts).toEqual([6, 2]);
  });

  it('skaters: equal and opposite momenta, speeds in inverse ratio of the masses', () => {
    const push = { peak: 200, duration: 0.6 };
    for (const [m1, m2] of [[40, 80], [60, 60], [95, 30]]) {
      const state: Skaters = { y: [-0.3, 0.3, 0, 0], t: 0 };
      let maxImbalance = 0;
      for (let i = 0; i < 480; i++) {
        stepSkaters(m1, m2, push, state, DT);
        maxImbalance = Math.max(maxImbalance, Math.abs(m1 * state.y[2] + m2 * state.y[3]));
      }
      const [, , v1, v2] = state.y;
      expect(maxImbalance).toBeLessThan(1e-11);
      expect(v1).toBeLessThan(0);
      expect(v2).toBeGreaterThan(0);
      expect(-v1 / v2).toBeCloseTo(m2 / m1, 10);
      expect(m2 * v2).toBeCloseTo(pushImpulse(push), 6);
    }
    expect(pushForce(push, 0.3)).toBeCloseTo(200, 12);
    expect(pushForce(push, 0.7)).toBe(0);
    expect(pushImpulse(push)).toBeCloseTo(240 / Math.PI, 12);
  });

  it('horse and cart: the pair between them is always equal and opposite, moving or not', () => {
    const base = { horseMass: 500, cartMass: 300, rolling: 0.1 };
    const resistance = 0.1 * 300 * G_EARTH;
    for (const drive of [0, 100, resistance - 1, resistance + 1, 900]) {
      for (const v of [0, 2]) {
        const f = horseAndCart({ ...base, drive }, v);
        expect(f.horseOnCart + f.cartOnHorse).toBe(0);
        // Each body's own free-body diagram gives the same acceleration.
        expect(f.groundOnHorse + f.cartOnHorse).toBeCloseTo(500 * f.acceleration, 9);
        expect(f.horseOnCart + f.groundOnCart).toBeCloseTo(300 * f.acceleration, 9);
      }
    }
    const stuck = horseAndCart({ ...base, drive: 100 }, 0);
    expect(stuck.moving).toBe(false);
    expect(stuck.acceleration).toBe(0);
    expect(stuck.horseOnCart).toBeCloseTo(100, 12);
    const going = horseAndCart({ ...base, drive: 900 }, 0);
    expect(going.acceleration).toBeCloseTo((900 - resistance) / 800, 12);
    expect(going.horseOnCart).toBeGreaterThan(resistance);
    expect(going.horseOnCart).toBeLessThan(900);

    const state = rest();
    for (let i = 0; i < 480; i++) stepHorseAndCart({ ...base, drive: 900 }, state, DT);
    expect(state.v).toBeCloseTo((2 * (900 - resistance)) / 800, 9);
    // With the drive removed the cart's resistance brings both to rest, and they stay there.
    for (let i = 0; i < 2400; i++) stepHorseAndCart({ ...base, drive: 0 }, state, DT);
    expect(state.v).toBe(0);
  });
});

describe('weight and weightlessness', () => {
  it('scales read m(g + a), and zero in free fall', () => {
    expect(scaleReading(70, 0)).toBeCloseTo(70 * G_EARTH, 12);
    expect(scaleReading(70, 2)).toBeCloseTo(70 * (G_EARTH + 2), 12);
    expect(scaleReading(70, -3)).toBeCloseTo(70 * (G_EARTH - 3), 12);
    expect(scaleReading(70, -G_EARTH)).toBe(0);
    expect(scaleReading(70, -G_EARTH - 2)).toBe(0);
    expect(scaleReading(140, 1.5)).toBeCloseTo(2 * scaleReading(70, 1.5), 12);
  });

  it('gravity at 400 km is between 88% and 90% of its surface value', () => {
    const ratio = gravityAtAltitude(400e3) / G_EARTH;
    expect(ratio).toBeGreaterThan(0.88);
    expect(ratio).toBeLessThan(0.9);
    expect(gravityAtAltitude(0)).toBe(G_EARTH);
    // Inverse square: one Earth radius up, a quarter.
    expect(gravityAtAltitude(6.371e6)).toBeCloseTo(G_EARTH / 4, 12);
  });
});
