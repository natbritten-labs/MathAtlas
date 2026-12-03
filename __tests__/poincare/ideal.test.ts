import { describe, expect, it } from 'vitest';
import {
  FIGURE_EIGHT_VOLUME,
  REGULAR,
  analyseGluing,
  blochWigner,
  cabs,
  cdiv,
  cmul,
  csub,
  cuspLogs,
  dihedralAngles,
  edgeAngles,
  edgeParameter,
  edgeResidual,
  fillingHomology,
  lobachevsky,
  neumannZagier,
  newtonStep,
  residualNorm,
  slopeLength,
  solve,
  solveFilling,
  type Complex,
} from '@/lib/poincare/ideal';
import { enumerateCosets } from '@/lib/poincare/groups';

const close = (a: Complex, b: Complex, tol = 1e-10) => cabs(csub(a, b)) < tol;
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Λ(θ) by direct numerical integration of −log|2 sin t| (Simpson's rule after removing the log singularity at 0). */
function lobachevskyByQuadrature(theta: number): number {
  // −∫₀^θ log|2 sin t| dt = −∫₀^θ log(2 sin t / t) dt − (θ log θ − θ)
  const n = 2000;
  const h = theta / n;
  const f = (t: number) => (t === 0 ? Math.log(2) : Math.log((2 * Math.sin(t)) / t));
  let s = f(0) + f(theta);
  for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(k * h);
  return -(s * h) / 3 - (theta * Math.log(theta) - theta);
}

describe('Lobachevsky function and Bloch–Wigner dilogarithm', () => {
  it('the regular ideal tetrahedron has volume 3Λ(π/3) = 1.0149416064096536…', () => {
    expect(3 * lobachevsky(Math.PI / 3)).toBeCloseTo(1.0149416064096536, 14);
    expect(blochWigner(REGULAR)).toBeCloseTo(1.0149416064096536, 14);
  });

  it('D(i) is Catalan’s constant (angles π/2, π/4, π/4)', () => {
    expect(blochWigner([0, 1])).toBeCloseTo(0.915965594177219, 14);
  });

  it('agrees with numerical integration of −log|2 sin t|', () => {
    for (const theta of [0.1, 0.4, 0.9, 1.2, 1.5]) {
      expect(lobachevsky(theta)).toBeCloseTo(lobachevskyByQuadrature(theta), 9);
    }
  });

  it('Λ is odd with period π, and vanishes at multiples of π/2', () => {
    expect(lobachevsky(-0.7)).toBeCloseTo(-lobachevsky(0.7), 14);
    expect(lobachevsky(0.7 + Math.PI)).toBeCloseTo(lobachevsky(0.7), 13);
    expect(lobachevsky(Math.PI / 2)).toBeCloseTo(0, 14);
    expect(lobachevsky(0)).toBe(0);
    expect(Number.isNaN(lobachevsky(Infinity))).toBe(true);
  });

  it('the angles add up to π, and D satisfies D(z̄) = −D(z), D(1 − z) = −D(z), D(1/z) = −D(z)', () => {
    const z: Complex = [0.31, 1.27];
    const a = dihedralAngles(z);
    expect(a[0] + a[1] + a[2]).toBeCloseTo(Math.PI, 13);
    expect(blochWigner([z[0], -z[1]])).toBeCloseTo(-blochWigner(z), 13);
    expect(blochWigner([1 - z[0], -z[1]])).toBeCloseTo(-blochWigner(z), 13);
    expect(blochWigner(cdiv([1, 0], z))).toBeCloseTo(-blochWigner(z), 13);
  });

  it('the maximum volume is the regular tetrahedron’s', () => {
    for (const z of [[0.4, 0.9], [0.5, 0.7], [0.6, 0.85], [0.5, 1.0]] as Complex[]) expect(blochWigner(z)).toBeLessThan(blochWigner(REGULAR));
  });

  it('degenerate shapes give 0 on the real line and NaN at 0, 1 and non-finite input', () => {
    expect(blochWigner([2.5, 0])).toBe(0);
    expect(blochWigner([-1, 0])).toBe(0);
    expect(Number.isNaN(blochWigner([0, 0]))).toBe(true);
    expect(Number.isNaN(blochWigner([1, 0]))).toBe(true);
    expect(Number.isNaN(blochWigner([NaN, 1]))).toBe(true);
  });
});

describe('the gluing of two tetrahedra', () => {
  const g = analyseGluing();

  it('has two edges, each made of six tetrahedron edges, and one cusp with χ = 1 (a torus cusp)', () => {
    expect(g.edgeClasses.map((c) => c.length)).toEqual([6, 6]);
    expect(g.vertexClasses).toBe(1);
    expect(g.euler).toBe(1);
  });

  it('has H₁ = ℤ, like every knot complement, and an infinite π₁', () => {
    expect(g.homology).toBe('ℤ');
    expect(enumerateCosets(g.presentation, [], 2000).index).toBeNull();
  });

  it('each edge class meets every face pairing twice (once each way round)', () => {
    for (const cycle of g.faceCycles) expect(cycle).toHaveLength(6);
    const count = [0, 0, 0, 0];
    for (const cycle of g.faceCycles) for (const c of cycle) count[c.face]++;
    expect(count).toEqual([3, 3, 3, 3]);
  });

  it('the shape parameters round the first edge multiply to z(1 − z)w(1 − w), matching the edge equation', () => {
    const z: Complex = [0.3, 0.7];
    const w: Complex = [-0.4, 1.1];
    const param = (s: Complex, k: 0 | 1 | 2): Complex => (k === 0 ? s : k === 1 ? cdiv([1, 0], [1 - s[0], -s[1]]) : csub([1, 0], cdiv([1, 0], s)));
    const products = g.edgeClasses.map((cls) => cls.reduce<Complex>((acc, e) => cmul(acc, param(e.tet === 0 ? z : w, edgeParameter(e.a, e.b))), [1, 0]));
    const target = cmul(cmul(z, [1 - z[0], -z[1]]), cmul(w, [1 - w[0], -w[1]]));
    expect(close(products[0], target, 1e-12)).toBe(true);
    // The two edge equations are equivalent: their product is (zz′z″)²(ww′w″)² = 1.
    expect(close(cmul(products[0], products[1]), [1, 0], 1e-12)).toBe(true);
  });

  it('the angles round each edge total 2π + Im(edge residual), so exactly 360° at a solution', () => {
    const z: Complex = [0.3, 0.7];
    const w: Complex = [0.6, 1.4];
    const sums = edgeAngles(z, w, g).map((c) => c.reduce((s, e) => s + e.angle, 0));
    expect(sums[0]).toBeCloseTo(2 * Math.PI + edgeResidual(z, w)[1], 12);
    expect(sums[1]).toBeCloseTo(2 * Math.PI - edgeResidual(z, w)[1], 12);
    const regular = edgeAngles(REGULAR, REGULAR, g);
    for (const cls of regular) for (const e of cls) expect(e.angle).toBeCloseTo(Math.PI / 3, 13);
  });
});

describe('the complete hyperbolic structure', () => {
  it('Newton converges to z = w = e^{iπ/3}, two regular ideal tetrahedra', () => {
    const s = solve(null, [[0.3, 0.5], [0.8, 0.4]]);
    expect(s.status).toBe('geometric');
    expect(close(s.z, REGULAR)).toBe(true);
    expect(close(s.w, REGULAR)).toBe(true);
  });

  it('has volume 2.0298832128193…, the figure-eight knot’s hyperbolic volume (SnapPy m004)', () => {
    const s = solve(null, [[0.3, 0.5], [0.8, 0.4]]);
    expect(s.volume).toBeCloseTo(2.0298832128193, 12);
    expect(FIGURE_EIGHT_VOLUME).toBeCloseTo(2.0298832128193, 12);
  });

  it('both holonomies vanish there, and the cusp shape is 2√3·i', () => {
    const c = cuspLogs(REGULAR, REGULAR);
    expect(cabs(c.meridian)).toBeLessThan(1e-14);
    expect(cabs(c.longitude)).toBeLessThan(1e-14);
    // Near the complete structure log H(l) / log H(m) tends to the cusp shape.
    const near = solveFilling(2000, 0 + 1);
    const n = cuspLogs(near.z, near.w);
    const ratio = cdiv(n.longitude, n.meridian);
    expect(ratio[0]).toBeCloseTo(0, 2);
    expect(ratio[1]).toBeCloseTo(2 * Math.sqrt(3), 2);
    expect(slopeLength(0, 1)).toBeCloseTo(2 * Math.sqrt(3), 14);
  });

  it('each Newton step shrinks the residual quadratically near the solution', () => {
    let z: Complex = [0.55, 0.9];
    let w: Complex = [0.45, 0.8];
    const rs = [residualNorm(z, w, null)];
    for (let k = 0; k < 4; k++) {
      const next = newtonStep(z, w, null)!;
      z = next.z;
      w = next.w;
      rs.push(residualNorm(z, w, null));
    }
    for (let k = 1; k < rs.length; k++) expect(rs[k]).toBeLessThan(rs[k - 1]);
    expect(rs[3]).toBeLessThan(10 * rs[2] * rs[2] + 1e-15);
  });

  it('Newton refuses a shape at 0 or 1 instead of producing NaN', () => {
    expect(newtonStep([0, 0], REGULAR, null)).toBeNull();
    expect(newtonStep(REGULAR, [1, 0], null)).toBeNull();
    const far = solve(null, [[40, 0.001], [-30, 0.001]]);
    expect(['geometric', 'non-geometric', 'degenerate', 'failed']).toContain(far.status);
    expect(Number.isFinite(far.residual) || far.residual === Infinity).toBe(true);
  });
});

describe('Dehn filling', () => {
  it('the 5/1 filling is the Meyerhoff manifold, volume 0.9813688…', () => {
    const s = solveFilling(5, 1);
    expect(s.status).toBe('geometric');
    expect(s.volume).toBeCloseTo(0.98136883, 6);
    // The knot is its own mirror image, so −5/1 gives the same volume.
    expect(solveFilling(-5, 1).volume).toBeCloseTo(0.98136883, 6);
  });

  it('the ten exceptional slopes have no geometric solution', () => {
    const exceptional: [number, number][] = [[1, 0], [0, 1], [1, 1], [-1, 1], [2, 1], [-2, 1], [3, 1], [-3, 1], [4, 1], [-4, 1]];
    for (const [p, q] of exceptional) {
      const s = solveFilling(p, q);
      expect(s.status, `${p}/${q}`).not.toBe('geometric');
      expect(s.volume).toBeNull();
    }
  });

  it('6/1, 1/2 and every other slope with |p| ≤ 12, q ≤ 6 is hyperbolic', () => {
    expect(solveFilling(6, 1).status).toBe('geometric');
    expect(solveFilling(1, 2).status).toBe('geometric');
    let count = 0;
    for (let q = 1; q <= 6; q++) {
      for (let p = -12; p <= 12; p++) {
        if (gcd(p, q) !== 1 || (q === 1 && Math.abs(p) <= 4)) continue;
        const s = solveFilling(p, q);
        expect(s.status, `${p}/${q}`).toBe('geometric');
        expect(s.volume!).toBeGreaterThan(0.98);
        expect(s.volume!).toBeLessThan(FIGURE_EIGHT_VOLUME);
        count++;
      }
    }
    expect(count).toBeGreaterThan(80);
  });

  it('the p/1 volumes increase towards 2.0299 without reaching it', () => {
    let last = 0;
    for (let p = 5; p <= 60; p++) {
      const v = solveFilling(p, 1).volume!;
      expect(v).toBeGreaterThan(last);
      expect(v).toBeLessThan(FIGURE_EIGHT_VOLUME);
      last = v;
    }
    expect(solveFilling(5000, 1).volume!).toBeCloseTo(FIGURE_EIGHT_VOLUME, 5);
  });

  it('Neumann–Zagier’s estimate gets better like 1/Q²', () => {
    for (const p of [20, 40, 80]) {
      const v = solveFilling(p, 1).volume!;
      const est = neumannZagier(p, 1)!;
      const Q = (slopeLength(p, 1) ** 2) / (2 * Math.sqrt(3));
      expect(Math.abs(v - est) * Q * Q).toBeLessThan(50);
    }
    expect(neumannZagier(0, 0)).toBeNull();
  });

  it('the meridian and longitude logs satisfy the filling equation at the solution', () => {
    const s = solveFilling(7, 2);
    const c = cuspLogs(s.z, s.w);
    expect(7 * c.meridian[0] + 2 * c.longitude[0]).toBeCloseTo(0, 10);
    expect(7 * c.meridian[1] + 2 * c.longitude[1]).toBeCloseTo(2 * Math.PI, 10);
    expect(cabs(edgeResidual(s.z, s.w))).toBeLessThan(1e-10);
  });
});

describe('homology of the fillings', () => {
  it('is ℤ/|p|: S³ for 1/0, ℤ for 0/1, homology spheres for ±1', () => {
    expect(fillingHomology(1, 0)).toBe('0');
    expect(fillingHomology(0, 1)).toBe('ℤ');
    expect(fillingHomology(-1, 1)).toBe('0');
    expect(fillingHomology(5, 1)).toBe('ℤ/5');
    expect(fillingHomology(-12, 5)).toBe('ℤ/12');
    expect(fillingHomology(0, 0)).toBeNull();
    expect(fillingHomology(1.5, 1)).toBeNull();
  });
});
