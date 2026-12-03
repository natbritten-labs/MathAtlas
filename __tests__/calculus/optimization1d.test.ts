import { describe, expect, it } from 'vitest';
import {
  bestBoxCut,
  bestEntry,
  boxVolume,
  boxVolumeSlope,
  meanValuePoints,
  pathAngles,
  rescueTime,
  type Beach,
} from '@/lib/calculus/optimization1d';

describe('the open box', () => {
  it('a square sheet of side s is best cut at s/6', () => {
    for (const s of [6, 12, 30]) {
      const { x, volume } = bestBoxCut(s, s);
      expect(x).toBeCloseTo(s / 6, 12);
      expect(volume).toBeCloseTo((2 * s ** 3) / 27, 9);
    }
    expect(bestBoxCut(12, 12).volume).toBeCloseTo(128, 10);
  });

  it('the optimum of a letter-sized sheet is a root of V′ and beats its neighbours', () => {
    const W = 21.6;
    const H = 27.9;
    const { x, volume } = bestBoxCut(W, H);
    expect(boxVolumeSlope(W, H, x)).toBeCloseTo(0, 9);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(W / 2);
    for (let i = 1; i < 200; i++) expect(boxVolume(W, H, (W / 2) * (i / 200))).toBeLessThanOrEqual(volume + 1e-9);
  });

  it('V′ is the derivative of V', () => {
    const h = 1e-5;
    const d = (boxVolume(10, 16, 2.3 + h) - boxVolume(10, 16, 2.3 - h)) / (2 * h);
    expect(boxVolumeSlope(10, 16, 2.3)).toBeCloseTo(d, 5);
  });
});

describe('the lifeguard', () => {
  it('runs in a straight line when sand and water are equally fast', () => {
    const b: Beach = { gx: -3, gy: -2, sx: 5, sy: 4, v1: 1, v2: 1 };
    // the straight line from (−3, −2) to (5, 4) crosses y = 0 at x = −3 + 8·(2/6)
    expect(bestEntry(b)).toBeCloseTo(-3 + 8 / 3, 9);
  });

  it('obeys Snell’s law at the optimum and nowhere else', () => {
    const b: Beach = { gx: -4, gy: -3, sx: 6, sy: 5, v1: 7, v2: 2 };
    const x = bestEntry(b);
    const { theta1, theta2 } = pathAngles(b, x);
    expect(Math.sin(theta1) / b.v1).toBeCloseTo(Math.sin(theta2) / b.v2, 10);
    // a faster runner enters the water further along the beach than the straight line would
    expect(x).toBeGreaterThan(-4 + 10 * (3 / 8));
    for (const dx of [-0.5, -0.01, 0.01, 0.5]) expect(rescueTime(b, x + dx)).toBeGreaterThan(rescueTime(b, x));
  });

  it('T′ is the difference of the two ratios', () => {
    const b: Beach = { gx: 0, gy: -2, sx: 4, sy: 3, v1: 5, v2: 1.5 };
    const h = 1e-6;
    const x = 1.7;
    const d = (rescueTime(b, x + h) - rescueTime(b, x - h)) / (2 * h);
    expect(pathAngles(b, x).slope).toBeCloseTo(d, 6);
  });
});

describe('the mean value theorem', () => {
  it('finds c = (a + b)/2 for a parabola', () => {
    const { slope, points } = meanValuePoints((x) => x * x, (x) => 2 * x, 0.5, 3);
    expect(slope).toBeCloseTo(3.5, 12);
    expect(points).toHaveLength(1);
    expect(points[0]).toBeCloseTo(1.75, 8);
  });

  it('finds both points for x³ on [−2, 2] and Rolle’s points for sin on [0, 2π]', () => {
    const cubic = meanValuePoints((x) => x ** 3, (x) => 3 * x * x, -2, 2);
    expect(cubic.points.map((c) => Math.abs(c))).toEqual([expect.closeTo(2 / Math.sqrt(3), 7), expect.closeTo(2 / Math.sqrt(3), 7)]);
    const sine = meanValuePoints(Math.sin, Math.cos, 0, 2 * Math.PI);
    expect(sine.slope).toBeCloseTo(0, 12);
    expect(sine.points).toHaveLength(2);
    expect(sine.points[0]).toBeCloseTo(Math.PI / 2, 7);
    expect(sine.points[1]).toBeCloseTo((3 * Math.PI) / 2, 7);
  });

  it('finds nothing for |x| on [−1, 2], where the hypothesis fails', () => {
    const { slope, points } = meanValuePoints(Math.abs, Math.sign, -1, 2);
    expect(slope).toBeCloseTo(1 / 3, 12);
    expect(points).toEqual([]);
  });
});
