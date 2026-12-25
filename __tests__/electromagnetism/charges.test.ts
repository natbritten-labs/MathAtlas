import { describe, expect, it } from 'vitest';
import { C, EPS0, K_E, MU0 } from '@/lib/electromagnetism/constants';
import { assemblyEnergy, contour, falloff, field, fieldLines, forceOn, potential, strokeField } from '@/lib/electromagnetism/charges';
import { COULOMB_1785, balanceAngle, misfit, strengthFor } from '@/lib/electromagnetism/coulomb';

const nC = 1e-9;

describe('charges', () => {
  it('has constants that agree with one another', () => {
    expect(1 / Math.sqrt(EPS0 * MU0) / C).toBeCloseTo(1, 9);
  });
  it('makes the field the downhill slope of the potential', () => {
    const cs = [{ x: 0.1, y: 0, q: 3 * nC }, { x: -0.1, y: 0.05, q: -2 * nC }];
    const h = 1e-6;
    const [ex, ey] = field(cs, 0.03, 0.2);
    expect(-(potential(cs, 0.03 + h, 0.2) - potential(cs, 0.03 - h, 0.2)) / (2 * h) / ex).toBeCloseTo(1, 5);
    expect(-(potential(cs, 0.03, 0.2 + h) - potential(cs, 0.03, 0.2 - h)) / (2 * h) / ey).toBeCloseTo(1, 5);
  });
  it('obeys Newton’s third law and gives the energy of a pair', () => {
    const cs = [{ x: 0, y: 0, q: nC }, { x: 0.2, y: 0, q: 2 * nC }, { x: 0, y: 0.1, q: -nC }];
    const total = cs.map((_, i) => forceOn(cs, i)).reduce((s, f) => [s[0] + f[0], s[1] + f[1]], [0, 0]);
    expect(Math.hypot(...total)).toBeLessThan(1e-18);
    expect(assemblyEnergy(cs.slice(0, 2)) / ((K_E * 2 * nC * nC) / 0.2)).toBeCloseTo(1, 12);
  });
  it('gives each charge lines in proportion, and joins equal and opposite charges', () => {
    const b = { x0: -0.2, x1: 0.2, y0: -0.12, y1: 0.12 };
    const pair = fieldLines([{ x: -0.05, y: 0, q: nC }, { x: 0.05, y: 0, q: -nC }], b, { unit: nC, perUnit: 12 });
    expect(pair.filter((l) => l.from === 0)).toHaveLength(12);
    expect(pair.filter((l) => l.to === 1)).toHaveLength(12);
    const uneven = fieldLines([{ x: -0.05, y: 0, q: 2 * nC }, { x: 0.05, y: 0, q: -nC }], b, { unit: nC, perUnit: 12 });
    expect(uneven.filter((l) => l.from === 0)).toHaveLength(24);
    expect(fieldLines([{ x: 0, y: 0, q: -nC }], b, { unit: nC, perUnit: 8 })).toHaveLength(8);
    // The stream function of an axial pair, cosθ₁ − cosθ₂, is constant along each line.
    for (const l of pair) {
      const psi = l.points.slice(1, -1).map(([x, y]) => (x + 0.05) / Math.hypot(x + 0.05, y) - (x - 0.05) / Math.hypot(x - 0.05, y));
      expect(Math.max(...psi) - Math.min(...psi)).toBeLessThan(0.01);
    }
  });
  it('falls off as the square, cube and fourth power for one, two and four poles', () => {
    const one = [{ x: 0, y: 0, q: 1 }];
    const two = [{ x: 0.01, y: 0, q: 1 }, { x: -0.01, y: 0, q: -1 }];
    const four = [{ x: 0.01, y: 0, q: 1 }, { x: 0, y: 0.01, q: -1 }, { x: -0.01, y: 0, q: 1 }, { x: 0, y: -0.01, q: -1 }];
    expect(falloff(one, 0.3, 1)).toBeCloseTo(-2, 3);
    expect(falloff(two, 0.3, 1)).toBeCloseTo(-3, 2);
    expect(falloff(four, 0.3, 1)).toBeCloseTo(-4, 2);
  });
  it('finds the field of a charged stroke exactly', () => {
    const n = 20000;
    const pts = Array.from({ length: n }, (_, i) => ({ x: -0.1 + (0.3 * (i + 0.5)) / n, y: 0.02, q: nC / n }));
    const sum = field(pts, 0.05, 0.11);
    const exact = strokeField([-0.1, 0.02], [0.2, 0.02], nC, 0.05, 0.11);
    expect(exact[0]).toBeCloseTo(sum[0], 3);
    expect(exact[1]).toBeCloseTo(sum[1], 3);
  });
  it('traces a circle as a level curve', () => {
    const n = 60;
    const f = Array.from({ length: n * n }, (_, k) => Math.hypot((k % n) - 29.5, Math.floor(k / n) - 29.5));
    const length = contour(f, n, n, 15).reduce((s, [a, b, c, d]) => s + Math.hypot(a - c, b - d), 0);
    expect(length / (2 * Math.PI * 15)).toBeCloseTo(1, 2);
  });
});

describe('Coulomb’s balance', () => {
  it('settles near his readings under an inverse square, and not under other powers', () => {
    const s = strengthFor(2);
    COULOMB_1785.forEach((d) => expect(Math.abs(balanceAngle(d.twist - d.apart, 2, s) - d.apart)).toBeLessThan(1));
    expect(misfit(2)).toBeLessThan(0.1);
    expect(misfit(1)).toBeGreaterThan(0.4);
    expect(misfit(3)).toBeGreaterThan(0.8);
  });
});
