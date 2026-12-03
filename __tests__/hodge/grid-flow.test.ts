import { describe, expect, it, vi } from 'vitest';
import { genusMesh, sphereMesh, torusMesh } from '@/lib/hodge/mesh';
import { d0, hodgeDecomposition, hodgeStars, inner1, seededRandom } from '@/lib/hodge/dec';
import {
  addFlows, brushFlow, clampRadius, flowDimensions, gridCurl, gridEnergy, gridGradient, gridInner, gridOutflow, gridRotation,
  harmonicRank, meanWind, meshBumpFlow, presetFlow, rankStep, smoothRandomFlow, solvePeriodicPoisson, splitGridFlow, splitReport,
  uniformWind, vertexVector, zeroFlow, type BrushKind, type GridFlow, type GridPreset,
} from '@/lib/hodge/grid-flow';

vi.setConfig({ testTimeout: 30_000 });

const maxAbs = (a: ArrayLike<number>) => Array.from(a).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
const flowMax = (w: GridFlow) => Math.max(maxAbs(w.h), maxAbs(w.v));

function randomGridFlow(n: number, seed: number): GridFlow {
  const r = seededRandom(seed);
  const w = zeroFlow(n);
  for (let k = 0; k < n * n; k++) {
    w.h[k] = 2 * r() - 1;
    w.v[k] = 2 * r() - 1;
  }
  return w;
}

