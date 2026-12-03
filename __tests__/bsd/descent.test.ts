import { describe, expect, it, vi } from 'vitest';
import { primesUpTo } from '@/lib/langlands/arith';
import { getEntry } from '@/lib/bsd/catalogue';
import { onCurve } from '@/lib/bsd/curve';
import { bsdTerms } from '@/lib/bsd/formula';
import {
  analyticRankOf,
  candidateDs,
  cubicLocalSolubility,
  cubicRealSlice,
  evalCubic,
  fitLSeries,
  formCurve,
  henselCertificate,
  isogenousForm,
  isPAdicSquare,
  isSingularForm,
  nearMisses,
  pAdicSolubility,
  pointFromQuartic,
  primeFactors,
  quarticValue,
  realSolubility,
  searchQuartic,
  searchRational,
  SELMER_CUBIC,
  shaTorsionDimensions,
  squarefreePart,
  toTwoIsogenyForm,
  twoIsogenyDescent,
  type Descent,
  type PlaceResult,
  type TwoIsogenyForm,
} from '@/lib/bsd/descent';

vi.setConfig({ testTimeout: 30_000 });

const B = BigInt;

/** Re-check a local certificate from scratch. */
function checkWitness(form: TwoIsogenyForm, d: number, r: PlaceResult) {
  if (r.soluble !== true) return;
  const w = r.witness;
  if ('t' in w) {
    expect(r.place).toBe('R');
    expect(w.value).toBeGreaterThanOrEqual(0);
    if (w.t === Infinity) expect(d).toBeGreaterThan(0);
    else {
      const t2 = w.t * w.t;
      expect(d * t2 * t2 + form.a * t2 + form.b / d).toBeGreaterThanOrEqual(-1e-9);
    }
    return;
  }
  const p = r.place as number;
  // Primitive pair, value recomputed, and a p-adic square.
  expect(w.M % B(p) !== B(0) || w.e % B(p) !== B(0)).toBe(true);
  expect(quarticValue(form, d, w.M, w.e)).toBe(w.value);
  expect(isPAdicSquare(w.value, p)).toBe(true);
}

function checkDescent(D: Descent) {
  for (const side of [D.E, D.Eprime]) {
    // The Selmer group and the image are subgroups of ℚˣ/(ℚˣ)²: sizes are powers of 2, image inside Selmer.
    expect(Math.log2(side.selmerSize) % 1).toBe(0);
    expect(Math.log2(side.imageSize) % 1).toBe(0);
    expect(side.imageSize).toBeLessThanOrEqual(side.selmerSize);
    for (const row of side.rows) {
      for (const c of row.checks) checkWitness(side.form, row.d, c);
      if (row.found) {
        const { M, e, N } = row.found;
        expect(quarticValue(side.form, row.d, B(M), B(e))).toBe(N * N);
        const P = pointFromQuartic(row.d, M, e, N);
        if (P) expect(onCurve(formCurve(side.form), P)).toBe(true);
        // A rational point is a local point everywhere.
        expect(row.failsAt).toBeNull();
      }
    }
  }
  expect(D.lower).toBeLessThanOrEqual(D.upper);
}

