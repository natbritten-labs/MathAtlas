import { describe, expect, it } from 'vitest';
import {
  PROJECTIVE,
  SPHERE,
  TORUS,
  compact,
  connectedSum,
  counts,
  edgesOf,
  flipEdge,
  isClosedSurface,
  isConnected,
  isOrientable,
  layout,
  splitEdge,
  subdivideTriangle,
  surfaceName,
  type Triangulation,
} from '@/lib/topology/triangulation';

const describeT = (t: Triangulation) => {
  const c = counts(t);
  return { ...c, orientable: isOrientable(t), closed: isClosedSurface(t), name: surfaceName(c.chi, isOrientable(t)) };
};

describe('the minimal triangulations', () => {
  it('tetrahedron: 4 − 6 + 4 = 2, a sphere', () => {
    expect(describeT(SPHERE)).toEqual({ V: 4, E: 6, F: 4, chi: 2, orientable: true, closed: true, name: 'sphere' });
  });
  it('the seven-vertex torus: 7 − 21 + 14 = 0, every pair of vertices joined', () => {
    expect(describeT(TORUS)).toEqual({ V: 7, E: 21, F: 14, chi: 0, orientable: true, closed: true, name: 'torus' });
  });
  it('the six-vertex projective plane: 6 − 15 + 10 = 1, non-orientable', () => {
    expect(describeT(PROJECTIVE)).toEqual({ V: 6, E: 15, F: 10, chi: 1, orientable: false, closed: true, name: 'projective plane' });
  });
});

describe('moves that keep the surface', () => {
  for (const [name, t] of [
    ['sphere', SPHERE],
    ['torus', TORUS],
    ['projective plane', PROJECTIVE],
  ] as const) {
    it(`subdividing, splitting and flipping keep χ and orientability on the ${name}`, () => {
      const before = describeT(t);
      let cur = t;
      for (let k = 0; k < 12; k++) {
        cur = subdivideTriangle(cur, (k * 7) % cur.tris.length);
        const [a, b] = edgesOf(cur)[(k * 5) % edgesOf(cur).length];
        cur = splitEdge(cur, a, b);
        for (const [p, q] of edgesOf(cur)) {
          const f = flipEdge(cur, p, q);
          if (f) {
            cur = f;
            break;
          }
        }
        const d = describeT(cur);
        expect(d.closed).toBe(true);
        expect(d.chi).toBe(before.chi);
        expect(d.orientable).toBe(before.orientable);
      }
      expect(counts(cur).V).toBe(counts(t).V + 24);
    });
  }

  it('refuses flips that would break the triangulation', () => {
    // In the tetrahedron every edge flip would duplicate an edge.
    for (const [a, b] of edgesOf(SPHERE)) expect(flipEdge(SPHERE, a, b)).toBeNull();
  });
});

describe('connected sums', () => {
  it('χ(S # T) = χ(S) + χ(T) − 2', () => {
    const pairs: [Triangulation, Triangulation, string][] = [
      [TORUS, TORUS, 'genus 2 surface (2 tori joined)'],
      [PROJECTIVE, PROJECTIVE, 'Klein bottle'],
      [TORUS, PROJECTIVE, '3 projective planes joined'],
      [SPHERE, TORUS, 'torus'],
    ];
    for (const [s, t, name] of pairs) {
      const sum = connectedSum(s, t, 1, 2);
      const d = describeT(sum);
      expect(d.closed).toBe(true);
      expect(isConnected(sum)).toBe(true);
      expect(d.chi).toBe(counts(s).chi + counts(t).chi - 2);
      expect(d.name).toBe(name);
    }
  });

  it('three tori joined have genus 3 and stay valid after compacting', () => {
    const g3 = compact(connectedSum(connectedSum(TORUS, TORUS), TORUS, 5, 3));
    expect(describeT(g3).name).toBe('genus 3 surface (3 tori joined)');
    expect(Math.max(...g3.tris.flat())).toBe(g3.n - 1);
  });
});

describe('the drawing layout', () => {
  it('places every vertex inside the frame, finitely, and quickly at the size cap', () => {
    let big = TORUS;
    while (big.tris.length < 230) big = subdivideTriangle(big, (big.n * 7) % big.tris.length);
    const t0 = performance.now();
    const pos = layout(big);
    expect(performance.now() - t0).toBeLessThan(1500);
    for (const p of pos.values()) for (const x of p) expect(Math.abs(x)).toBeLessThanOrEqual(1 + 1e-9);
    expect(pos.size).toBe(counts(big).V);
  });
});
