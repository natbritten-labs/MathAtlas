import { describe, it, expect } from 'vitest';
import {
  vec,
  add,
  norm,
  closureDefect,
  tetrahedronAreaVectors,
  tetrahedronVolumeFromAreas,
  tetrahedronVertices,
  faceAreaVectors,
  cayleyMengerVolume,
} from '@/lib/loop-quantum-gravity/geometry';

const REGULAR_EDGE = 1.7;
const regularVolume = (L: number) => (L * L * L) / (6 * Math.SQRT2);

describe('tetrahedron reconstruction from area vectors', () => {
  it('produces closing area vectors with the requested face areas', () => {
    const vectors = tetrahedronAreaVectors(1, 1, 1, 1, 1.2, 0.7)!;
    expect(vectors).not.toBeNull();
    expect(closureDefect(vectors)).toBeLessThan(1e-12);
    for (const v of vectors) expect(norm(v)).toBeCloseTo(1, 10);
  });

  it('rejects a recoupling label outside the admissible range', () => {
    expect(tetrahedronAreaVectors(1, 1, 1, 1, 2.5, 0)).toBeNull();
    expect(tetrahedronAreaVectors(1, 2, 1, 1, 0.5, 0)).toBeNull();
  });

  it('reproduces the volume of a regular tetrahedron', () => {
    const L = REGULAR_EDGE;
    const faceArea = (Math.sqrt(3) / 4) * L * L;
    // For the regular tetrahedron |A1 + A2| = 2 |A1| cos(theta/2) with the
    // symmetric normals; solve it directly from the known dihedral structure.
    const k = Math.sqrt(2 * faceArea * faceArea * (1 - 1 / 3));
    const vectors = tetrahedronAreaVectors(faceArea, faceArea, faceArea, faceArea, k, Math.PI / 2)!;
    expect(tetrahedronVolumeFromAreas(vectors)).toBeCloseTo(regularVolume(L), 8);
  });

  it('round-trips vertices back to the same area vectors', () => {
    const vectors = tetrahedronAreaVectors(1.3, 0.9, 1.1, 1.0, 1.15, 1.4)!;
    const vertices = tetrahedronVertices(vectors)!;
    expect(vertices).not.toBeNull();
    const recovered = faceAreaVectors(vertices);
    const recoveredNorms = recovered.map(norm).sort((a, b) => a - b);
    const originalNorms = vectors.map(norm).sort((a, b) => a - b);
    recoveredNorms.forEach((n, i) => expect(n).toBeCloseTo(originalNorms[i], 8));
    expect(norm(recovered.reduce(add, vec(0, 0, 0)))).toBeLessThan(1e-10);
  });

  it('agrees with the Cayley-Menger determinant', () => {
    const vectors = tetrahedronAreaVectors(1.3, 0.9, 1.1, 1.0, 1.15, 1.4)!;
    const [p0, p1, p2, p3] = tetrahedronVertices(vectors)!;
    const d = (a: typeof p0, b: typeof p0) => norm(add(a, vec(-b.x, -b.y, -b.z)));
    const viaEdges = cayleyMengerVolume(
      d(p0, p1),
      d(p0, p2),
      d(p0, p3),
      d(p1, p2),
      d(p1, p3),
      d(p2, p3)
    );
    expect(viaEdges).toBeCloseTo(tetrahedronVolumeFromAreas(vectors), 8);
  });
});