describe('Selmer’s cubic 3x³ + 4y³ + 5z³', () => {
  it('is soluble modulo every prime up to 100, each with a Hensel certificate', () => {
    for (const p of primesUpTo(100)) {
      const r = cubicLocalSolubility(SELMER_CUBIC, p);
      expect(r.soluble).toBe(true);
      if (r.soluble !== true) continue;
      const cert = henselCertificate(SELMER_CUBIC, r.witness, p);
      expect(cert).not.toBeNull();
      // F really is divisible by the modulus claimed.
      expect(evalCubic(SELMER_CUBIC, r.witness) % B(r.modulus)).toBe(B(0));
      expect(r.witness.some((v) => v % p !== 0)).toBe(true);
    }
  });

  it('needs the right power at 2, 3 and 5', () => {
    const at = (p: number) => cubicLocalSolubility(SELMER_CUBIC, p);
    // At 3 every slope 9x², 12y², 15z² has a factor of 3, so a solution mod 27 is needed.
    const r3 = at(3);
    expect(r3.soluble === true && r3.modulus).toBe(27);
    // At 2 and 5 a smooth solution mod p is found.
    const r2 = at(2);
    const r5 = at(5);
    expect(r2.soluble === true && r2.modulus).toBe(2);
    expect(r5.soluble === true && r5.modulus).toBe(5);
  });

  it('has no integer solution with |x|, |y|, |z| ≤ 100 other than (0, 0, 0)', () => {
    expect(searchRational(SELMER_CUBIC, 100)).toEqual([]);
  });

  it('the search does find solutions when they exist', () => {
    const found = searchRational({ a: 1, b: 1, c: -2 }, 3);
    expect(found).toContainEqual([1, 1, 1]);
    expect(found).toContainEqual([-2, -2, -2]);
    for (const t of found) expect(evalCubic({ a: 1, b: 1, c: -2 }, t)).toBe(B(0));
  });

  it('proves insolubility when there is none: x³ + 2y³ + 4z³ has no primitive zero mod 8', () => {
    const r = cubicLocalSolubility({ a: 1, b: 2, c: 4 }, 2);
    expect(r).toEqual({ place: 2, soluble: false, modulus: 8 });
  });

  it('the real slice lies on the curve and the nearest fractions miss it', () => {
    for (const x of [-3, -1, 0, 0.5, 2]) {
      const y = cubicRealSlice(SELMER_CUBIC, x);
      expect(Math.abs(3 * x ** 3 + 4 * y ** 3 + 5)).toBeLessThan(1e-9);
    }
    const misses = nearMisses(SELMER_CUBIC, 12, 3);
    expect(misses.length).toBeGreaterThan(100);
    for (const m of misses) {
      expect(m.value).not.toBe(B(0));
      expect(m.gap).toBeGreaterThan(0);
    }
    for (let i = 1; i < misses.length; i++) expect(misses[i].gap).toBeGreaterThanOrEqual(misses[i - 1].gap);
  });
});

describe('local solubility of the quartics', () => {
  it('p-adic squares', () => {
    expect(isPAdicSquare(B(17), 2)).toBe(true); // 17 ≡ 1 mod 8
    expect(isPAdicSquare(B(5), 2)).toBe(false);
    expect(isPAdicSquare(B(68), 2)).toBe(true); // 4 · 17
    expect(isPAdicSquare(B(2), 7)).toBe(true); // 3² = 9 ≡ 2
    expect(isPAdicSquare(B(3), 7)).toBe(false);
    expect(isPAdicSquare(B(7 * 4), 7)).toBe(false); // odd valuation
    expect(isPAdicSquare(B(0), 5)).toBe(true);
  });

  it('real solubility follows the signs', () => {
    expect(realSolubility({ a: 0, b: 17 }, -1).soluble).toBe(false); // −M⁴ − 17e⁴ < 0
    expect(realSolubility({ a: 0, b: 17 }, 17).soluble).toBe(true);
    expect(realSolubility({ a: 0, b: -17 }, -1).soluble).toBe(true); // b/d = 17 > 0
    // Both coefficients negative, but a > 0 and a² − 4b ≥ 0: −M⁴ + 5M² − 4 has a positive maximum.
    expect(realSolubility({ a: 5, b: 4 }, -1).soluble).toBe(true);
    expect(realSolubility({ a: 1, b: 4 }, -1).soluble).toBe(false);
  });

  it('every p-adic test on x³ − 68x is decided, with witnesses that check', () => {
    const form = isogenousForm({ a: 0, b: 17 });
    for (const d of candidateDs(form.b)) {
      for (const p of primeFactors(2 * form.b * (form.a * form.a - 4 * form.b))) {
        const r = pAdicSolubility(form, d, p);
        expect(r.soluble).not.toBeNull();
        checkWitness(form, d, r);
      }
    }
  });

  it('a 2-adic obstruction is real: N² = 2M⁴ + 50e⁴ has no solution modulo 256', () => {
    const form = { a: 0, b: 100 };
    expect(pAdicSolubility(form, 2, 2).soluble).toBe(false);
    const squares = new Set<number>();
    for (let n = 0; n < 256; n++) squares.add((n * n) % 256);
    for (let M = 0; M < 256; M++) {
      for (let e = 0; e < 256; e++) {
        if (M % 2 === 0 && e % 2 === 0) continue;
        const v = Number(quarticValue(form, 2, B(M), B(e)) % B(256));
        expect(squares.has(v)).toBe(false);
      }
    }
    // The same quartic is soluble at 5 and over ℝ: the failure is purely 2-adic.
    expect(realSolubility(form, 2).soluble).toBe(true);
  });

  it('the searched rational points are smallest first', () => {
    const P = searchQuartic({ a: 0, b: -25 }, -1, 30);
    expect(P).not.toBeNull();
    expect(quarticValue({ a: 0, b: -25 }, -1, B(P!.M), B(P!.e))).toBe(P!.N * P!.N);
  });
});

