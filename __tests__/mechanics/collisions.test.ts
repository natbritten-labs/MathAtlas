import { describe, expect, it } from 'vitest';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';
import { dot2, length2 } from '@/lib/mechanics/vec';
import {
  type CartParams,
  type Disc,
  type ThrowCart,
  advanceDiscs,
  angleBetween,
  burnTime,
  centreOfMass,
  centreOfMassVelocity,
  collide1D,
  contactTime,
  cradleEnergy,
  energyLost,
  fireworkAt,
  kineticEnergy,
  makeCradle,
  makeFirework,
  makeWrench,
  massRatioFor,
  peakContactForce,
  planDeltaV,
  planMass,
  planRocket,
  projectile,
  reducedMass,
  rocketDeltaV,
  runCarts,
  startCarts,
  startRocket,
  stepCarts,
  stepCradle,
  stepRocket,
  stepWrench,
  storedEnergy,
  throwBall,
  totalMomentum,
  wrenchBodies,
  wrenchPoint,
} from '@/lib/mechanics/collisions';

describe('one-dimensional collisions', () => {
  it('conserve total momentum for random masses, velocities and restitution', () => {
    const rng = makeRng(7);
    for (let i = 0; i < 500; i++) {
      const m1 = 0.5 + 4.5 * rng.uniform();
      const m2 = 0.5 + 4.5 * rng.uniform();
      const v1 = 8 * rng.uniform() - 4;
      const v2 = 8 * rng.uniform() - 4;
      const out = collide1D(m1, v1, m2, v2, rng.uniform());
      expect(Math.abs(m1 * out.v1 + m2 * out.v2 - (m1 * v1 + m2 * v2))).toBeLessThan(1e-12);
    }
  });

  it('conserve kinetic energy only when e = 1, and otherwise lose ½μ(1 − e²)v_rel²', () => {
    const rng = makeRng(11);
    for (let i = 0; i < 200; i++) {
      const m1 = 0.5 + 4.5 * rng.uniform();
      const m2 = 0.5 + 4.5 * rng.uniform();
      const v1 = 1 + 3 * rng.uniform();
      const v2 = -3 * rng.uniform();
      const e = i % 4 === 0 ? 1 : 0.95 * rng.uniform();
      const out = collide1D(m1, v1, m2, v2, e);
      const before = kineticEnergy(m1, v1) + kineticEnergy(m2, v2);
      const after = kineticEnergy(m1, out.v1) + kineticEnergy(m2, out.v2);
      expect(before - after).toBeCloseTo(energyLost(m1, v1, m2, v2, e), 11);
      expect(energyLost(m1, v1, m2, v2, e)).toBeCloseTo(0.5 * reducedMass(m1, m2) * (1 - e * e) * (v1 - v2) ** 2, 12);
      if (e === 1) expect(Math.abs(before - after)).toBeLessThan(1e-12);
      else expect(before - after).toBeGreaterThan(1e-4);
    }
  });

  it('swap the velocities of equal masses in an elastic collision', () => {
    const out = collide1D(1.7, 2.5, 1.7, -0.4, 1);
    expect(out.v1).toBeCloseTo(-0.4, 12);
    expect(out.v2).toBeCloseTo(2.5, 12);
  });

  it('send a light cart off at nearly 2v when a heavy one hits it, and bounce a light one back at nearly −v', () => {
    const heavy = collide1D(1e6, 3, 1, 0, 1);
    expect(heavy.v2).toBeCloseTo(6, 4);
    expect(heavy.v1).toBeCloseTo(3, 4);
    const light = collide1D(1, 3, 1e6, 0, 1);
    expect(light.v1).toBeCloseTo(-3, 4);
    // The demo's preset, 5 kg on 0.5 kg: 2·5/5.5 of the incoming speed.
    expect(collide1D(5, 1.5, 0.5, 0, 1).v2).toBeCloseTo((1.5 * 10) / 5.5, 12);
  });

  it('lose all the kinetic energy and keep zero momentum in a sticky head-on collision of equal and opposite momenta', () => {
    const out = collide1D(2, 2, 4, -1, 0);
    expect(out.v1).toBe(0);
    expect(out.v2).toBe(0);
    expect(energyLost(2, 2, 4, -1, 0)).toBeCloseTo(kineticEnergy(2, 2) + kineticEnergy(4, -1), 12);
  });

  it('multiply each velocity by −e in the centre-of-mass frame', () => {
    const rng = makeRng(3);
    for (let i = 0; i < 100; i++) {
      const m1 = 0.5 + 4.5 * rng.uniform();
      const m2 = 0.5 + 4.5 * rng.uniform();
      const v1 = 4 * rng.uniform();
      const v2 = -4 * rng.uniform();
      const e = rng.uniform();
      const V = centreOfMassVelocity(m1, v1, m2, v2);
      const out = collide1D(m1, v1, m2, v2, e);
      expect(out.v1 - V).toBeCloseTo(-e * (v1 - V), 12);
      expect(out.v2 - V).toBeCloseTo(-e * (v2 - V), 12);
      // And the frame itself is untouched.
      expect(centreOfMassVelocity(m1, out.v1, m2, out.v2)).toBeCloseTo(V, 12);
    }
  });
});

