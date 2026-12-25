import { describe, expect, it } from 'vitest';
import { addVelocities, boost, gamma } from '@/lib/relativity/minkowski';
import { answerSpeed, crushed, partAt, rearEnters, spotsOnWall, stopsAt, telegraph } from '@/lib/relativity/paradoxes';

describe('paradoxes', () => {
  it('shuts the doors in opposite orders in the two frames', () => {
    const r = rearEnters({ length: 2, width: 1.5, beta: 0.7, crash: false });
    expect(r.t).toBeLessThan(0);
    expect(boost(r, 0.7).t).toBeGreaterThan(0);
  });
  it('crushes the ladder to the Doppler factor times its length', () => {
    const l = { length: 2, width: 1.5, beta: 0.7, crash: true };
    expect(-stopsAt(l, 1).x).toBeCloseTo(crushed(l), 12);
    // Long after the crash the ladder lies still in the barn, and moves with it on the ladder's side.
    const a = partAt(l, 0, 0, 9);
    const b = partAt(l, 1, 0, 9);
    expect(a.x - b.x).toBeCloseTo(crushed(l), 12);
    expect(partAt(l, 0, 0.7, 9).x - partAt(l, 1, 0.7, 9).x).toBeCloseTo(crushed(l) / gamma(0.7), 12);
    // Long before, it has its full length in its own frame.
    expect(partAt(l, 0, 0.7, -9).x - partAt(l, 1, 0.7, -9).x).toBeCloseTo(2, 12);
  });
  it('gets the answer first exactly beyond 2w/(1 + w²)', () => {
    for (const w of [1.2, 3, 8]) {
      const b = answerSpeed(w);
      expect(telegraph(1.2, b - 0.01, w)!.answered.t).toBeGreaterThan(0);
      expect(telegraph(1.2, b + 0.01, w)!.answered.t).toBeLessThan(0);
      expect(telegraph(1.2, b, w)!.answered.t).toBeCloseTo(0, 9);
      // For the friend the answer really does leave at w.
      const p = telegraph(1.2, 0.8, w)!;
      const [q, a] = [boost(p.read, 0.8), boost(p.answered, 0.8)];
      expect((a.x - q.x) / (a.t - q.t)).toBeCloseTo(-w, 8);
    }
    expect(addVelocities(0.5, 0.5)).toBeCloseTo(0.8, 12);
  });
  it('makes spots in pairs and gives their speeds', () => {
    // A steady sweep from the side at 3 radians a second over a wall 1 light-second off.
    const beams = Array.from({ length: 2001 }, (_, i) => ({ t: (2.6 * i) / 2000 / 3, theta: -1.3 + (2.6 * i) / 2000 }));
    const counts = Array.from({ length: 40 }, (_, k) => spotsOnWall(beams, 0.05 + k * 0.1, 1).length);
    expect(Math.max(...counts)).toBe(2);
    const t0 = 1.3 / 3;
    const mid = spotsOnWall(beams, t0 + 1, 1).reduce((a, b) => (Math.abs(a.x) < Math.abs(b.x) ? a : b));
    expect(mid.x).toBeCloseTo(0, 2);
    expect(mid.v).toBeCloseTo(3, 1);
  });
});
