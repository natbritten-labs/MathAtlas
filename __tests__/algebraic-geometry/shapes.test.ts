import { describe, expect, it } from 'vitest';
import { affine, classify, conicAt, conicPath, conicThrough, conicTouching, cross3, HEXAGONS, meetOf, otherTangent, pascal, type Conic, type L3 } from '@/lib/algebraic-geometry/conics';
import { atInfinity, curveOnSphere } from '@/lib/algebraic-geometry/charts';
import { genusReport } from '@/lib/algebraic-geometry/monodromy';
import { bezierPowers, cubicAt, doublePoint, evaluate, implicitCubic, secondPoint, sweep } from '@/lib/algebraic-geometry/parametric';
import { compile, homogenize, poly } from '@/lib/algebraic-geometry/poly';
import { apply3, homography, inverse3, mul3, project } from '@/lib/algebraic-geometry/projective';
import { q, Q0, qnum, qzero, snap } from '@/lib/algebraic-geometry/rational';
import { traceTopology } from '@/lib/algebraic-geometry/curve';

const P = (s: string) => poly(s, 'xy');
const view = { x0: -5, x1: 5, y0: -5, y1: 5 };

describe('conics', () => {
  it('passes through five points and says what kind it is', () => {
    const on = (f: (t: number) => [number, number]) => conicThrough([0.1, 0.9, 1.7, 2.6, 4].map(f))!;
    expect(classify(on((t) => [Math.cos(t) * 2 + 7, Math.sin(t) * 2 - 3]))).toBe('circle');
    expect(classify(on((t) => [3 * Math.cos(t), Math.sin(t)]))).toBe('ellipse');
    expect(classify(on((t) => [t, t * t]))).toBe('parabola');
    expect(classify(on((t) => [t, 1 / t]))).toBe('hyperbola');
    expect(classify(conicThrough([[0, 0], [1, 1], [2, 2], [0, 1], [3, 5]])!)).toBe('two lines');
    expect(conicThrough([[0, 0], [1, 1], [2, 2], [3, 3], [0, 1]])).toBeNull();
    expect(classify([1, 0, 1, 0, 0, 1])).toBe('nothing real');
    expect(classify([1, 0, 1, 0, 0, 0])).toBe('point');
    expect(classify([1, 0, 0, 0, 0, -1])).toBe('parallel lines');
    expect(classify([1, 0, 0, 0, 0, 0])).toBe('double line');
  });
  it('draws points of the conic only', () => {
    for (const c of [[1, 0, 2, 0, 0, -4], [1, 1, -1, 0, 1, -1], [1, 0, 0, 0, -1, 0]] as Conic[]) {
      const paths = conicPath(c, view);
      expect(paths.length).toBeGreaterThan(0);
      for (const p of paths) for (let i = 1; i < p.length; i++) {
        expect(Math.abs(conicAt(c, ...p[i]))).toBeLessThan(1e-6 * (1 + p[i][0] ** 2 + p[i][1] ** 2));
        expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])).toBeLessThan(6);
      }
    }
  });
});

describe('moving points', () => {
  it('gives the Pythagorean triples from rational slopes', () => {
    const parts = sweep(P('x^2+y^2-1'), q(-1), Q0);
    const p = secondPoint(parts, q(-1), Q0, q(1, 2))!;
    expect([p.x, p.y].map((v) => `${v.n}/${v.d}`)).toEqual(['3/5', '4/5']);
    const node = P('y^2-x^3-x^2');
    const r = secondPoint(sweep(node, Q0, Q0), Q0, Q0, q(3, 7))!;
    expect(qzero(evaluate(node, [r.x, r.y]))).toBe(true);
  });
  it('turns a Bézier curve into an equation with one double point', () => {
    let seed = 3;
    const rnd = () => (((seed = (seed * 16807) % 2147483647) % 400) - 200) / 100;
    const kinds = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const c = [0, 1, 2, 3].map(() => [snap(rnd()), snap(rnd())] as const);
      const [x, y] = bezierPowers(c);
      const f = implicitCubic(x, y);
      const [nx, ny, F] = [x.map(qnum), y.map(qnum), compile(f)];
      for (const t of [-0.7, 0, 0.3, 1, 1.9]) expect(Math.abs(F(cubicAt(nx, t), cubicAt(ny, t)))).toBeLessThan(1e-6 * (1 + Math.abs(cubicAt(nx, t)) ** 3 + Math.abs(cubicAt(ny, t)) ** 3) * 1e3);
      const d = doublePoint(x, y);
      kinds.add(d.kind);
      if (!d.at) continue;
      const s = traceTopology(f).singular;
      expect(s).toHaveLength(1);
      expect(s[0].x).toBeCloseTo(d.at[0], 4);
      expect(s[0].kind).toBe({ crossing: 'node', isolated: 'isolated', cusp: 'cusp' }[d.kind as 'cusp']);
    }
    expect(kinds).toContain('crossing');
    expect(kinds).toContain('isolated');
  });
});

