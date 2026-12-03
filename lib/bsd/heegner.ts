/**
 * Heegner points: a rational point on an elliptic curve built from a sum of
 * complex numbers.
 *
 * 1. The modular parametrisation. Every elliptic curve E over ℚ is modular:
 *    its L-series coefficients a(n) are those of a weight 2 newform
 *    f = Σ a(n)qⁿ of level N, the conductor. Integrating 2πi f(τ)dτ from i∞
 *    gives z(τ) = Σ (a(n)/n) qⁿ, q = e^(2πiτ), a point of ℂ/Λ_f where Λ_f is the
 *    lattice of periods of f over Γ₀(N). For the optimal curve in its isogeny
 *    class with Manin constant 1 (37a1 is optimal, and its Manin constant is
 *    1), Λ_f is the period lattice Λ of the Néron differential dx/(2y + a₁x + a₃),
 *    so z ↦ (℘(z) − b₂/12, (℘′(z) − a₁x − a₃)/2) is a point of E(ℂ). The map
 *    τ ↦ z(τ) is unchanged, modulo Λ, by τ ↦ γτ for γ in Γ₀(N).
 *    ℘ and ℘′ are summed as q-series in the lattice (fast and accurate
 *    everywhere in the fundamental parallelogram, unlike the lattice sum).
 *
 * 2. Heegner points. For a fundamental discriminant D < 0 with every prime
 *    dividing N split in K = ℚ(√D) (the Heegner hypothesis: D ≡ β² mod 4N with
 *    gcd(D, N) = 1), fix such a β. The forms [A, B, C] = Ax² + Bxy + Cy² with
 *    N | A, B ≡ β (mod 2N) and B² − 4AC = D fall into h(D) classes under
 *    Γ₀(N), one for each class of forms of discriminant D, and their roots
 *    τ = (−B + √D)/(2A) are the Heegner points of X₀(N). Summing z(τ) over the
 *    classes gives the trace y_K to K. When the root number of E is −1, the
 *    complex conjugate of y_K is y_K again (modulo Λ and torsion), so y_K is a
 *    rational point: we read off x as a float, find a fraction close to it by
 *    continued fractions, rebuild y exactly, and check the point lies on the
 *    curve with exact arithmetic. Its canonical height then gives k with
 *    y_K = k·G for a generator G, confirmed exactly by k·G.
 *
 * 3. Gross–Zagier. Their formula says L′(E/K, 1) = L′(E, 1)·L(E_D, 1) equals an
 *    explicit constant times ĥ(y_K)/(u²√|D|), u = (number of units of K)/2. So
 *    L′(E, 1)·L(E_D, 1)·u²√|D| / ĥ(y_K) is the same number for every D, and
 *    y_K is of infinite order exactly when L′(E, 1)·L(E_D, 1) ≠ 0.
 */

import type { Complex, Matrix } from '@/lib/langlands/modular';
import { gcd, mod } from '@/lib/langlands/arith';
import { act } from '@/lib/langlands/modularity';
import { lValue } from '@/lib/langlands/lfunction';
import type { CatalogueEntry } from './catalogue';
import { invariants, multiply, negate, onCurve, samePoint, type Curve, type RPoint } from './curve';
import { canonicalHeight } from './heights';
import { complexPeriods } from './local';
import { add, mul, neg, q, scale, sqrtExact, sub, toNumber, type Q } from './rational';
import { isFundamentalDiscriminant, twistData } from './experiment';

// ---------------------------------------------------------------------------
// Complex helpers
// ---------------------------------------------------------------------------

function cmul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cdiv(a: Complex, b: Complex): Complex {
  const den = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
}

function cexpi(theta: number, modulus = 1): Complex {
  return { re: modulus * Math.cos(theta), im: modulus * Math.sin(theta) };
}

// ---------------------------------------------------------------------------
// 1. Binary quadratic forms and class numbers
// ---------------------------------------------------------------------------

