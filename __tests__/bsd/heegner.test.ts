import { describe, expect, it, vi } from 'vitest';
import { getEntry } from '@/lib/bsd/catalogue';
import { bsdTerms, lCoefficients } from '@/lib/bsd/formula';
import { invariants, multiply, onCurve, rpoint, samePoint } from '@/lib/bsd/curve';
import { canonicalHeight } from '@/lib/bsd/heights';
import { act } from '@/lib/langlands/modularity';
import {
  MAX_TERMS,
  MODULAR_DEGREE_37A1,
  agreement,
  bestGamma0,
  bestRational,
  classNumber,
  distanceToLattice,
  grossZagierConstant,
  grossZagierRatio,
  heegnerBeta,
  heegnerDiscriminants,
  heegnerForms,
  heegnerPoint,
  latticeCoordinates,
  multipleOf,
  parametrise,
  partialSums,
  predictedSquare,
  periodLattice,
  pointAt,
  realLocusOffset,
  recognisePoint,
  reduceForm,
  reduceModLattice,
  reducedForms,
  seriesDerivative,
  snapToRealLocus,
  termsNeeded,
  twistValueAtOne,
  unitFactor,
  weierstrass,
} from '@/lib/bsd/heegner';

vi.setConfig({ testTimeout: 30_000 });

const entry = getEntry('37a1');
const E = entry.curve;
const L = periodLattice(E);
const coefficients = lCoefficients(E, MAX_TERMS);
const G = rpoint(0, 0);

describe('class numbers and Heegner forms', () => {
  it('counts classes of forms correctly', () => {
    const known: Record<number, number> = { [-3]: 1, [-4]: 1, [-7]: 1, [-8]: 1, [-11]: 1, [-15]: 2, [-20]: 2, [-23]: 3, [-40]: 2, [-47]: 5, [-71]: 7, [-84]: 4, [-163]: 1, [-199]: 9 };
    for (const [D, h] of Object.entries(known)) expect(classNumber(Number(D))).toBe(h);
    expect(classNumber(-5)).toBe(0); // not a discriminant
  });

  it('reduces forms into the reduced set without changing the discriminant', () => {
    const reduced = new Set(reducedForms(-71).map((f) => `${f.a},${f.b},${f.c}`));
    for (const f of [{ a: 37, b: 15, c: 2 }, { a: 74, b: -59, c: 12 }, { a: 148, b: -133, c: 30 }, { a: 2, b: 1, c: 9 }]) {
      const r = reduceForm(f);
      expect(r.b * r.b - 4 * r.a * r.c).toBe(f.b * f.b - 4 * f.a * f.c);
      expect(reduced.has(`${r.a},${r.b},${r.c}`)).toBe(true);
    }
  });

  it('lists the discriminants satisfying the Heegner hypothesis for 37', () => {
    expect(heegnerDiscriminants(37, 100)).toEqual([-3, -4, -7, -11, -40, -47, -67, -71, -83, -84, -95]);
    expect(heegnerBeta(37, -8)).toBeNull(); // 2 is inert... and −8 is not a square mod 148
    expect(heegnerBeta(37, -148)).toBeNull(); // 37 ramifies
    expect(heegnerBeta(37, -12)).toBeNull(); // not fundamental
    expect(heegnerBeta(37, -7)).toBe(17);
  });

  it('gives one form per class, each with N | a, b ≡ β mod 2N and discriminant D', () => {
    for (const D of heegnerDiscriminants(37, 200)) {
      const h = heegnerForms(37, D);
      expect(h).not.toBeNull();
      if (!h) continue;
      expect(h.forms.length).toBe(classNumber(D));
      expect(h.classNumber).toBe(classNumber(D));
      const seen = new Set<string>();
      for (const f of h.forms) {
        expect(f.b * f.b - 4 * f.a * f.c).toBe(D);
        expect(f.a % 37).toBe(0);
        expect((((f.b - h.beta) % 74) + 74) % 74).toBe(0);
        expect(f.tau.im).toBeGreaterThan(0);
        // τ is a root of a τ² + b τ + c
        const { re, im } = f.tau;
        expect(Math.abs(f.a * (re * re - im * im) + f.b * re + f.c)).toBeLessThan(1e-9);
        expect(Math.abs(f.a * 2 * re * im + f.b * im)).toBeLessThan(1e-9);
        seen.add(`${f.reduced.a},${f.reduced.b},${f.reduced.c}`);
      }
      expect(seen.size).toBe(h.forms.length);
    }
    expect(heegnerForms(37, -8)).toBeNull();
  });
});