describe('genus from walking round branch points', () => {
  const g = (s: string) => genusReport(P(s))?.pieces.map((p) => p.genus).sort().join() ?? 'failed';
  it.each([
    ['x^2+y^2-1', '0'], ['y^2-x^3+x', '1'], ['y^2-x^3', '0'], ['y^2-x^3-x^2', '0'], ['x^3+y^3-1', '1'], ['x^4+y^4-1', '3'], ['x^5+y^5-1', '6'],
    ['y^2-x^5+x', '2'], ['y^2-(x^2-1)(x^2-4)(x^2-9)(x^2-16)', '3'], ['(x^2+y^2)^2-2(x^2-y^2)', '0'], ['(x^2+y^2)^3-4x^2y^2', '0'], ['x^2+y^2', '0,0'], ['x*y-1', '0'],
    ['(x^2+y^2-1)(y^2-x^3+x)', '0,1'], ['x^3y+y^3+x', '3'], ['y^3-x^4+1', '3'], ['y-x^3', '0'], ['x^4+y^4', '0,0,0,0'], ['(x^2+y^2-1)^3-x^2y^3', '2'],
  ])('%s has genus %s', (s, want) => expect(g(s)).toBe(want));
});

describe('changes of view', () => {
  it('takes four points to four points and lines to lines', () => {
    const from = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
    const to = [[0.2, 0.1], [3, 0.4], [2.2, 2], [0.5, 1.5]] as const;
    const m = homography(from, to)!;
    from.forEach((p, i) => project(m, p)!.forEach((v, k) => expect(v).toBeCloseTo(to[i][k], 9)));
    const [a, b, c] = ([[0.1, 0.2], [0.3, 0.5], [0.5, 0.8]] as const).map((p) => project(m, p)!);
    expect((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])).toBeCloseTo(0, 10);
    expect(homography([[0, 0], [1, 1], [2, 2], [0, 1]], to)).toBeNull();
    const id = mul3(m, inverse3(m)!);
    expect(apply3(id, [1, 2, 3]).map((v) => Math.round(v * 1e9) / 1e9)).toEqual([1, 2, 3]);
  });
});

describe('tangents and hexagons', () => {
  const ell = (t: number): [number, number] => [2 * Math.cos(t), Math.sin(t)];
  const tangent = (t: number): L3 => [Math.cos(t) / 2, Math.sin(t), -1];
  it('finds the conic that touches five lines, and the other tangent from a point', () => {
    const r = conicTouching([0.2, 1.1, 2, 3.3, 5].map(tangent))!;
    expect(classify(r.conic)).toBe('ellipse');
    affine(r.contacts[1])!.forEach((v, i) => expect(v).toBeCloseTo(ell(1.1)[i], 9));
    const p = meetOf(tangent(0.4), tangent(1.5));
    const t = otherTangent(r.conic, p, tangent(0.4));
    const want = tangent(1.5);
    expect(Math.hypot(...cross3(t, want)) / Math.hypot(...want)).toBeLessThan(1e-8);
  });
  it('has sixty hexagons, and Pascal’s line for every one of them on a conic only', () => {
    expect(HEXAGONS).toHaveLength(60);
    const pts = [0.1, 0.8, 1.9, 2.7, 4.1, 5.3].map(ell);
    for (const h of HEXAGONS) expect(pascal(pts, h).bend).toBeLessThan(1e-9);
    const off = pts.map((p, i): [number, number] => (i === 5 ? [p[0] + 0.3, p[1]] : p));
    expect(HEXAGONS.filter((h) => pascal(off, h).bend < 1e-6)).toHaveLength(0);
  });
});

describe('points at infinity', () => {
  it('finds each direction with its multiplicity', () => {
    const at = (s: string) => atInfinity(P(s)).map((p) => `${p.real ? 'real' : 'complex'}${p.times}`).sort().join();
    expect(at('y-x^3')).toBe('real3');
    expect(at('x^2+y^2-1')).toBe('complex1,complex1');
    expect(at('x*y-1')).toBe('real1,real1');
    expect(at('(x^2+y^2)^2-4(x^2-y^2)')).toBe('complex2,complex2');
    for (const s of ['y^2-x^3+x', 'x^4+x*y^3-1', 'x-1/2']) expect(atInfinity(P(s)).reduce((n, p) => n + p.times, 0)).toBe(Math.max(...[...P(s).t.values()].map((t) => t.e[0] + t.e[1])));
  });
  it('puts the whole curve on the sphere', () => {
    const f = P('y-x^3');
    const F = compile(homogenize(f));
    const lines = curveOnSphere(f);
    expect(lines.length).toBeGreaterThan(2);
    for (const v of lines.flat()) expect(Math.abs(F(...v))).toBeLessThan(1e-6);
    // it reaches the cusp at (0 : 1 : 0)
    expect(Math.min(...lines.flat().map((v) => Math.hypot(v[0], v[2])))).toBeLessThan(1e-2);
  });
});
