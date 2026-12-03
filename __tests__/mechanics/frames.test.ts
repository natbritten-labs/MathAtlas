import { describe, expect, it, vi } from 'vitest';
import { collide1D } from '@/lib/mechanics/collisions';
import { G_EARTH, rk4 } from '@/lib/mechanics/integrators';
import {
  type PlaneState,
  type TrainSetup,
  OMEGA_EARTH,
  R_EQUATOR,
  SIDEREAL_DAY,
  aimShell,
  balancedWind,
  centrifugal,
  collisionSeenFrom,
  coriolis,
  coriolisParameter,
  eastwardDrop,
  fictitiousForce,
  fly,
  foucaultRate,
  fromRotating,
  inertialPeriod,
  inertialRadius,
  localOmega,
  measuredPlaneRate,
  newPlaneMeter,
  pathAcceleration,
  pressurePull,
  seenFrom,
  shellDrift,
  sidewaysPush,
  spinForGravity,
  startTrain,
  stationDropOffset,
  steadyFrame,
  stepAir,
  stepBuoy,
  stepFoucault,
  stepRotating,
  stepTrain,
  straightLine,
  strapAngle,
  swirlAndInflow,
  throwAcross,
  toRotating,
  watchPlane,
} from '@/lib/mechanics/frames';
import { add2, dot2, length2, scale2, sub2, vec2, vec3 } from '@/lib/mechanics/vec';

vi.setConfig({ testTimeout: 30_000 });

const DEG = Math.PI / 180;
const PARIS = 48.85 * DEG;
const perHour = (rate: number) => (rate * 3600) / DEG;

const SETUP: TrainSetup = { speed: 8, brake: 0, back: -3, front: 4, hand: 1.2, strapLength: 0.6, strapDamping: 5 };

describe('steadily moving frames', () => {
  it('subtracts the frame velocity and leaves the acceleration alone', () => {
    const ball = { p: vec2(3, 2), v: vec2(8, 4.5), a: vec2(0, -G_EARTH) };
    for (const u of [-6, 0, 8, 18]) {
      const seen = seenFrom(ball, steadyFrame(vec2(u, 0), 0.7));
      expect(ball.v.x - seen.v.x).toBe(u);
      expect(seen.v.y).toBe(ball.v.y);
      expect(seen.a).toEqual(ball.a);
      expect(seen.p.x).toBeCloseTo(3 - 0.7 * u, 12);
    }
  });

  it('a ball thrown straight up in the carriage is a parabola on the platform, and comes back to the hand', () => {
    const w = startTrain(SETUP, vec2(0, 1.2), vec2(0, 4.5), 1);
    const h = 1 / 480;
    let top = 0;
    while (w.ball.state === 'air' && w.t < 3) {
      stepTrain(SETUP, w, h);
      const inside = seenFrom({ p: w.ball.p, v: w.ball.v, a: vec2() }, steadyFrame(vec2(8, 0), w.t));
      expect(Math.abs(inside.p.x)).toBeLessThan(1e-9);
      if (w.ball.state === 'air') {
        expect(w.ball.p.y).toBeCloseTo(1.2 + 4.5 * w.t - 0.5 * G_EARTH * w.t ** 2, 9);
        expect(w.ball.p.x).toBeCloseTo(8 * w.t, 9);
      }
      top = Math.max(top, w.ball.p.y);
    }
    expect(w.ball.state).toBe('held');
    expect(w.t).toBeCloseTo((2 * 4.5) / G_EARTH, 2);
    expect(top).toBeCloseTo(1.2 + 4.5 ** 2 / (2 * G_EARTH), 4);
    // Nothing in the carriage shows that it is moving.
    expect(w.strap.angle).toBe(0);
    expect(w.puck.x - w.train.x).toBeCloseTo(1, 9);
  });

  it('a collision conserves momentum in every frame; the energy lost is the same in all of them', () => {
    const [m1, u1, m2, u2, e] = [2, 9.5, 1, 7, 0.4];
    const base = collisionSeenFrom(m1, u1, m2, u2, e, 0);
    for (const frame of [-4, 0, 8, (m1 * u1 + m2 * u2) / (m1 + m2), 15]) {
      const book = collisionSeenFrom(m1, u1, m2, u2, e, frame);
      expect(book.momentumAfter).toBeCloseTo(book.momentumBefore, 10);
      expect(book.momentumBefore).toBeCloseTo(base.momentumBefore - (m1 + m2) * frame, 10);
      const expected = base.kineticBefore - frame * base.momentumBefore + 0.5 * (m1 + m2) * frame * frame;
      expect(book.kineticBefore).toBeCloseTo(expected, 9);
      expect(book.kineticBefore - book.kineticAfter).toBeCloseTo(base.kineticBefore - base.kineticAfter, 9);
      // The same rule of impact, used in the other frame, gives the same answer.
      const there = collide1D(m1, u1 - frame, m2, u2 - frame, e);
      expect(there.v1 * m1 + there.v2 * m2).toBeCloseTo(book.momentumAfter, 9);
    }
    expect(collisionSeenFrom(m1, u1, m2, u2, e, (m1 * u1 + m2 * u2) / (m1 + m2)).momentumBefore).toBeCloseTo(0, 10);
  });
});