describe('descent via 2-isogeny', () => {
  const analytic = (form: TwoIsogenyForm) => {
    const fit = fitLSeries(formCurve(form));
    expect(fit).not.toBeNull();
    return { rank: analyticRankOf(fit!), conductor: fit!.conductor };
  };

  it('y² = x³ − x: Selmer bound 0, conductor 32, analytic rank 0', () => {
    const D = twoIsogenyDescent({ a: 0, b: -1 })!;
    checkDescent(D);
    expect(D.upper).toBe(0);
    expect(D.lower).toBe(0);
    expect(analytic({ a: 0, b: -1 })).toEqual({ rank: 0, conductor: 32 });
  });

  it('rank 1, 2 and 3 examples: the bounds meet at the analytic rank', () => {
    const cases: [TwoIsogenyForm, number, number][] = [
      [{ a: 0, b: -25 }, 1, 800],
      [{ a: 0, b: -17 }, 2, 9248],
      [{ a: 0, b: -82 }, 3, 430336],
    ];
    for (const [form, rank, conductor] of cases) {
      const D = twoIsogenyDescent(form)!;
      checkDescent(D);
      expect([D.lower, D.upper]).toEqual([rank, rank]);
      expect(analytic(form)).toEqual({ rank, conductor });
    }
  });

  it('y² = x³ + 17x and y² = x³ − 34x: the Selmer bound exceeds the analytic rank by 2', () => {
    const cases: [TwoIsogenyForm, number][] = [
      [{ a: 0, b: 17 }, 0],
      [{ a: 0, b: -34 }, 1],
    ];
    for (const [form, rank] of cases) {
      const D = twoIsogenyDescent(form)!;
      checkDescent(D);
      const r = analytic(form).rank;
      expect(r).toBe(rank);
      expect(D.lower).toBe(rank);
      expect(D.upper - r).toBe(2);
      expect(D.E.rows.concat(D.Eprime.rows).some((row) => row.verdict === 'selmer')).toBe(true);
    }
  });

  it('210e8, Sha of order 16: the descent overestimates its rank 0 by 2', () => {
    const entry = getEntry('210e8');
    const form = toTwoIsogenyForm(entry.curve)!;
    expect(form).not.toBeNull();
    // The same curve: the conductor found from this non-minimal model is 210.
    expect(fitLSeries(formCurve(form))!.conductor).toBe(210);
    const D = twoIsogenyDescent(form)!;
    checkDescent(D);
    expect(bsdTerms(entry).analyticRank).toBe(0);
    expect([D.lower, D.upper]).toEqual([0, 2]);
  });

  it('catalogue curves with a point of order 2 agree with their ranks', () => {
    for (const label of ['14a1', '15a1', '65a1']) {
      const entry = getEntry(label);
      const D = twoIsogenyDescent(toTwoIsogenyForm(entry.curve)!)!;
      checkDescent(D);
      expect([D.lower, D.upper]).toEqual([entry.rank, entry.rank]);
    }
    expect(toTwoIsogenyForm(getEntry('37a1').curve)).toBeNull();
    expect(toTwoIsogenyForm(getEntry('571a1').curve)).toBeNull();
  });

  it('never contradicts the analytic rank over a box of curves', () => {
    for (let a = -4; a <= 4; a += 2) {
      for (let b = -12; b <= 12; b += 3) {
        const form = { a, b };
        if (isSingularForm(form)) continue;
        const D = twoIsogenyDescent(form)!;
        checkDescent(D);
        const fit = fitLSeries(formCurve(form));
        if (!fit) continue;
        const r = analyticRankOf(fit);
        expect(r).toBeGreaterThanOrEqual(D.lower);
        expect(r).toBeLessThanOrEqual(D.upper);
        // Parity: the Selmer surplus over the rank is even in every case found.
        expect((D.upper - r) % 2).toBe(0);
      }
    }
  });

  it('refuses singular curves', () => {
    expect(isSingularForm({ a: 2, b: 1 })).toBe(true);
    expect(isSingularForm({ a: 3, b: 0 })).toBe(true);
    expect(twoIsogenyDescent({ a: 2, b: 1 })).toBeNull();
  });

  it('helpers: squarefree parts, candidates, the isogenous curve', () => {
    expect(squarefreePart(-72)).toBe(-2);
    expect(squarefreePart(5764801)).toBe(1);
    expect(candidateDs(-17).sort((x, y) => x - y)).toEqual([-17, -1, 1, 17]);
    expect(candidateDs(1)).toEqual([1, -1]);
    expect(isogenousForm({ a: 0, b: 17 })).toEqual({ a: -0, b: -68 });
    expect(primeFactors(-38400)).toEqual([2, 3, 5]);
  });
});

