import { describe, expect, it } from 'vitest';
import { ECHOES, echoGeometry, GPB_RADIUS, GRAVITY_PROBE_B, gyroYear } from '@/lib/relativity/experiments';
import { shapiroDelay } from '@/lib/relativity/gravity';

describe('gyroscopes and echoes', () => {
  it('gives the turns predicted for Gravity Probe B', () => {
    const y = gyroYear(GPB_RADIUS);
    expect(Math.abs(y.geodetic / GRAVITY_PROBE_B.geodetic.predicted - 1)).toBeLessThan(0.002);
    expect(Math.abs(y.dragging / GRAVITY_PROBE_B.dragging.predicted - 1)).toBeLessThan(0.01);
    expect(gyroYear(GPB_RADIUS, 0).geodetic / y.geodetic).toBeCloseTo(1 / 3, 10);
    expect(gyroYear(GPB_RADIUS, 1, 0).dragging).toBe(0);
  });
  it('passes the Sun most closely on the day of alignment', () => {
    for (const t of ECHOES) {
      expect(echoGeometry(t, 0).pass).toBeCloseTo(t.nearest, 6);
      let last = t.nearest;
      for (let d = 2; d <= 60; d += 2) {
        const { pass } = echoGeometry(t, d);
        expect(pass).toBeGreaterThan(last);
        last = pass;
      }
      const peak = shapiroDelay(1, t.a, t.nearest) * 1e6;
      expect(peak).toBeGreaterThan(200);
      expect(peak).toBeLessThan(320);
    }
  });
});
