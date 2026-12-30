import { describe, expect, it } from 'vitest';
import { crossing, LIGHT_MAX_T, LIGHT_MIN_T, LIGHT_SIZE, lightTable, logBrightness, roomStars, SPEEDS } from '@/lib/relativity/room';
import { magnitudeShift, restDirection, travellerDoppler, unit, type Vec3 } from '@/lib/relativity/seeing';
import { gamma, properTime } from '@/lib/relativity/minkowski';
import { tripLine } from '@/lib/relativity/trips';

describe('the light in the hall', () => {
  it('brightens a shifted star as the starship lesson says', () => {
    for (const [kelvin, D] of [[2500, 2], [6000, 0.6], [9000, 4]]) {
      // The lesson looks at 555 nm only, and also counts the smaller patch of sky
      const gain = Math.exp(logBrightness(kelvin * D) - logBrightness(kelvin));
      expect(-2.5 * Math.log10(gain / D ** 2)).toBeCloseTo(magnitudeShift(kelvin, D), 0);
    }
  });
  it('shifts a black body into a black body: B(λ, DT) = D⁵ B(Dλ, T)', () => {
    const planck = (nm: number, T: number) => nm ** -5 / Math.expm1(14_387_769 / (nm * T));
    for (const D of [0.3, 2, 14]) expect(planck(550, 2500 * D) / (D ** 5 * planck(550 * D, 2500))).toBeCloseTo(1, 10);
  });
  it('goes from red through white to blue, and always gets brighter', () => {
    const table = lightTable();
    const at = (T: number) => {
      const i = Math.round(((LIGHT_SIZE - 1) * Math.log(T / LIGHT_MIN_T)) / Math.log(LIGHT_MAX_T / LIGHT_MIN_T));
      return [...table.slice(4 * i, 4 * i + 4)];
    };
    expect(table.every(Number.isFinite)).toBe(true);
    expect(at(900)[0]).toBe(1);
    expect(at(900)[2]).toBeLessThan(0.02);
    expect(Math.min(...at(6500).slice(0, 3))).toBeGreaterThan(0.9);
    expect(at(30_000)[2]).toBe(1);
    expect(at(30_000)[0]).toBeLessThan(0.6);
    for (let i = 1; i < LIGHT_SIZE; i++) expect(table[4 * i + 3]).toBeGreaterThan(table[4 * i - 1]);
  });
});

describe('the flight', () => {
  it('uses one factor for the change of colour and the change of size, as the shader does', () => {
    for (const d of [[0.3, 0.2, 0.9], [-0.7, 0.1, -0.5]] as Vec3[]) {
      const n = unit(d);
      const beta = 0.99;
      const D = 1 / (gamma(beta) * (1 - beta * n[2]));
      expect(D).toBeCloseTo(travellerDoppler(Math.acos(n[2]), beta), 10);
      // Two rays a little apart are D times as far apart in the hall
      const [a, b] = [n, unit([n[0] + 1e-5, n[1], n[2]])];
      const apart = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      expect(apart(restDirection(a, beta), restDirection(b, beta)) / apart(a, b)).toBeCloseTo(D, 3);
    }
  });
  it('shows what you have passed in front of you', () => {
    const seen = unit([0.6, 0, 0.8]);
    expect(restDirection(seen, 0.5)[2]).toBeGreaterThan(0);
    expect(restDirection(seen, 0.99)[2]).toBeLessThan(0);
  });
  it('gives the times of a journey that the twins lesson gives', () => {
    for (const beta of SPEEDS.slice(1)) {
      const { theirs, yours } = crossing(100, beta);
      expect(theirs * beta).toBeCloseTo(100, 10);
      expect(yours).toBeCloseTo(properTime(tripLine([{ beta, duration: theirs }])), 8);
    }
  });
  it('fills the sky evenly', () => {
    const stars = roomStars(3000);
    for (const { dir } of stars) expect(Math.hypot(...dir)).toBeCloseTo(1, 10);
    const middle = [0, 1, 2].map((k) => stars.slice(-3000).reduce((s, { dir }) => s + dir[k], 0) / 3000);
    expect(Math.hypot(...middle)).toBeLessThan(0.05);
  });
});
