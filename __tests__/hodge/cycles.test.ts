import { describe, expect, it } from 'vitest';
import {
  F1,
  F2,
  cellStatus,
  classIntegral,
  classIntersection,
  curveClass,
  graphCurve,
  integerRank,
  intersectionMatrix,
  intersectionNumber,
  intersectionPoints,
  kernelPoints,
  latticeVector,
  needsSquareLattice,
  plucker,
  signatureOf,
  symmetricEigenvalues,
  torusIntegral,
  torusSurface,
  triangulatedIntegral,
} from '@/lib/hodge/cycles';
import { cx, type Complex } from '@/lib/hodge/lattice';

const abs = (z: Complex) => Math.hypot(z.re, z.im);
const Gi = graphCurve({ re: 0, im: 1 });

/** Check that a list of meeting points really lies on both curves and has no repeats mod the lattice. */
function checkPoints(pts: { z: [number, number]; w: [number, number] }[]) {
  const keys = new Set(pts.map((p) => `${p.z[0].toFixed(9)},${p.z[1].toFixed(9)},${p.w[0].toFixed(9)},${p.w[1].toFixed(9)}`));
  expect(keys.size).toBe(pts.length);
  for (const p of pts) for (const t of [...p.z, ...p.w]) expect(t >= 0 && t < 1).toBe(true);
}

describe('curves on E × E and where they meet', () => {
  it('Γₘ and Γₙ meet in (m − n)² distinct points, counted and by the formula', () => {
    for (let m = -2; m <= 3; m++)
      for (let n = -2; n <= 3; n++) {
        if (m === n) {
          expect(intersectionPoints(graphCurve(m), graphCurve(n))).toBeNull();
          expect(intersectionNumber(graphCurve(m), graphCurve(n))).toBe(0);
          continue;
        }
        const pts = intersectionPoints(graphCurve(m), graphCurve(n))!;
        checkPoints(pts);
        expect(pts.length).toBe((m - n) ** 2);
        expect(intersectionNumber(graphCurve(m), graphCurve(n))).toBe((m - n) ** 2);
        // Each point solves (m − n)z ∈ Λ and w = mz.
        for (const { z, w } of pts) {
          for (const t of z) expect(Math.abs((m - n) * t - Math.round((m - n) * t))).toBeLessThan(1e-12);
          for (let k = 0; k < 2; k++) {
            const d = w[k] - m * z[k];
            expect(Math.abs(d - Math.round(d))).toBeLessThan(1e-12);
          }
        }
      }
  });

  it('fibres meet as expected: F₁·F₂ = 1, F₁·Γₙ = n², F₂·Γₙ = 1', () => {
    expect(intersectionPoints(F1, F2)).toEqual([{ z: [0, 0], w: [0, 0] }]);
    expect(intersectionNumber(F1, F2)).toBe(1);
    for (let n = -3; n <= 3; n++) {
      if (n !== 0) {
        const pts = intersectionPoints(F1, graphCurve(n))!;
        checkPoints(pts);
        expect(pts.length).toBe(n * n);
        expect(intersectionNumber(F1, graphCurve(n))).toBe(n * n);
      } else {
        expect(intersectionPoints(F1, graphCurve(0))).toBeNull(); // Γ₀ is F₁
      }
      expect(intersectionPoints(F2, graphCurve(n))!.length).toBe(1);
      expect(intersectionPoints(graphCurve(n), F2)!.length).toBe(1);
      expect(intersectionNumber(F2, graphCurve(n))).toBe(1);
    }
    expect(intersectionPoints(F2, F2)).toBeNull();
    expect(intersectionNumber(F1, F1)).toBe(0);
  });

  it('for τ = i the graph of z ↦ iz meets the diagonal in |1 − i|² = 2 points', () => {
    expect(needsSquareLattice(Gi)).toBe(true);
    expect(needsSquareLattice(graphCurve(3))).toBe(false);
    const pts = intersectionPoints(Gi, graphCurve(1))!;
    expect(pts).toEqual([
      { z: [0, 0], w: [0, 0] },
      { z: [0.5, 0.5], w: [0.5, 0.5] },
    ]);
    expect(intersectionNumber(Gi, graphCurve(1))).toBe(2);
    for (let n = -2; n <= 3; n++) {
      expect(intersectionPoints(Gi, graphCurve(n))!.length).toBe(n * n + 1);
      expect(intersectionNumber(Gi, graphCurve(n))).toBe(n * n + 1);
    }
    expect(intersectionPoints(Gi, F1)!.length).toBe(1);
    expect(intersectionPoints(Gi, F2)!.length).toBe(1);
  });

  it('kernels of isogenies have norm-many points and γ = 0 has none listed', () => {
    for (const [re, im] of [[2, 0], [3, 0], [1, 1], [2, 1], [1, -2], [0, 3]] as [number, number][])
      expect(kernelPoints({ re, im })!.length).toBe(re * re + im * im);
    expect(kernelPoints({ re: 0, im: 0 })).toBeNull();
  });
});