describe('the modular parametrisation', () => {
  it('has ℘ satisfying ℘′² = 4℘³ − g₂℘ − g₃ with g₂ = c₄/12, g₃ = c₆/216', () => {
    const inv = invariants(E);
    const g2 = Number(inv.c4) / 12;
    const g3 = Number(inv.c6) / 216;
    for (const z of [{ re: 0.7, im: 0.4 }, { re: 2.1, im: -1.9 }, { re: 0.05, im: 0.02 }, { re: 1.4, im: 1.2 }]) {
      const w = weierstrass(L, z);
      expect(w).not.toBeNull();
      if (!w) continue;
      const { p, dp } = w;
      const p2 = { re: p.re * p.re - p.im * p.im, im: 2 * p.re * p.im };
      const p3 = { re: p2.re * p.re - p2.im * p.im, im: p2.re * p.im + p2.im * p.re };
      const lhs = { re: dp.re * dp.re - dp.im * dp.im, im: 2 * dp.re * dp.im };
      const size = Math.max(1, Math.hypot(lhs.re, lhs.im));
      expect(Math.abs(lhs.re - (4 * p3.re - g2 * p.re - g3)) / size).toBeLessThan(1e-10);
      expect(Math.abs(lhs.im - (4 * p3.im - g2 * p.im)) / size).toBeLessThan(1e-10);
    }
    expect(weierstrass(L, { re: L.omega1.re, im: 0 })).toBeNull();
  });

  it('is periodic and lands points on the curve', () => {
    const z = { re: 0.9, im: 0.7 };
    const P = pointAt(E, L, z);
    const Q = pointAt(E, L, { re: z.re + L.omega1.re + L.omega2.re, im: z.im + L.omega2.im });
    expect(P && Q).toBeTruthy();
    if (!P || !Q) return;
    expect(Math.hypot(P.x.re - Q.x.re, P.x.im - Q.x.im)).toBeLessThan(1e-10);
    // y² + y = x³ − x, as complex numbers
    const { x, y } = P;
    const mulc = (a: { re: number; im: number }, b: { re: number; im: number }) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
    const y2 = mulc(y, y);
    const x3 = mulc(mulc(x, x), x);
    expect(Math.abs(y2.re + y.re - (x3.re - x.re))).toBeLessThan(1e-9);
    expect(Math.abs(y2.im + y.im - (x3.im - x.im))).toBeLessThan(1e-9);
  });

  it('gives the same z modulo Λ for Γ₀(37)-equivalent τ', () => {
    for (const tau of [{ re: 0.1, im: 0.2 }, { re: -0.3, im: 0.4 }, { re: 0.45, im: 0.015 }, { re: -0.2297, im: 0.0358 }]) {
      for (let skip = 0; skip < 4; skip++) {
        const g = bestGamma0(37, tau, skip);
        expect(g).not.toBeNull();
        if (!g) continue;
        expect(g.a * g.d - g.b * g.c).toBe(1);
        expect(g.c % 37).toBe(0);
        const gt = act(g, tau);
        expect(termsNeeded(gt.im)).toBeLessThanOrEqual(MAX_TERMS);
        const z1 = parametrise(coefficients, tau).z;
        const z2 = parametrise(coefficients, gt).z;
        const gap = distanceToLattice(L, { re: z2.re - z1.re, im: z2.im - z1.im });
        expect(gap.distance).toBeLessThan(1e-8);
      }
    }
  });

  it('has a derivative 2πi f(τ) matching a finite difference', () => {
    const tau = { re: 0.13, im: 0.07 };
    const h = 1e-6;
    const a = parametrise(coefficients, { re: tau.re + h, im: tau.im }).z;
    const b = parametrise(coefficients, { re: tau.re - h, im: tau.im }).z;
    const d = seriesDerivative(coefficients, tau);
    expect(Math.abs((a.re - b.re) / (2 * h) - d.re)).toBeLessThan(1e-5 * Math.hypot(d.re, d.im));
    expect(Math.abs((a.im - b.im) / (2 * h) - d.im)).toBeLessThan(1e-5 * Math.hypot(d.re, d.im));
  });

  it('snaps τ onto the preimage of the real curve', () => {
    for (const tau of [{ re: 0.12, im: 0.15 }, { re: -0.31, im: 0.05 }, { re: 0.4, im: 0.3 }]) {
      const s = snapToRealLocus(coefficients, L, tau);
      expect(s).not.toBeNull();
      if (!s) continue;
      const off = realLocusOffset(L, parametrise(coefficients, s).z);
      expect(Math.abs(off.offset)).toBeLessThan(1e-11);
      const P = pointAt(E, L, parametrise(coefficients, s).z);
      if (P) expect(Math.abs(P.x.im) + Math.abs(P.y.im)).toBeLessThan(1e-8);
    }
    // τ on the imaginary axis already maps to the real branch
    expect(realLocusOffset(L, parametrise(coefficients, { re: 0, im: 0.1 }).z).piece).toBe('branch');
  });

  it('keeps the lattice coordinates of the reduced point in [0, 1)', () => {
    const r = reduceModLattice(L, { re: -7.3, im: 11.2 });
    expect(r.s).toBeGreaterThanOrEqual(0);
    expect(r.s).toBeLessThan(1);
    expect(r.t).toBeGreaterThanOrEqual(0);
    expect(r.t).toBeLessThan(1);
    const [s, t] = latticeCoordinates(L, r.z);
    expect(Math.abs(s - r.s) + Math.abs(t - r.t)).toBeLessThan(1e-12);
  });
});

