import { describe, it, expect } from 'vitest';
import { RATIONAL_POLYGONS, directionOrbit, unfoldedSurface } from '@/lib/billiards/rational';

const byName = (name: string) => RATIONAL_POLYGONS.find((p) => p.name === name)!;

describe('unfolding rational polygons', () => {
  it('gives the known genera', () => {
    expect(unfoldedSurface(byName('Square').angles).genus).toBe(1);
    expect(unfoldedSurface(byName('Equilateral triangle').angles).genus).toBe(1);
    expect(unfoldedSurface(byName('30–60–90 triangle').angles).genus).toBe(1);
    expect(unfoldedSurface(byName('L-shaped room').angles).genus).toBe(2);
    expect(unfoldedSurface(byName('Golden triangle').angles).genus).toBe(2);
    expect(unfoldedSurface(byName('Regular pentagon').angles).genus).toBe(6);
    expect(unfoldedSurface(byName('Heptagonal triangle').angles).genus).toBe(3);
  });

  it('lists angles that add up to a polygon', () => {
    for (const poly of RATIONAL_POLYGONS) {
      const sum = poly.angles.reduce((s, [m, n]) => s + m / n, 0);
      expect(sum).toBeCloseTo(poly.vertices.length - 2, 12);
    }
  });

  it('sends a ball in exactly 2N directions', () => {
    for (const poly of RATIONAL_POLYGONS) {
      const { N } = unfoldedSurface(poly.angles);
      expect(directionOrbit(poly.vertices, 0.123).length).toBe(2 * N);
    }
  });

  it('never closes up for an irrational angle', () => {
    const verts = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: Math.cos(1), y: Math.sin(1) },
    ];
    expect(directionOrbit(verts, 0.1, 300).length).toBe(300);
  });
});
