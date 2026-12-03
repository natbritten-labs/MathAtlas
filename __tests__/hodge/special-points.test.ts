import { describe, expect, it, vi } from 'vitest';
import {
  canonicalTau, determinant, familyDiamond, hermiteForms, isPrimitive, isogenousPoints, LATTICE_PRESETS, lefschetzCoverage,
  mobiusQuadratic, presetRank, truncatedDomainArea, type VarietyFamily,
} from '@/lib/hodge/special-points';
import { cabs, cx, exactHomRank, mobius, quadraticToComplex, relationMatrix, relationsNear, SPECIAL_TAUS } from '@/lib/hodge/lattice';
import { bettiNumbers } from '@/lib/hodge/hodge-numbers';

vi.setConfig({ testTimeout: 30_000 });

const sigma1 = (m: number) => {
  let s = 0;
  for (let k = 1; k <= m; k++) if (m % k === 0) s += k;
  return s;
};
/** ψ(m) = m ∏ (1 + 1/p): the number of primitive forms of determinant m. */
const psi = (m: number) => {
  let r = m;
  let x = m;
  for (let p = 2; p <= x; p++)
    if (x % p === 0) {
      r = (r / p) * (p + 1);
      while (x % p === 0) x /= p;
    }
  return r;
};
const close = (a: { re: number; im: number }, b: { re: number; im: number }) => cabs(cx(a.re - b.re, a.im - b.im));
const GENERIC = cx(0.3, Math.PI / 3);

describe('Hermite normal forms and isogenous points', () => {
  it('counts the Hermite forms of determinant m as σ₁(m), and the primitive ones as ψ(m)', () => {
    for (let m = 1; m <= 40; m++) {
      const forms = hermiteForms(m);
      expect(forms.length).toBe(sigma1(m));
      for (const f of forms) expect(determinant(f)).toBe(m);
      expect(forms.filter(isPrimitive).length).toBe(psi(m));
    }
    expect(hermiteForms(0)).toEqual([]);
    expect(hermiteForms(2.5)).toEqual([]);
  });

  it('canonicalises the boundary of the fundamental domain once', () => {
    const a = canonicalTau(cx(0.5, 1.3)).tau;
    const b = canonicalTau(cx(-0.5, 1.3)).tau;
    expect(close(a, b)).toBeLessThan(1e-12);
    const c = canonicalTau(cx(Math.cos(1.2), Math.sin(1.2)));
    expect(c.tau.re).toBeLessThan(0);
    expect(close(mobius(c.matrix, cx(Math.cos(1.2), Math.sin(1.2)))!, c.tau)).toBeLessThan(1e-12);
    expect(determinant(c.matrix)).toBe(1);
  });

  it('gives distinct points for a generic τ₁, one per primitive form, each really τ₂ = M·τ₁', () => {
    for (let N = 1; N <= 10; N++) {
      const pts = isogenousPoints(GENERIC, N);
      let expected = 0;
      for (let m = 1; m <= N; m++) expected += psi(m);
      expect(pts.length).toBe(expected);
      for (const p of pts) {
        expect(Math.abs(p.tau.re)).toBeLessThanOrEqual(0.5 + 1e-9);
        expect(p.tau.re ** 2 + p.tau.im ** 2).toBeGreaterThanOrEqual(1 - 1e-9);
        expect(determinant(p.matrix)).toBe(p.degree);
        expect(close(mobius(p.matrix, GENERIC)!, p.tau)).toBeLessThan(1e-9);
      }
      // pairwise distinct
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) expect(close(pts[i].tau, pts[j].tau)).toBeGreaterThan(1e-6);
    }
    expect(isogenousPoints(cx(0, -1), 5)).toEqual([]);
    expect(isogenousPoints(GENERIC, 0)).toEqual([]);
  });

  it('for τ₁ = i, every isogenous point lies in ℚ(i) exactly, where the curve-class count is 4', () => {
    const i = SPECIAL_TAUS.square;
    const pts = isogenousPoints(quadraticToComplex(i), 25);
    expect(pts.length).toBeGreaterThan(10);
    for (const p of pts) {
      const q = mobiusQuadratic(p.matrix, i)!;
      expect(q.D).toBe(1);
      expect(close(quadraticToComplex(q), p.tau)).toBeLessThan(1e-9);
      expect(exactHomRank(i, q)).toBe(2);
    }
    // multiplication by 1 + i is a degree-2 isogeny from E_i to itself, so i is reached by degree 1 first
    expect(pts[0].degree).toBe(1);
    expect(close(pts[0].tau, cx(0, 1))).toBeLessThan(1e-12);
    // the hexagonal point too
    const rho = SPECIAL_TAUS.hexagonal;
    for (const p of isogenousPoints(quadraticToComplex(rho), 15)) expect(exactHomRank(rho, mobiusQuadratic(p.matrix, rho)!)).toBe(2);
    expect(mobiusQuadratic([[0, 0], [0, 0]], i)).toBeNull();
  });

  it('the area of the truncated fundamental domain matches a direct integral', () => {
    let s = 0;
    const steps = 20000;
    for (let k = 0; k < steps; k++) {
      const x = -0.5 + (k + 0.5) / steps;
      s += (3 - Math.sqrt(1 - x * x)) / steps;
    }
    expect(Math.abs(truncatedDomainArea(3) - s)).toBeLessThan(1e-8);
  });
});