describe('a braking train', () => {
  it('hangs the strap at arctan(a/g)', () => {
    for (const brake of [1.5, 2.5, 5]) {
      const setup = { ...SETUP, speed: 40, brake };
      const w = startTrain(setup, vec2(0, 1.2), vec2(), 0);
      for (let i = 0; i < 5 * 480; i++) stepTrain(setup, w, 1 / 480);
      expect(w.train.v).toBeGreaterThan(0);
      expect(w.strap.angle).toBeCloseTo(strapAngle(brake), 4);
    }
    expect(strapAngle(2.5) / DEG).toBeCloseTo(14.3, 1);
  });

  it('leaves free bodies alone in the platform frame; in the carriage they accelerate at −a', () => {
    const setup = { ...SETUP, brake: 2.5 };
    const w = startTrain(setup, vec2(0, 1.2), vec2(0, 4.5), 0);
    for (let i = 0; i < 480; i++) stepTrain(setup, w, 1 / 480);
    expect(w.puck.v).toBe(8);
    expect(w.ball.v.x).toBe(8);
    expect(w.puck.x - w.train.x).toBeCloseTo(0.5 * 2.5, 9);
    expect(fictitiousForce(2, vec2(-2.5, 0)).x).toBe(5);
    // The ball misses the hand and lands ahead of it.
    expect(w.ball.state).not.toBe('held');
  });

  it('stops where v²/2a says, and stays stopped; the front wall collects the puck', () => {
    const setup = { ...SETUP, brake: 2.5 };
    const w = startTrain(setup, vec2(0, 1.2), vec2(), 0);
    for (let i = 0; i < 6 * 480; i++) stepTrain(setup, w, 1 / 480);
    expect(w.train.v).toBe(0);
    expect(w.train.x).toBeCloseTo(64 / 5, 6);
    expect(w.puck.x - w.train.x).toBeCloseTo(setup.front, 9);
    expect(Math.abs(w.strap.angle)).toBeLessThan(0.01);
  });
});

