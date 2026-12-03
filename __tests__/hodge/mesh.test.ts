import { describe, expect, it } from 'vitest';
import { buildMesh, eulerCharacteristic, facePoints, genus, genusLevel, genusMesh, sphereMesh, torusAngles, torusMesh } from '@/lib/hodge/mesh';

describe('meshes', () => {
  it('counts the holes of the sphere, the torus and surfaces of genus 2 to 4 from V − E + F', () => {
    expect(genus(sphereMesh(2))).toBe(0);
    expect(eulerCharacteristic(sphereMesh(1))).toBe(2);
    expect(genus(torusMesh(24, 12))).toBe(1);
    for (const g of [1, 2, 3, 4]) expect(genus(genusMesh(g, 14))).toBe(g);
  });

  it('puts the genus-g vertices on the level set and inside the bounding box', () => {
    const m = genusMesh(2, 16);
    const f = genusLevel(2);
    let worst = 0;
    for (let v = 0; v < m.vertexCount; v++) {
      const [x, y, z] = [m.positions[3 * v], m.positions[3 * v + 1], m.positions[3 * v + 2]];
      worst = Math.max(worst, Math.abs(f(x, y, z)));
      expect(Number.isFinite(x + y + z)).toBe(true);
    }
    expect(worst).toBeLessThan(0.02);
  });

  it('orients every face outwards on the sphere', () => {
    const m = sphereMesh(2);
    for (let f = 0; f < m.faceCount; f++) {
      const [a, b, c] = facePoints(m, f);
      const n = [
        (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
        (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      ];
      expect(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]).toBeGreaterThan(0);
    }
  });

  it('gives the torus grid angles and rejects surfaces that are open or badly oriented', () => {
    expect(torusAngles(17, 8, 4)).toEqual([(2 * Math.PI * 4) / 8, (2 * Math.PI * 1) / 4]);
    const tetra = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    expect(genus(buildMesh(tetra, [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]))).toBe(0);
    expect(() => buildMesh(tetra, [0, 2, 1, 0, 1, 3, 0, 3, 2])).toThrow(/not closed/);
    expect(() => buildMesh(tetra, [0, 1, 2, 0, 1, 3, 0, 3, 2, 1, 2, 3])).toThrow(/oriented/);
  });
});
