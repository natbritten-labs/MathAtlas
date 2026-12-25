import { describe, expect, it } from 'vitest';
import { boxPull, cabinLight, flyBall, lightDrop, passes, shiftFromCounts, SHIFT_PER_DEGREE, TOWER, towerShift } from '@/lib/relativity/cabin';

describe('closed boxes', () => {
  it('cannot tell a small box on a planet from a rocket', () => {
    const b = { x: -0.4, y: 0.25, vx: 0.5, vy: 0.9 };
    const r = flyBall(b, 1, Infinity, false);
    expect(r.y).toBeCloseTo(0.25 + 0.9 - 0.5, 9);
    const p = flyBall(b, 1, 5000, false);
    expect(Math.hypot(r.x - p.x, r.y - p.y)).toBeLessThan(5e-4);
    expect(flyBall({ ...b, vx: 0, vy: 0 }, 2, Infinity, true).y).toBe(0.25);
  });
  it('leaves the tide in a falling box: twice as much stretch as squeeze', () => {
    const e = 1e-4;
    const R = 50;
    const [, up] = boxPull(0, 0.5 + e, R, true);
    const [side] = boxPull(e, 0.5, R, true);
    expect(up / side).toBeCloseTo(-2, 3);
  });
  it('bends light in a pushed cabin by gL²/2c² when the push is small', () => {
    const p = cabinLight(0.6, 0, 1e-3, 1);
    expect(0.6 - p[p.length - 1].y).toBeCloseTo(5e-4, 6);
    expect(cabinLight(0.6, 0, 0, 1)[60].y).toBe(0.6);
    expect(lightDrop(9.81, 10)).toBeCloseTo(5.457e-15, 17);
  });
});
describe('the tower', () => {
  it('shifts light by 2.45 parts in 10^15', () => {
    expect(towerShift(TOWER) * 1e15).toBeCloseTo(2.453, 2);
  });
  it('recovers the shift from perfect counts, and cancels a temperature error by turning over', () => {
    const measure = (s: number) => {
      const [p, m] = passes(s);
      return shiftFromCounts(1e12 * p, 1e12 * m).shift;
    };
    const g = towerShift(TOWER);
    const bias = 1.5 * SHIFT_PER_DEGREE;
    expect(measure(g) / g).toBeCloseTo(1, 3);
    expect(measure(g + bias) / g).toBeGreaterThan(2);
    expect((measure(g + bias) - measure(-g + bias)) / 2 / g).toBeCloseTo(1, 3);
    expect(shiftFromCounts(1e8, 1e8).error * 1e15).toBeLessThan(200);
  });
});
