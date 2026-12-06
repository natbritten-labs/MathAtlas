import { describe, expect, it } from 'vitest';
import { DECADES, growthPairs, investmentPairs, pairAxis } from '@/lib/economic-growth/miracles';
import { DEFAULT_AUTOMATION, automationLongRun, simulateAutomation } from '@/lib/economic-growth/future';

describe('decade persistence axes', () => {
  it('keep the default range when every point fits', () => {
    expect(pairAxis([{ code: 'A', name: 'A', x: 0.01, y: 0.02 }], [-0.08, 0.12], 0.02)).toEqual([-0.08, 0.12]);
  });

  it('widen so that no country falls off the chart, for every pair of decades', () => {
    for (let i = 0; i < DECADES.length; i++) {
      for (let j = 0; j < DECADES.length; j++) {
        for (const [pts, base, step] of [
          [growthPairs(i, j), [-0.08, 0.12], 0.02],
          [investmentPairs(i, j), [0, 0.6], 0.1],
        ] as const) {
          const [lo, hi] = pairAxis(pts, base, step);
          expect(lo).toBeLessThanOrEqual(base[0]);
          expect(hi).toBeGreaterThanOrEqual(base[1]);
          for (const p of pts) {
            expect(Math.min(p.x, p.y)).toBeGreaterThanOrEqual(lo);
            expect(Math.max(p.x, p.y)).toBeLessThanOrEqual(hi);
          }
        }
      }
    }
  });
});

describe('automated research in the long run', () => {
  it('is bounded without automation, with growth λn/((1−φ)(1−α))', () => {
    const r = automationLongRun({ ...DEFAULT_AUTOMATION, beta: 0 });
    expect(r.explosive).toBe(false);
    expect(r.growth).toBeCloseTo((0.75 * 0.005) / (0.5 * 0.65), 12);
  });

  it('flags runs that are explosive in theory even when they stay below 30% for 150 years', () => {
    const p = { ...DEFAULT_AUTOMATION, beta: 0.5 };
    expect(automationLongRun(p).explosive).toBe(true);
    expect(simulateAutomation(p, 150).explodedAt).toBeNull();
    expect(automationLongRun({ ...DEFAULT_AUTOMATION, beta: 0.4 }).explosive).toBe(false);
  });

  it('agrees with the simulation whenever the simulation explodes', () => {
    for (const phi of [-0.5, 0, 0.5, 0.95]) {
      for (let b = 0; b <= 0.95; b += 0.05) {
        const p = { ...DEFAULT_AUTOMATION, beta: b, phi };
        if (simulateAutomation(p, 150).explodedAt != null) expect(automationLongRun(p).explosive).toBe(true);
      }
    }
  });
});