describe('a rotating frame', () => {
  const launches: PlaneState[] = [
    { p: vec2(-2.7, 0), v: vec2(5, 0.8) },
    { p: vec2(0, 0), v: vec2(0, 2) },
    { p: vec2(2.2, 0.4), v: vec2(0, 0) },
    { p: vec2(1, -1.5), v: vec2(-1, 3) },
  ];

  it('shows a straight line as the path given by centrifugal and Coriolis forces alone, to 1e-8', () => {
    for (const omega of [-1.5, -0.6, 0.4, 1, 2]) {
      for (const start of launches) {
        let s = toRotating(start, omega, 0);
        const h = 1 / 960;
        for (let i = 1; i <= 4 * 960; i++) {
          s = stepRotating(s, omega, h);
          if (i % 240) continue;
          const t = i * h;
          const exact = toRotating(straightLine(start, t), omega, omega * t);
          expect(length2(sub2(s.p, exact.p))).toBeLessThan(1e-8);
          expect(length2(sub2(s.v, exact.v))).toBeLessThan(1e-8);
        }
      }
    }
  });

  it('converts there and back', () => {
    for (const s of launches) {
      const back = fromRotating(toRotating(s, 0.7, 2.1), 0.7, 2.1);
      expect(length2(sub2(back.p, s.p))).toBeLessThan(1e-12);
      expect(length2(sub2(back.v, s.v))).toBeLessThan(1e-12);
    }
  });

  it('mirrors the path when the rotation is reversed', () => {
    const start = { p: vec2(-2.7, 0), v: vec2(4, 0) };
    let a: PlaneState = start;
    let b: PlaneState = start;
    for (let i = 0; i < 960; i++) {
      a = stepRotating(a, 0.8, 1 / 960);
      b = stepRotating(b, -0.8, 1 / 960);
    }
    expect(a.p.x).toBeCloseTo(b.p.x, 10);
    expect(a.p.y).toBeCloseTo(-b.p.y, 10);
    expect(a.p.y).toBeLessThan(0); // anticlockwise platform: to the right
  });

  it('always misses the friend on the same side', () => {
    for (const omega of [0.1, 0.4, 0.8, 1.5]) {
      for (const speed of [2, 4, 8]) {
        expect(throwAcross(2.7, omega, speed).angle).toBeLessThan(0);
        expect(throwAcross(2.7, -omega, speed).angle).toBeCloseTo(-throwAcross(2.7, omega, speed).angle, 10);
      }
    }
    expect(throwAcross(2.7, 0, 5).angle).toBeCloseTo(0, 12);
    expect(throwAcross(2.7, 0, 5).time).toBeCloseTo(5.4 / 5, 12);
    // A fast throw: the miss is about half of (2ωv)t² sideways.
    const fast = throwAcross(2.7, 0.01, 50);
    expect(-2.7 * fast.angle).toBeCloseTo(0.01 * 50 * fast.time ** 2, 5);
  });

  it('a point fixed on the ground circles, with Coriolis 2ω²r inward and centrifugal ω²r outward', () => {
    const omega = 1.3;
    const start = { p: vec2(2.2, 0), v: vec2() };
    for (const t of [0, 0.5, 1.7]) {
      const s = toRotating(start, omega, omega * t);
      expect(length2(s.p)).toBeCloseTo(2.2, 12);
      const inward = scale2(s.p, -1 / 2.2);
      expect(dot2(coriolis(omega, s.v), inward)).toBeCloseTo(2 * omega ** 2 * 2.2, 10);
      expect(dot2(centrifugal(omega, s.p), inward)).toBeCloseTo(-(omega ** 2) * 2.2, 10);
      expect(length2(s.v) ** 2 / 2.2).toBeCloseTo(omega ** 2 * 2.2, 10);
    }
  });

  it('Coriolis vanishes at rest, is at right angles to the velocity, and reverses with ω', () => {
    expect(length2(coriolis(2, vec2()))).toBe(0);
    const v = vec2(1.3, -2.2);
    expect(dot2(coriolis(0.7, v), v)).toBeCloseTo(0, 12);
    expect(length2(coriolis(0.7, v))).toBeCloseTo(2 * 0.7 * length2(v), 12);
    expect(add2(coriolis(0.7, v), coriolis(-0.7, v))).toEqual(vec2(0, 0));
  });

  it('the acceleration measured from the drawn path is the sum of the two', () => {
    for (const s of launches) {
      const seen = toRotating(s, 0.9, 0);
      const sum = add2(coriolis(0.9, seen.v), centrifugal(0.9, seen.p));
      expect(length2(sub2(pathAcceleration(s, 0.9), sum))).toBeLessThan(1e-5);
    }
  });

  it('space stations: 1 g at 100 m needs about 3 turns a minute, and dropped things fall behind', () => {
    const omega = spinForGravity(100);
    expect(omega ** 2 * 100).toBeCloseTo(G_EARTH, 12);
    expect((omega * 60) / (2 * Math.PI)).toBeCloseTo(2.99, 2);
    expect(stationDropOffset(100, 1.5)).toBeCloseTo(0.176, 2);
    // Against the rotating-frame simulation: released at rest relative to the station.
    let s: PlaneState = { p: vec2(98.5, 0), v: vec2() };
    const h = 1 / 2000;
    while (length2(s.p) < 100) s = stepRotating(s, omega, h);
    expect(-100 * Math.atan2(s.p.y, s.p.x)).toBeCloseTo(stationDropOffset(100, 1.5), 2);
    expect(stationDropOffset(10, 1.5)).toBeGreaterThan(3 * stationDropOffset(100, 1.5));
  });
});