describe('flows on the flat torus', () => {
  it('has curl ∘ d = 0 and outflow ∘ curlᵀ = 0, and curlᵀ is the transpose of curl', () => {
    const n = 12;
    const r = seededRandom(3);
    const f = Float64Array.from({ length: n * n }, () => r());
    const s = Float64Array.from({ length: n * n }, () => r());
    expect(maxAbs(gridCurl(gridGradient(n, f)))).toBeLessThan(1e-13);
    expect(maxAbs(gridOutflow(gridRotation(n, s)))).toBeLessThan(1e-13);
    const w = randomGridFlow(n, 4);
    const lhs = gridCurl(w).reduce((a, x, k) => a + x * s[k], 0);
    const rhs = gridInner(gridRotation(n, s), w);
    expect(lhs).toBeCloseTo(rhs, 10);
    // −outflow is dᵀ: ⟨d f, w⟩ = ⟨f, −outflow(w)⟩.
    const lhs2 = gridInner(gridGradient(n, f), w);
    const rhs2 = -gridOutflow(w).reduce((a, x, k) => a + x * f[k], 0);
    expect(lhs2).toBeCloseTo(rhs2, 10);
  });

  it('solves the periodic Poisson problem exactly', () => {
    for (const n of [7, 16, 32]) {
      const r = seededRandom(n);
      const u = Float64Array.from({ length: n * n }, () => r());
      const mean = u.reduce((a, x) => a + x, 0) / u.length;
      for (let k = 0; k < u.length; k++) u[k] -= mean;
      const rhs = new Float64Array(n * n);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const at = (a: number, b: number) => u[((a + n) % n) + n * ((b + n) % n)];
          rhs[i + n * j] = 4 * at(i, j) - at(i + 1, j) - at(i - 1, j) - at(i, j + 1) - at(i, j - 1);
        }
      const back = solvePeriodicPoisson(n, rhs);
      for (let k = 0; k < u.length; k++) expect(Math.abs(back[k] - u[k])).toBeLessThan(1e-11);
    }
  });

  it('splits a flow into three parts that add up, are orthogonal, curl-free, divergence-free and a mean wind', () => {
    for (const [n, seed] of [
      [8, 1],
      [32, 2],
      [48, 3],
    ]) {
      const w = randomGridFlow(n, seed);
      const { exact, coexact, harmonic } = splitGridFlow(w);
      const sum = addFlows(addFlows(exact, coexact), harmonic);
      expect(flowMax(addFlows(sum, w, -1))).toBeLessThan(1e-12);
      const total = gridEnergy(w);
      expect(Math.abs(gridInner(exact, coexact)) / total).toBeLessThan(1e-10);
      expect(Math.abs(gridInner(exact, harmonic)) / total).toBeLessThan(1e-10);
      expect(Math.abs(gridInner(coexact, harmonic)) / total).toBeLessThan(1e-10);
      expect(Math.abs(gridEnergy(exact) + gridEnergy(coexact) + gridEnergy(harmonic) - total) / total).toBeLessThan(1e-10);
      expect(maxAbs(gridCurl(exact))).toBeLessThan(1e-9);
      expect(maxAbs(gridOutflow(coexact))).toBeLessThan(1e-9);
      expect(maxAbs(gridCurl(harmonic))).toBeLessThan(1e-9);
      expect(maxAbs(gridOutflow(harmonic))).toBeLessThan(1e-9);
      const [mx, my] = meanWind(w);
      for (let k = 0; k < n * n; k++) {
        expect(Math.abs(harmonic.h[k] - mx)).toBeLessThan(1e-12);
        expect(Math.abs(harmonic.v[k] - my)).toBeLessThan(1e-12);
      }
    }
  });

  it('gives a pure gradient no rotation or harmonic part, and a pure rotation no gradient', () => {
    const n = 24;
    const r = seededRandom(9);
    const f = Float64Array.from({ length: n * n }, () => r());
    const grad = splitGridFlow(gridGradient(n, f));
    expect(flowMax(grad.coexact)).toBeLessThan(1e-12);
    expect(flowMax(grad.harmonic)).toBeLessThan(1e-12);
    const rot = splitGridFlow(gridRotation(n, f));
    expect(flowMax(rot.exact)).toBeLessThan(1e-12);
    expect(flowMax(rot.harmonic)).toBeLessThan(1e-12);
    const wind = splitGridFlow(uniformWind(n, 0.3, -0.2));
    expect(flowMax(wind.exact) + flowMax(wind.coexact)).toBeLessThan(1e-12);
    expect(meanWind(wind.harmonic)[0]).toBeCloseTo(0.3, 12);
  });

  it('splits the zero flow into zeros', () => {
    const s = splitGridFlow(zeroFlow(16));
    expect(flowMax(s.exact) + flowMax(s.coexact) + flowMax(s.harmonic)).toBe(0);
  });

  it('has brushes that are finite everywhere, including across the wrap-around edges, and of the right kind', () => {
    const n = 32;
    const kinds: BrushKind[] = ['source', 'sink', 'swirlLeft', 'swirlRight', 'wind'];
    for (const kind of kinds)
      for (const [x, y, radius] of [
        [0, 0, 6],
        [31.9, 0.2, 10],
        [-3, 40, 1],
        [16, 16, 1000],
        [5, 5, 0],
        [Number.NaN, 3, Number.NaN],
      ]) {
        const w = brushFlow(n, kind, x, y, radius, 1, [0, 0]);
        expect(Array.from(w.h).every(Number.isFinite) && Array.from(w.v).every(Number.isFinite)).toBe(true);
        expect(flowMax(w)).toBeGreaterThan(0);
        expect(flowMax(w)).toBeLessThan(2);
      }
    // A dab at a corner reaches across the glued edges symmetrically.
    const corner = brushFlow(n, 'source', 0, 0, 6);
    expect(corner.h[0]).toBeCloseTo(-corner.h[n - 1], 12);
    expect(corner.v[0]).toBeCloseTo(-corner.v[n * (n - 1)], 12);
    // Sources flow out, sinks in; left swirls turn anticlockwise.
    expect(gridOutflow(brushFlow(n, 'source', 10, 10, 5))[10 + n * 10]).toBeGreaterThan(0);
    expect(gridOutflow(brushFlow(n, 'sink', 10, 10, 5))[10 + n * 10]).toBeLessThan(0);
    expect(gridCurl(brushFlow(n, 'swirlLeft', 10.5, 10.5, 5))[10 + n * 10]).toBeGreaterThan(0);
    expect(gridCurl(brushFlow(n, 'swirlRight', 10.5, 10.5, 5))[10 + n * 10]).toBeLessThan(0);
    // Sources are gradients and swirls rotations, exactly.
    expect(flowMax(splitGridFlow(brushFlow(n, 'sink', 3, 29, 7)).coexact)).toBeLessThan(1e-12);
    expect(flowMax(splitGridFlow(brushFlow(n, 'swirlRight', 3, 29, 7)).exact)).toBeLessThan(1e-12);
    // Wind blows the way it is pointed, with all three parts.
    const wind = brushFlow(n, 'wind', 16, 16, 6, 1, [0, 2]);
    // The edges either side of the centre are half a unit out, where the bump is (1 − (0.5/6)²)².
    expect(vertexVector(wind, 16, 16)[1]).toBeCloseTo((1 - (0.5 / 6) ** 2) ** 2, 12);
    expect(vertexVector(wind, 16, 16)[0]).toBe(0);
    const parts = splitGridFlow(wind);
    expect(gridEnergy(parts.exact)).toBeGreaterThan(0.01);
    expect(gridEnergy(parts.coexact)).toBeGreaterThan(0.01);
    expect(meanWind(parts.harmonic)[1]).toBeGreaterThan(0);
    expect(clampRadius(n, 100)).toBe(15);
    expect(clampRadius(n, -2)).toBe(1);
  });

  it('builds presets with the parts they are meant to have', () => {
    const n = 48;
    const presets: GridPreset[] = ['storm', 'trade', 'sourceSink', 'swirl'];
    const split = Object.fromEntries(presets.map((p) => [p, splitGridFlow(presetFlow(n, p))]));
    expect(flowMax(split.sourceSink.coexact) + flowMax(split.sourceSink.harmonic)).toBeLessThan(1e-12);
    expect(flowMax(split.swirl.exact) + flowMax(split.swirl.harmonic)).toBeLessThan(1e-12);
    expect(meanWind(split.trade.harmonic)[0]).toBeLessThan(-0.01);
    for (const p of presets) expect(gridEnergy(presetFlow(n, p))).toBeGreaterThan(1);
  });
});

