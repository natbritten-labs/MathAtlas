import { describe, expect, it } from 'vitest';
import { mod, powmod, primesUpTo } from '@/lib/langlands/arith';
import { cubicFormSeries } from '@/lib/langlands/cubic-law';
import {
  CURVES,
  discriminant,
  getCurve,
  invariants,
  listPoints,
  pointOrder,
  traceOfFrobenius,
} from '@/lib/langlands/elliptic';
import { latticeInvariants } from '@/lib/langlands/modularity';
import { polyEval, rootsMod } from '@/lib/langlands/polymod';
import { ramanujanTau, sigmaTable } from '@/lib/langlands/qseries';
import {
  TAU_CONGRUENCES,
  addGridPoints,
  applyMatrix,
  centred,
  charPolyKind,
  complexRoots,
  congruenceApplies,
  congruenceFormula,
  conjugationMatrix,
  createTauModJob,
  cubicRootCount,
  doubleX,
  eigenlineCounts,
  evalPolyComplex,
  frobeniusClass,
  getTauCongruence,
  glOrder,
  gridPointOrder,
  gridToComplex,
  isUnramified,
  matrixCount,
  matrixCountsBruteForce,
  nearestRoot,
  periodBasis,
  predictedProportion,
  representativeMatrix,
  stableLineCount,
  sigmaMod,
  summariseTally,
  tallyCurve,
  tallyTau,
  tauMod,
  threeDivisionPolynomial,
  threeTorsionCheck,
  torsionX,
  twoDivisionPolynomial,
  twoTorsionCheck,
  weierstrassP,
} from '@/lib/langlands/galois-reps';

const E37 = getCurve('37a').curve;
const E11 = getCurve('11a').curve;
const E14 = getCurve('14a').curve;
const E32 = getCurve('32a').curve;

describe('division polynomials', () => {
  it('writes ψ₂² and ψ₃ for 37a', () => {
    // y² + y = x³ − x: b₂ = 0, b₄ = −2, b₆ = 1, b₈ = −1.
    expect(twoDivisionPolynomial(E37)).toEqual([1, -4, 0, 4]);
    expect(threeDivisionPolynomial(E37)).toEqual([-1, 3, -6, 0, 3]);
  });

  it('finds complex roots that really are roots, in conjugate pairs', () => {
    for (const { curve } of CURVES) {
      for (const f of [twoDivisionPolynomial(curve), threeDivisionPolynomial(curve)]) {
        const roots = complexRoots(f);
        expect(roots).toHaveLength(f.length - 1);
        const size = Math.max(...f.map(Math.abs));
        for (const r of roots) {
          const v = evalPolyComplex(f, r);
          expect(Math.hypot(v.re, v.im)).toBeLessThan(1e-7 * size * (1 + Math.hypot(r.re, r.im)) ** 4);
          expect(nearestRoot({ re: r.re, im: -r.im }, roots).distance).toBeLessThan(1e-8);
        }
      }
    }
  });

  it('ψ₂² of 37a has three real roots; ψ₃ has two real roots and a complex pair', () => {
    expect(complexRoots(twoDivisionPolynomial(E37)).filter((r) => r.im === 0)).toHaveLength(3);
    expect(complexRoots(threeDivisionPolynomial(E37)).filter((r) => r.im === 0)).toHaveLength(2);
  });

  it('a point of order 3 modulo p has x-coordinate a root of ψ₃, and of order 2 a root of ψ₂²', () => {
    let seen3 = 0;
    let seen2 = 0;
    for (const E of [E37, E11, E14]) {
      const psi2 = twoDivisionPolynomial(E);
      const psi3 = threeDivisionPolynomial(E);
      for (const p of primesUpTo(60)) {
        if (p < 5 || mod(discriminant(E), p) === 0) continue;
        const roots3 = new Set<number>();
        for (const P of listPoints(E, p)) {
          if (P === null) continue;
          const order = pointOrder(E, P, p);
          if (order === 3) {
            expect(polyEval(psi3, P.x, p)).toBe(0);
            roots3.add(P.x);
            seen3++;
          }
          if (order === 2) {
            expect(polyEval(psi2, P.x, p)).toBe(0);
            seen2++;
          }
        }
        // Conversely a root of ψ₃ in F_p with no point over F_p above it is still allowed
        // (the y-coordinate may need a quadratic extension), but never the reverse.
        for (const x of roots3) expect(rootsMod(psi3, p)).toContain(x);
      }
    }
    expect(seen3).toBeGreaterThan(20);
    expect(seen2).toBeGreaterThan(20);
  });
});