describe('the Foucault pendulum', () => {
  const measure = (latitude: number, seconds: number, omega = OMEGA_EARTH) => {
    let y = [3, 0, 0, 0];
    const meter = newPlaneMeter();
    const h = 0.1;
    for (let t = 0; t < seconds; t += h) {
      const next = stepFoucault(y, 67, latitude, omega, h);
      watchPlane(meter, t, y, next, h);
      y = next;
    }
    return measuredPlaneRate(meter);
  };

  it('turns at Ω sin(latitude), clockwise in the north and anticlockwise in the south', () => {
    for (const latitude of [90, 48.85, 10, -33.87, -90]) {
      const rate = measure(latitude * DEG, 2 * 3600);
      const predicted = foucaultRate(latitude * DEG);
      expect(Math.abs(rate / predicted - 1)).toBeLessThan(0.01);
      expect(Math.sign(rate)).toBe(-Math.sign(latitude));
    }
    expect(Math.abs(measure(0, 3600))).toBeLessThan(1e-12);
  });

  it('once per sidereal day at the pole; about 11.3° an hour and 31.8 hours in Paris', () => {
    expect(SIDEREAL_DAY / 3600).toBeCloseTo(23.934, 3);
    expect(-foucaultRate(Math.PI / 2) * SIDEREAL_DAY).toBeCloseTo(2 * Math.PI, 12);
    expect(perHour(-foucaultRate(Math.PI / 2))).toBeCloseTo(15.04, 2);
    expect(perHour(-foucaultRate(PARIS))).toBeCloseTo(11.33, 2);
    expect(360 / perHour(-foucaultRate(PARIS))).toBeCloseTo(31.8, 1);
  });

  it('keeps to the prediction when the Earth is sped up 120 times, as the demo does', () => {
    const omega = 120 * OMEGA_EARTH;
    expect(Math.abs(measure(PARIS, 3600, omega) / foucaultRate(PARIS, omega) - 1)).toBeLessThan(0.01);
  });
});

describe('falling and firing', () => {
  it('drops land to the east: 2.2 cm from 100 m at the equator', () => {
    const landing = fly(vec3(0, 0, 100), vec3(), 0).landing;
    expect(eastwardDrop(100, 0)).toBeCloseTo(0.022, 3);
    expect(Math.abs(landing.x / eastwardDrop(100, 0) - 1)).toBeLessThan(0.001);
    expect(Math.abs(landing.z)).toBeLessThan(1e-6);
    for (const latitude of [-50, 30, 60]) {
      const east = fly(vec3(0, 0, 250), vec3(), latitude * DEG).landing.x;
      expect(Math.abs(east / eastwardDrop(250, latitude * DEG) - 1)).toBeLessThan(0.001);
    }
    expect(Math.abs(fly(vec3(0, 0, 100), vec3(), Math.PI / 2).landing.x)).toBeLessThan(1e-12);
  });

  it('agrees with a drop worked out in the frame of the stars, with no Coriolis force at all', () => {
    // At the equator: an orbit under inverse-square gravity, starting with the speed of the tower's top.
    const height = 100;
    const mu = (G_EARTH + OMEGA_EARTH ** 2 * R_EQUATOR) * R_EQUATOR ** 2;
    const y0 = [R_EQUATOR + height, 0, 0, OMEGA_EARTH * (R_EQUATOR + height)];
    const t = Math.sqrt((2 * height) / G_EARTH);
    const y = rk4(
      (_, s, out) => {
        const r3 = Math.hypot(s[0], s[1]) ** 3;
        out[0] = s[2];
        out[1] = s[3];
        out[2] = (-mu * s[0]) / r3;
        out[3] = (-mu * s[1]) / r3;
      },
      0,
      y0,
      t,
      400,
    );
    const east = R_EQUATOR * (Math.atan2(y[1], y[0]) - OMEGA_EARTH * t);
    expect(Math.abs(east / eastwardDrop(height, 0) - 1)).toBeLessThan(0.01);
  });

  it('a shell fired north drifts east in mid-northern latitudes, west in the south, as the formula says', () => {
    for (const [latitude, bearing] of [[48.85, 0], [48.85, 90], [-33.87, 0], [60, 200]]) {
      const shot = aimShell(500, 45 * DEG, bearing * DEG);
      const landing = fly(vec3(), shot.velocity, latitude * DEG).landing;
      const drift = dot2(vec2(landing.x, landing.y), shot.right);
      expect(Math.abs(drift / shellDrift(shot, latitude * DEG) - 1)).toBeLessThan(0.02);
    }
    expect(shellDrift(aimShell(500, 45 * DEG, 0), PARIS)).toBeGreaterThan(50);
    expect(shellDrift(aimShell(500, 45 * DEG, 0), -33.87 * DEG)).toBeLessThan(0);
    // Straight north from the equator a high shell drifts a little west: it rises away from the axis.
    expect(shellDrift(aimShell(500, 45 * DEG, 0), 0)).toBeLessThan(0);
    const still = fly(vec3(), aimShell(500, 45 * DEG, 0).velocity, PARIS, 0);
    expect(still.landing.x).toBe(0);
    expect(still.landing.y).toBeCloseTo(500 ** 2 / G_EARTH, 5);
  });
});

