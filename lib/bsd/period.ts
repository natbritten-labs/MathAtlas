/**
 * The local pieces of the Birch and Swinnerton-Dyer formula that are not about
 * rational points: the real period Ω and the Tamagawa numbers c_p.
 *
 * Ω is the integral of |dx/(2y + a₁x + a₃)| over the whole real curve (both
 * pieces when there are two), the convention of the LMFDB. With the real roots
 * of 4x³ + b₂x² + 2b₄x + b₆ it is an arithmetic–geometric mean (Gauss):
 *   three real roots e₁ < e₂ < e₃:   Ω = 2π / AGM(√(e₃ − e₁), √(e₃ − e₂)),
 *   one real root e, complex roots α ± iβ, ρ = |e − (α + iβ)|:
 *                                    Ω = π / AGM(√ρ, √((ρ + e − α)/2)).
 * The tests check both against direct numerical integration.
 *
 * c_p counts the components of the special fibre that carry points: for split
 * multiplicative reduction it is v_p(Δ), for non-split 1 or 2 (2 when v_p(Δ) is
 * even). Additive reduction needs Tate's algorithm, which is not implemented;
 * the catalogue stores those values.
 */

import { invariants, realRoots, twoTorsionCubic, type Curve } from './curve';
import { valuation } from './rational';
import { traceOfFrobenius } from '@/lib/langlands/elliptic';

/** The arithmetic–geometric mean of two positive numbers. */
export function agm(a: number, b: number): number {
  let x = a;
  let y = b;
  for (let i = 0; i < 64; i++) {
    const m = (x + y) / 2;
    const g = Math.sqrt(x * y);
    if (Math.abs(m - g) <= 1e-16 * m) return m;
    x = m;
    y = g;
  }
  return x;
}

/** The successive pairs (aₙ, bₙ) of Gauss's AGM iteration, for showing how fast it settles. */
export function agmSteps(a: number, b: number, steps = 6): [number, number][] {
  const out: [number, number][] = [[a, b]];
  let x = a;
  let y = b;
  for (let i = 0; i < steps; i++) {
    [x, y] = [(x + y) / 2, Math.sqrt(x * y)];
    out.push([x, y]);
  }
  return out;
}

/** Number of pieces of the real curve: 2 if the discriminant is positive, 1 if negative. */
export function realComponents(E: Curve): 1 | 2 {
  return invariants(E).discriminant > BigInt(0) ? 2 : 1;
}

/** The real period Ω (the LMFDB's "real period"), by the AGM. */
export function realPeriod(E: Curve): number {
  const roots = realRoots(E);
  if (roots.length === 3) {
    const [e1, e2, e3] = roots;
    return (2 * Math.PI) / agm(Math.sqrt(e3 - e1), Math.sqrt(e3 - e2));
  }
  const e = roots[0];
  const [A, B, C] = twoTorsionCubic(E);
  // 4x³ + Bx² + Cx + D = 4(x − e)(x² + px + s), comparing the x² and x coefficients.
  const p = B / A + e;
  const s = C / A + p * e;
  const alpha = -p / 2;
  const beta = Math.sqrt(Math.max(0, s - alpha * alpha));
  const rho = Math.hypot(e - alpha, beta);
  return Math.PI / agm(Math.sqrt(rho), Math.sqrt((rho + e - alpha) / 2));
}

/**
 * Ω by integrating |dx/(2y + a₁x + a₃)| numerically along the real curve
 * (midpoint rule after x = e + tan²θ on each piece). Slow but independent of
 * the AGM; for the tests and the "two routes" demos.
 */
export function realPeriodByIntegration(E: Curve, steps = 20000): number {
  const [A, B, C, D] = twoTorsionCubic(E);
  const f = (x: number) => ((A * x + B) * x + C) * x + D;
  const roots = realRoots(E);
  const top = roots[roots.length - 1];
  let total = 0;
  // Unbounded piece: x = top + tan²θ, θ ∈ (0, π/2); dx = 2 tanθ sec²θ dθ; two branches.
  for (let i = 0; i < steps; i++) {
    const th = ((i + 0.5) / steps) * (Math.PI / 2);
    const u = Math.tan(th);
    const x = top + u * u;
    const dx = (2 * u) / Math.cos(th) ** 2;
    total += (2 * dx) / Math.sqrt(f(x)) * (Math.PI / 2 / steps);
  }
  if (roots.length === 3) {
    // The egg between e₁ and e₂: x = e₁ + (e₂ − e₁) sin²θ removes both square-root ends.
    const [e1, e2] = roots;
    for (let i = 0; i < steps; i++) {
      const th = ((i + 0.5) / steps) * (Math.PI / 2);
      const x = e1 + (e2 - e1) * Math.sin(th) ** 2;
      const dx = 2 * (e2 - e1) * Math.sin(th) * Math.cos(th);
      const fx = f(x);
      if (fx > 0) total += (2 * dx) / Math.sqrt(fx) * (Math.PI / 2 / steps);
    }
  }
  return total;
}

/**
 * The Tamagawa number at a prime of multiplicative reduction (from the
 * minimal equation), or null at a prime of additive reduction, where Tate's
 * algorithm would be needed. 1 at a prime of good reduction.
 */
export function tamagawaMultiplicative(E: Curve, p: number): number | null {
  const v = valuation(invariants(E).discriminant, p);
  if (v === 0) return 1;
  const ap = traceOfFrobenius(E, p);
  if (ap === 1) return v; // split
  if (ap === -1) return v % 2 === 0 ? 2 : 1; // non-split
  return null;
}
