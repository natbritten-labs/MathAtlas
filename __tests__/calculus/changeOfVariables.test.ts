import { describe, expect, it } from 'vitest';
import {
  type Map2,
  cellImageArea,
  cylindricalBoxVolume,
  cylindricalElement,
  numericJacobian,
  shellSums,
  signedArea,
  sphericalBoxVolume,
  sphericalElement,
} from '@/lib/calculus/changeOfVariables';

const polar: Map2 = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
const square: Map2 = (u, v) => [u * u - v * v, 2 * u * v];
const det = (J: number[][]) => J[0][0] * J[1][1] - J[0][1] * J[1][0];

describe('the Jacobian as an area ratio', () => {
  it('the shoelace formula: a counterclockwise unit square has area +1, clockwise −1', () => {
    expect(signedArea([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(1);
    expect(signedArea([[0, 0], [0, 1], [1, 1], [1, 0]])).toBe(-1);
  });

  it('polar coordinates: det J = r and a polar cell has area r̄ Δr Δθ', () => {
    expect(det(numericJacobian(polar, 1.7, 0.4))).toBeCloseTo(1.7, 8);
    const area = cellImageArea(polar, 1, 0.3, 0.2, 0.25, 400);
    expect(area).toBeCloseTo(1.1 * 0.2 * 0.25, 6);
  });

  it('the area ratio of a shrinking cell tends to |det J|, with error proportional to the cell size', () => {
    const [u, v] = [0.7, 0.4];
    const target = 4 * (u * u + v * v);
    const err = (h: number) => Math.abs(cellImageArea(square, u, v, h, h, 64) / (h * h) - target);
    expect(err(1e-3)).toBeLessThan(1e-2);
    const ratio = err(0.02) / err(0.01);
    expect(ratio).toBeGreaterThan(1.8);
    expect(ratio).toBeLessThan(2.2);
  });

  it('a linear map scales every area by its determinant, and reflections flip the sign', () => {
    const L: Map2 = (u, v) => [2 * u + v, -u + 0.5 * v];
    expect(cellImageArea(L, -0.3, 0.2, 0.5, 0.4, 4)).toBeCloseTo(2 * 0.5 * 0.4, 12);
    const flip: Map2 = (u, v) => [v, u];
    expect(cellImageArea(flip, 0, 0, 1, 1, 4)).toBeCloseTo(-1, 12);
  });
});

describe('volume elements in space', () => {
  it('spherical boxes approach ρ² sin φ dρ dφ dθ', () => {
    const exact = sphericalBoxVolume(1.5, 1e-3, 1, 1e-3, 1e-3);
    expect(sphericalElement(1.5, 1e-3, 1, 1e-3, 1e-3) / exact).toBeCloseTo(1, 2);
  });

  it('spherical boxes tile the ball: their volumes add up to 4πR³/3', () => {
    let total = 0;
    const n = 6;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) total += sphericalBoxVolume((2 * i) / n, 2 / n, (Math.PI * j) / n, Math.PI / n, 2 * Math.PI);
    expect(total).toBeCloseTo((4 * Math.PI * 8) / 3, 10);
  });

  it('cylindrical boxes: exact volume r̄ Δr Δθ Δz', () => {
    expect(cylindricalBoxVolume(1, 0.2, 0.5, 0.3)).toBeCloseTo(1.1 * 0.2 * 0.5 * 0.3, 12);
    expect(cylindricalElement(1, 0.2, 0.5, 0.3)).toBeCloseTo(0.03, 12);
  });

  it('shells: 4πρ̄²Δρ summed falls short of 4πR³/3 by πR³/(3n²)', () => {
    for (const n of [1, 5, 40]) {
      const s = shellSums(2, n);
      expect(s[n - 1]).toBeCloseTo((4 * Math.PI * 8) / 3 - (Math.PI * 8) / (3 * n * n), 10);
    }
  });
});