describe('presets on E × E′', () => {
  it('have exact ranks 2, 3, 4, 4, 2, and the numerical search with N = 4 agrees', () => {
    expect(LATTICE_PRESETS.map(presetRank)).toEqual([2, 3, 4, 4, 2]);
    for (const p of LATTICE_PRESETS) expect(2 + relationsNear(p.tau1, p.tau2, 4).length).toBe(presetRank(p));
  });

  it('the τ₂ = 2τ₁ relation has an isogeny matrix of determinant ±2 that maps τ₁ to τ₂', () => {
    const p = LATTICE_PRESETS.find((x) => x.id === 'double')!;
    const [r] = relationsNear(p.tau1, p.tau2, 4);
    const M = relationMatrix(r.coefficients);
    expect(Math.abs(determinant(M))).toBe(2);
    expect(close(mobius(M, p.tau1)!, p.tau2)).toBeLessThan(1e-12);
  });
});

describe('which degrees the Lefschetz theorems cover', () => {
  const open = (n: number) => lefschetzCoverage(n).filter((c) => c.status === 'open').map((c) => c.degree);
  it('covers every even degree for n ≤ 3, leaves degree 4 for n = 4 and degrees 4, 6 for n = 5', () => {
    for (const n of [1, 2, 3]) expect(open(n)).toEqual([]);
    expect(open(4)).toEqual([4]);
    expect(open(5)).toEqual([4, 6]);
    expect(open(6)).toEqual([4, 6, 8]);
    expect(lefschetzCoverage(3).map((c) => c.status)).toEqual(['trivial', 'odd', 'lefschetz', 'odd', 'hard', 'odd', 'trivial']);
    expect(lefschetzCoverage(0)).toEqual([]);
  });

  it('hard Lefschetz pairs equal Betti and Hodge numbers in every family', () => {
    const families: VarietyFamily[] = ['projective', 'cubic', 'quartic', 'abelian'];
    for (const f of families)
      for (let n = 2; n <= 6; n++) {
        const h = familyDiamond(f, n);
        const b = bettiNumbers(h);
        for (let k = 0; k <= n; k++) expect(b[k]).toBe(b[2 * n - k]);
        expect(h[1][1]).toBe(h[n - 1][n - 1]);
      }
    expect(familyDiamond('abelian', 2)[1][1]).toBe(4);
    expect(familyDiamond('quartic', 2)[1][1]).toBe(20);
  });
});