/** The form Ax² + Bxy + Cy², written [A, B, C]. */
export interface Form {
  a: number;
  b: number;
  c: number;
}

/** The reduced form SL₂(ℤ)-equivalent to a positive definite form: |b| ≤ a ≤ c, b ≥ 0 if |b| = a or a = c. */
export function reduceForm(f: Form): Form {
  let { a, b, c } = f;
  for (let i = 0; i < 10000; i++) {
    if (a > c) {
      [a, c] = [c, a];
      b = -b;
      continue;
    }
    if (b > a || b <= -a) {
      // translate x → x + ky: b ↦ b + 2ak, into (−a, a]
      const k = Math.floor((a - b) / (2 * a));
      const nb = b + 2 * a * k;
      c = (nb * nb - (b * b - 4 * a * c)) / (4 * a);
      b = nb;
      continue;
    }
    break;
  }
  if (a === c && b < 0) b = -b;
  return { a, b, c };
}

/** The reduced primitive forms of discriminant D < 0, one per class. */
export function reducedForms(D: number): Form[] {
  const out: Form[] = [];
  if (!(D < 0) || mod(D, 4) > 1) return out;
  const aMax = Math.floor(Math.sqrt(-D / 3));
  for (let a = 1; a <= aMax; a++) {
    for (let b = -a + 1; b <= a; b++) {
      const num = b * b - D;
      if (num % (4 * a) !== 0) continue;
      const c = num / (4 * a);
      if (c < a) continue;
      if (a === c && b < 0) continue;
      if (gcd(gcd(a, Math.abs(b)), c) !== 1) continue;
      out.push({ a, b, c });
    }
  }
  return out;
}

/** The class number h(D) of the discriminant D < 0, by counting reduced forms. */
export function classNumber(D: number): number {
  return reducedForms(D).length;
}

/** Half the number of units of ℚ(√D): 3 for D = −3, 2 for D = −4, else 1. */
export function unitFactor(D: number): number {
  return D === -3 ? 3 : D === -4 ? 2 : 1;
}

/** The smallest β ≥ 0 with β² ≡ D (mod 4N), when D satisfies the Heegner hypothesis for N; else null. */
export function heegnerBeta(level: number, D: number): number | null {
  if (!(D < 0) || !isFundamentalDiscriminant(D) || gcd(Math.abs(D), level) !== 1) return null;
  const m = 4 * level;
  for (let beta = 0; beta < 2 * level; beta++) {
    if (mod(beta * beta - D, m) === 0) return beta;
  }
  return null;
}

/** The fundamental discriminants −maxAbs ≤ D < 0 satisfying the Heegner hypothesis for N. */
export function heegnerDiscriminants(level: number, maxAbs: number): number[] {
  const out: number[] = [];
  for (let D = -3; D >= -maxAbs; D--) if (heegnerBeta(level, D) !== null) out.push(D);
  return out;
}

interface HeegnerForm extends Form {
  /** The root τ = (−b + √D)/(2a) in the upper half plane. */
  tau: Complex;
  /** The reduced form of its SL₂(ℤ) class. */
  reduced: Form;
}

export interface HeegnerForms {
  level: number;
  D: number;
  beta: number;
  classNumber: number;
  /** One form per class, each with N | a and b ≡ β (mod 2N), chosen with a as small as possible (so Im τ is as large as possible). */
  forms: HeegnerForm[];
}

