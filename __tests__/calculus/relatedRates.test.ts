import { describe, expect, it } from 'vitest';
import { astroidPoints, fillRate, heightForVolume, ladderState, volumeTable } from '@/lib/calculus/relatedRates';

describe('the sliding ladder', () => {
  it('gives the textbook answer for a 5 m ladder with its foot 3 m out', () => {
    const s = ladderState(5, 3, 0.5);
    expect(s.y).toBe(4);
    expect(s.dydt).toBeCloseTo(-0.375, 12);
  });

  it('matches a finite difference of y(t), including the acceleration', () => {
    const L = 4;
    const v = 0.7;
    const y = (t: number) => Math.sqrt(L * L - (1 + v * t) ** 2);
    const h = 1e-4;
    const t = 2;
    const s = ladderState(L, 1 + v * t, v);
    expect(s.dydt).toBeCloseTo((y(t + h) - y(t - h)) / (2 * h), 6);
    expect(s.d2ydt2).toBeCloseTo((y(t + h) - 2 * y(t) + y(t - h)) / (h * h), 3);
  });

  it('every ladder position touches the astroid', () => {
    const L = 3;
    for (const [x, y] of astroidPoints(L, 12)) expect(x ** (2 / 3) + y ** (2 / 3)).toBeCloseTo(L ** (2 / 3), 10);
    // the ladder with its foot at L cos θ is tangent to the astroid at (L cos³θ, L sin³θ)
    const theta = 0.6;
    const [ax, ay] = [L * Math.cos(theta) ** 3, L * Math.sin(theta) ** 3];
    expect(ax / (L * Math.cos(theta)) + ay / (L * Math.sin(theta))).toBeCloseTo(1, 12);
  });
});

describe('filling a vessel', () => {
  it('integrates the volume of a cone and a sphere exactly', () => {
    const R = 1;
    const H = 3;
    const cone = volumeTable((h) => (R * h) / H, H, 300);
    expect(cone[300]).toBeCloseTo((Math.PI * R * R * H) / 3, 12);
    expect(cone[150]).toBeCloseTo((Math.PI * R * R * 1.5 ** 3) / (3 * H * H), 12);
    const sphere = volumeTable((h) => Math.sqrt(Math.max(0, h * (2 - h))), 2, 400);
    expect(sphere[400]).toBeCloseTo((4 / 3) * Math.PI, 12);
  });

  it('inverts volume to depth: a cone fills as the cube root of time', () => {
    const H = 3;
    const table = volumeTable((h) => h / H, H, 1200);
    const Q = 0.1;
    for (const t of [1, 5, 20]) {
      const exact = Math.cbrt((3 * H * H * Q * t) / Math.PI);
      expect(heightForVolume(table, H, Q * t)).toBeCloseTo(exact, 4);
    }
    expect(heightForVolume(table, H, 1e9)).toBe(H);
  });

  it('has dh/dt = Q/A(h)', () => {
    expect(fillRate(() => 2, 1, Math.PI)).toBeCloseTo(0.25, 12);
    expect(fillRate((h) => h, 0, 1)).toBe(Infinity);
  });
});