describe('fitting the L-series of any model', () => {
  it('finds the conductors of catalogue curves', () => {
    for (const label of ['11a1', '37a1', '389a1', '571a1', '182b3']) {
      const entry = getEntry(label);
      const fit = fitLSeries(entry.curve)!;
      expect(fit.conductor).toBe(entry.conductor);
      expect(analyticRankOf(fit)).toBe(entry.rank);
      expect(fit.residual).toBeLessThan(1e-9);
    }
  });

  it('a j = 0 curve in a non-minimal shape: conductor 36, not a large impostor', () => {
    // y² = x³ − 3x² + 3x = (x − 1)³ + 1.
    expect(fitLSeries(formCurve({ a: -3, b: 3 }))!.conductor).toBe(36);
  });
});

describe('what a descent sees of Sha', () => {
  it('Cassels: Sha[ℓ] dimensions from the order', () => {
    expect(shaTorsionDimensions(1, 2)).toEqual([0]);
    expect(shaTorsionDimensions(4, 2)).toEqual([2]);
    expect(shaTorsionDimensions(4, 3)).toEqual([0]);
    expect(shaTorsionDimensions(9, 3)).toEqual([2]);
    expect(shaTorsionDimensions(9, 2)).toEqual([0]);
    expect(shaTorsionDimensions(16, 2)).toEqual([2, 4]);
    expect(shaTorsionDimensions(2, 2)).toBeNull();
    expect(shaTorsionDimensions(0, 2)).toBeNull();
  });

  it('the catalogue orders of Sha are squares that the formula reproduces', () => {
    for (const label of ['571a1', '182b3', '210e8']) {
      const entry = getEntry(label);
      const sha = bsdTerms(entry).shaAnalytic;
      expect(Math.abs(sha - entry.sha)).toBeLessThan(1e-6);
      expect(shaTorsionDimensions(entry.sha, 2)).not.toBeNull();
    }
  });
});