/** The Heegner forms of level N and discriminant D, one per class; null if D fails the Heegner hypothesis. */
export function heegnerForms(level: number, D: number): HeegnerForms | null {
  const beta = heegnerBeta(level, D);
  if (beta === null) return null;
  const h = classNumber(D);
  const seen = new Set<string>();
  const forms: HeegnerForm[] = [];
  const twoN = 2 * level;
  for (let k = 1; forms.length < h && k <= 100000; k++) {
    const a = k * level;
    // b ≡ β (mod 2N) in (−a, a]; translation by Γ₀(N) moves b by 2a.
    const start = beta - twoN * Math.floor((beta + a - 1) / twoN);
    for (let b = start; b <= a; b += twoN) {
      if (b <= -a) continue;
      const num = b * b - D;
      if (num % (4 * a) !== 0) continue;
      const c = num / (4 * a);
      if (gcd(gcd(a, Math.abs(b)), c) !== 1) continue;
      const reduced = reduceForm({ a, b, c });
      const key = `${reduced.a},${reduced.b},${reduced.c}`;
      if (seen.has(key)) continue;
      seen.add(key);
      forms.push({ a, b, c, reduced, tau: { re: -b / (2 * a), im: Math.sqrt(-D) / (2 * a) } });
    }
  }
  if (forms.length !== h) return null;
  return { level, D, beta, classNumber: h, forms };
}

// ---------------------------------------------------------------------------
// 2. The modular parametrisation
// ---------------------------------------------------------------------------

/** Terms of Σ (a(n)/n) qⁿ needed for the tail to fall below `tolerance`, at height Im τ = y. */
export function termsNeeded(y: number, tolerance = 1e-16): number {
  if (!(y > 0)) return Infinity;
  return Math.ceil(-Math.log(tolerance) / (2 * Math.PI * y));
}

export interface SeriesValue {
  z: Complex;
  /** Terms actually summed. */
  terms: number;
  /** |q| = e^(−2π Im τ). */
  qSize: number;
  /** Bound on the size of the first term left out, |q|^(terms+1)·√(terms+1)·2/(terms+1) (|a(n)| ≤ d(n)√n). */
  tail: number;
}

/**
 * z(τ) = Σ_{n ≤ terms} (a(n)/n) qⁿ. `coefficients[n]` = a(n); the sum stops at
 * the end of the array. Defaults to the number of terms for full precision.
 */
export function parametrise(coefficients: ArrayLike<number>, tau: Complex, terms = termsNeeded(tau.im)): SeriesValue {
  const last = Math.min(terms, coefficients.length - 1);
  const qSize = Math.exp(-2 * Math.PI * tau.im);
  const angle = 2 * Math.PI * tau.re;
  let re = 0;
  let im = 0;
  let amp = 1;
  for (let n = 1; n <= last; n++) {
    amp *= qSize;
    if (amp < 1e-300) break;
    const a = coefficients[n];
    if (a === 0) continue;
    const w = (a / n) * amp;
    re += w * Math.cos(n * angle);
    im += w * Math.sin(n * angle);
  }
  const n1 = last + 1;
  const tail = 2 * Math.pow(qSize, n1) / Math.sqrt(n1);
  return { z: { re, im }, terms: last, qSize, tail };
}

/**
 * Σ_i z(τ_i) cut off after N terms, for every N = 0 … maxTerms (index N), each τ_i summed to at most
 * the terms it needs: how the trace converges as terms are added.
 */
export function partialSums(coefficients: ArrayLike<number>, taus: readonly Complex[], maxTerms: number): Complex[] {
  const last = Math.min(maxTerms, coefficients.length - 1);
  const out: Complex[] = [{ re: 0, im: 0 }];
  const needs = taus.map((t) => termsNeeded(t.im));
  let re = 0;
  let im = 0;
  for (let n = 1; n <= last; n++) {
    const a = coefficients[n];
    if (a !== 0) {
      taus.forEach((t, i) => {
        if (n > needs[i]) return;
        const w = (a / n) * Math.exp(-2 * Math.PI * n * t.im);
        re += w * Math.cos(2 * Math.PI * n * t.re);
        im += w * Math.sin(2 * Math.PI * n * t.re);
      });
    }
    out.push({ re, im });
  }
  return out;
}

