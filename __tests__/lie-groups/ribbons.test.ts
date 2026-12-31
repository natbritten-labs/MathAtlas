import { Quaternion, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { halfWidth, multiply, restPoint, ribbonPoint, rotate, SHELLS, shellTurn, turnAbout, type Motion, type Quat, type Vec3 } from '@/lib/lie-groups/ribbons';

const TURN = 2 * Math.PI;
const WIDTH = 0.36;
const UP: Vec3 = [0, 1, 0];
const ASIDE: Vec3 = [1, 0, 0];
const free = (angle: number): Motion => ({ angle, axis: UP, aside: ASIDE, way: 'free' });
const wound = (angle: number, passed = 0): Motion => ({ angle, axis: ASIDE, aside: UP, way: passed });
const radii = Array.from({ length: 90 }, (_, i) => SHELLS.rim + ((SHELLS.post - SHELLS.rim) * i) / 89);
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const apart = (a: Quat, b: Quat) => Math.hypot(...a.map((x, i) => x - b[i]));
/** The same rotation has two quaternions, q and −q */
const sameTurn = (a: Quat, b: Quat) => Math.min(apart(a, b), apart(a, b.map((x) => -x) as unknown as Quat));
const ONE: Quat = [1, 0, 0, 0];

describe('quaternions', () => {
  it('multiply and rotate as in three.js', () => {
    const [a, b] = [turnAbout([0.6, 0, 0.8], 1.3), turnAbout([0, -0.6, 0.8], 2.9)];
    const three = (q: Quat) => new Quaternion(q[1], q[2], q[3], q[0]);
    const both = three(a).multiply(three(b));
    expect(apart(multiply(a, b), [both.w, both.x, both.y, both.z])).toBeLessThan(1e-14);
    const v = new Vector3(0.3, -1.1, 2).applyQuaternion(both);
    expect(distance(rotate(multiply(a, b), [0.3, -1.1, 2]), v.toArray())).toBeLessThan(1e-14);
  });
});

describe('the belt trick', () => {
  it('holds the posts still and turns the innermost shells with the globe', () => {
    for (let i = 0; i <= 200; i++) {
      const angle = (i / 200) * 2 * TURN;
      for (const r of [SHELLS.still, 4, SHELLS.post]) expect(apart(shellTurn(r, free(angle)), ONE)).toBeLessThan(1e-12);
      for (const r of [SHELLS.rim, SHELLS.inner]) expect(apart(shellTurn(r, free(angle)), turnAbout(UP, angle))).toBeLessThan(1e-12);
    }
  });

  it('is back at rest after two turns, and not after one', () => {
    for (const r of radii) {
      expect(apart(shellTurn(r, free(0)), ONE)).toBeLessThan(1e-12);
      for (const turns of [2, 4, 6, -2]) expect(apart(shellTurn(r, free(turns * TURN)), ONE)).toBeLessThan(1e-12);
    }
    expect(Math.max(...radii.map((r) => sameTurn(shellTurn(r, free(TURN)), ONE)))).toBeGreaterThan(1.35);
    expect(distance(ribbonPoint(1, 1.7, 0, WIDTH, free(TURN)), restPoint(1, 1.7, 0, WIDTH))).toBeGreaterThan(1);
  });

  it('lifts one turn of the globe to a path from 1 to −1, and two turns to a path back to 1', () => {
    let [q, before]: [Quat, Quat] = [ONE, ONE];
    for (let i = 0; i <= 4000; i++) {
      q = shellTurn(SHELLS.inner, free((i / 4000) * 2 * TURN));
      expect(apart(q, before)).toBeLessThan(0.01); // it never jumps from q to −q
      before = q;
      if (i === 2000) expect(apart(q, [-1, 0, 0, 0])).toBeLessThan(1e-12);
    }
    expect(apart(q, ONE)).toBeLessThan(1e-12);
  });

  it('is a rotation everywhere, and changes smoothly with the radius and with time', () => {
    const steps = 240;
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * 2 * TURN;
      for (let k = 0; k < 200; k++) {
        const r = SHELLS.inner + ((SHELLS.still - SHELLS.inner) * k) / 200;
        const q = shellTurn(r, free(angle));
        const m = new Matrix4().makeBasis(...([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const).map((e) => new Vector3(...rotate(q, e))) as [Vector3, Vector3, Vector3]);
        expect(m.determinant()).toBeCloseTo(1, 12);
        const back = m.clone().transpose().multiply(m).elements;
        new Matrix4().elements.forEach((x, n) => expect(Math.abs(back[n] - x)).toBeLessThan(1e-12));
        expect(apart(q, shellTurn(r + 0.0135, free(angle)))).toBeLessThan(0.09);
        expect(apart(q, shellTurn(r, free(angle + (2 * TURN) / steps)))).toBeLessThan(0.03);
      }
    }
  });

  it('never lets two ribbons touch, anywhere across their width', () => {
    const count = 12;
    const samples = Array.from({ length: 150 }, (_, i) => SHELLS.rim + ((3.9 - SHELLS.rim) * i) / 149);
    let closest = Infinity;
    for (let k = 0; k < 24; k++) {
      const motion = free((k / 24) * 2 * TURN);
      const cloud = Array.from({ length: count }, (_, i) => samples.flatMap((r) => [-1, -0.5, 0, 0.5, 1].map((a) => ({ r, p: ribbonPoint((i / count) * TURN, r, a, WIDTH, motion) }))));
      for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
        for (const a of cloud[i]) for (const b of cloud[j]) if (Math.abs(a.r - b.r) < closest) closest = Math.min(closest, distance(a.p, b.p));
      }
    }
    // Measured, not assumed: the gap is narrowest beside the globe
    expect(closest).toBeGreaterThan(0.1);
  }, 60_000);

  it('keeps every point at its own distance from the centre, and off the floor', () => {
    let lowest = 0;
    for (const r of radii) for (let k = 0; k < 48; k++) for (let i = 0; i < 12; i++) {
      const p = ribbonPoint((i / 12) * TURN, r, 1, WIDTH, free((k / 48) * 2 * TURN));
      expect(Math.hypot(...p)).toBeCloseTo(r, 12);
      lowest = Math.min(lowest, p[1]);
    }
    expect(lowest).toBeGreaterThan(-2.7);
  });
});