describe('the split on a triangulated surface', () => {
  const torus = torusMesh(32, 16);
  const torusStars = hodgeStars(torus);

  it('has energies that add up, orthogonal parts and a closed, co-closed harmonic part', () => {
    for (const [mesh, seed] of [
      [torus, 1],
      [genusMesh(2, 10), 2],
      [sphereMesh(2), 3],
    ] as const) {
      const stars = hodgeStars(mesh);
      const w = smoothRandomFlow(mesh, stars, seed);
      expect(inner1(stars, w, w)).toBeCloseTo(1, 12);
      const report = splitReport(mesh, stars, w, hodgeDecomposition(mesh, stars, w));
      expect(Math.abs(report.exact + report.coexact + report.harmonic - report.total)).toBeLessThan(1e-9);
      for (const x of report.inner) expect(Math.abs(x)).toBeLessThan(1e-9);
      expect(report.curlOfHarmonic).toBeLessThan(1e-9);
      expect(report.outflowOfHarmonic).toBeLessThan(1e-9);
      if (mesh.vertexCount === 162) expect(report.harmonic).toBeLessThan(1e-18);
      else expect(report.harmonic).toBeGreaterThan(1e-4);
    }
  });

  it('makes bumps that are gradients or rotations, with the requested energy', () => {
    for (const kind of ['source', 'sink', 'swirlLeft', 'swirlRight'] as const) {
      const w = meshBumpFlow(torus, torusStars, kind, 17, 0.4, 0.3);
      expect(inner1(torusStars, w, w)).toBeCloseTo(0.3, 12);
      const r = splitReport(torus, torusStars, w, hodgeDecomposition(torus, torusStars, w));
      if (kind === 'source' || kind === 'sink') expect((r.coexact + r.harmonic) / r.total).toBeLessThan(1e-12);
      else expect((r.exact + r.harmonic) / r.total).toBeLessThan(1e-12);
    }
    // A zero flow normalises to zero rather than NaN.
    const zero = new Float64Array(torus.edgeCount);
    expect(rankStep(torusStars, [], zero, zero)).toEqual({ residual: 0, kept: false });
  });

  it('finds harmonic parts of rank 2g, matching Euler’s formula, for g = 0 … 4', () => {
    const meshes = [sphereMesh(2), genusMesh(1, 10), genusMesh(2, 10), genusMesh(3, 10), genusMesh(4, 10)];
    meshes.forEach((mesh, g) => {
      const stars = hodgeStars(mesh);
      const { rank, steps } = harmonicRank(mesh, stars, 2 * g + 3, 7);
      expect(rank).toBe(2 * g);
      const dims = flowDimensions(mesh);
      expect(dims.twoG).toBe(2 * g);
      expect(dims.gradients).toBe(dims.V - 1);
      expect(dims.rotations).toBe(dims.F - 1);
      expect(dims.gradients + (dims.rotations ?? 0) + dims.twoG).toBe(dims.E);
      // The kept steps are real directions and the dropped ones are rounding.
      for (const s of steps) {
        if (s.kept) expect(s.residual).toBeGreaterThan(1e-4);
        else expect(s.residual).toBeLessThan(1e-9);
      }
    });
  });

  it('counts the gradients as the rank of d, checked against a direct elimination on a small mesh', () => {
    const mesh = sphereMesh(1);
    // Rank of d0 by Gaussian elimination on its columns' images.
    const rows: number[][] = [];
    for (let v = 0; v < mesh.vertexCount; v++) {
      const f = new Float64Array(mesh.vertexCount);
      f[v] = 1;
      rows.push(Array.from(d0(mesh, f)));
    }
    let rank = 0;
    const m = rows.map((r) => r.slice());
    for (let c = 0; c < mesh.edgeCount && rank < m.length; c++) {
      let p = -1;
      for (let r = rank; r < m.length; r++) if (Math.abs(m[r][c]) > 1e-9) p = r;
      if (p < 0) continue;
      [m[rank], m[p]] = [m[p], m[rank]];
      for (let r = 0; r < m.length; r++)
        if (r !== rank) {
          const k = m[r][c] / m[rank][c];
          for (let cc = 0; cc < mesh.edgeCount; cc++) m[r][cc] -= k * m[rank][cc];
        }
      rank++;
    }
    expect(flowDimensions(mesh).gradients).toBe(rank);
  });
});
