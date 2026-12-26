import { describe, expect, it } from 'vitest';
import { facets } from '@/lib/polytopes/hull';
import { bend, countHangings, counts, fan, fromWord, isConvex, missingAngles, nameOf, platonic, ring, sweep, volume } from '@/lib/polytopes/solids';
import { recipe, toOrder } from '@/lib/polytopes/puzzles';
import { direction, dist, dot, norm, random } from '@/lib/polytopes/vec';

describe('solids made to order', () => {
  it('reaches every pair of counts that Steinitz allows, and no other', () => {
    for (let V = 4; V <= 14; V++) for (let F = 4; F <= 14; F++) {
      const m = toOrder(V, F);
      expect(!!m).toBe(V <= 2 * F - 4 && F <= 2 * V - 4);
      expect(!!m).toBe(!!recipe(V, F));
      if (!m) continue;
      const c = counts(m);
      expect([V, F, c.V, c.F, c.V - c.E + c.F]).toEqual([c.V, c.F, V, F, 2]);
      expect(bend(m)).toBeLessThan(1e-6);
      expect(facets(m.points, 1e-5)).toHaveLength(F);
      expect(isConvex(m, 1e-3)).toBe(true);
    }
  }, 60000);
  it('reads Conway’s words', () => {
    const names = ['tI', 'eC', 'daC', 'sC', 'kD', 'taD', 'dsD', 'tT', 'eD', 'daD'].map((w) => nameOf(fromWord(w))?.name);
    expect(names).toEqual(['truncated icosahedron', 'rhombicuboctahedron', 'rhombic dodecahedron', 'snub cube', 'pentakis dodecahedron', 'truncated icosidodecahedron', 'pentagonal hexecontahedron', 'truncated tetrahedron', 'rhombicosidodecahedron', 'rhombic triacontahedron']);
  });
  it('counts the ways to cut a solid open', () => {
    expect(Math.round(countHangings(platonic('tetrahedron')))).toBe(16);
    expect(Math.round(countHangings(platonic('cube')))).toBe(384);
    expect(Math.round(countHangings(platonic('octahedron')))).toBe(384);
    expect(Math.round(countHangings(platonic('dodecahedron')))).toBe(5184000);
  });
});
describe('folding round a corner', () => {
  it('keeps the angles and closes', () => {
    const a = Math.PI / 3;
    for (const t of [0, 0.4, 1]) {
      const f = fan(a, 5, t)!;
      for (let i = 0; i < 5; i++) expect(dot(f[i], f[i + 1])).toBeCloseTo(Math.cos(a), 12);
      f.forEach((v) => expect(norm(v)).toBeCloseTo(1, 12));
    }
    const shut = fan(a, 5, 1)!;
    expect(dist(shut[0], shut[5])).toBeLessThan(1e-9);
    expect(fan(a, 7, 0.5)).toBeNull();
  });
});
describe('sweeping and rings', () => {
  it('gives 1 at the bottom, 1 at the top and 0 between for solids without dents', () => {
    const rnd = random(3);
    for (const w of ['C', 'tI', 'sC', 'daD']) {
      const s = sweep(fromWord(w), direction(3, rnd)).map((v) => 1 - v.edges + v.faces);
      expect(s[0]).toBe(1);
      expect(s[s.length - 1]).toBe(1);
      expect(s.slice(1, -1).every((v) => v === 0)).toBe(true);
    }
  });
  it('gives 0 in all for a ring', () => {
    const m = ring();
    const c = counts(m);
    expect(c).toEqual({ V: 16, E: 32, F: 16 });
    expect(volume(m)).toBeCloseTo((4 - 0.81) * 0.72, 9);
    expect(missingAngles(m).reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
    expect(sweep(m, direction(3, random(5))).reduce((s, v) => s + 1 - v.edges + v.faces, 0)).toBe(0);
  });
});