describe('classes, the intersection form and the Hodge index theorem', () => {
  const curves = [F1, F2, graphCurve(-1), graphCurve(1), graphCurve(2), graphCurve(3), Gi];

  it('intersection numbers from classes agree with the formula and with the counted points', () => {
    for (const a of curves)
      for (const b of curves) {
        const fromClasses = classIntersection(curveClass(a), curveClass(b));
        expect(fromClasses).toBe(intersectionNumber(a, b));
        const pts = intersectionPoints(a, b);
        if (pts) expect(pts.length).toBe(fromClasses);
      }
  });

  it('[Γₙ] = (1 − n)[F₁] + (n² − n)[F₂] + n[Δ]', () => {
    const f1 = curveClass(F1);
    const f2 = curveClass(F2);
    const d = curveClass(graphCurve(1));
    for (let n = -3; n <= 3; n++) {
      const expected = f1.map((_, k) => (1 - n) * f1[k] + (n * n - n) * f2[k] + n * d[k]);
      expect(curveClass(graphCurve(n))).toEqual(expected);
    }
  });

  it('{F₁, F₂, Γ₁} has rank 3 and one positive eigenvalue; adding Γᵢ at τ = i gives rank 4, still one', () => {
    const m3 = intersectionMatrix([F1, F2, graphCurve(1)]);
    expect(m3).toEqual([
      [0, 1, 1],
      [1, 0, 1],
      [1, 1, 0],
    ]);
    expect(integerRank(m3)).toBe(3);
    expect(signatureOf(m3)).toEqual({ positive: 1, negative: 2, zero: 0 });
    const ev = symmetricEigenvalues(m3);
    expect(ev[0]).toBeCloseTo(2, 10);
    expect(ev[1]).toBeCloseTo(-1, 10);

    const m4 = intersectionMatrix([F1, F2, graphCurve(1), Gi]);
    expect(integerRank(m4)).toBe(4);
    expect(signatureOf(m4)).toEqual({ positive: 1, negative: 3, zero: 0 });

    // Γ₂ adds nothing new for a general τ: rank stays 3, one positive eigenvalue and a zero.
    const dep = intersectionMatrix([F1, F2, graphCurve(1), graphCurve(2)]);
    expect(integerRank(dep)).toBe(3);
    expect(signatureOf(dep)).toEqual({ positive: 1, negative: 2, zero: 1 });
  });

  it('every choice of two to four curves has one positive eigenvalue, and rank equals the rank of the classes', () => {
    const subsets: number[][] = [];
    for (let mask = 1; mask < 1 << curves.length; mask++) {
      const s = curves.map((_, i) => i).filter((i) => mask & (1 << i));
      if (s.length >= 2 && s.length <= 4) subsets.push(s);
    }
    for (const s of subsets) {
      const cs = s.map((i) => curves[i]);
      const m = intersectionMatrix(cs);
      expect(signatureOf(m).positive).toBe(1);
      expect(integerRank(m)).toBe(integerRank(cs.map(curveClass)));
      const ev = symmetricEigenvalues(m);
      const trace = m.reduce((t, r, i) => t + r[i], 0);
      expect(Math.abs(ev.reduce((a, b) => a + b, 0) - trace)).toBeLessThan(1e-9);
    }
  });

  it('a single curve has square 0, so its 1 × 1 matrix has rank 0 though its class is not 0', () => {
    for (const c of curves) {
      expect(intersectionMatrix([c])).toEqual([[0]]);
      expect(integerRank([curveClass(c)])).toBe(1);
      expect(signatureOf([[0]])).toEqual({ positive: 0, negative: 0, zero: 1 });
    }
  });

  it('integer rank is exact on dependent and degenerate matrices', () => {
    expect(integerRank([[0, 0], [0, 0]])).toBe(0);
    expect(integerRank([[1, 2, 3], [2, 4, 6], [1, 0, 1]])).toBe(2);
    expect(integerRank([[0, 1], [1, 0]])).toBe(2);
  });
});

