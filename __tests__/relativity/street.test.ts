import { describe, expect, it } from 'vitest';
import { apparentTurn, restDirection, seenOnBody, terrellAngle, unit, type Vec3 } from '@/lib/relativity/seeing';
import { placeInView, shifted, STREET, streetRay, traceStreet } from '@/lib/relativity/street';

describe('the street', () => {
  it('gets aberration out of contraction and travel time together', () => {
    for (const d of [[0.3, 0.2, 0.9], [1, 0, 0], [-0.4, 0.5, -0.6]] as Vec3[]) {
      const a = streetRay(unit(d), 0.8, { contraction: true, delay: true });
      restDirection(unit(d), 0.8).forEach((v, i) => expect(a[i]).toBeCloseTo(v, 12));
    }
  });
  it('sees each point of the street along the ray that leads back to it', () => {
    for (const on of [{ contraction: true, delay: true }, { contraction: false, delay: true }, { contraction: true, delay: false }]) {
      const p = placeInView(2.6, 7, 0.7, on);
      const r = Math.hypot(p.x, p.z);
      const back = streetRay([p.x / r, 0, p.z / r], 0.7, on);
      expect(back[0] / back[2]).toBeCloseTo(2.6 / 7, 10);
    }
  });
  it('repeats without a seam and keeps colours at rest', () => {
    const d = unit([0.5, 0.1, 1]);
    expect(traceStreet([0, 1.35, 1 + STREET], d).map((v) => v.toFixed(9))).toEqual(traceStreet([0, 1.35, 1], d).map((v) => v.toFixed(9)));
    const [r, , b] = shifted([0.9, 0.3, 0.1], 1);
    expect(r).toBeGreaterThan(3 * b);
    const ahead = shifted([0.5, 0.5, 0.5], 2.5);
    const behind = shifted([0.5, 0.5, 0.5], 0.4);
    expect(ahead[2]).toBeGreaterThan(ahead[0]);
    expect(behind[0]).toBeGreaterThan(behind[2]);
    for (const D of [0.07, 14.1]) expect(shifted([1, 1, 1], D).every(Number.isFinite)).toBe(true);
  });
});
describe('a passing body', () => {
  it('looks turned by asin β when seen side on, and the outline agrees', () => {
    expect(Math.abs(apparentTurn(0.85, 0, 8))).toBeCloseTo(terrellAngle(0.85), 12);
    for (const s of [-3000, 0, 2000]) {
      const phi = apparentTurn(0.85, s, 4000);
      for (const [x, y] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5]]) {
        const { seen } = seenOnBody([x, y, 0], 0.85, s, 4000);
        // From very far away only the place across the line of sight matters.
        const r = Math.hypot(s, 4000);
        const across = (a: number, b: number) => (a * 4000 - b * s) / r;
        expect(across(seen[0] - s, seen[1] - 4000)).toBeCloseTo(across(x * Math.cos(phi) - y * Math.sin(phi), x * Math.sin(phi) + y * Math.cos(phi)), 2);
      }
    }
  });
});
