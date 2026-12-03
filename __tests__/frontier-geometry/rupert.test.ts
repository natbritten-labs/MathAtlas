import { describe, it, expect } from 'vitest';
import {
  CUBE_NIEUWLAND,
  SOLIDS,
  bestNieuwland,
  convexHull,
  fitScale,
  mulberry32,
  nieuwland,
  noperthedronVertices,
  randomOrientation,
  type Vec2,
} from '@/lib/frontier-geometry/rupert';
import { RUPERT_CUBE_ORIENTATION } from '@/lib/frontier-geometry/rupert-presets';

describe('the Noperthedron', () => {
  const vertices = noperthedronVertices();

  it('has 90 distinct vertices, all within the unit ball', () => {
    expect(vertices).toHaveLength(90);
    for (let i = 0; i < vertices.length; i++) {
      const r = Math.hypot(...vertices[i]);
      expect(r).toBeLessThanOrEqual(1 + 1e-12);
      expect(r).toBeGreaterThan(0.98);
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(
          vertices[i][0] - vertices[j][0],
          vertices[i][1] - vertices[j][1],
          vertices[i][2] - vertices[j][2]
        );
        expect(d).toBeGreaterThan(1e-3);
      }
    }
  });

  it('puts C₁ exactly on the unit sphere, as the paper states', () => {
    expect(Math.hypot(...vertices[0])).toBeCloseTo(1, 12);
  });

  it('is point-symmetric', () => {
    for (const v of vertices) {
      const hasOpposite = vertices.some(
        (w) => Math.hypot(v[0] + w[0], v[1] + w[1], v[2] + w[2]) < 1e-12
      );
      expect(hasOpposite).toBe(true);
    }
  });

  it('never lets a shadow pass through itself in a random search', () => {
    const { scale } = bestNieuwland(vertices, 7, 6, 250);
    expect(scale).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe('shadow fitting', () => {
  it('scales a square into itself at exactly 1', () => {
    const sq: Vec2[] = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
    const hull = convexHull(sq);
    expect(fitScale(hull, hull)).toBeCloseTo(1, 12);
  });

  it('fits a square turned 45° at 1/√2', () => {
    const sq = convexHull([
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]);
    const diamond = convexHull([
      [Math.SQRT2, 0],
      [0, Math.SQRT2],
      [-Math.SQRT2, 0],
      [0, -Math.SQRT2],
    ]);
    expect(fitScale(sq, diamond)).toBeCloseTo(1 / Math.SQRT2, 12);
  });

  it('gives the same orientation pair a Nieuwland number of 1', () => {
    const rand = mulberry32(3);
    for (let i = 0; i < 20; i++) {
      const o = randomOrientation(rand);
      const same = { ...o, theta2: o.theta1, phi2: o.phi1, alpha: 0 };
      expect(nieuwland(SOLIDS.dodecahedron.vertices, same)).toBeCloseTo(1, 9);
    }
  });
});

describe('Prince Rupert’s cube', () => {
  it('passes through itself at the stored orientation, near Nieuwland’s constant', () => {
    const s = nieuwland(SOLIDS.cube.vertices, RUPERT_CUBE_ORIENTATION);
    expect(s).toBeGreaterThan(1.06);
    expect(s).toBeLessThanOrEqual(CUBE_NIEUWLAND + 1e-9);
  });

  it('is found by the search the demo runs', () => {
    const { scale } = bestNieuwland(SOLIDS.cube.vertices, 1, 8, 300);
    expect(scale).toBeGreaterThan(1.03);
  });

  it.each(['octahedron', 'dodecahedron', 'icosahedron'] as const)(
    'finds a passage for the %s too',
    (id) => {
      const { scale } = bestNieuwland(SOLIDS[id].vertices, 2, 10, 300);
      expect(scale).toBeGreaterThan(1.001);
    }
  );
});
