import { describe, it, expect } from 'vitest';
import {
  canonicalWord,
  fagnano,
  isAcute,
  periodicFromWord,
  searchPeriodic,
  triangleFromAngles,
  triangleWord,
} from '@/lib/billiards/triangle';
import { mulberry32 } from '@/lib/frontier-geometry/rupert';

const deg = (d: number) => (d * Math.PI) / 180;

describe('periodic paths in triangles', () => {
  it('confirms Fagnano’s orbit in an acute triangle', () => {
    const tri = triangleFromAngles(deg(50), deg(70));
    expect(isAcute(tri)).toBe(true);
    const path = periodicFromWord(tri, [0, 1, 2]);
    expect(path).not.toBeNull();
    const feet = fagnano(tri);
    // The middle of the band is Fagnano's triangle itself.
    for (let i = 0; i < 3; i++) {
      expect(path!.bounces[i].x).toBeCloseTo(feet[i].x, 9);
      expect(path!.bounces[i].y).toBeCloseTo(feet[i].y, 9);
    }
  });

  it('rejects Fagnano’s word in an obtuse triangle', () => {
    expect(periodicFromWord(triangleFromAngles(deg(20), deg(30)), [0, 1, 2])).toBeNull();
  });

  it('rejects words whose chain ends rotated', () => {
    expect(periodicFromWord(triangleFromAngles(deg(47), deg(61)), [0, 1, 0, 1])).toBeNull();
  });

  it('finds periodic paths that really are periodic', () => {
    const tri = triangleFromAngles(deg(17), deg(29));
    const found = searchPeriodic(tri, mulberry32(3), 80, 40, 40);
    expect(found.length).toBeGreaterThan(0);
    for (const path of found.slice(0, 5)) {
      // Fire a ball from the middle of one bounce towards the next and follow it round.
      const n = path.bounces.length;
      const a = path.bounces[0];
      const b = path.bounces[1];
      const start = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const { points } = triangleWord(tri, start, { x: b.x - a.x, y: b.y - a.y }, n);
      expect(Math.hypot(points[n].x - a.x, points[n].y - a.y)).toBeLessThan(1e-6);
    }
  });

  it('treats rotations and reversals of a word as the same orbit', () => {
    expect(canonicalWord([0, 1, 2, 1])).toBe(canonicalWord([2, 1, 0, 1]));
    expect(canonicalWord([0, 1, 2, 1])).toBe(canonicalWord([1, 2, 1, 0]));
  });

  it('finds a periodic path in a right triangle', () => {
    const found = searchPeriodic(triangleFromAngles(deg(90), deg(31)), mulberry32(5));
    expect(found.length).toBeGreaterThan(0);
  });
});
