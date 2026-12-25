import { describe as suite, expect, it } from 'vitest';
import { group, cyclic, semidirect } from '@/lib/group-theory/catalogue';
import { times, type FiniteGroup } from '@/lib/group-theory/finite';
import { Springs, spectral, type Link } from '@/lib/group-theory/layout';
import { fold, geometryOf, insideTriangle, mirrors, reflect, side, triangles } from '@/lib/group-theory/mirrors';
import { seeded } from '@/lib/group-theory/perm';
import { unit, type Vec } from '@/lib/group-theory/solids';

const linksOf = (G: FiniteGroup): Link[] => G.gens.flatMap((s, i) => Array.from({ length: G.n }, (_, a): Link => [a, times(G, a, s), i]));

suite('laying out diagrams', () => {
  it('keeps vertices apart and finite', () => {
    for (const G of [cyclic(1), cyclic(2), cyclic(12), group('S_4'), group('Q_8'), group('A_5'), semidirect(7, 3, 2)]) {
      const s = new Springs(G.n, linksOf(G), spectral(G.n, linksOf(G))).settle(200);
      expect([...s.pos].every(Number.isFinite)).toBe(true);
      let least = Infinity;
      for (let i = 0; i < G.n; i++) for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(...[0, 1, 2].map((d) => s.pos[3 * i + d] - s.pos[3 * j + d])));
      expect(least).toBeGreaterThan(0.4);
    }
  });
  it('draws a cycle as a round ring', () => {
    const G = cyclic(12);
    const s = new Springs(12, linksOf(G), spectral(12, linksOf(G))).settle(300);
    const r = Array.from({ length: 12 }, (_, i) => Math.hypot(...s.pos.slice(3 * i, 3 * i + 3)));
    expect(Math.max(...r) / Math.min(...r)).toBeLessThan(1.05);
  });
});

suite('three mirrors', () => {
  const cases: [number, number, number][] = [[2, 3, 3], [2, 3, 4], [2, 3, 5], [2, 2, 6], [2, 4, 4], [2, 3, 6], [3, 3, 3], [2, 3, 7], [3, 4, 5], [2, 5, 5], [7, 7, 7]];
  it.each(cases)('(%i, %i, %i) meet at the right angles and fold everything in', (p, q, r) => {
    const m = mirrors(p, q, r);
    const inner = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + m.k * a[2] * b[2];
    const [a, b, c] = m.normals;
    expect(inner(a, b)).toBeCloseTo(-Math.cos(Math.PI / p), 9);
    expect(inner(b, c)).toBeCloseTo(-Math.cos(Math.PI / q), 9);
    expect(inner(c, a)).toBeCloseTo(-Math.cos(Math.PI / r), 9);
    const middle = insideTriangle(m);
    for (let i = 0; i < 3; i++) expect(side(m, i, middle)).toBeGreaterThan(0);
    const random = seeded(8);
    for (let k = 0; k < 60; k++) {
      let v: Vec;
      const [x, y] = [1.6 * random() - 0.8, 1.6 * random() - 0.8];
      if (m.k === 1) v = unit([random() - 0.5, random() - 0.5, random() - 0.5]);
      else if (m.k === 0) v = [6 * x, 6 * y, 1];
      else {
        const s = Math.min(0.94, Math.hypot(x, y)) / (Math.hypot(x, y) || 1);
        const d = 1 - s * s * (x * x + y * y);
        v = [(2 * s * x) / d, (2 * s * y) / d, (2 - d) / d];
      }
      const f = fold(m, v);
      expect(f.done).toBe(true);
      for (let i = 0; i < 3; i++) expect(side(m, i, f.point)).toBeGreaterThan(-1e-6);
      // Undoing the reflections brings the point back.
      const back = [...f.word].reverse().reduce<Vec>((u, i) => reflect(m, i, u), f.point);
      back.forEach((t, i) => expect(t).toBeCloseTo(v[i], 4));
    }
  });
  it('sorts the geometries and counts triangles on the sphere', () => {
    expect(cases.map((c) => geometryOf(...c))).toEqual(['sphere', 'sphere', 'sphere', 'sphere', 'plane', 'plane', 'plane', 'hyperbolic', 'hyperbolic', 'hyperbolic', 'hyperbolic']);
    expect(cases.slice(0, 5).map((c) => triangles(...c))).toEqual([24, 48, 120, 24, null]);
  });
});
