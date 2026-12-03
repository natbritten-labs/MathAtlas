import { describe, expect, it } from 'vitest';
import { marchingTetrahedra, meshArea, meshVolume, sampleGrid } from '@/lib/calculus/marching';

describe('marching tetrahedra', () => {
  const grid = sampleGrid((x, y, z) => x * x + y * y + z * z, [-1.5, -1.5, -1.5], [1.5, 1.5, 1.5], 40);

  it('recovers the area and volume of a sphere', () => {
    const mesh = marchingTetrahedra(grid, 1);
    expect(mesh.triangles).toBeGreaterThan(1000);
    expect(mesh.triangles).toBeLessThan(200000);
    expect(meshArea(mesh) / (4 * Math.PI)).toBeCloseTo(1, 1);
    expect(Math.abs(meshArea(mesh) / (4 * Math.PI) - 1)).toBeLessThan(0.03);
    // orientation is outward, so the signed volume is positive
    expect(Math.abs(meshVolume(mesh) / ((4 / 3) * Math.PI) - 1)).toBeLessThan(0.02);
  });

  it('scales with the level: radius √c', () => {
    const mesh = marchingTetrahedra(grid, 0.49);
    expect(Math.abs(meshVolume(mesh) / ((4 / 3) * Math.PI * 0.343) - 1)).toBeLessThan(0.03);
  });

  it('puts every vertex on the surface and points normals outwards', () => {
    const mesh = marchingTetrahedra(grid, 1);
    const p = mesh.positions;
    for (let i = 0; i < p.length; i += 3) {
      const r = Math.hypot(p[i], p[i + 1], p[i + 2]);
      expect(Math.abs(r - 1)).toBeLessThan(0.02);
      const radial = (p[i] * mesh.normals[i] + p[i + 1] * mesh.normals[i + 1] + p[i + 2] * mesh.normals[i + 2]) / r;
      expect(radial).toBeGreaterThan(0.95);
    }
  });

  it('finds nothing when the level is out of range, and the area of a torus', () => {
    expect(marchingTetrahedra(grid, 10).triangles).toBe(0);
    const torus = sampleGrid((x, y, z) => (Math.hypot(x, y) - 1) ** 2 + z * z, [-1.6, -1.6, -0.6], [1.6, 1.6, 0.6], 48);
    const mesh = marchingTetrahedra(torus, 0.16);
    // area of a torus: 4π²Rr with R = 1, r = 0.4
    expect(Math.abs(meshArea(mesh) / (4 * Math.PI ** 2 * 0.4) - 1)).toBeLessThan(0.04);
  });
});
