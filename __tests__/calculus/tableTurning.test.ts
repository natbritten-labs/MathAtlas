import { describe, expect, it } from 'vitest';
import { feet, findLevelAngle, legGap, makeGround, planeThrough, restTable } from '@/lib/calculus/tableTurning';

const R = 1;

describe('the wobbly table', () => {
  it('fits a plane through three points', () => {
    const p = planeThrough([0, 0, 1], [1, 0, 3], [0, 1, -1]);
    expect(p.a).toBeCloseTo(2, 12);
    expect(p.b).toBeCloseTo(-2, 12);
    expect(p.c).toBeCloseTo(1, 12);
  });

  it('puts the feet on a square', () => {
    const f = feet(0.3, R);
    const d01 = Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]);
    const d02 = Math.hypot(f[0][0] - f[2][0], f[0][1] - f[2][1]);
    expect(d01).toBeCloseTo(Math.SQRT2 * R, 12);
    expect(d02).toBeCloseTo(2 * R, 12);
  });

  it('never wobbles on a flat or tilted floor', () => {
    for (const t of [0, 0.4, 1.1]) {
      expect(legGap(() => 0.3, t, R)).toBeCloseTo(0, 12);
      expect(legGap((x, y) => 0.2 * x - 0.1 * y + 1, t, R)).toBeCloseTo(0, 12);
    }
  });

  it('has gap z₁ + z₃ − z₂ − z₀ (the feet form a parallelogram)', () => {
    const g = makeGround(7);
    const { feet: pts, gap } = restTable(g, 0.37, R);
    expect(gap).toBeCloseTo(pts[1][2] + pts[3][2] - pts[2][2] - pts[0][2], 12);
  });

  it('changes sign under a quarter turn, so a level angle exists', () => {
    for (const seed of [1, 2, 3, 42]) {
      const g = makeGround(seed);
      for (const t of [0, 0.3, 1.2]) expect(legGap(g, t + Math.PI / 2, R)).toBeCloseTo(-legGap(g, t, R), 12);
      const { root } = findLevelAngle(g, R, 60);
      expect(root).toBeGreaterThanOrEqual(0);
      expect(root).toBeLessThanOrEqual(Math.PI / 2);
      expect(Math.abs(legGap(g, root, R))).toBeLessThan(1e-9);
    }
  });
});