describe('drifting on the turning Earth', () => {
  it('a free puck goes round a circle of radius v/(2Ω sin φ), clockwise in the north', () => {
    for (const latitude of [45, -30, 80]) {
      const f = coriolisParameter(latitude * DEG);
      const period = inertialPeriod(latitude * DEG);
      let y = [0, 0, 0.3, 0];
      const n = 2000;
      let reach = 0;
      for (let i = 0; i < n; i++) {
        y = stepBuoy(y, f, vec2(), period / n);
        reach = Math.max(reach, Math.hypot(y[0], y[1]));
      }
      expect(reach / 2 / inertialRadius(0.3, latitude * DEG)).toBeCloseTo(1, 4);
      expect(Math.hypot(y[0], y[1])).toBeLessThan(1);
      expect(Math.hypot(y[2], y[3])).toBeCloseTo(0.3, 10);
    }
    expect(inertialRadius(0.3, 45 * DEG)).toBeCloseTo(2909, 0);
    expect(inertialPeriod(45 * DEG) / 3600).toBeCloseTo(16.92, 2);
  });

  it('a steady current carries the circle along without changing it', () => {
    const f = coriolisParameter(45 * DEG);
    const period = inertialPeriod(45 * DEG);
    let y = [0, 0, 0.4, 0];
    for (let i = 0; i < 2000; i++) y = stepBuoy(y, f, vec2(0.1, 0.05), period / 2000);
    expect(y[0]).toBeCloseTo(0.1 * period, 1);
    expect(y[1]).toBeCloseTo(0.05 * period, 1);
  });

  it('air drawn to low pressure circles anticlockwise in the north, clockwise in the south, straight in without rotation', () => {
    const low = { depth: 1500, size: 3e5 };
    const swirlAfter = (f: number, drag = 3e-5) => {
      let y = [6e5, 0, 0, 0];
      for (let i = 0; i < 180; i++) y = stepAir(y, low, f, drag, 240);
      return swirlAndInflow(y).swirl;
    };
    const f = coriolisParameter(45 * DEG);
    expect(swirlAfter(f)).toBeGreaterThan(2);
    expect(swirlAfter(-f)).toBeCloseTo(-swirlAfter(f), 8);
    expect(Math.abs(swirlAfter(0))).toBe(0);
  });

  it('balanced wind circles for ever without drag', () => {
    const low = { depth: 1500, size: 3e5 };
    const f = coriolisParameter(45 * DEG);
    const v = balancedWind(low, 3e5, f);
    expect((v * v) / 3e5 + f * v).toBeCloseTo(pressurePull(low, 3e5), 12);
    let y = [3e5, 0, 0, v];
    for (let i = 0; i < 2000; i++) y = stepAir(y, low, f, 0, 120);
    expect(Math.hypot(y[0], y[1]) / 3e5).toBeCloseTo(1, 4);
    expect(swirlAndInflow(y).swirl).toBeCloseTo(v, 2);
    // Far from a storm of this depth but slow, it tends to the geostrophic speed G/f.
    const weak = { depth: 1, size: 3e5 };
    expect((balancedWind(weak, 3e5, f) * f) / pressurePull(weak, 3e5)).toBeCloseTo(1, 2);
  });

  it('sizes: 10 m/s at 45° gives about 10⁻³ m/s²; a sink is pushed by less than a tenth of a millimetre', () => {
    expect(coriolisParameter(45 * DEG) * 10).toBeCloseTo(1.03e-3, 5);
    const sink = sidewaysPush(0.1, 3, 45 * DEG);
    expect(sink).toBeGreaterThan(1e-5);
    expect(sink).toBeLessThan(1e-4);
    expect(OMEGA_EARTH ** 2 * R_EQUATOR).toBeCloseTo(0.0339, 4);
    const w = localOmega(30 * DEG);
    expect(Math.hypot(w.y, w.z)).toBeCloseTo(OMEGA_EARTH, 12);
    expect(w.z).toBeCloseTo(OMEGA_EARTH / 2, 12);
  });
});
