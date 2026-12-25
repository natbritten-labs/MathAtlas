import { describe, expect, it } from 'vitest';
import { cubicValue, DOUBLE_SIXES, eckardtPoints, huntLines, LINE_IDS, linesMeet, midpoint, MONO4, PENTAGON, skewness, surfaceFromPoints, TRITANGENTS, withPairs } from '@/lib/algebraic-geometry/cubicSurface';
import { abs } from '@/lib/complex/arithmetic';
import { coefficient, homogenize, poly } from '@/lib/algebraic-geometry/poly';
import { qnum } from '@/lib/algebraic-geometry/rational';

const GENERAL: [number, number][] = [[0.3, 0.2], [2, 0.4], [0.5, 1.7], [-1.8, 0.7], [-0.9, -1.6], [1.4, -1.5]];
const form = (s: string) => {
  const h = homogenize(poly(s, 'xyz'), 3);
  return MONO4.map((e) => qnum(coefficient(h, e)));
};
const onSurface = (c: number[], line: Parameters<typeof midpoint>[0]) => Math.max(...[[1, 0], [0, 1], [0.6, 0.8], [0.8, -0.6]].map(([s, t]) => abs(cubicValue(c, midpoint(line, s, t)))));

describe('the names of the 27 lines', () => {
  it('has the classical numbers', () => {
    expect(LINE_IDS).toHaveLength(27);
    for (const l of LINE_IDS) expect(LINE_IDS.filter((m) => linesMeet(l, m))).toHaveLength(10);
    expect(TRITANGENTS).toHaveLength(45);
    expect(DOUBLE_SIXES).toHaveLength(36);
    for (const [s, t] of DOUBLE_SIXES) s.forEach((l, i) => t.forEach((m, j) => expect(linesMeet(l, m)).toBe(i !== j)));
  });
});

describe('a cubic surface from six points', () => {
  it.each([0, 1, 2, 3])('with %i conjugate pairs: all 27 lines lie on it and meet as named', (pairs) => {
    const s = surfaceFromPoints(withPairs(GENERAL, pairs));
    expect(s.trouble).toEqual([]);
    expect(s.real).toHaveLength([27, 15, 7, 3][pairs]);
    for (const id of LINE_IDS) expect(onSurface(s.coefficients, s.lines[id]), id).toBeLessThan(1e-7);
    for (const p of LINE_IDS) for (const q of LINE_IDS) if (p < q) {
      const d = skewness(s.lines[p], s.lines[q]);
      if (linesMeet(p, q)) expect(d, `${p} ${q}`).toBeLessThan(1e-7);
      else expect(d, `${p} ${q}`).toBeGreaterThan(1e-5);
    }
    for (const id of s.real) expect(Math.max(...s.lines[id].flat().map((z) => Math.abs(z.im)))).toBe(0);
  });
  it('gives Clebsch’s surface for the regular pentagon and its centre, with ten Eckardt points', () => {
    const s = surfaceFromPoints(withPairs(PENTAGON, 0));
    expect(s.trouble).toEqual([]);
    expect(eckardtPoints(s, 1e-6)).toHaveLength(10);
    expect(eckardtPoints(surfaceFromPoints(withPairs(GENERAL, 0)), 1e-4)).toHaveLength(0);
  });
  it('says what is wrong with bad positions', () => {
    const line = surfaceFromPoints(withPairs([[0, 0], [1, 1], [2, 2], [0, 1.5], [1.7, 0], [-1, 0.4]], 0));
    expect(line.trouble).toContainEqual({ kind: 'line', who: [0, 1, 2] });
    const conic = surfaceFromPoints(withPairs([0, 1, 2, 3, 4, 5].map((k) => [2 * Math.cos(k * 1.05), 2 * Math.sin(k * 1.05)] as [number, number]), 0));
    expect(conic.trouble.map((t) => t.kind)).toEqual(['conic']);
    const two = surfaceFromPoints(withPairs([[0, 0], [0, 0], [2, 1], [0, 1.5], [1.7, 0], [-1, 0.4]], 0));
    expect(two.trouble[0].kind).toBe('together');
    expect(two.coefficients.every(Number.isFinite)).toBe(true);
  });
});

describe('the lines of any cubic', () => {
  it('finds what the blow-up finds', () => {
    const s = surfaceFromPoints(withPairs(PENTAGON.map(([x, y], i): [number, number] => [x + 0.1 * i, y - 0.05 * i * i]), 0));
    const h = huntLines(s.coefficients);
    expect(h.smooth).toBe(true);
    expect(h.lines.filter((l) => l.real)).toHaveLength(27);
    for (const { line } of h.lines) expect(onSurface(s.coefficients, line)).toBeLessThan(1e-8);
  });
  it('knows Clebsch, Fermat and Cayley', () => {
    const count = (eq: string) => {
      const h = huntLines(form(eq));
      return { smooth: h.smooth, all: h.lines.length, real: h.lines.filter((l) => l.real).length, lost: h.lost };
    };
    expect(count('81(x^3+y^3+z^3) - 189(x^2y+x^2z+y^2x+y^2z+z^2x+z^2y) + 54xyz + 126(xy+yz+zx) - 9(x^2+y^2+z^2) - 9(x+y+z) + 1')).toEqual({ smooth: true, all: 27, real: 27, lost: 0 });
    expect(count('x^3+y^3+z^3-1')).toEqual({ smooth: true, all: 27, real: 3, lost: 0 });
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) % 13) - 6;
    const seen = new Set<number>();
    for (let k = 0; k < 40; k++) {
      const c = MONO4.map(rnd);
      const h = huntLines(c);
      if (!h.smooth) continue;
      const real = h.lines.filter((l) => l.real).length;
      expect([3, 7, 15, 27]).toContain(real);
      seen.add(real);
    }
    expect(seen.size).toBeGreaterThan(1);
    const cayley = count('4(x^2+y^2+z^2) + 16xyz - 1');
    expect(cayley).toMatchObject({ smooth: false });
    expect(cayley.all).toBe(9);
  });
});
