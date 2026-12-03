import { describe, expect, it, vi } from 'vitest';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { addPoints, badPrimes, curve, invariants, multiply, rpoint, reducesSmoothly, type RPoint } from '@/lib/bsd/curve';
import { agm, agmSteps, realPeriod, realPeriodByIntegration, tamagawaMultiplicative } from '@/lib/bsd/period';
import { torsionPoints } from '@/lib/bsd/torsion';
import { latticeInvariants } from '@/lib/langlands/modularity';
import { countPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import {
  agreeingDigits,
  complexPeriods,
  componentGroup,
  componentGroupAgrees,
  componentIndex,
  cumulativePeriod,
  gridPoints,
  periodAgmInputs,
  periodIntegrand,
  quarterPeriodIntegral,
  reducePoint,
  reductionPicture,
  signedComponents,
  singularPoint,
} from '@/lib/bsd/local';

vi.setConfig({ testTimeout: 30_000 });

const E11 = getEntry('11a1').curve;

describe('the real period, filled along the curve', () => {
  it('the running integral totals realPeriod to 10⁻⁶ for every catalogue curve', () => {
    for (const e of CATALOGUE) {
      const pieces = cumulativePeriod(e.curve);
      const total = pieces.reduce((s, p) => s + p.total, 0);
      expect(Math.abs(total - realPeriod(e.curve)) / realPeriod(e.curve), e.label).toBeLessThan(1e-6);
      // Each piece is one copy of the lattice's real period.
      const w1 = complexPeriods(e.curve).omega1.re;
      for (const piece of pieces) expect(piece.total / w1, e.label).toBeCloseTo(1, 9);
    }
  });

  it('agrees with the independent quadrature in period.ts', () => {
    for (const label of ['37a1', '11a3', '571a1']) {
      const E = getEntry(label).curve;
      const total = cumulativePeriod(E).reduce((s, p) => s + p.total, 0);
      expect(total / realPeriodByIntegration(E)).toBeCloseTo(1, 6);
    }
  });

  it('runs along the curve, increasing, with finite values', () => {
    for (const e of CATALOGUE) {
      for (const piece of cumulativePeriod(e.curve, 60)) {
        let last = 0;
        for (const n of piece.nodes) {
          expect(Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.z)).toBe(true);
          expect(n.z).toBeGreaterThanOrEqual(last);
          last = n.z;
          // On the curve: (2y + a₁x + a₃)² = f(x), checked relative to the size of the terms.
          const E = e.curve;
          const { b2, b4, b6 } = invariants(E);
          const lhs = (2 * n.y + E.a1 * n.x + E.a3) ** 2;
          const rhs = 4 * n.x ** 3 + b2 * n.x ** 2 + 2 * b4 * n.x + b6;
          const size = 4 * Math.abs(n.x) ** 3 + Math.abs(b2) * n.x ** 2 + 2 * Math.abs(b4 * n.x) + Math.abs(b6);
          expect(Math.abs(lhs - rhs) / (size + 1)).toBeLessThan(1e-9);
        }
        expect(piece.nodes[piece.nodes.length - 1].z).toBeLessThanOrEqual(piece.total + 1e-12);
      }
    }
  });

  it('has the integrand 1/√f on the curve and null off it', () => {
    // 37a1: y² + y = x³ − x, f = 4x³ − 4x + 1.
    const E = getEntry('37a1').curve;
    expect(periodIntegrand(E, 2)).toBeCloseTo(1 / Math.sqrt(4 * 8 - 8 + 1), 14);
    expect(periodIntegrand(E, -5)).toBeNull();
    expect(periodIntegrand(E, Number.NaN)).toBeNull();
  });
});

describe('the period lattice', () => {
  it('reproduces c₄ = 12g₂ = (2π/ω₁)⁴E₄(τ) and c₆ = 216g₃ = (2π/ω₁)⁶E₆(τ) for every catalogue curve', () => {
    for (const e of CATALOGUE) {
      const { omega1, omega2 } = complexPeriods(e.curve);
      const { c4, c6 } = latticeInvariants(omega1, omega2);
      const inv = invariants(e.curve);
      expect(Math.abs(c4.re / inv.c4 - 1), e.label).toBeLessThan(1e-6);
      expect(Math.abs(c6.re / inv.c6 - 1), e.label).toBeLessThan(1e-6);
      expect(Math.abs(c4.im) / Math.abs(inv.c4)).toBeLessThan(1e-6);
    }
  });

  it('is rectangular with two real pieces and Ω = 2ω₁; slanted with one and Ω = ω₁', () => {
    for (const e of CATALOGUE) {
      const L = complexPeriods(e.curve);
      const positive = invariants(e.curve).discriminant > BigInt(0);
      expect(L.components).toBe(positive ? 2 : 1);
      expect(L.omega2.im).toBeGreaterThan(0);
      expect(L.omega2.re).toBeCloseTo(positive ? 0 : L.omega1.re / 2, 12);
      expect(L.components * L.omega1.re).toBeCloseTo(realPeriod(e.curve), 12);
      if (e.ref?.realPeriod) expect(L.components * L.omega1.re).toBeCloseTo(e.ref.realPeriod, 10);
    }
  });

  it('gives Ω = numerator / AGM(a, b) from periodAgmInputs', () => {
    for (const e of CATALOGUE) {
      const { a, b, numerator } = periodAgmInputs(e.curve);
      expect(numerator / agm(a, b)).toBeCloseTo(realPeriod(e.curve), 12);
    }
  });
});