describe('the period lattice and ℘', () => {
  it('recovers c₄ and c₆ of every catalogue curve from its lattice', () => {
    for (const { curve } of CURVES) {
      const basis = periodBasis(curve);
      const { c4, c6 } = invariants(curve);
      const found = latticeInvariants(basis.omega1, basis.omega2);
      expect(found.c4.re).toBeCloseTo(c4, 5);
      expect(found.c6.re).toBeCloseTo(c6, 4);
      expect(basis.omega1.im).toBe(0);
      expect(basis.omega2.im).toBeGreaterThan(0);
      // Positive discriminant: two real loops, rectangular lattice.
      expect(basis.shape).toBe(discriminant(curve) > 0 ? 'rectangular' : 'rhombic');
    }
  });

  it('℘ satisfies its differential equation and is periodic', () => {
    const basis = periodBasis(E37);
    const { c4, c6 } = invariants(E37);
    const g2 = c4 / 12;
    const g3 = c6 / 216;
    const P = (re: number, im: number) => weierstrassP({ re, im }, basis.omega1, basis.omega2)!;
    for (const [re, im] of [
      [0.7, 0.4],
      [1.9, 1.3],
      [2.5, 2.2],
    ]) {
      const h = 1e-5;
      const centre = P(re, im);
      const left = P(re - h, im);
      const right = P(re + h, im);
      const d = { re: (right.re - left.re) / (2 * h), im: (right.im - left.im) / (2 * h) };
      const lhs = { re: d.re * d.re - d.im * d.im, im: 2 * d.re * d.im };
      const rhs = evalPolyComplex([-g3, -g2, 0, 4], centre);
      expect(Math.hypot(lhs.re - rhs.re, lhs.im - rhs.im)).toBeLessThan(1e-5 * (1 + Math.hypot(rhs.re, rhs.im)));
      const shifted = P(re + 2 * basis.omega1.re + basis.omega2.re, im + basis.omega2.im);
      expect(Math.hypot(shifted.re - centre.re, shifted.im - centre.im)).toBeLessThan(1e-8);
    }
    expect(weierstrassP({ re: 0, im: 0 }, basis.omega1, basis.omega2)).toBeNull();
  });

  it('sends the 2- and 3-torsion grid onto the roots of ψ₂² and ψ₃, for every catalogue curve', () => {
    for (const { curve } of CURVES) {
      const basis = periodBasis(curve);
      for (const [n, f] of [
        [2, twoDivisionPolynomial(curve)],
        [3, threeDivisionPolynomial(curve)],
      ] as const) {
        const roots = complexRoots(f);
        const used = new Set<number>();
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const x = torsionX(curve, basis, n, [i, j]);
            if (i === 0 && j === 0) {
              expect(x).toBeNull();
              continue;
            }
            const { index, distance } = nearestRoot(x!, roots);
            expect(distance).toBeLessThan(1e-8);
            used.add(index);
          }
        }
        expect(used.size).toBe(roots.length);
      }
    }
  });

  it('doubling a point of order 4 or 5 on the grid matches the duplication formula', () => {
    for (const E of [E37, E11, E14, E32]) {
      const basis = periodBasis(E);
      for (const n of [4, 5]) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            if (gridPointOrder([i, j], n) <= 2) continue;
            const x = torsionX(E, basis, n, [i, j])!;
            const twice = torsionX(E, basis, n, [2 * i, 2 * j])!;
            const formula = doubleX(E, x);
            expect(Math.hypot(formula.re - twice.re, formula.im - twice.im)).toBeLessThan(1e-6 * (1 + Math.hypot(twice.re, twice.im)));
          }
        }
      }
    }
  });

  it('11a has rational points of order 5: x = 0 and x = 1 appear in the 5-torsion grid', () => {
    const basis = periodBasis(E11);
    const xs: number[] = [];
    for (let i = 1; i < 5; i++) xs.push(torsionX(E11, basis, 5, [i, 0])!.re);
    for (const target of [0, 1]) expect(Math.min(...xs.map((x) => Math.abs(x - target)))).toBeLessThan(1e-8);
  });

  it('complex conjugation acts on the grid by the stated matrix', () => {
    for (const { curve } of CURVES) {
      const basis = periodBasis(curve);
      for (const n of [2, 3, 4, 5]) {
        const m = conjugationMatrix(basis.shape, n);
        // The matrix is an involution of determinant −1.
        expect(applyMatrix(m, applyMatrix(m, [1, 0], n), n)).toEqual([1, 0]);
        expect(applyMatrix(m, applyMatrix(m, [0, 1], n), n)).toEqual([0, 1]);
        expect(mod(m[0][0] * m[1][1] - m[0][1] * m[1][0], n)).toBe(n - 1);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            if (i === 0 && j === 0) continue;
            const x = torsionX(curve, basis, n, [i, j])!;
            const image = torsionX(curve, basis, n, applyMatrix(m, [i, j], n))!;
            expect(Math.hypot(image.re - x.re, image.im + x.im)).toBeLessThan(1e-7 * (1 + Math.hypot(x.re, x.im)));
          }
        }
      }
    }
  });

  it('adds grid points modulo n', () => {
    expect(addGridPoints([2, 1], [2, 2], 3)).toEqual([1, 0]);
    expect(gridPointOrder([2, 0], 4)).toBe(2);
    expect(gridPointOrder([1, 2], 4)).toBe(4);
    expect(gridPointOrder([0, 0], 5)).toBe(1);
    const basis = periodBasis(E37);
    const z = gridToComplex(basis, 3, [1, 2]);
    expect(z.re).toBeCloseTo(basis.omega1.re / 3, 12);
    expect(z.im).toBeCloseTo((2 * basis.omega2.im) / 3, 12);
  });
});

