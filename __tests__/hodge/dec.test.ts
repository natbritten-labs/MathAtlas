import { describe, expect, it, vi } from 'vitest';
import { genusMesh, sphereMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import {
  d0, d0T, d1, d1T, faceVectors, harmonicBasis, heatStep, hodgeDecomposition, hodgeLaplacian1, hodgeStars, homologyGenerators,
  implicitHeatStep, inner1, integrate, largestLaplacianEigenvalue, loopThroughPoints, normaliseStar, oneFormFromField, randomOneForm, seededRandom,
  solveDense, starOnHarmonic, surfaceArea, wedgeIntegral,
} from '@/lib/hodge/dec';

vi.setConfig({ testTimeout: 30_000 });

const torus = torusMesh(32, 16);
const g2 = genusMesh(2, 14);
const norm = (stars: ReturnType<typeof hodgeStars>, w: ArrayLike<number>) => Math.sqrt(inner1(stars, w, w));
const maxAbs = (a: ArrayLike<number>) => Array.from(a).reduce((m, x) => Math.max(m, Math.abs(x)), 0);

describe('discrete exterior calculus', () => {
  it('has d∘d = 0 and transposes that really are transposes', () => {
    for (const m of [torus, g2]) {
      const r = seededRandom(5);
      const f = Float64Array.from({ length: m.vertexCount }, () => r());
      expect(maxAbs(d1(m, d0(m, f)))).toBeLessThan(1e-12);
      const w = randomOneForm(m, r);
      const s = Float64Array.from({ length: m.faceCount }, () => r());
      const lhs = d0(m, f).reduce((acc, x, e) => acc + x * w[e], 0);
      const rhs = d0T(m, w).reduce((acc, x, v) => acc + x * f[v], 0);
      expect(lhs).toBeCloseTo(rhs, 9);
      const lhs2 = d1(m, w).reduce((acc, x, k) => acc + x * s[k], 0);
      const rhs2 = d1T(m, s).reduce((acc, x, e) => acc + x * w[e], 0);
      expect(lhs2).toBeCloseTo(rhs2, 9);
    }
  });

  it('has positive stars whose dual areas add up to the surface area', () => {
    const s = hodgeStars(torus);
    expect(Math.min(...s.star0, ...s.star1, ...s.star2)).toBeGreaterThan(0);
    expect(s.star0.reduce((a, b) => a + b, 0)).toBeCloseTo(surfaceArea(torus), 9);
    // The doughnut of radii 1.6 and 0.6 has area 4π²Rr; the 32 × 16 mesh is within 2%.
    expect(Math.abs(surfaceArea(torus) / (4 * Math.PI ** 2 * 1.6 * 0.6) - 1)).toBeLessThan(0.02);
  });

  it('splits a 1-form into three orthogonal parts that add back up, with a closed and co-closed harmonic part', () => {
    for (const m of [torus, g2, sphereMesh(2)]) {
      const s = hodgeStars(m);
      const w = randomOneForm(m, seededRandom(11));
      const D = hodgeDecomposition(m, s, w);
      const size = norm(s, w) ** 2;
      expect(Math.abs(inner1(s, D.exact, D.coexact)) / size).toBeLessThan(1e-9);
      expect(Math.abs(inner1(s, D.exact, D.harmonic)) / size).toBeLessThan(1e-8);
      expect(Math.abs(inner1(s, D.coexact, D.harmonic)) / size).toBeLessThan(1e-8);
      const sum = w.map((x, e) => x - D.exact[e] - D.coexact[e] - D.harmonic[e]);
      expect(maxAbs(sum)).toBeLessThan(1e-12);
      expect(maxAbs(d1(m, D.harmonic))).toBeLessThan(1e-7);
      expect(maxAbs(d0T(m, D.harmonic.map((x, e) => x * s.star1[e])))).toBeLessThan(1e-7);
    }
  });

  it('finds exactly 2g harmonic forms and 2g independent loops, with an invertible period matrix', () => {
    const cases: [Mesh, number][] = [[sphereMesh(2), 0], [torus, 1], [g2, 2], [genusMesh(3, 12), 3]];
    for (const [m, g] of cases) {
      const s = hodgeStars(m);
      const basis = harmonicBasis(m, s);
      const loops = homologyGenerators(m);
      expect(basis.length).toBe(2 * g);
      expect(loops.length).toBe(2 * g);
      if (g === 0) continue;
      // Loops are closed paths along edges.
      for (const loop of loops) {
        expect(loop.vertices.length).toBe(loop.edges.length);
        for (let i = 0; i < loop.edges.length; i++) {
          const e = loop.edges[i];
          const from = loop.signs[i] > 0 ? m.edges[2 * e] : m.edges[2 * e + 1];
          expect(from).toBe(loop.vertices[i]);
        }
      }
      const P = basis.map((h) => loops.map((l) => integrate(h, l)));
      const I = basis.map((_, i) => basis.map((__, j) => (i === j ? 1 : 0)));
      expect(() => solveDense(P, I)).not.toThrow();
    }
  });

  it('follows the standard loops along edges and satisfies Riemann’s bilinear relation exactly', () => {
    const cases: [Mesh, [number, number, number][][]][] = [[torus, torusLoopPoints()], [g2, standardLoopPoints(2)], [genusMesh(3, 12), standardLoopPoints(3)]];
    for (const [m, points] of cases) {
      const s = hodgeStars(m);
      const basis = harmonicBasis(m, s);
      const loops = points.map((p) => loopThroughPoints(m, p));
      const g = loops.length / 2;
      for (const loop of loops) {
        expect(loop.edges.length).toBeGreaterThan(6);
        // A closed path: every vertex joined to the next by the edge recorded.
        for (let i = 0; i < loop.edges.length; i++) {
          const e = loop.edges[i];
          const ends = [m.edges[2 * e], m.edges[2 * e + 1]].sort();
          expect(ends).toEqual([loop.vertices[i], loop.vertices[(i + 1) % loop.vertices.length]].sort());
        }
      }
      for (const h of basis)
        for (const k of basis) {
          let rhs = 0;
          for (let i = 0; i < g; i++) rhs += integrate(h, loops[2 * i]) * integrate(k, loops[2 * i + 1]) - integrate(h, loops[2 * i + 1]) * integrate(k, loops[2 * i]);
          expect(wedgeIntegral(m, h, k)).toBeCloseTo(rhs, 5);
        }
    }
    expect(() => loopThroughPoints(torus, [[0, 0, 0]])).toThrow();
  });

  it('integrates exact forms to zero round every loop (Stokes), whatever the potential', () => {
    const s = hodgeStars(g2);
    const r = seededRandom(2);
    const f = Float64Array.from({ length: g2.vertexCount }, () => 10 * r());
    for (const loop of homologyGenerators(g2)) expect(Math.abs(integrate(d0(g2, f), loop))).toBeLessThan(1e-9);
    expect(norm(s, d0(g2, f))).toBeGreaterThan(1);
  });

  it('wedges antisymmetrically, gives zero when a form is exact (Stokes), and pairs harmonic forms nondegenerately', () => {
    const s = hodgeStars(torus);
    const basis = harmonicBasis(torus, s);
    const r = seededRandom(9);
    const f = Float64Array.from({ length: torus.vertexCount }, () => r());
    expect(Math.abs(wedgeIntegral(torus, d0(torus, f), basis[0]))).toBeLessThan(1e-7);
    expect(wedgeIntegral(torus, basis[0], basis[1])).toBeCloseTo(-wedgeIntegral(torus, basis[1], basis[0]), 12);
    expect(Math.abs(wedgeIntegral(torus, basis[0], basis[1]))).toBeGreaterThan(0.1);
    const dz = oneFormFromField(torus, () => [0, 0, 1]);
    expect(Math.abs(wedgeIntegral(torus, dz, dz))).toBeLessThan(1e-12);
  });

  it('gives a Hodge star on harmonic forms that squares to about −1, and exactly −1 after normalising', () => {
    for (const m of [torus, g2]) {
      const s = hodgeStars(m);
      const J = starOnHarmonic(m, s, harmonicBasis(m, s));
      const n = J.length;
      const sq = J.map((_, i) => J.map((__, j) => J.reduce((acc, row, k) => acc + J[i][k] * J[k][j], 0)));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i === j) {
            expect(sq[i][j]).toBeLessThan(-0.95);
            expect(sq[i][j]).toBeGreaterThan(-1.25);
          } else expect(Math.abs(sq[i][j])).toBeLessThan(0.05);
        }
      const fixed = normaliseStar(J)!;
      expect(fixed.defect).toBeGreaterThan(0);
      expect(fixed.defect).toBeLessThan(0.25);
      let trace = 0;
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) trace += fixed.J[i][k] * fixed.J[k][i];
      expect(trace / n).toBeCloseTo(-1, 9);
    }
    expect(normaliseStar([])).toEqual({ J: [], defect: 0 });
    expect(normaliseStar([[1]])).toBeNull();
  });

  it('runs heat flow down to the harmonic part, explicitly and implicitly, and leaves harmonic forms alone', () => {
    const m = torusMesh(16, 8);
    const s = hodgeStars(m);
    const w = randomOneForm(m, seededRandom(3));
    const target = hodgeDecomposition(m, s, w).harmonic;
    const lambda = largestLaplacianEigenvalue(m, s, 200);
    expect(lambda).toBeGreaterThan(0);
    let h: Float64Array = Float64Array.from(w);
    for (let i = 0; i < 20000; i++) h = heatStep(m, s, h, 1.8 / lambda);
    const gap = (x: Float64Array) => norm(s, x.map((v, e) => v - target[e])) / norm(s, target);
    expect(gap(h)).toBeLessThan(1e-3);
    let k: Float64Array = Float64Array.from(w);
    for (let i = 0; i < 6; i++) k = implicitHeatStep(m, s, k, 50);
    expect(gap(k)).toBeLessThan(1e-3);
    expect(maxAbs(hodgeLaplacian1(m, s, target)) / maxAbs(target)).toBeLessThan(1e-5);
  });

  it('draws a constant field on a flat-ish face as that field', () => {
    const m = sphereMesh(3);
    const w = oneFormFromField(m, () => [0, 0, 1]);
    const v = faceVectors(m, w);
    // Near the equator the tangent part of (0, 0, 1) is nearly (0, 0, 1) itself.
    let checked = 0;
    for (let f = 0; f < m.faceCount; f++) {
      const c = [0, 1, 2].map((k) => m.positions[3 * m.faces[3 * f] + k]);
      if (Math.abs(c[2]) > 0.05) continue;
      expect(v[3 * f + 2]).toBeGreaterThan(0.9);
      expect(v[3 * f + 2]).toBeLessThan(1.1);
      checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });
});