describe('Gauss’s mean', () => {
  it('doubles the agreeing digits each step (quadratic convergence)', () => {
    const steps = agmSteps(1, Math.SQRT2, 6);
    const digits = steps.map(([a, b]) => agreeingDigits(a, b));
    for (let i = 1; i < digits.length; i++) {
      if (digits[i - 1] > 7) break;
      expect(digits[i]).toBeGreaterThan(2 * digits[i - 1] - 0.3);
    }
    expect(digits[4]).toBeGreaterThanOrEqual(15);
  });

  it('1/AGM(1, √2) is the lemniscate constant over π, Gauss’s observation', () => {
    // ϖ = 2.62205755429211981046…
    expect(1 / agm(1, Math.SQRT2)).toBeCloseTo(2.6220575542921198 / Math.PI, 14);
  });

  it('∫ dθ/√(a² cos²θ + b² sin²θ) = π/(2 AGM(a, b))', () => {
    for (const [a, b] of [[1, Math.SQRT2], [3, 0.2], [5, 5], [0.2, 9]]) {
      expect(quarterPeriodIntegral(a, b, 4000)! / (Math.PI / (2 * agm(a, b)))).toBeCloseTo(1, 10);
    }
    expect(quarterPeriodIntegral(0, 1)).toBeNull();
    expect(quarterPeriodIntegral(1, Number.NaN)).toBeNull();
  });

  it('agreeingDigits handles equal, zero and non-finite inputs', () => {
    expect(agreeingDigits(2, 2)).toBe(16);
    expect(agreeingDigits(0, 0)).toBe(16);
    expect(agreeingDigits(1, 2)).toBeCloseTo(Math.log10(2), 12);
    expect(agreeingDigits(Infinity, 1)).toBe(0);
  });
});

