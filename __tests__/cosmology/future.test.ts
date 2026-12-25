import { describe, expect, it } from 'vitest';
import { apartBefore, evaporates, horizonThen, lookAt, makeStars, ourTimeline, ripTime, rundown, sizeIn } from '@/lib/cosmology/future';

describe('the sky of the future', () => {
  const T = ourTimeline();
  it('has a horizon near 17 billion light years that settles at 1/H', () => {
    expect(horizonThen(T, 1)).toBeCloseTo(16.7, 0);
    expect(horizonThen(T, 1000)).toBeCloseTo(977.792 / (67.36 * Math.sqrt(0.6846)), 1);
  });
  it('shows galaxies redder and fainter, never crossing the horizon', () => {
    const now = lookAt(T, 1, 1);
    expect(now.z).toBeCloseTo(0.07, 2);
    const views = [0, 20, 50, 100, 150].map((t) => lookAt(T, 1, sizeIn(T, t)));
    views.slice(1).forEach((v, i) => {
      expect(v.z).toBeGreaterThan(views[i].z);
      expect(v.light).toBeLessThan(views[i].light);
      expect(v.left).toBeGreaterThan(views[i].left);
    });
    // The light that arrives latest left when the galaxy crossed the horizon.
    const crossed = views[4].left;
    const a = sizeIn(T, crossed);
    expect(a * 1).toBeLessThan(horizonThen(T, a) + 0.05);
    expect(lookAt(T, 46, 1).arrived).toBe(false);
  });
});
describe('other endings', () => {
  it('rips when Caldwell and colleagues say so', () => {
    // Their example, with w = −1.5, matter 0.3 and H0 = 70, gives 22 billion years; 60 million years before it the Milky Way goes.
    expect(ripTime(-1.5, 0.3) * (67.36 / 70)).toBeCloseTo(22, 0);
    expect(apartBefore(230, -1.5)).toBeGreaterThan(40);
    expect(apartBefore(230, -1.5)).toBeLessThan(80);
    expect(ripTime(-1)).toBe(Infinity);
  });
  it('collapses if dark energy runs down, sooner on steeper slopes', () => {
    const [slow, fast] = [rundown(0.8), rundown(1.2)];
    expect(slow.end).not.toBeNull();
    expect(fast.end!).toBeLessThan(slow.end!);
    expect(fast.w).toBeGreaterThan(slow.w);
    expect(slow.w).toBeGreaterThan(-1);
    // The time left by the speed of shrinking, against the clock itself.
    const i = slow.a.findIndex((a, j) => slow.h[j] < 0 && a < 0.02);
    expect(1 / (3 * Math.abs(slow.h[i])) / (slow.end! - slow.t[i])).toBeCloseTo(1, 1);
    // No slope: the standard age, 0.95/H0.
    expect(-rundown(0.0001).t[0]).toBeCloseTo(0.951, 1);
  });
  it('lets small stars outlive large ones, and black holes everything', () => {
    const s = makeStars(3000, 1);
    expect(s.every((v) => v.mass >= 0.079 && v.mass <= 61)).toBe(true);
    expect(s.filter((v) => v.mass < 0.5).length / s.length).toBeGreaterThan(0.65);
    expect(Math.log10(evaporates(1e11))).toBeCloseTo(100.3, 0);
  });
});
