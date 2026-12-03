/**
 * Improper integrals with closed forms: the p-integrals on [1, R] and [ε, 1],
 * Gabriel’s horn (finite volume, infinite surface), and the Gaussian integral
 * computed as a volume by shells and by slices.
 */

import { integrate } from './numeric';

/** (e^{s·t} − 1)/s, stable as s → 0 (where it tends to t). */
function expm1Over(s: number, t: number): number {
  return Math.abs(s * t) < 1e-12 ? t : Math.expm1(s * t) / s;
}

/** ∫₁ᴿ x⁻ᵖ dx = (R^{1−p} − 1)/(1 − p), or ln R when p = 1. */
export function pIntegralTail(p: number, R: number): number {
  return expm1Over(1 - p, Math.log(R));
}

/** ∫_ε¹ x⁻ᵖ dx = (1 − ε^{1−p})/(1 − p), or −ln ε when p = 1. */
export function pIntegralNearZero(p: number, eps: number): number {
  return -expm1Over(1 - p, Math.log(eps));
}

/** lim_{R→∞} ∫₁ᴿ x⁻ᵖ dx: 1/(p − 1) for p > 1, otherwise ∞. */
export function pTailLimit(p: number): number {
  return p > 1 ? 1 / (p - 1) : Infinity;
}

/** lim_{ε→0} ∫_ε¹ x⁻ᵖ dx: 1/(1 − p) for p < 1, otherwise ∞. */
export function pNearZeroLimit(p: number): number {
  return p < 1 ? 1 / (1 - p) : Infinity;
}

/** Volume of y = 1/x, 1 ≤ x ≤ L, spun about the x-axis: π ∫₁ᴸ x⁻² dx = π(1 − 1/L). */
export function hornVolume(L: number): number {
  return Math.PI * (1 - 1 / L);
}

/** The surface-area integrand 2π·(1/x)·√(1 + 1/x⁴). */
function hornAreaDensity(x: number): number {
  return ((2 * Math.PI) / x) * Math.sqrt(1 + 1 / x ** 4);
}

/** Lateral surface area 2π ∫₁ᴸ (1/x)√(1 + 1/x⁴) dx, which exceeds 2π ln L. */
export function hornSurface(L: number): number {
  // substitute x = eᵗ so the integrand is smooth and bounded on [0, ln L]
  return integrate((t) => hornAreaDensity(Math.exp(t)) * Math.exp(t), 0, Math.log(L), 1e-12);
}

/**
 * Cumulative surface area S(x) at n + 1 log-spaced points from 1 to L, for
 * inverting “how far down has the paint reached”.
 */
export function hornSurfaceTable(L: number, n = 200): { x: number[]; area: number[] } {
  const x: number[] = [1];
  const area: number[] = [0];
  const lnL = Math.log(L);
  for (let i = 1; i <= n; i++) {
    const t0 = (lnL * (i - 1)) / n;
    const t1 = (lnL * i) / n;
    const piece = integrate((t) => hornAreaDensity(Math.exp(t)) * Math.exp(t), t0, t1, 1e-12);
    x.push(Math.exp(t1));
    area.push(area[i - 1] + piece);
  }
  return { x, area };
}

/**
 * The volume under z = e^{−(x²+y²)} out to radius R as n cylindrical shells
 * (midpoint radius): ∑ 2π rᵢ e^{−rᵢ²} Δr. Tends to π(1 − e^{−R²}) → π.
 */
export function gaussianShellSum(n: number, R: number): number {
  const dr = R / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const r = (i + 0.5) * dr;
    s += 2 * Math.PI * r * Math.exp(-r * r) * dr;
  }
  return s;
}

/** The exact volume over the disc of radius R: π(1 − e^{−R²}). */
export function gaussianDiscVolume(R: number): number {
  return -Math.PI * Math.expm1(-R * R);
}

/**
 * The midpoint estimate of ∫_{−X}^{X} e^{−x²} dx with n slices. Each slice of
 * the volume has cross-section e^{−x²}·∫e^{−y²}dy, so the volume is this squared.
 */
export function gaussianSliceSum(n: number, X: number): number {
  const dx = (2 * X) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x = -X + (i + 0.5) * dx;
    s += Math.exp(-x * x) * dx;
  }
  return s;
}
