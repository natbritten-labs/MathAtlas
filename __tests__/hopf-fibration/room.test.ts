import { describe, expect, it } from 'vitest';
import {
  applyTurn, circleOver, compose, fillSpace, hopfMap, lift, onSphere, STILL, turnAbout, turnPoint, undo,
  type Vec3,
} from '@/lib/hopf-fibration/room';
import { computeLinkingNumber } from '@/lib/hopf-fibration/geometry';

const POINTS: Vec3[] = [onSphere(0.1, 0.3), onSphere(-0.6, 2.5), onSphere(0.85, -1.9), [0, 0, 1], [0, 0, -1]];

/** Rodrigues' formula: an ordinary rotation of ordinary space */
function rotate([x, y, z]: Vec3, axis: Vec3, angle: number): Vec3 {
  const n = Math.hypot(...axis);
  const [a, b, c] = axis.map((v) => v / n);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const along = (a * x + b * y + c * z) * (1 - cos);
  return [
    x * cos + (b * z - c * y) * sin + a * along,
    y * cos + (c * x - a * z) * sin + b * along,
    z * cos + (a * y - b * x) * sin + c * along,
  ];
}
const near = (a: readonly number[], b: readonly number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 9));

describe('the Hopf room', () => {
  it('lifts every point of the ball to a point above it, and its whole circle stays above it', () => {
    for (const p of POINTS) {
      const [a, b, c, d] = lift(p);
      near(hopfMap([a, b, c, d]), p);
      for (const s of [0.4, 2, 5]) {
        const [x, y] = [Math.cos(s), Math.sin(s)];
        near(hopfMap([a * x - b * y, a * y + b * x, c * x - d * y, c * y + d * x]), p);
      }
    }
  });

  it('rolling the ball is exactly the matching turn of four-dimensional space', () => {
    for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.3, -0.8, 0.5]] as Vec3[]) {
      for (const p of POINTS) near(turnPoint(turnAbout(axis, 0.7), p), rotate(p, axis, 0.7));
    }
  });

  it('composes turns in order, and undoes them', () => {
    const first = turnAbout([1, 2, 3], 0.9);
    const second = turnAbout([-2, 0.4, 1], 1.7);
    for (const p of POINTS) {
      near(turnPoint(compose(second, first), p), turnPoint(second, turnPoint(first, p)));
      near(applyTurn(undo(first), applyTurn(first, lift(p))), lift(p));
    }
    near(compose(first, STILL), first);
  });

  it('walking around the room turns the ball by the same angle', () => {
    // Rotating the picture about the vertical axis is the same as rotating the base point about it.
    const angle = 0.8;
    const centre = (points: Vec3[]) => [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
    const p = onSphere(0.2, 0.5);
    const here = circleOver(p, 4000);
    const turned = circleOver(rotate(p, [0, 0, 1], angle), 4000);
    // Every point of the turned circle lies on the rotated copy of the original.
    const copy = here.map((q) => rotate(q, [0, 0, 1], angle));
    for (const q of turned.filter((_, i) => i % 400 === 0)) {
      expect(Math.min(...copy.map((c) => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2])))).toBeLessThan(0.01);
    }
    expect(centre(turned)[2]).toBeCloseTo(centre(copy)[2], 2);
  });

  it('links every two circles once, also after a turn', () => {
    const turn = turnAbout([0.5, 1, 0.2], 1.1);
    const loops = POINTS.slice(0, 3).map((p) => {
      const c = circleOver(p, 400, turn).map(([x, y, z]) => ({ x, y, z }));
      return [...c, c[0]];
    });
    const links = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => computeLinkingNumber(loops[i], loops[j]));
    expect(links.map(Math.abs)).toEqual([1, 1, 1]);
    expect(new Set(links).size).toBe(1);
  });

  it('opens with one circle, then a second, and fills in after that', () => {
    const fibres = fillSpace(1);
    const births = fibres.map((f) => f.birth);
    expect(births[0]).toBeLessThan(births[1]);
    expect(Math.min(...births.slice(2))).toBeGreaterThan(births[1]);
    for (const { point } of fibres) expect(Math.hypot(...point)).toBeCloseTo(1, 9);
  });
});