describe('matrices of GL₂(F_ℓ) by trace and determinant', () => {
  it('class sizes agree with a list of all matrices and sum to |GL₂(F_ℓ)|', () => {
    for (const ell of [2, 3, 5, 7, 11, 13]) {
      const brute = matrixCountsBruteForce(ell);
      let sum = 0;
      let share = 0;
      for (let t = 0; t < ell; t++) {
        for (let d = 0; d < ell; d++) {
          expect(matrixCount(ell, t, d)).toBe(brute[t * ell + d]);
          sum += matrixCount(ell, t, d);
          if (d > 0) share += predictedProportion(ell, t, d);
        }
      }
      expect(sum).toBe(glOrder(ell));
      expect(share).toBeCloseTo(1, 12);
    }
    expect(glOrder(2)).toBe(6);
    expect(glOrder(3)).toBe(48);
  });

  it('for odd ℓ the three sizes follow t² − 4d', () => {
    for (const ell of [3, 5, 7, 11, 13]) {
      for (let t = 0; t < ell; t++) {
        for (let d = 1; d < ell; d++) {
          const disc = mod(t * t - 4 * d, ell);
          const symbol = disc === 0 ? 0 : powmod(disc, (ell - 1) / 2, ell) === 1 ? 1 : -1;
          const expected = symbol === 1 ? 'split' : symbol === 0 ? 'double' : 'irreducible';
          expect(charPolyKind(ell, t, d)).toBe(expected);
        }
      }
    }
  });
});

describe('a representative matrix', () => {
  it('has the requested trace and determinant, and as many stable lines as its polynomial has roots', () => {
    for (const ell of [2, 3, 5, 7]) {
      for (let t = 0; t < ell; t++) {
        for (let d = 1; d < ell; d++) {
          const m = representativeMatrix(ell, t, d);
          expect(mod(m[0][0] + m[1][1], ell)).toBe(t);
          expect(mod(m[0][0] * m[1][1] - m[0][1] * m[1][0], ell)).toBe(d);
          const kind = charPolyKind(ell, t, d);
          expect(stableLineCount(m, ell)).toBe(kind === 'split' ? 2 : kind === 'double' ? 1 : 0);
          if (kind === 'double') {
            const scalar = representativeMatrix(ell, t, d, true);
            expect(mod(scalar[0][0] + scalar[1][1], ell)).toBe(t);
            expect(mod(scalar[0][0] * scalar[1][1], ell)).toBe(d);
            expect(stableLineCount(scalar, ell)).toBe(ell + 1);
          }
        }
      }
    }
    // For ℓ = 3 the two double-root possibilities are the 1 and 4 of the ψ₃ rule.
    expect(eigenlineCounts('double')).toEqual([1, 3 + 1]);
  });
});

