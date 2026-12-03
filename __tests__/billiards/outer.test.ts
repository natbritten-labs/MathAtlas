import { describe, it, expect } from 'vitest';
import {
  SCHWARTZ_POINT,
  kiteOrbit,
  kiteStep,
  kiteVertices,
  outerOrbit,
  outerPeriod,
  outerStep,
  regularPolygon,
  surdSign,
} from '@/lib/billiards/outer';

describe('outer billiards', () => {
  it('jumps by a half-turn about a vertex', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const p = { x: 2.3, y: -0.4 };
    const q = outerStep(square, p)!;
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    expect(square.some((v) => Math.hypot(v.x - mid.x, v.y - mid.y) < 1e-12)).toBe(true);
  });

  it('makes every orbit periodic for a lattice polygon', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    for (const p of [
      { x: 2.3, y: -0.4 },
      { x: 5.71, y: 3.13 },
      { x: -7.2, y: 0.55 },
    ])
      expect(outerPeriod(square, p, 10000)).toBeGreaterThan(0);
  });

  it('stays bounded around the regular pentagon', () => {
    const orbit = outerOrbit(regularPolygon(5), { x: 3.1234, y: 0.2718 }, 20000);
    expect(orbit.length).toBe(20001);
    expect(Math.max(...orbit.map((p) => Math.hypot(p.x, p.y)))).toBeLessThan(20);
  });

  it('compares surds exactly', () => {
    expect(surdSign({ m: 9, q: -4 })).toBe(1); // 9 > 4√5 ≈ 8.94
    expect(surdSign({ m: -9, q: 4 })).toBe(-1);
    expect(surdSign({ m: 2, q: -1 })).toBe(-1); // 2 < √5
    expect(surdSign({ m: 0, q: 0 })).toBe(0);
  });

  it('agrees with floating point on the Penrose kite away from singular lines', () => {
    const kite = kiteVertices();
    const float = kite.map((v) => ({ x: (v.x.m + v.x.q * Math.sqrt(5)) / 2, y: v.y }));
    let p = SCHWARTZ_POINT;
    for (let k = 0; k < 50; k++) {
      const next = kiteStep(kite, p)!;
      const pf = { x: (p.x.m + p.x.q * Math.sqrt(5)) / 2, y: p.y };
      const qf = outerStep(float, pf)!;
      expect((next.x.m + next.x.q * Math.sqrt(5)) / 2).toBeCloseTo(qf.x, 9);
      expect(next.y).toBe(qf.y);
      p = next;
    }
  });

  it('follows Schwartz’s orbit ever further out', () => {
    const { records, returnedAt } = kiteOrbit(SCHWARTZ_POINT, 2_000_000, 1_000_000);
    expect(returnedAt).toBe(0);
    // The orbit never gets stuck on a singular line, and keeps setting records.
    expect(records[records.length - 1].radius).toBeGreaterThan(400);
    expect(records[records.length - 1].step).toBeGreaterThan(1_000_000);
  });
});