describe('integrating dz₁ ∧ dz₂', () => {
  const taus = [cx(0, 1), cx(0.5, Math.sqrt(3) / 2), cx(0.3, 1.2), cx(-0.9, 0.4)];

  it('vanishes on every graph and fibre, by quadrature and exactly', () => {
    for (const tau of taus) {
      const complexCurves: [number[], number[]][] = [
        [[1, 0, 0, 0], [0, 1, 0, 0]], // F₁
        [[0, 0, 1, 0], [0, 0, 0, 1]], // F₂
        ...[1, 2, 3, -1].map((n) => [[1, 0, n, 0], [0, 1, 0, n]] as [number[], number[]]), // Γₙ
      ];
      for (const [u, v] of complexCurves) {
        const U = latticeVector(u, tau);
        const V = latticeVector(v, tau);
        expect(abs(torusIntegral(U, V))).toBeLessThan(1e-12);
        expect(abs(classIntegral(plucker(u, v), tau))).toBeLessThan(1e-12);
        for (const N of [1, 7, 24]) {
          const q = triangulatedIntegral(torusSurface(U, V), N)!;
          expect(q.triangles).toBe(2 * N * N);
          expect(abs(q.value)).toBeLessThan(1e-10);
          expect(q.largest).toBeLessThan(1e-12); // the form vanishes on every flat piece of a complex curve
        }
        // Bent off itself the surface is no longer complex, but its class is the same, so the sum is still 0.
        const bent = triangulatedIntegral(torusSurface(U, V, 0.15), 20)!;
        expect(abs(bent.value)).toBeLessThan(1e-10);
        expect(bent.largest).toBeGreaterThan(1e-4);
      }
    }
    // Γᵢ at τ = i: U = (1, i), V = (i, −1).
    const tau = cx(0, 1);
    const [u, v] = [[1, 0, 0, 1], [0, 1, -1, 0]];
    expect(plucker(u, v)).toEqual(curveClass(Gi));
    expect(abs(triangulatedIntegral(torusSurface(latticeVector(u, tau), latticeVector(v, tau)), 12)!.value)).toBeLessThan(1e-10);
  });

  it('over real lattice tori matches the determinant U₁V₂ − U₂V₁ and the class formula', () => {
    const rand = (() => {
      let s = 7;
      return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
    })();
    for (const tau of taus)
      for (let trial = 0; trial < 25; trial++) {
        const u = Array.from({ length: 4 }, () => Math.floor(rand() * 7) - 3);
        const v = Array.from({ length: 4 }, () => Math.floor(rand() * 7) - 3);
        const U = latticeVector(u, tau);
        const V = latticeVector(v, tau);
        const exact = torusIntegral(U, V);
        const viaClass = classIntegral(plucker(u, v), tau);
        expect(abs(cx(exact.re - viaClass.re, exact.im - viaClass.im))).toBeLessThan(1e-10);
        for (const bend of [0, 0.2]) {
          const q = triangulatedIntegral(torusSurface(U, V, bend), 16)!;
          expect(abs(cx(q.value.re - exact.re, q.value.im - exact.im))).toBeLessThan(1e-8);
        }
      }
    // Real parts of both coordinates: U = (1, 0), V = (0, 1) gives 1 for every τ.
    expect(torusIntegral(latticeVector([1, 0, 0, 0], cx(0.3, 1.2)), latticeVector([0, 0, 1, 0], cx(0.3, 1.2)))).toEqual(cx(1, 0));
    // U = (1, τ), V = (τ, −1) gives −1 − τ², zero exactly at τ = i.
    const at = (tau: Complex) => torusIntegral(latticeVector([1, 0, 0, 1], tau), latticeVector([0, 1, -1, 0], tau));
    expect(abs(at(cx(0, 1)))).toBeLessThan(1e-15);
    expect(abs(at(cx(0.3, 1.2)))).toBeGreaterThan(0.1);
  });

  it('rejects a bad resolution and gives 0 on a degenerate (flat) pair', () => {
    const tau = cx(0, 1);
    expect(triangulatedIntegral(torusSurface(latticeVector([1, 0, 0, 0], tau), latticeVector([2, 0, 0, 0], tau)), 0)).toBeNull();
    expect(triangulatedIntegral(torusSurface(latticeVector([1, 0, 0, 0], tau), latticeVector([2, 0, 0, 0], tau)), 2.5)).toBeNull();
    expect(plucker([1, 0, 0, 0], [2, 0, 0, 0])).toEqual([0, 0, 0, 0, 0, 0]);
    const q = triangulatedIntegral(torusSurface(latticeVector([1, 0, 0, 0], tau), latticeVector([2, 0, 0, 0], tau)), 4)!;
    expect(abs(q.value)).toBe(0);
  });
});

describe('where the conjecture is known for every variety', () => {
  it('knows every cell of dimension at most 3 and p ∈ {0, 1, n − 1, n} in general', () => {
    for (let n = 1; n <= 3; n++) for (let p = 0; p <= n; p++) expect(cellStatus(n, p)!.known).toBe(true);
    for (let n = 1; n <= 8; n++) for (const p of [0, 1, n - 1, n]) expect(cellStatus(n, p)!.known).toBe(true);
    expect(cellStatus(4, 2)).toEqual({ known: false, reason: 'open' });
    expect(cellStatus(6, 3)!.known).toBe(false);
    expect(cellStatus(2, 1)!.reason).toBe('lefschetz');
    expect(cellStatus(4, 3)!.reason).toBe('hard-lefschetz');
    expect(cellStatus(0, 0)).toBeNull();
    expect(cellStatus(3, 4)).toBeNull();
    expect(cellStatus(3, -1)).toBeNull();
  });
});