describe('recognising rational points', () => {
  it('finds fractions by continued fractions', () => {
    expect(bestRational(21 / 25, 1000)).toEqual({ num: 21, den: 25 });
    expect(bestRational(-5 / 9, 1000)).toEqual({ num: -5, den: 9 });
    expect(bestRational(Math.PI, 200)).toEqual({ num: 355, den: 113 });
    expect(bestRational(NaN, 10)).toBeNull();
    expect(agreement(1 / 3, 1 / 3)).toBe(16);
  });

  it('recognises multiples of (0, 0) from floats and finds k exactly', () => {
    for (const k of [1, -2, 3, 5, -7, 8]) {
      const P = multiply(E, k, G);
      if (!P) continue;
      const x = Number(P.x.num) / Number(P.x.den);
      const y = Number(P.y.num) / Number(P.y.den);
      const r = recognisePoint(E, x * (1 + 1e-13), y);
      expect(r).not.toBeNull();
      if (!r) continue;
      expect(samePoint(r.point, P)).toBe(true);
      expect(multipleOf(E, r.point, G)).toBe(k);
    }
    expect(recognisePoint(E, Math.PI, 1)).toBeNull();
    expect(multipleOf(E, null, G)).toBe(0);
  });
});

describe('Heegner points on 37a1', () => {
  it('builds exact rational points from the sum over classes', () => {
    const expected: Record<number, number> = { [-3]: -3, [-4]: -2, [-7]: 1, [-11]: -1, [-40]: -2, [-47]: 1, [-67]: -6, [-71]: -1, [-83]: 1, [-84]: 1 };
    for (const [Dstr, k] of Object.entries(expected)) {
      const D = Number(Dstr);
      const h = heegnerPoint(entry, D, coefficients);
      expect(h).not.toBeNull();
      if (!h) continue;
      expect(h.conjugateGap).toBeLessThan(1e-12);
      expect(h.recognised).not.toBeNull();
      if (!h.recognised) continue;
      expect(onCurve(E, h.recognised.point)).toBe(true);
      expect(h.recognised.digits).toBeGreaterThan(12);
      expect(h.k).toBe(k);
      expect(samePoint(multiply(E, k, G), h.recognised.point)).toBe(true);
      expect(h.height).toBeCloseTo(k * k * canonicalHeight(E, G), 10);
    }
  });

  it('lands on the point at infinity for D = −95, −104, −107, −139', () => {
    for (const D of [-95, -104, -107, -139]) {
      const h = heegnerPoint(entry, D, coefficients);
      expect(h?.isZero).toBe(true);
      expect(h?.k).toBe(0);
      expect(h?.coordinates).toBeNull();
    }
  });

  it('refuses when too few terms are summed, and for a bad D', () => {
    const h = heegnerPoint(entry, -7, coefficients, 20);
    expect(h?.recognised).toBeNull();
    expect(h?.k).toBeNull();
    expect(heegnerPoint(entry, -8, coefficients)).toBeNull();
  });
});