/** dz/dτ = 2πi Σ a(n) qⁿ = 2πi f(τ), to `terms` terms. */
export function seriesDerivative(coefficients: ArrayLike<number>, tau: Complex, terms = termsNeeded(tau.im)): Complex {
  const last = Math.min(terms, coefficients.length - 1);
  const qSize = Math.exp(-2 * Math.PI * tau.im);
  const angle = 2 * Math.PI * tau.re;
  let re = 0;
  let im = 0;
  let amp = 1;
  for (let n = 1; n <= last; n++) {
    amp *= qSize;
    if (amp < 1e-300) break;
    const a = coefficients[n];
    if (a === 0) continue;
    re += a * amp * Math.cos(n * angle);
    im += a * amp * Math.sin(n * angle);
  }
  return { re: -2 * Math.PI * im, im: 2 * Math.PI * re };
}

export interface Lattice {
  omega1: Complex;
  omega2: Complex;
  /** Number of real pieces of the curve: 2 (rectangular lattice) or 1. */
  components: 1 | 2;
}

/** The period lattice of E (for dx/(2y + a₁x + a₃)), ω₁ real. */
export function periodLattice(E: Curve): Lattice {
  const { omega1, omega2, components } = complexPeriods(E);
  return { omega1, omega2, components };
}

/** Real coordinates (s, t) with z = s·ω₁ + t·ω₂. */
export function latticeCoordinates(L: Lattice, z: Complex): [number, number] {
  const { omega1: u, omega2: v } = L;
  const det = u.re * v.im - u.im * v.re;
  return [(z.re * v.im - z.im * v.re) / det, (u.re * z.im - u.im * z.re) / det];
}

/** z moved by a lattice vector into the parallelogram with coordinates in [0, 1). */
export function reduceModLattice(L: Lattice, z: Complex): { z: Complex; s: number; t: number } {
  const [s0, t0] = latticeCoordinates(L, z);
  let s = s0 - Math.floor(s0);
  let t = t0 - Math.floor(t0);
  if (s >= 1 - 1e-15) s = 0;
  if (t >= 1 - 1e-15) t = 0;
  return {
    s,
    t,
    z: { re: s * L.omega1.re + t * L.omega2.re, im: s * L.omega1.im + t * L.omega2.im },
  };
}

/** The distance from z to the nearest lattice point, and that point's coordinates. */
export function distanceToLattice(L: Lattice, z: Complex): { distance: number; m: number; n: number } {
  const [s, t] = latticeCoordinates(L, z);
  let best = { distance: Infinity, m: 0, n: 0 };
  for (const m of [Math.floor(s), Math.ceil(s)]) {
    for (const n of [Math.floor(t), Math.ceil(t)]) {
      const re = z.re - m * L.omega1.re - n * L.omega2.re;
      const im = z.im - m * L.omega1.im - n * L.omega2.im;
      const d = Math.hypot(re, im);
      if (d < best.distance) best = { distance: d, m: m || 0, n: n || 0 };
    }
  }
  return best;
}

export interface RealLocusOffset {
  /** How far z is from the real curve, in units of ω₂ (the lattice coordinate t minus the nearest real value). */
  offset: number;
  /** The piece it is nearest: 'branch' (through O, t ≡ 0) or 'egg' (t ≡ ½, only with two pieces). */
  piece: 'branch' | 'egg';
}

/**
 * The real points of E(ℂ) = ℂ/Λ are the z fixed by complex conjugation modulo Λ: t ≡ 0 (the branch,
 * which holds O), and also t ≡ ½ (the egg) when the curve has two real pieces.
 */
export function realLocusOffset(L: Lattice, z: Complex): RealLocusOffset {
  const t = latticeCoordinates(L, z)[1];
  const step = L.components === 2 ? 0.5 : 1;
  const k = Math.round(t / step);
  return { offset: t - k * step, piece: L.components === 2 && mod(k, 2) === 1 ? 'egg' : 'branch' };
}

