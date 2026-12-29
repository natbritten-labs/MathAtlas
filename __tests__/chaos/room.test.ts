import { describe, expect, it } from 'vitest';
import { CLOUD, longPath, step, STEP, stretchDirection, type Vec3 } from '@/lib/chaos/room';

const run = (p: Vec3, time: number) => {
  for (let i = 0; i < Math.round(time / STEP); i++) p = step(p);
  return p;
};
const apart = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the chaos room', () => {
  it('takes steps small enough to trust', () => {
    let fine: Vec3 = [1, 2, 20];
    for (let i = 0; i < 4000; i++) fine = step(fine, 0.00025);
    expect(apart(run([1, 2, 20], 1), fine)).toBeLessThan(1e-4);
  });

  it('keeps its long path on the butterfly', () => {
    const path = longPath(4000);
    for (let i = 0; i < path.length; i += 3) {
      expect(Math.abs(path[i])).toBeLessThan(21);
      expect(path[i + 2]).toBeGreaterThan(0);
      expect(path[i + 2]).toBeLessThan(50);
    }
  });

  it('colours a cloud along the way it is pulled apart', () => {
    const path = longPath(3000);
    for (const i of [300, 1200, 2500]) {
      const p: Vec3 = [path[i * 3], path[i * 3 + 1], path[i * 3 + 2]];
      const v = stretchDirection(p);
      expect(Math.hypot(...v)).toBeCloseTo(1, 9);
      const side = unitCross(v, [0.3, -0.5, 0.8]);
      const spread = (d: Vec3) => {
        const e = CLOUD / 1000;
        const ends = [1, -1].map((s) => run(p.map((x, k) => x + s * e * d[k]) as Vec3, 4));
        return apart(ends[0], ends[1]) / (2 * e);
      };
      expect(spread(v)).toBeGreaterThan(2);
      expect(spread(v)).toBeGreaterThan(20 * spread(side));
      expect(spread(v)).toBeGreaterThan(20 * spread(unitCross(v, side)));
    }
  });
});

function unitCross(a: Vec3, b: Vec3): Vec3 {
  const c: Vec3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const size = Math.hypot(...c);
  return c.map((v) => v / size) as Vec3;
}