describe('Frobenius modulo 2 and 3, checked through the division polynomials', () => {
  it('a_p is odd exactly when ψ₂² is irreducible modulo p (37a, 11a, 14a, 32a; good p < 3000)', () => {
    for (const E of [E37, E11, E14, E32]) {
      let odd = 0;
      for (const p of primesUpTo(3000)) {
        if (!isUnramified(E, p, 2)) continue;
        const check = twoTorsionCheck(E, p);
        expect(check.agree).toBe(true);
        expect(check.degrees.reduce((a, b) => a + b, 0)).toBe(3);
        odd += check.traceFromCount;
      }
      // 14a and 32a have a rational point of order 2, so a_p is always even there.
      if (E === E14 || E === E32) expect(odd).toBe(0);
      else expect(odd).toBeGreaterThan(100);
    }
  });

  it('the number of roots of ψ₃ modulo p is the number of eigenlines (37a, 11a, 14a; good p < 3000)', () => {
    for (const E of [E37, E11, E14]) {
      const seen = new Set<number>();
      for (const p of primesUpTo(3000)) {
        if (!isUnramified(E, p, 3)) continue;
        const check = threeTorsionCheck(E, p);
        expect(check.agree).toBe(true);
        seen.add(check.roots);
      }
      // Every possibility occurs for 37a; 14a has a rational point of order 3, so never 0.
      if (E === E37) expect([...seen].sort()).toEqual([0, 1, 2, 4]);
      if (E === E14) expect(seen.has(0)).toBe(false);
    }
    expect(eigenlineCounts('double')).toEqual([1, 4]);
  });

  it('describes Frobenius at one prime', () => {
    // 37a at p = 5: #E(F₅) = 8, a₅ = −2.
    const f = frobeniusClass(E37, 5, 3);
    expect(f.ap).toBe(-2);
    expect(f.trace).toBe(1);
    expect(f.det).toBe(2);
    // x² − x + 2 = x² + 2x + 2 has no root modulo 3.
    expect(f.kind).toBe('irreducible');
    expect(f.matrices).toBe(6);
    expect(frobeniusClass(E37, 5, 7).eigenvalues).toEqual(
      [0, 1, 2, 3, 4, 5, 6].filter((x) => mod(x * x + 2 * x + 5, 7) === 0),
    );
  });
});

describe('tallies over primes', () => {
  it('11a satisfies a_p ≡ 1 + p (mod 5) at every good prime below 5000', () => {
    const primes = primesUpTo(5000);
    for (const p of primes) {
      if (!isUnramified(E11, p, 5)) continue;
      expect(mod(traceOfFrobenius(E11, p) - 1 - p, 5)).toBe(0);
    }
    const tally = tallyCurve(E11, 5, primes);
    const summary = summariseTally(tally);
    // One cell in each determinant column.
    expect(summary.cellsHit).toBe(4);
    expect(summary.cells).toBe(20);
    expect(summary.totalVariation).toBeGreaterThan(0.5);
    expect(tally.total).toBe(primes.length - 2);
  });

  it('14a has eigenvalue 1 modulo 3, and 32a has trace 0 at half the primes', () => {
    const primes = primesUpTo(3000);
    for (const p of primes) {
      if (isUnramified(E14, p, 3)) expect(mod(traceOfFrobenius(E14, p) - 1 - p, 3)).toBe(0);
    }
    const zero = primes.filter((p) => p > 2 && traceOfFrobenius(E32, p) === 0).length;
    expect(zero / primes.length).toBeGreaterThan(0.45);
    expect(zero / primes.length).toBeLessThan(0.55);
  });

  it('37a matches the full-image prediction for ℓ = 2, 3, 5 and 7 over primes below 30,000', () => {
    const primes = primesUpTo(30000);
    const traces = primes.map((p) => traceOfFrobenius(E37, p));
    for (const [ell, tolerance] of [
      [2, 0.01],
      [3, 0.01],
      [5, 0.01],
      [7, 0.01],
    ] as const) {
      const tally = tallyCurve(E37, ell, primes, traces);
      const summary = summariseTally(tally);
      expect(tally.total).toBe(primes.length - 2);
      expect(summary.cellsHit).toBe(ell * (ell - 1));
      // Measured largest gaps at this many primes: 0.003 (ℓ = 2, 3), 0.005 (ℓ = 5), 0.006 (ℓ = 7).
      expect(summary.maxGap).toBeLessThan(tolerance);
      expect(summary.totalVariation).toBeLessThan(0.08);
    }
    // 11a at ℓ = 5 is far from it.
    expect(summariseTally(tallyCurve(E11, 5, primes.slice(0, 600))).totalVariation).toBeGreaterThan(0.5);
  });
});