/**
 * The point near τ whose image z(τ) lies on the real curve: Newton's method on the lattice
 * coordinate t of z(τ), moving τ along the gradient of t (z is holomorphic, so that gradient is
 * read off from dz/dτ). Null when it does not converge to 10⁻¹² within a short distance.
 */
export function snapToRealLocus(coefficients: ArrayLike<number>, L: Lattice, tau: Complex, minIm = 1e-3, maxMove = 0.25): Complex | null {
  const { omega1: u, omega2: v } = L;
  const det = u.re * v.im - u.im * v.re;
  let cur = { ...tau };
  for (let i = 0; i < 30; i++) {
    if (!(cur.im >= minIm)) return null;
    const z = parametrise(coefficients, cur).z;
    const { offset } = realLocusOffset(L, z);
    if (Math.abs(offset) < 1e-12) return Math.hypot(cur.re - tau.re, cur.im - tau.im) < maxMove ? cur : null;
    const d = seriesDerivative(coefficients, cur);
    // t = (u.re·Im z − u.im·Re z)/det; ∇Re z = (Re z′, −Im z′), ∇Im z = (Im z′, Re z′).
    const gx = (u.re * d.im - u.im * d.re) / det;
    const gy = (u.re * d.re + u.im * d.im) / det;
    const g2 = gx * gx + gy * gy;
    if (!(g2 > 0) || !Number.isFinite(g2)) return null;
    cur = { re: cur.re - (offset * gx) / g2, im: cur.im - (offset * gy) / g2 };
  }
  return null;
}

/**
 * ℘(z) and ℘′(z) for the lattice, by their q-series in q = e^(2πiω₂/ω₁) and
 * u = e^(2πiz/ω₁), after moving z into the parallelogram centred on 0. Null
 * at a lattice point (the point at infinity).
 */
export function weierstrass(L: Lattice, z: Complex): { p: Complex; dp: Complex } | null {
  const [s0, t0] = latticeCoordinates(L, z);
  const s = s0 - Math.round(s0);
  const t = t0 - Math.round(t0);
  const scaleLen = Math.hypot(L.omega1.re, L.omega1.im);
  const zr = { re: s * L.omega1.re + t * L.omega2.re, im: s * L.omega1.im + t * L.omega2.im };
  if (Math.hypot(zr.re, zr.im) < 1e-9 * scaleLen) return null;
  const tauL = cdiv(L.omega2, L.omega1);
  const w = cdiv(zr, L.omega1);
  // u = e^(2πiw), q = e^(2πiτ)
  const u = cexpi(2 * Math.PI * w.re, Math.exp(-2 * Math.PI * w.im));
  const uInv = cdiv({ re: 1, im: 0 }, u);
  const qL = cexpi(2 * Math.PI * tauL.re, Math.exp(-2 * Math.PI * tauL.im));
  const one = { re: 1, im: 0 };
  // x/(1 − x)² and x(1 + x)/(1 − x)³
  const f2 = (x: Complex) => {
    const d = { re: 1 - x.re, im: -x.im };
    return cdiv(x, cmul(d, d));
  };
  const f3 = (x: Complex) => {
    const d = { re: 1 - x.re, im: -x.im };
    return cdiv(cmul(x, { re: 1 + x.re, im: x.im }), cmul(cmul(d, d), d));
  };
  let P = { re: 1 / 12, im: 0 };
  let dP = f3(u);
  const first = f2(u);
  P = { re: P.re + first.re, im: P.im + first.im };
  let qn = { ...one };
  for (let n = 1; n < 400; n++) {
    qn = cmul(qn, qL);
    const size = Math.hypot(qn.re, qn.im);
    const a = cmul(qn, u);
    const b = cmul(qn, uInv);
    const ta = f2(a);
    const tb = f2(b);
    const tc = f2(qn);
    P = { re: P.re + ta.re + tb.re - 2 * tc.re, im: P.im + ta.im + tb.im - 2 * tc.im };
    const da = f3(a);
    const db = f3(b);
    dP = { re: dP.re + da.re - db.re, im: dP.im + da.im - db.im };
    if (size * Math.max(1, Math.hypot(u.re, u.im), Math.hypot(uInv.re, uInv.im)) < 1e-18) break;
  }
  // (2πi/ω₁)² and (2πi/ω₁)³
  const k = cdiv({ re: 0, im: 2 * Math.PI }, L.omega1);
  const k2 = cmul(k, k);
  const k3 = cmul(k2, k);
  return { p: cmul(k2, P), dp: cmul(k3, dP) };
}

