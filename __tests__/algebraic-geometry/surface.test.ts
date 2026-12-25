import { describe, expect, it } from 'vitest';
import { add, compile, constant, poly, substitute, variable, scale } from '@/lib/algebraic-geometry/poly';
import { bernsteinMatrix, firstRoot, glslSurface, nodeAt, restrict, surfaceData, tracer, unit, along, type Vec3 } from '@/lib/algebraic-geometry/surface';
import { SURFACE_PRESETS } from '@/lib/algebraic-geometry/surfaces';
import { qfrom } from '@/lib/algebraic-geometry/rational';
import { toBPoly } from '@/lib/algebraic-geometry/bivariate';
import { countRoots, sturmChain, uprimitive, trim } from '@/lib/algebraic-geometry/univariate';

const bernstein = (f: (t: number) => number, d: number) => bernsteinMatrix(d).map((r) => r.reduce((s, v, j) => s + v * f(nodeAt(d, j)), 0));

describe('roots along a ray', () => {
  it('rewrites a polynomial in the Bernstein basis, also on a shorter piece', () => {
    const f = (t: number) => 3 * t ** 4 - t + 0.25;
    const b = bernstein(f, 4);
    expect(b[0]).toBeCloseTo(f(0), 10);
    expect(b[4]).toBeCloseTo(f(1), 10);
    const c = restrict(b, 0.2, 0.7);
    expect(c[0]).toBeCloseTo(f(0.2), 9);
    expect(c[4]).toBeCloseTo(f(0.7), 9);
  });
  it('sees a sheet much thinner than any sampling step', () => {
    const w = 1e-3;
    expect(firstRoot(bernstein((t) => (t - 0.4) * (t - 0.4 - w), 2))).toBeCloseTo(0.4, 5);
    expect(firstRoot(bernstein((t) => (t - 0.4) ** 2, 2))).toBeCloseTo(0.4, 2);
    expect(firstRoot(bernstein((t) => (t - 0.4) ** 2 + 0.01, 2))).toBe(-1);
    expect(firstRoot(bernstein((t) => (t - 0.3) * (t - 0.5) * (t - 0.9), 3))).toBeCloseTo(0.3, 6);
  });
  it('hits or misses exactly when Sturm’s theorem says so', () => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const id of ['clebsch', 'cayley', 'kummer', 'heart', 'steiner']) {
      const preset = SURFACE_PRESETS.find((s) => s.id === id)!;
      const p = poly(preset.equation, 'xyz');
      const ray = tracer(p);
      let [wrong, hits] = [0, 0];
      for (let k = 0; k < 60; k++) {
        // a ray through two points with simple coordinates, so that it can be restricted exactly
        const [a, b] = [0, 1].map(() => [0, 1, 2].map(() => Math.round((rnd() - 0.5) * 40 * preset.radius) / 20) as Vec3);
        const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const len = Math.hypot(...d);
        if (len < 0.2) continue;
        const o = along(a, unit(d), -8);
        const t = ray.hit(o, unit(d), preset.radius);
        // the exact answer: roots of p(a + s·d) for s between the ends of the chord
        const S = variable(1, 0);
        const line = substitute(p, d.map((v, i) => add(scale(S, qfrom(v)), constant(1, qfrom(a[i])))));
        const u = trim(uprimitive(toBPoly({ n: 2, t: new Map([...line.t.values()].map((m) => [`${m.e[0]},0`, { e: [m.e[0], 0], c: m.c }])) })[0] ?? []));
        const bb = (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / len;
        const disc = bb * bb - (a[0] ** 2 + a[1] ** 2 + a[2] ** 2) + preset.radius ** 2;
        if (disc <= 0 || u.length < 2) continue;
        const [s0, s1] = [-bb - Math.sqrt(disc), -bb + Math.sqrt(disc)].map((v) => qfrom(v / len));
        const exact = countRoots(sturmChain(u), s0, s1) > 0;
        if (exact) hits++;
        if (exact !== t >= 0) wrong++;
      }
      expect(hits, id).toBeGreaterThan(8);
      // rays that graze within rounding may differ
      expect(wrong, id).toBeLessThanOrEqual(1);
    }
  });
});

describe('the gallery', () => {
  it('writes shader code that means the same as the polynomial', () => {
    const p = poly(SURFACE_PRESETS[0].equation, 'xyz');
    const data = surfaceData(p);
    const code = glslSurface(data).split('\n')[0].replace(/^float F\(vec3 p\)\{return /, '').replace(/;\}$/, '');
    const f = new Function('u', 'p', `return ${code}`) as (u: number[], p: object) => number;
    const g = compile(p);
    const at = { x: 0.31, y: -0.7, z: 0.45 };
    expect(f(data.coefficients, at) * 189).toBeCloseTo(g(at.x, at.y, at.z), 8);
  });
  it('has cone points where the literature puts them', () => {
    const flat = (eq: string, pts: Vec3[]) => {
      const t = tracer(poly(eq, 'xyz'));
      for (const v of pts) {
        expect(Math.abs(t.value(v)), `${v}`).toBeLessThan(1e-8);
        expect(Math.hypot(...t.gradient(v)), `${v}`).toBeLessThan(1e-7);
      }
    };
    const h = 0.5;
    flat(SURFACE_PRESETS[1].equation, [[-h, -h, -h], [-h, h, h], [h, -h, h], [h, h, -h]]);
    flat(SURFACE_PRESETS[2].equation, [[0, 0, 1], [0, 1, 0]].map((v) => v as Vec3));
  });
});