describe('a collision resolved in time through a stiff contact', () => {
  const touch = (v1: number, v2: number) => startCarts(0, v1, 0, v2);

  it('reproduces the instantaneous elastic result', () => {
    for (const [m1, m2, v1, v2] of [
      [1, 1, 2, 0],
      [5, 0.5, 1.5, 0],
      [0.5, 5, 3, 0],
      [2, 1, 2, -0.5],
    ]) {
      const p: CartParams = { m1, m2, e: 1, k: 3e4 };
      const s = touch(v1, v2);
      runCarts(p, s, 1);
      const exact = collide1D(m1, v1, m2, v2, 1);
      expect(s.phase).toBe('after');
      expect(Math.abs(s.v1 - exact.v1)).toBeLessThan(1e-3);
      expect(Math.abs(s.v2 - exact.v2)).toBeLessThan(1e-3);
    }
  });

  it('reproduces the result for partly bouncy and for sticky contacts', () => {
    for (const e of [0, 0.3, 0.6, 0.9]) {
      const p: CartParams = { m1: 2, m2: 1, e, k: 1e4 };
      const s = touch(2, -0.5);
      runCarts(p, s, 1);
      const exact = collide1D(2, 2, 1, -0.5, e);
      expect(Math.abs(s.v1 - exact.v1)).toBeLessThan(5e-3);
      expect(Math.abs(s.v2 - exact.v2)).toBeLessThan(5e-3);
    }
  });

  it('pushes the two carts with equal and opposite forces at every step', () => {
    const p: CartParams = { m1: 2, m2: 0.7, e: 0.6, k: 2e4 };
    const s = touch(3, -1);
    let steps = 0;
    while (s.phase !== 'after' && steps < 100000) {
      const before = { v1: s.v1, v2: s.v2 };
      stepCarts(p, s, 1e-6);
      // Change in momentum of cart 1 is minus that of cart 2: the forces were mirror images.
      expect(Math.abs(p.m1 * (s.v1 - before.v1) + p.m2 * (s.v2 - before.v2))).toBeLessThan(1e-13);
      steps++;
    }
    expect(s.phase).toBe('after');
    expect(Math.abs(p.m1 * s.v1 + p.m2 * s.v2 - (2 * 3 - 0.7))).toBeLessThan(1e-12);
  });

  it('delivers an impulse, the area under force–time, equal to each cart’s change in momentum', () => {
    for (const e of [0, 0.5, 1]) {
      const p: CartParams = { m1: 2, m2: 1, e, k: 1e4 };
      const s = touch(2, -0.5);
      runCarts(p, s, 1);
      expect(Math.abs(s.impulse - p.m2 * (s.v2 + 0.5))).toBeLessThan(1e-6);
      expect(Math.abs(-s.impulse - p.m1 * (s.v1 - 2))).toBeLessThan(1e-6);
      // The trace the chart draws encloses the same area.
      let area = 0;
      for (let i = 1; i < s.trace.length; i++) {
        area += 0.5 * (s.trace[i][1] + s.trace[i - 1][1]) * (s.trace[i][0] - s.trace[i - 1][0]);
      }
      expect(Math.abs(area - s.impulse)).toBeLessThan(1e-9);
      expect(s.impulse).toBeCloseTo((1 + e) * reducedMass(2, 1) * 2.5, 2);
    }
  });

  it('gives a lower peak force over a longer time, with the same impulse, when the contact is softer', () => {
    const run = (k: number) => {
      const p: CartParams = { m1: 2, m2: 1, e: 0.5, k };
      const s = touch(2, -0.5);
      runCarts(p, s, 2);
      return { s, p };
    };
    const stiff = run(1e6);
    const soft = run(1e3);
    expect(soft.s.peakForce).toBeLessThan(stiff.s.peakForce / 30);
    expect(soft.s.contactEnd - soft.s.contactStart).toBeGreaterThan(30 * (stiff.s.contactEnd - stiff.s.contactStart));
    expect(Math.abs(soft.s.impulse - stiff.s.impulse)).toBeLessThan(2e-3);
    for (const { s, p } of [stiff, soft]) {
      expect(s.peakForce / peakContactForce(p, 2.5)).toBeCloseTo(1, 3);
      expect((s.contactEnd - s.contactStart) / contactTime(p)).toBeCloseTo(1, 2);
    }
  });

  it('accounts for the energy: kinetic plus stored equals the total while squeezing, and the loss matches the formula', () => {
    const p: CartParams = { m1: 2, m2: 1, e: 0.5, k: 1e4 };
    const s = touch(2, -0.5);
    const total = kineticEnergy(2, 2) + kineticEnergy(1, -0.5);
    let checked = 0;
    while (s.phase !== 'after') {
      stepCarts(p, s, 2e-5);
      if (s.phase === 'contact' && s.x1 - s.x2 >= s.deltaMax) {
        const now = kineticEnergy(2, s.v1) + kineticEnergy(1, s.v2) + storedEnergy(p, s);
        expect(Math.abs(now - total)).toBeLessThan(1e-4);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20);
    const lost = total - kineticEnergy(2, s.v1) - kineticEnergy(1, s.v2);
    expect(lost).toBeCloseTo(energyLost(2, 2, 1, -0.5, 0.5), 2);
    expect(storedEnergy(p, s)).toBe(0);
  });

  it('flies freely at constant velocity before touching, and meets at the predicted time', () => {
    const p: CartParams = { m1: 1, m2: 1, e: 1, k: 1e5 };
    const s = startCarts(-1.5, 2, 1.5, -1);
    const left = stepCarts(p, s, 5);
    expect(s.phase).toBe('contact');
    expect(s.t).toBeCloseTo(1, 12);
    expect(left).toBeCloseTo(4, 12);
    expect(s.x1).toBeCloseTo(0.5, 12);
    // Carts that are not closing never collide.
    const apart = startCarts(-1, -1, 1, 1);
    runCarts(p, apart, 3);
    expect(apart.phase).toBe('before');
    expect(apart.x2 - apart.x1).toBeCloseTo(8, 12);
  });
});

describe('Newton’s cradle', () => {
  const swing = (pulled: number) => {
    const c = makeCradle(5, pulled, 0.4, 0.25);
    const e0 = cradleEnergy(c);
    // Run until the outgoing balls are near the top of their swing: about half a period.
    const half = Math.PI * Math.sqrt(0.25 / G_EARTH) * 1.01;
    const steps = Math.round(half / (1 / 960));
    for (let i = 0; i < steps; i++) stepCradle(c, 1 / 960);
    return { c, e0 };
  };

  it('sends out as many balls as were let go, to the same height', () => {
    for (const pulled of [1, 2, 3]) {
      const { c, e0 } = swing(pulled);
      const out = c.theta.filter((a) => a > 0.3).length;
      const still = c.theta.filter((a, i) => Math.abs(a) < 1e-12 && Math.abs(c.omega[i]) < 1e-12).length;
      expect(out).toBe(pulled);
      expect(still).toBe(5 - pulled);
      for (let i = 5 - pulled; i < 5; i++) expect(c.theta[i]).toBeCloseTo(0.4, 2);
      const e1 = cradleEnergy(c);
      expect((e1.kinetic + e1.potential) / (e0.kinetic + e0.potential)).toBeCloseTo(1, 5);
    }
  });

  it('keeps the balls in order from left to right', () => {
    const c = makeCradle(5, 2, 0.5, 0.25);
    for (let i = 0; i < 5000; i++) {
      stepCradle(c, 1 / 960);
      for (let j = 1; j < 5; j++) expect(c.theta[j]).toBeGreaterThanOrEqual(c.theta[j - 1]);
    }
  });
});

describe('smooth discs in two dimensions', () => {
  const puck = (x: number, y: number, vx: number, vy: number, m = 0.3, r = 0.05): Disc => ({ m, r, p: { x, y }, v: { x: vx, y: vy } });

  it('leave at right angles when equal masses collide elastically with one at rest', () => {
    for (const offset of [0.01, 0.03, 0.05, 0.08, 0.095]) {
      const discs = [puck(0, 0, 2, 0), puck(1, offset, 0, 0)];
      const before = totalMomentum(discs);
      const hits = advanceDiscs(discs, 2, 1);
      expect(hits).toHaveLength(1);
      expect(Math.abs(angleBetween(discs[0].v, discs[1].v) - 90)).toBeLessThan(1e-6);
      const after = totalMomentum(discs);
      expect(Math.abs(after.x - before.x)).toBeLessThan(1e-12);
      expect(Math.abs(after.y - before.y)).toBeLessThan(1e-12);
      const energy = discs.reduce((sum, d) => sum + 0.5 * d.m * dot2(d.v, d.v), 0);
      expect(energy).toBeCloseTo(0.5 * 0.3 * 4, 12);
      // The momenta recorded for the triangle add up.
      const h = hits[0];
      expect(h.after[0].x + h.after[1].x).toBeCloseTo(h.before[0].x + h.before[1].x, 12);
      expect(h.after[0].y + h.after[1].y).toBeCloseTo(h.before[0].y + h.before[1].y, 12);
    }
  });

  it('touch exactly at the sum of the radii', () => {
    const discs = [puck(0, 0, 2, 0), puck(1, 0.06, 0, 0, 0.6, 0.07)];
    const [hit] = advanceDiscs(discs, 2, 1);
    expect(length2({ x: hit.at[1].x - hit.at[0].x, y: hit.at[1].y - hit.at[0].y })).toBeCloseTo(0.12, 12);
  });

  it('conserve momentum for any masses and bounciness, and lose energy unless e = 1', () => {
    const rng = makeRng(5);
    for (let i = 0; i < 100; i++) {
      const e = rng.uniform();
      const discs = [
        puck(0, 0, 1 + rng.uniform(), 0.2 * rng.uniform(), 0.1 + rng.uniform()),
        puck(0.6, 0.08 * rng.uniform(), -rng.uniform(), 0, 0.1 + rng.uniform()),
      ];
      const before = totalMomentum(discs);
      const e0 = discs.reduce((sum, d) => sum + 0.5 * d.m * dot2(d.v, d.v), 0);
      expect(advanceDiscs(discs, 3, e)).toHaveLength(1);
      const after = totalMomentum(discs);
      expect(Math.abs(after.x - before.x)).toBeLessThan(1e-12);
      expect(Math.abs(after.y - before.y)).toBeLessThan(1e-12);
      expect(discs.reduce((sum, d) => sum + 0.5 * d.m * dot2(d.v, d.v), 0)).toBeLessThan(e0);
    }
  });

  it('counts a sticky hit once, however the rounding falls, and the discs then slide apart together', () => {
    for (const m of [0.1, 0.3, 0.7, 1]) {
      for (const vy of [0, 0.013]) {
        const r = 0.07 * Math.sqrt(m / 0.3);
        const discs = [puck(0.4, 0.6, 1.6, vy, m, r), puck(1.2, 0.6 + 0.6 * (r + 0.07), 0, 0, 0.3, 0.07)];
        let hits = 0;
        for (let i = 0; i < 240; i++) hits += advanceDiscs(discs, 1 / 240, 0).length;
        expect(hits).toBe(1);
        expect(length2({ x: discs[1].p.x - discs[0].p.x, y: discs[1].p.y - discs[0].p.y })).toBeGreaterThan(r + 0.07 - 1e-9);
      }
    }
  });

  it('keeps discs on a table with elastic cushions, which do change the momentum', () => {
    const discs = [puck(0.3, 0.3, 1.7, 0.9), puck(0.9, 0.5, -0.6, 1.1)];
    const table = { width: 1.2, height: 0.8 };
    const e0 = discs.reduce((sum, d) => sum + 0.5 * d.m * dot2(d.v, d.v), 0);
    const p0 = totalMomentum(discs);
    for (let i = 0; i < 2400; i++) {
      advanceDiscs(discs, 1 / 240, 1, table);
      for (const d of discs) {
        expect(d.p.x).toBeGreaterThan(d.r - 1e-9);
        expect(d.p.x).toBeLessThan(table.width - d.r + 1e-9);
        expect(d.p.y).toBeGreaterThan(d.r - 1e-9);
        expect(d.p.y).toBeLessThan(table.height - d.r + 1e-9);
      }
      expect(length2({ x: discs[1].p.x - discs[0].p.x, y: discs[1].p.y - discs[0].p.y })).toBeGreaterThan(0.1 - 1e-9);
    }
    expect(discs.reduce((sum, d) => sum + 0.5 * d.m * dot2(d.v, d.v), 0)).toBeCloseTo(e0, 10);
    expect(totalMomentum(discs).x).not.toBeCloseTo(p0.x, 3);
  });
});

describe('the centre of mass', () => {
  it('is the mass-weighted mean, and doubling every mass doubles the momentum but not the centre', () => {
    const bodies = [
      { m: 1, p: { x: 0, y: 0 }, v: { x: 2, y: 0 } },
      { m: 3, p: { x: 4, y: 2 }, v: { x: 0, y: -1 } },
    ];
    expect(centreOfMass(bodies)).toEqual({ x: 3, y: 1.5 });
    expect(totalMomentum(bodies)).toEqual({ x: 2, y: -3 });
    const doubled = bodies.map((b) => ({ ...b, m: 2 * b.m }));
    expect(centreOfMass(doubled)).toEqual({ x: 3, y: 1.5 });
    expect(totalMomentum(doubled)).toEqual({ x: 4, y: -6 });
  });

  it('moves uniformly straight through a collision of two carts', () => {
    for (const e of [0, 0.4, 1]) {
      const p: CartParams = { m1: 2, m2: 1, e, k: 1e4 };
      const s = startCarts(-1.5, 2, 1.5, -0.5);
      const V = centreOfMassVelocity(2, 2, 1, -0.5);
      const x0 = (2 * s.x1 + s.x2) / 3;
      for (let i = 0; i < 600; i++) {
        runCarts(p, s, 1 / 240);
        expect(Math.abs((2 * s.x1 + s.x2) / 3 - (x0 + V * s.t))).toBeLessThan(1e-12);
      }
      expect(s.phase).toBe('after');
    }
  });

  it('moves uniformly through a collision of discs', () => {
    const discs: Disc[] = [
      { m: 0.3, r: 0.05, p: { x: 0, y: 0 }, v: { x: 2, y: 0.1 } },
      { m: 0.7, r: 0.07, p: { x: 1, y: 0.1 }, v: { x: -0.3, y: 0 } },
    ];
    const c0 = centreOfMass(discs);
    const P = totalMomentum(discs);
    let hits = 0;
    for (let i = 1; i <= 480; i++) {
      hits += advanceDiscs(discs, 1 / 240, 0.7).length;
      const c = centreOfMass(discs);
      expect(Math.abs(c.x - (c0.x + (P.x * i) / 240))).toBeLessThan(1e-12);
      expect(Math.abs(c.y - (c0.y + (P.y * i) / 240))).toBeLessThan(1e-12);
    }
    expect(hits).toBe(1);
  });

  it('follows the shell’s parabola through an explosion, until a fragment lands', () => {
    for (const seed of [1, 2, 3, 4]) {
      const fw = makeFirework(30, 65, 2.2, 6, 9, seed);
      const kick = totalMomentum(fw.fragments.map((f) => ({ m: f.m, v: f.kick })));
      expect(Math.abs(kick.x)).toBeLessThan(1e-14);
      expect(Math.abs(kick.y)).toBeLessThan(1e-14);
      expect(fw.fragments.reduce((sum, f) => sum + f.m, 0)).toBeCloseTo(1, 12);
      let afterBurst = 0;
      let landedSeen = false;
      for (let t = 0; t < 8; t += 0.05) {
        const snap = fireworkAt(fw, t);
        if (snap.landed === 0) {
          const ideal = projectile({ x: 0, y: 0 }, fw.launch, t);
          expect(Math.abs(snap.centre.x - ideal.x)).toBeLessThan(1e-9);
          expect(Math.abs(snap.centre.y - ideal.y)).toBeLessThan(1e-9);
          expect(snap.momentum.x).toBeCloseTo(fw.launch.x, 9);
          expect(snap.momentum.y).toBeCloseTo(fw.launch.y - G_EARTH * t, 9);
          if (t > fw.burstTime) {
            afterBurst++;
            // The fragments really have scattered.
            expect(length2({ x: snap.fragments[0].p.x - snap.fragments[1].p.x, y: snap.fragments[0].p.y - snap.fragments[1].p.y })).toBeGreaterThan(0.01);
          }
        } else {
          landedSeen = true;
          for (const f of snap.fragments) expect(f.p.y).toBeGreaterThanOrEqual(-1e-9);
        }
      }
      expect(afterBurst).toBeGreaterThan(10);
      expect(landedSeen).toBe(true);
      // Once something is on the ground the centre of mass has left the parabola.
      const late = fireworkAt(fw, 7.5);
      expect(late.centre.y).toBeGreaterThan(late.ideal.y + 1);
    }
  });

  it('follows a parabola for a tumbling body, while every other point loops', () => {
    const from = { x: 0, y: 1 };
    const velocity = { x: 4, y: 7 };
    const w = makeWrench({ mA: 1, mB: 0.25, length: 0.5, from, velocity, spin: 9, tilt: 0.3 });
    const sCm = 0.25 / 1.25;
    let worstCm = 0;
    let worstEnd = 0;
    let worstRod = 0;
    for (let i = 0; i < 360; i++) {
      stepWrench(w, 1 / 240);
      const ideal = projectile(from, velocity, w.t);
      const cm = centreOfMass(wrenchBodies(w));
      const marked = wrenchPoint(w, sCm);
      expect(Math.abs(cm.x - marked.x)).toBeLessThan(1e-12);
      worstCm = Math.max(worstCm, Math.hypot(cm.x - ideal.x, cm.y - ideal.y));
      const end = wrenchPoint(w, 1);
      worstEnd = Math.max(worstEnd, Math.hypot(end.x - ideal.x, end.y - ideal.y));
      worstRod = Math.max(worstRod, Math.abs(Math.hypot(w.q[2] - w.q[0], w.q[3] - w.q[1]) - 0.5));
      const p = totalMomentum(wrenchBodies(w));
      expect(Math.abs(p.x - 1.25 * 4)).toBeLessThan(1e-10);
      expect(Math.abs(p.y - 1.25 * (7 - G_EARTH * w.t))).toBeLessThan(1e-9);
    }
    expect(worstCm).toBeLessThan(1e-9);
    expect(worstEnd).toBeGreaterThan(0.39);
    expect(worstRod).toBeLessThan(1e-3);
    // It has turned through about 9 rad/s × 1.5 s.
    const angle = Math.atan2(w.q[3] - w.q[1], w.q[2] - w.q[0]);
    const expected = 0.3 + 9 * 1.5;
    expect(Math.abs(Math.sin(angle - expected))).toBeLessThan(0.02);
  });
});

describe('recoil and rockets', () => {
  it('gives the cart exactly minus the momentum of the balls it has thrown', () => {
    const cart: ThrowCart = { mass: 100, v: 0, thrown: [] };
    const gains: number[] = [];
    for (let i = 0; i < 10; i++) {
      gains.push(throwBall(cart, 4, 8));
      const balls = cart.thrown.reduce((sum, b) => sum + b.m * b.v, 0);
      expect(Math.abs(cart.mass * cart.v + balls)).toBeLessThan(1e-12);
      // Each ball leaves at 8 m/s relative to the cart.
      expect(cart.v - cart.thrown[i].v).toBeCloseTo(8, 12);
    }
    expect(cart.mass).toBe(60);
    // Later throws give bigger kicks, because the cart is lighter.
    for (let i = 1; i < 10; i++) expect(gains[i]).toBeGreaterThan(gains[i - 1]);
    expect(gains[0]).toBeCloseTo((4 * 8) / 100, 12);
    // Many small throws approach the rocket equation.
    const fine: ThrowCart = { mass: 100, v: 0, thrown: [] };
    for (let i = 0; i < 40000; i++) throwBall(fine, 0.001, 8);
    expect(fine.v).toBeCloseTo(rocketDeltaV(8, 100, 60), 3);
  });

  it('matches the rocket equation with a stepped burn in free space', () => {
    for (const [ve, fraction] of [
      [3000, 0.8],
      [4400, 0.88],
      [2000, 0.5],
    ]) {
      const plan = { payload: 1e5 * (1 - fraction), stages: [{ propellant: 1e5 * fraction, structure: 0 }] };
      const params = { exhaustSpeed: ve, burnRate: 500, gravity: 0 };
      const s = startRocket(plan, params);
      while (s.stage < 1) stepRocket(plan, params, s, 0.05);
      const exact = rocketDeltaV(ve, 1e5, 1e5 * (1 - fraction));
      expect(Math.abs(s.v / exact - 1)).toBeLessThan(1e-4);
      expect(s.burnout).toBeCloseTo((1e5 * fraction) / 500, 6);
      expect(s.mass).toBeCloseTo(1e5 * (1 - fraction), 4);
      // Rocket plus all its exhaust still has the momentum it started with: none.
      expect(Math.abs(s.mass * s.v + s.exhaustMomentum) / (s.mass * s.v)).toBeLessThan(1e-10);
      // Coasting afterwards changes nothing.
      const v = s.v;
      stepRocket(plan, params, s, 10);
      expect(s.v).toBe(v);
    }
  });

  it('balances the momentum books through staging and reaches the staged prediction', () => {
    const plan = planRocket(1e5, 2000, 3, 0.1);
    expect(planMass(plan)).toBeCloseTo(1e5, 6);
    const params = { exhaustSpeed: 4400, burnRate: 800, gravity: 0 };
    const s = startRocket(plan, params);
    let steps = 0;
    while (s.stage < 3 && steps++ < 1e5) {
      stepRocket(plan, params, s, 0.05);
      const total = s.mass * s.v + s.exhaustMomentum + s.shedMomentum;
      expect(Math.abs(total)).toBeLessThan(1e-7 * Math.max(1, s.mass * s.v));
    }
    const predicted = planDeltaV(plan, 4400).reduce((a, b) => a + b, 0);
    expect(Math.abs(s.v / predicted - 1)).toBeLessThan(1e-4);
    expect(s.mass).toBeCloseTo(2000, 4);
    expect(s.burnout).toBeCloseTo(burnTime(plan, params), 6);
  });

  it('gets more Δv from staging, for the same lift-off mass and payload', () => {
    const dv = (n: number) => planDeltaV(planRocket(1e5, 2000, n, 0.1), 4400).reduce((a, b) => a + b, 0);
    // One stage, 10% structure, 2% payload: m₀/m_f = 100/11.8.
    expect(dv(1)).toBeCloseTo(4400 * Math.log(100 / 11.8), 6);
    expect(dv(2)).toBeGreaterThan(dv(1) * 1.3);
    expect(dv(3)).toBeGreaterThan(dv(2));
    // The same propellant in every case.
    for (const n of [1, 2, 3]) {
      const plan = planRocket(1e5, 2000, n, 0.1);
      expect(plan.stages.reduce((sum, s) => sum + s.propellant, 0)).toBeCloseTo(0.9 * 98000, 6);
    }
  });

  it('needs a mass ratio of about 8.47, 88% propellant, for 9.4 km/s at 4.4 km/s', () => {
    const ratio = massRatioFor(9400, 4400);
    expect(ratio).toBeCloseTo(8.47, 2);
    expect(1 - 1 / ratio).toBeCloseTo(0.882, 3);
    expect(rocketDeltaV(4400, ratio, 1)).toBeCloseTo(9400, 9);
  });

  it('loses g·t to gravity on a vertical launch, and sits on the pad when thrust is below weight', () => {
    const plan = { payload: 2e4, stages: [{ propellant: 8e4, structure: 0 }] };
    const params = { exhaustSpeed: 3000, burnRate: 800, gravity: G_EARTH };
    // Thrust 2400 kN against a weight of 981 kN: it lifts off at once.
    const s = startRocket(plan, params);
    while (s.stage < 1) stepRocket(plan, params, s, 0.05);
    const expected = rocketDeltaV(3000, 1e5, 2e4) - G_EARTH * burnTime(plan, params);
    expect(Math.abs(s.v / expected - 1)).toBeLessThan(1e-4);
    expect(s.h).toBeGreaterThan(0);
    // Burning faster loses less.
    const fast = { ...params, burnRate: 1600 };
    const f = startRocket(plan, fast);
    while (f.stage < 1) stepRocket(plan, fast, f, 0.05);
    expect(f.v - s.v).toBeCloseTo(G_EARTH * 50, 0);
    // Thrust 600 kN: stuck until it has burnt down to 61 tonnes.
    const weak = { ...params, burnRate: 200 };
    const w = startRocket(plan, weak);
    stepRocket(plan, weak, w, 60);
    expect(w.v).toBe(0);
    expect(w.h).toBe(0);
    expect(w.mass).toBeCloseTo(1e5 - 200 * 60, 6);
  });
});