/** The point (x, y) of E(ℂ) at z ∈ ℂ/Λ; null at the point at infinity. */
export function pointAt(E: Curve, L: Lattice, z: Complex): { x: Complex; y: Complex } | null {
  const w = weierstrass(L, z);
  if (!w) return null;
  const { b2 } = invariants(E);
  const x = { re: w.p.re - b2 / 12, im: w.p.im };
  const y = {
    re: (w.dp.re - E.a1 * x.re - E.a3) / 2,
    im: (w.dp.im - E.a1 * x.im) / 2,
  };
  return { x, y };
}

/** The matrix of Γ₀(N) with c = N·k (k = 1, 2) and d coprime to c bringing γτ as high as possible; null if none. */
export function bestGamma0(level: number, tau: Complex, skip = 0): Matrix | null {
  const candidates: { m: Matrix; height: number }[] = [];
  for (const k of [1, 2]) {
    const c = k * level;
    const centre = Math.round(-c * tau.re);
    for (let d = centre - 3 * c; d <= centre + 3 * c; d++) {
      if (d === 0 || gcd(Math.abs(d), c) !== 1) continue;
      // a·d − b·c = 1: a ≡ d⁻¹ (mod c)
      let a = 1;
      for (; a < c; a++) if (mod(a * d, c) === 1) break;
      const b = (a * d - 1) / c;
      const m = { a, b, c, d };
      candidates.push({ m, height: act(m, tau).im });
    }
  }
  candidates.sort((x, y) => y.height - x.height);
  return candidates[skip]?.m ?? null;
}

// ---------------------------------------------------------------------------
// 3. Recognising a rational point
// ---------------------------------------------------------------------------

/** The best fraction p/q with q ≤ maxDen, by continued fractions (convergents only). */
export function bestRational(x: number, maxDen: number): { num: number; den: number } | null {
  if (!Number.isFinite(x) || Math.abs(x) > 1e12) return null;
  let h0 = 0;
  let h1 = 1;
  let k0 = 1;
  let k1 = 0;
  let r = x;
  let best: { num: number; den: number } | null = null;
  for (let i = 0; i < 64; i++) {
    const a = Math.floor(r);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    best = { num: h2, den: k2 };
    h0 = h1;
    h1 = h2;
    k0 = k1;
    k1 = k2;
    const frac = r - a;
    if (Math.abs(frac) < 1e-15 || Math.abs(x - h2 / k2) < 1e-15 * Math.max(1, Math.abs(x))) break;
    r = 1 / frac;
  }
  return best;
}

/** How many significant digits approx shares with exact (0 … 16). */
export function agreement(approx: number, exact: number): number {
  const err = Math.abs(approx - exact);
  if (err === 0) return 16;
  return Math.max(0, Math.min(16, -Math.log10(err / Math.max(1, Math.abs(exact)))));
}

export interface Recognised {
  point: RPoint;
  /** Agreement of the float x with the fraction, in significant digits. */
  digits: number;
}

/**
 * A rational point of E with x close to xFloat and y close to yFloat: x is a
 * convergent with denominator at most maxDen agreeing to `minDigits`, and y is
 * rebuilt exactly from the equation. Null when no fraction is close enough or
 * the y it gives is not rational.
 */