/** Full twists in a ribbon that runs along its own axis: how often its flat side goes round */
function twists(motion: Motion): number {
  let [total, last] = [0, 0];
  for (let i = 0; i <= 2000; i++) {
    const r = SHELLS.still + ((SHELLS.inner - SHELLS.still) * i) / 2000;
    const side = rotate(shellTurn(r, motion), [0, 0, 1]);
    const now = Math.atan2(-side[1], side[2]);
    total += Math.atan2(Math.sin(now - last), Math.cos(now - last));
    last = now;
  }
  return total / TURN;
}

describe('one ribbon', () => {
  it('has as many twists as the globe has made turns about it', () => {
    for (const turns of [0, 1, 2, 5]) expect(Math.abs(twists(wound(turns * TURN)))).toBeCloseTo(turns, 9);
  });

  it('loses two twists by being passed round the globe, with both ends held', () => {
    for (let k = 0; k <= 100; k++) {
      for (const r of [SHELLS.rim, SHELLS.inner, SHELLS.still, SHELLS.post]) expect(sameTurn(shellTurn(r, wound(2 * TURN, k / 100)), ONE)).toBeLessThan(1e-12);
      for (const r of radii) expect(apart(shellTurn(r, wound(2 * TURN, k / 100)), shellTurn(r, wound(2 * TURN, (k + 1) / 100)))).toBeLessThan(0.04);
    }
    for (const r of radii) expect(apart(shellTurn(r, wound(2 * TURN, 1)), ONE)).toBeLessThan(1e-12);
    // It goes right round the far side of the globe on the way
    const middle = radii.map((r) => rotate(shellTurn(r, wound(2 * TURN, 0.5)), [r, 0, 0]));
    expect(Math.min(...middle.map((p) => p[0]))).toBeLessThan(-SHELLS.globe);
  });

  it('cannot lose a single twist, because its path of rotations does not close up in the quaternions', () => {
    for (let k = 0; k <= 20; k++) {
      expect(apart(shellTurn(SHELLS.still, wound(TURN, k / 20)), ONE)).toBeLessThan(1e-12);
    }
    expect(apart(shellTurn(SHELLS.inner, wound(TURN)), [-1, 0, 0, 0])).toBeLessThan(1e-12);
  });

  it('narrows towards its ties', () => {
    expect(halfWidth(2, WIDTH)).toBeCloseTo(WIDTH / 2, 12);
    expect(halfWidth(SHELLS.post, WIDTH)).toBeLessThan(WIDTH / 8);
  });
});