describe("congruences for Ramanujan's τ", () => {
  const N = 2000;
  const tau = ramanujanTau(N);
  const B = (x: number) => BigInt(x);
  const bmod = (x: bigint, m: number) => Number(((x % B(m)) + B(m)) % B(m));

  it('τ mod m from the reduced product equals the exact τ mod m', () => {
    for (const m of [2, 256, 27, 25, 7, 11, 13, 23, 691, 512, 81, 125, 49]) {
      const reduced = tauMod(N, m);
      for (let n = 0; n <= N; n++) expect(reduced[n]).toBe(bmod(tau[n], m));
    }
    const job = createTauModJob(500, 691);
    let guard = 0;
    while (!job.step(0) && guard++ < 1e6) expect(job.progress()).toBeLessThan(1);
    expect(job.progress()).toBe(1);
    expect(Array.from(job.result())).toEqual(Array.from(tauMod(500, 691)));
  });

  it('σ_k mod m agrees with exact divisor sums', () => {
    for (const [k, m] of [
      [11, 691],
      [11, 256],
      [7, 27],
      [9, 25],
      [3, 7],
    ] as const) {
      const exact = sigmaTable(k, N);
      const reduced = sigmaMod(k, N, m);
      for (let n = 1; n <= N; n++) expect(reduced[n]).toBe(bmod(exact[n], m));
    }
  });

  it('each displayed congruence holds for every n ≤ 2000 at the displayed modulus', () => {
    expect(TAU_CONGRUENCES.map((x) => x.ell)).toEqual([2, 3, 5, 7, 23, 691]);
    for (const cg of TAU_CONGRUENCES) {
      const formula = congruenceFormula(cg, N);
      let checked = 0;
      for (let n = 1; n <= N; n++) {
        if (!congruenceApplies(cg, n)) continue;
        expect(formula[n]).toBe(bmod(tau[n], cg.modulus));
        checked++;
      }
      expect(checked).toBe(cg.oddOnly ? N / 2 : N);
    }
  });

  it('and fails at the next power of ℓ, so the displayed moduli are sharp for these formulas', () => {
    for (const cg of TAU_CONGRUENCES) {
      const next = cg.modulus * cg.ell;
      const formula = congruenceFormula(cg, N, next);
      let failures = 0;
      for (let n = 1; n <= N; n++) {
        if (congruenceApplies(cg, n) && formula[n] !== bmod(tau[n], next)) failures++;
      }
      expect(failures).toBeGreaterThan(0);
    }
    // For ℓ = 2 the formula genuinely needs n odd.
    const cg = getTauCongruence(2)!;
    const formula = congruenceFormula(cg, 20);
    expect(formula[2]).not.toBe(bmod(tau[2], 256));
  });

  it('at a prime p the formulas read 1 + p¹¹, p + p⁴, p + p¹⁰, p² + p⁹', () => {
    for (const p of primesUpTo(N)) {
      expect(bmod(tau[p], 691)).toBe((1 + powmod(p, 11, 691)) % 691);
      expect(bmod(tau[p], 7)).toBe((p + powmod(p, 4, 7)) % 7);
      expect(bmod(tau[p], 25)).toBe((p + powmod(p, 10, 25)) % 25);
      expect(bmod(tau[p], 27)).toBe((powmod(p, 2, 27) + powmod(p, 9, 27)) % 27);
      if (p > 2) expect(bmod(tau[p], 256)).toBe((1 + powmod(p, 11, 256)) % 256);
    }
  });

  it('modulo 23, τ is the reciprocity law of x³ − x − 1', () => {
    const a = cubicFormSeries(N);
    for (let n = 1; n <= N; n++) expect(bmod(tau[n], 23)).toBe(mod(a[n], 23));
    for (const p of primesUpTo(N)) {
      if (p === 23) continue;
      const residue = centred(bmod(tau[p], 23), 23);
      expect(residue).toBe(cubicRootCount(p) - 1);
      expect([-1, 0, 2]).toContain(residue);
    }
  });

  it('for ℓ = 11 and 13 every (trace, determinant) cell is hit, near the full-image shares', () => {
    const limit = 60000;
    const primes = primesUpTo(limit);
    for (const ell of [11, 13]) {
      const tally = tallyTau(tauMod(limit, ell), ell, primes);
      const summary = summariseTally(tally);
      expect(tally.total).toBe(primes.length - 1);
      expect(summary.cellsHit).toBe(ell * (ell - 1));
      expect(summary.maxGap).toBeLessThan(0.006);
      expect(summary.totalVariation).toBeLessThan(0.08);
    }
    // At an exceptional prime the tally is nowhere near: modulo 5, τ(p) ≡ p + 1 leaves one cell per column.
    const five = summariseTally(tallyTau(tauMod(limit, 5), 5, primes));
    expect(five.cellsHit).toBe(4);
  });
});