export function recognisePoint(E: Curve, xFloat: number, yFloat: number, maxDen = 100000, minDigits = 8): Recognised | null {
  const fr = bestRational(xFloat, maxDen);
  if (!fr) return null;
  const digits = agreement(xFloat, fr.num / fr.den);
  if (digits < minDigits) return null;
  const x = q(fr.num, fr.den);
  // (2y + a₁x + a₃)² = 4x³ + b₂x² + 2b₄x + b₆
  const { b2, b4, b6 } = invariants(E);
  const x2 = mul(x, x);
  const f = add(add(add(scale(mul(x2, x), 4), scale(x2, b2)), scale(x, 2 * b4)), q(b6));
  const rn = sqrtExact(f.num);
  const rd = sqrtExact(f.den);
  if (rn === null || rd === null) return null;
  const root = q(rn, rd);
  const lin = add(scale(x, E.a1), q(E.a3));
  const half = q(1, 2);
  const candidates = [mul(sub(root, lin), half), mul(neg(add(root, lin)), half)];
  const y: Q = Math.abs(toNumber(candidates[0]) - yFloat) <= Math.abs(toNumber(candidates[1]) - yFloat) ? candidates[0] : candidates[1];
  const point: RPoint = { x, y };
  if (!onCurve(E, point)) return null;
  return { point, digits };
}

/** The k with P = k·G, from ĥ(P) = k²ĥ(G), confirmed exactly; null if no such k up to kMax. */
export function multipleOf(E: Curve, P: RPoint, G: RPoint, kMax = 40): number | null {
  if (P === null) return 0;
  const hG = canonicalHeight(E, G);
  if (!(hG > 0)) return null;
  const k = Math.round(Math.sqrt(canonicalHeight(E, P) / hG));
  if (k < 1 || k > kMax) return null;
  const kG = multiply(E, k, G);
  if (samePoint(kG, P)) return k;
  if (samePoint(negate(E, kG), P)) return -k;
  return null;
}

// ---------------------------------------------------------------------------
// 4. The Heegner point
// ---------------------------------------------------------------------------

interface HeegnerTerm {
  form: HeegnerForm;
  value: SeriesValue;
}

export interface HeegnerPoint {
  forms: HeegnerForms;
  /** z(τ) for each class. */
  terms: HeegnerTerm[];
  /** y_K = Σ z(τ), reduced into the parallelogram [0, 1)ω₁ + [0, 1)ω₂. */
  sum: Complex;
  /** Distance from conj(y_K) − y_K to Λ: tiny when y_K is fixed by complex conjugation. */
  conjugateGap: number;
  /** Distance from y_K to Λ: tiny when y_K is the point at infinity. */
  zeroGap: number;
  /** True when y_K is the point at infinity (to the precision obtained). */
  isZero: boolean;
  /** (x, y) as complex numbers; null at the point at infinity. */
  coordinates: { x: Complex; y: Complex } | null;
  /** The exact rational point and its agreement in digits; null when it is O or not recognised. */
  recognised: Recognised | null;
  /** k with y_K = k·G (0 for O); null when not found. */
  k: number | null;
  /** ĥ(y_K) from the exact point (0 for O); null when not recognised. */
  height: number | null;
}

/** The largest number of series terms the demos sum. */
export const MAX_TERMS = 4000;

/**
 * The Heegner point y_K for a rank 1 catalogue curve and a discriminant D
 * satisfying the Heegner hypothesis, from the first `terms` series terms
 * (per τ: never more than each τ needs). `coefficients` must hold a(0 … ≥ terms).
 */