describe('Gross–Zagier for 37a1', () => {
  it('has L′(E, 1)·L(E_D, 1)·u²√|D| / ĥ(y_K) = 2·deg φ·area(Λ) for every D', () => {
    const lPrime = bsdTerms(entry).leading;
    const constant = grossZagierConstant(L, MODULAR_DEGREE_37A1);
    expect(constant).toBeCloseTo(29.3525309631, 8);
    for (const D of [-3, -4, -7, -11, -40, -47, -67, -95, -115, -139]) {
      const h = heegnerPoint(entry, D, coefficients);
      const tw = twistValueAtOne(entry, D);
      expect(h && tw).toBeTruthy();
      if (!h || !tw) continue;
      expect(tw.conductor).toBe(37 * D * D);
      expect(tw.rootNumber).toBe(1);
      if (h.isZero) {
        expect(Math.abs(tw.value)).toBeLessThan(1e-9);
        expect(grossZagierRatio(lPrime, tw.value, D, h.height)).toBeNull();
      } else {
        const r = grossZagierRatio(lPrime, tw.value, D, h.height);
        expect(r).not.toBeNull();
        expect(Math.abs((r as number) / constant - 1)).toBeLessThan(1e-10);
      }
    }
    expect(unitFactor(-3)).toBe(3);
    expect(unitFactor(-4)).toBe(2);
    expect(unitFactor(-7)).toBe(1);
  });
});

describe('partial sums', () => {
  it('match the series summed directly at every cut-off', () => {
    const h = heegnerForms(37, -47);
    expect(h).not.toBeNull();
    if (!h) return;
    const taus = h.forms.map((f) => f.tau);
    const sums = partialSums(coefficients, taus, 150);
    expect(sums.length).toBe(151);
    for (const N of [0, 1, 10, 64, 150]) {
      let re = 0;
      let im = 0;
      for (const t of taus) {
        const v = parametrise(coefficients, t, Math.min(N, termsNeeded(t.im)));
        re += v.z.re;
        im += v.z.im;
      }
      expect(Math.abs(sums[N].re - re) + Math.abs(sums[N].im - im)).toBeLessThan(1e-12);
    }
  });
});

describe('the analytic prediction of k²', () => {
  it('gives the square of the multiple found from the points', () => {
    const lPrime = bsdTerms(entry).leading;
    const constant = grossZagierConstant(L, MODULAR_DEGREE_37A1);
    const hG = canonicalHeight(E, G);
    for (const [D, k] of [[-7, 1], [-40, -2], [-67, -6], [-95, 0]] as const) {
      const tw = twistValueAtOne(entry, D);
      const p = tw ? predictedSquare(lPrime, tw.value, D, constant, hG) : null;
      expect(p).not.toBeNull();
      expect(Math.abs((p as number) - k * k)).toBeLessThan(1e-8);
    }
    expect(predictedSquare(1, 1, -7, 0, 1)).toBeNull();
  });
});