describe('the curve at a bad prime', () => {
  it('for every bad prime of every catalogue curve: p − 1 smooth points when split, p + 1 when not, matching a_p', () => {
    for (const e of CATALOGUE) {
      for (const p of badPrimes(e.curve)) {
        const pic = reductionPicture(e.curve, p);
        expect(pic, `${e.label} at ${p}`).not.toBeNull();
        if (!pic) continue;
        expect(pic.kind).not.toBe('cusp'); // the catalogue is semistable
        expect(pic.smoothPoints).toBe(pic.kind === 'split' ? p - 1 : p + 1);
        expect(pic.ap).toBe(pic.kind === 'split' ? 1 : -1);
        expect(pic.ap).toBe(traceOfFrobenius(e.curve, p));
        expect(pic.kodaira?.n).toBe(pic.discriminantValuation);
      }
    }
  });

  it('finds a genuine singular point, and the tangent slopes satisfy the slope quadratic', () => {
    for (const e of CATALOGUE) {
      for (const p of badPrimes(e.curve)) {
        const pic = reductionPicture(e.curve, p)!;
        const { x, y } = pic.singular;
        const E = e.curve;
        const m = (v: number) => ((v % p) + p) % p;
        expect(m(y * y + E.a1 * x * y + E.a3 * y - x * x * x - E.a2 * x * x - E.a4 * x - E.a6)).toBe(0);
        for (const s of pic.slopes ?? []) expect(m(s * s + E.a1 * s - 3 * x - E.a2)).toBe(0);
      }
    }
  });

  it('returns null at a good prime, and recognises a cusp', () => {
    expect(reductionPicture(E11, 7)).toBeNull();
    expect(componentGroup(E11, 7)).toBeNull();
    // y² = x³ + 5³ has additive reduction at 5 (a cusp at (0, 0)): 5 smooth points.
    const cusp = reductionPicture(curve(0, 0, 0, 0, 125), 5)!;
    expect(cusp.kind).toBe('cusp');
    expect(cusp.kodaira).toBeNull();
    expect(cusp.smoothPoints).toBe(5);
    expect(componentGroup(curve(0, 0, 0, 0, 125), 5)).toBeNull();
    // The large-prime route agrees with the search on a prime above 50.
    expect(singularPoint(getEntry('389a1').curve, 389)).not.toBeNull();
  });

  it('c_p from the component picture equals tamagawaMultiplicative at every bad prime', () => {
    for (const e of CATALOGUE) {
      for (const p of badPrimes(e.curve)) {
        const g = componentGroup(e.curve, p)!;
        expect(g.cp, `${e.label} at ${p}`).toBe(tamagawaMultiplicative(e.curve, p));
        expect(componentGroupAgrees(e.curve, p)).toBe(true);
        expect(g.lit.length).toBe(g.cp);
      }
    }
    // Known values: 11a1 has c₁₁ = 5 (I₅ split), 14a1 has c₂ = 2 (I₆ non-split) and c₇ = 3.
    expect(componentGroup(E11, 11)).toMatchObject({ n: 5, split: true, cp: 5 });
    expect(componentGroup(getEntry('14a1').curve, 2)).toMatchObject({ n: 6, split: false, cp: 2, lit: [0, 3] });
    expect(componentGroup(getEntry('14a1').curve, 7)).toMatchObject({ n: 3, split: true, cp: 3 });
  });

  it('11a1: kP misses the smooth part mod 11 for k = 1 … 4, and 5P = O', () => {
    const P = rpoint(5, 5);
    for (let k = 1; k <= 4; k++) expect(reducesSmoothly(E11, multiply(E11, k, P), 11)).toBe(false);
    expect(multiply(E11, 5, P)).toBeNull();
    const pts = [0, 1, 2, 3, 4].map((k) => multiply(E11, k, P));
    expect(pts.map((Q) => componentIndex(E11, Q, 11))).toEqual([0, 1, 2, 2, 1]);
    // With signs: kP sits on component k, five points on five components.
    expect(signedComponents(E11, pts, 11)).toEqual([0, 1, 2, 3, 4]);
  });

  it('points land only on lit components, and the component map is additive', () => {
    for (const e of CATALOGUE) {
      const E = e.curve;
      const pts: RPoint[] = [...torsionPoints(E).map((t) => t.point), ...e.generators.flatMap((G) => [1, 2, 3].map((k) => multiply(E, k, G)))];
      for (const p of badPrimes(E)) {
        const g = componentGroup(E, p)!;
        const signed = signedComponents(E, pts, p)!;
        signed.forEach((c) => expect(g.lit).toContain(c));
        // Additive on pairs of points (checked through the unsigned index).
        for (let i = 0; i < Math.min(pts.length, 6); i++) {
          for (let j = 0; j < Math.min(pts.length, 6); j++) {
            const k = componentIndex(E, addPoints(E, pts[i], pts[j]), p)!;
            const expected = (signed[i] + signed[j]) % g.n;
            expect(k).toBe(Math.min(expected, g.n - expected));
          }
        }
      }
    }
  });

  it('lists the points mod p, whole grid or a window', () => {
    const all = gridPoints(E11, 11, { x: 0, y: 0 }, 6);
    // countPoints includes O and counts the singular point once.
    expect(all.length).toBe(countPoints(E11, 11) - 1);
    const E = getEntry('571a1').curve;
    const pic = reductionPicture(E, 571)!;
    const near = gridPoints(E, 571, pic.singular, 20);
    expect(near.some((q) => q.x === pic.singular.x && q.y === pic.singular.y)).toBe(true);
    expect(near.length).toBeGreaterThan(0);
    expect(near.length).toBeLessThanOrEqual(41 * 41);
  });
});

describe('reducing rational points', () => {
  it('lands on the curve mod p, at the singular point exactly when the point does not reduce smoothly', () => {
    for (const e of CATALOGUE) {
      const E = e.curve;
      const pts: RPoint[] = [...torsionPoints(E).map((t) => t.point), ...e.generators.flatMap((G) => [1, 2, 3, 4].map((k) => multiply(E, k, G)))];
      for (const p of badPrimes(E)) {
        const S = reductionPicture(E, p)!.singular;
        for (const P of pts) {
          const r = reducePoint(P, p);
          if (r === null) continue;
          const m = (v: number) => ((v % p) + p) % p;
          expect(m(r.y * r.y + E.a1 * r.x * r.y + E.a3 * r.y - r.x ** 3 - E.a2 * r.x * r.x - E.a4 * r.x - E.a6)).toBe(0);
          const atNode = r.x === S.x && r.y === S.y;
          expect(atNode).toBe(!reducesSmoothly(E, P, p));
        }
      }
    }
  });

  it('sends O and points with p in the denominator to O', () => {
    expect(reducePoint(null, 11)).toBeNull();
    // 37a1: 2(0, 0) = (1, 0), 3(0, 0) = (−1, −1), … 5(0,0) = (1/4, −5/8): denominator 2.
    const E = getEntry('37a1').curve;
    expect(reducePoint(multiply(E, 5, rpoint(0, 0)), 2)).toBeNull();
    expect(reducePoint(multiply(E, 5, rpoint(0, 0)), 3)).toEqual({ x: 1, y: 2 });
  });
});
