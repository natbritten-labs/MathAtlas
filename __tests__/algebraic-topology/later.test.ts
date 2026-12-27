import { describe, expect, it } from 'vitest';
import { boundarySquaredIsZero, homology } from '@/lib/algebraic-topology/algebra';
import { countDrawing, regionMap, type Dot } from '@/lib/algebraic-topology/doodle';
import { flowLines } from '@/lib/algebraic-topology/flow';
import { cubesOf, PRESETS, sidesOf, triangleOf } from '@/lib/algebraic-topology/impossible';
import { heights, reeb } from '@/lib/algebraic-topology/morse';
import { fieldsOnSphere, orderOfStem, STABLE, stableFrom, UNSTABLE } from '@/lib/algebraic-topology/stems';
import { KINDS, makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { unit } from '@/lib/polytopes/vec';

const product = (v: readonly number[]) => v.reduce((a, b) => a * (b || 1), 1);
describe('homotopy groups of spheres', () => {
  it('the unstable table settles down to the stable one', () => {
    UNSTABLE.forEach((row, k) => {
      expect(row).toHaveLength(12);
      row.forEach((g, i) => {
        if (i + 1 < stableFrom(k)) return;
        expect(product(g)).toBe(orderOfStem(k));
        expect(g.includes(0)).toBe(k === 0);
      });
    });
  });
  it('infinite groups sit exactly where Serre says', () => {
    UNSTABLE.forEach((row, k) => row.forEach((g, i) => {
      const n = i + 1;
      expect(g.includes(0)).toBe(k === 0 || (n % 2 === 0 && k === n - 1));
    }));
  });
  it('the image of J has the order given by Bernoulli numbers', () => {
    // Denominators of B₂ₘ/4m for m = 1, 2, …
    [24, 240, 504, 480, 264, 65520, 24, 16320, 28728, 13200, 552, 131040].forEach((n, i) => expect(product(STABLE[4 * i + 3][0])).toBe(n));
  });
  it('spheres with as many fields as dimensions are those of dimension 1, 3 and 7', () => {
    expect([1, 2, 3, 4, 5, 7, 9, 11, 15, 31].map(fieldsOnSphere)).toEqual([1, 0, 3, 0, 1, 7, 1, 3, 8, 9]);
    for (let n = 1; n < 200; n++) expect(fieldsOnSphere(n) === n).toBe([1, 3, 7].includes(n));
  });
});
describe('drawings', () => {
  const ring = (x: number, y: number, r: number): Dot[] => {
    const p = Array.from({ length: 80 }, (_, i): Dot => [x + r * Math.cos((2 * Math.PI * (i + 0.3)) / 80), y + r * Math.sin((2 * Math.PI * (i + 0.3)) / 80)]);
    return [...p, p[0]];
  };
  it('counts regions as the flood does', () => {
    const cases: [Dot[][], number][] = [[[], 1], [[ring(0.5, 0.5, 0.3)], 2], [[ring(0.4, 0.5, 0.25), ring(0.6, 0.5, 0.25)], 4], [[ring(0.5, 0.5, 0.4), ring(0.5, 0.5, 0.2)], 3], [[[[0.1, 0.1], [0.5, 0.52], [0.9, 0.9]]], 1], [[[[0.1, 0.5], [0.9, 0.51]], [[0.5, 0.1], [0.51, 0.9]]], 1]];
    for (const [strokes, regions] of cases) {
      expect(countDrawing(strokes).regions).toBe(regions);
      expect(regionMap(strokes, 200, 120).sizes.filter((n) => n > 5)).toHaveLength(regions);
    }
  });
});
describe('cubes in a drawing', () => {
  it('each visible side is one whole rhombus, in the place where the cube has it', () => {
    const flat = ([x, y, z]: readonly number[]) => `${x - z},${y - z}`;
    const c = [2, -1, 3] as const;
    for (const [side, corners] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((n, i) => [i, [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => { const p = [a, b]; const q = n.map((v) => (v ? 1 : p.shift()!)); return flat(q.map((v, k) => v + c[k])); })] as const)) {
      const drawn = new Set(sidesOf(c).filter((s) => s.side === side).flatMap((s) => triangleOf(s.cell).map((p) => p.join())));
      expect([...drawn].sort()).toEqual([...corners].sort());
    }
    expect(cubesOf(PRESETS[0].steps)).toHaveLength(PRESETS[0].steps.length + 1);
  });
});
describe('lines of steepest fall', () => {
  it.each(Object.keys(KINDS) as Kind[])('%s: critical points form a complex with the right homology', (kind) => {
    const s = makeSurface(kind, 0.155);
    let made = 0;
    for (let i = 0; i < 24; i++) {
      const h = heights(s.points, unit([Math.cos(i * 1.7), Math.sin(i * 1.7) * Math.cos(i), Math.sin(i * 1.7) * Math.sin(i) + 0.01]));
      const { complex } = flowLines(s, h);
      expect(reeb(s, h).loops).toBe(KINDS[kind]);
      if (!complex) continue;
      made++;
      expect(boundarySquaredIsZero(complex)).toBe(true);
      expect(homology(complex).map((g) => [g.rank, g.torsion.length])).toEqual([[1, 0], [2 * KINDS[kind], 0], [1, 0]]);
    }
    expect(made).toBeGreaterThan(20);
  });
});