export function heegnerPoint(entry: CatalogueEntry, D: number, coefficients: ArrayLike<number>, terms = MAX_TERMS): HeegnerPoint | null {
  const forms = heegnerForms(entry.conductor, D);
  if (!forms) return null;
  const E = entry.curve;
  const L = periodLattice(E);
  const list: HeegnerTerm[] = forms.forms.map((form) => ({
    form,
    value: parametrise(coefficients, form.tau, Math.min(terms, termsNeeded(form.tau.im))),
  }));
  let re = 0;
  let im = 0;
  for (const t of list) {
    re += t.value.z.re;
    im += t.value.z.im;
  }
  const sum = reduceModLattice(L, { re, im }).z;
  const scaleLen = Math.hypot(L.omega1.re, L.omega1.im);
  const conjugateGap = distanceToLattice(L, { re: 0, im: -2 * sum.im }).distance / scaleLen;
  const zeroGap = distanceToLattice(L, sum).distance / scaleLen;
  const isZero = zeroGap < 1e-7;
  const coordinates = isZero ? null : pointAt(E, L, sum);
  let recognised: Recognised | null = null;
  let k: number | null = isZero ? 0 : null;
  let height: number | null = isZero ? 0 : null;
  if (coordinates && conjugateGap < 1e-7 && Math.abs(coordinates.x.im) < 1e-6 * Math.max(1, Math.abs(coordinates.x.re))) {
    recognised = recognisePoint(E, coordinates.x.re, coordinates.y.re);
    if (recognised && entry.generators.length === 1) {
      k = multipleOf(E, recognised.point, entry.generators[0]);
      height = canonicalHeight(E, recognised.point);
    }
  }
  return { forms, terms: list, sum, conjugateGap, zeroGap, isZero, coordinates, recognised, k, height };
}

// ---------------------------------------------------------------------------
// 5. Gross–Zagier
// ---------------------------------------------------------------------------

export interface TwistValue {
  D: number;
  /** The twist's conductor, found from the functional equation. */
  conductor: number;
  rootNumber: 1 | -1;
  /** L(E_D, 1). */
  value: number;
}

/** L(E_D, 1) for the quadratic twist of a catalogue curve by D, its conductor found by the functional equation. */
export function twistValueAtOne(entry: CatalogueEntry, D: number): TwistValue | null {
  const data = twistData(entry.curve, entry.conductor, D);
  if (!data) return null;
  const value = data.rootNumber === 1 ? lValue(data.lData, 1) : 0;
  return { D, conductor: data.conductor, rootNumber: data.rootNumber, value };
}

/** The degree of the modular parametrisation X₀(37) → 37a1. */
export const MODULAR_DEGREE_37A1 = 2;

/**
 * 8π²‖f‖² with ‖f‖² = ∫∫ |f|² dx dy over Γ₀(N)\H: pulling back the area form of ℂ/Λ along φ gives
 * 4π²‖f‖² = deg φ · area(ℂ/Λ), so this is 2 · deg φ · area.
 */
export function grossZagierConstant(L: Lattice, degree: number): number {
  return 2 * degree * Math.abs(L.omega1.re * L.omega2.im - L.omega1.im * L.omega2.re);
}

/**
 * The Gross–Zagier ratio L′(E, 1)·L(E_D, 1)·u²√|D| / ĥ(y_K), which their
 * formula says does not depend on D. Null when ĥ(y_K) is 0 or unknown.
 */
export function grossZagierRatio(lPrime: number, twistValue: number, D: number, height: number | null): number | null {
  if (height === null || !(height > 1e-12)) return null;
  const u = unitFactor(D);
  const r = (lPrime * twistValue * u * u * Math.sqrt(-D)) / height;
  return Number.isFinite(r) ? r : null;
}

/**
 * The square k² that Gross–Zagier predicts for y_K = k·G, from the analytic side alone:
 * L′(E, 1)·L(E_D, 1)·u²√|D| / (constant · ĥ(G)). Null for non-finite input.
 */
export function predictedSquare(lPrime: number, twistValue: number, D: number, constant: number, generatorHeight: number): number | null {
  if (!(constant > 0) || !(generatorHeight > 0)) return null;
  const u = unitFactor(D);
  const v = (lPrime * twistValue * u * u * Math.sqrt(-D)) / (constant * generatorHeight);
  return Number.isFinite(v) ? v : null;
}
