/**
 * Monte Carlo: estimating π with darts and with Buffon's needle, and integrals by plain and by
 * importance sampling, each with the standard error that shrinks like 1/√n.
 */

import { normalCdf } from '@/lib/statistics/distributions';
import type { Rng } from './random';

/** Throw n darts at the square [−1, 1]²: how many land in the unit disc. */
export function throwDarts(rng: Rng, n: number, out?: { x: number; y: number; inside: boolean }[]): number {
  let inside = 0;
  for (let i = 0; i < n; i++) {
    const x = 2 * rng() - 1;
    const y = 2 * rng() - 1;
    const hit = x * x + y * y <= 1;
    if (hit) inside++;
    out?.push({ x, y, inside: hit });
  }
  return inside;
}

/** The estimate 4·inside/n and its standard error 4√(p(1 − p)/n), with p = π/4. */
export function piEstimate(inside: number, n: number): { estimate: number; standardError: number } {
  const p = Math.PI / 4;
  return { estimate: n ? (4 * inside) / n : 0, standardError: n ? 4 * Math.sqrt((p * (1 - p)) / n) : 0 };
}

// ---------------------------------------------------------------------------
// Buffon's needle
// ---------------------------------------------------------------------------

export interface Needle {
  x: number;
  y: number;
  angle: number;
  crosses: boolean;
}

/** Drop a needle of length L on a field of width W and height H ruled with lines every d. */
export function dropNeedle(rng: Rng, L: number, d: number, W: number, H: number): Needle {
  const x = rng() * W;
  const y = rng() * H;
  const angle = rng() * Math.PI;
  const half = (L / 2) * Math.abs(Math.sin(angle));
  const crosses = Math.floor((y - half) / d) !== Math.floor((y + half) / d);
  return { x, y, angle, crosses };
}

/** P(a needle of length L crosses a line), lines d apart; Buffon's 2L/(πd) when L ≤ d. */
export function buffonProbability(L: number, d: number): number {
  const l = L / d;
  if (l <= 1) return (2 * l) / Math.PI;
  return (2 / Math.PI) * (l - Math.sqrt(l * l - 1) + Math.acos(1 / l));
}

/** π estimated from crossings, inverting Buffon's formula (L ≤ d). */
export function piFromNeedles(L: number, d: number, n: number, crossings: number): number {
  return crossings > 0 ? (2 * L * n) / (d * crossings) : NaN;
}

/** Mario Lazzarini's reported experiment (1901): 3,408 throws, 1,808 crossings, needle 5/6 of the spacing. */
export const LAZZARINI = { throws: 3408, crossings: 1808, ratio: 5 / 6 } as const;

// ---------------------------------------------------------------------------
// Integrals
// ---------------------------------------------------------------------------

export interface Integrand {
  id: string;
  name: string;
  f: (x: number) => number;
  exact: number;
}

const PEAK_A = 200;
const PEAK_C = 0.9;

export const INTEGRANDS: readonly Integrand[] = [
  { id: 'square', name: 'x²', f: (x) => x * x, exact: 1 / 3 },
  { id: 'circle', name: '√(1 − x²)', f: (x) => Math.sqrt(Math.max(0, 1 - x * x)), exact: Math.PI / 4 },
  { id: 'power', name: 'x⁸', f: (x) => x ** 8, exact: 1 / 9 },
  {
    id: 'peak',
    name: 'e^(−200(x − 0.9)²)',
    f: (x) => Math.exp(-PEAK_A * (x - PEAK_C) ** 2),
    exact:
      Math.sqrt(Math.PI / PEAK_A) *
      (normalCdf((1 - PEAK_C) * Math.sqrt(2 * PEAK_A)) - normalCdf(-PEAK_C * Math.sqrt(2 * PEAK_A))),
  },
];

/**
 * Estimate ∫₀¹ f by sampling from the density g(x) = (k + 1)xᵏ (k = 0 is plain uniform sampling)
 * and averaging f(X)/g(X). Returns the estimate and its estimated standard error.
 */
export function importanceEstimate(rng: Rng, f: (x: number) => number, k: number, n: number) {
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const x = k === 0 ? rng() : Math.pow(1 - rng(), 1 / (k + 1));
    const g = (k + 1) * Math.pow(x, k);
    const w = g > 0 ? f(x) / g : 0;
    sum += w;
    sumSq += w * w;
  }
  const mean = n ? sum / n : 0;
  const variance = n > 1 ? Math.max(0, (sumSq - n * mean * mean) / (n - 1)) : 0;
  return { estimate: mean, standardError: n ? Math.sqrt(variance / n) : 0, perSampleSd: Math.sqrt(variance) };
}

/** Exact variance of one weight f(X)/g(X) under g(x) = (k + 1)xᵏ, by numerical integration. */
export function importanceVariance(f: (x: number) => number, exact: number, k: number, steps = 20_000): number {
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const x = (i + 0.5) / steps;
    const g = (k + 1) * Math.pow(x, k);
    s += g > 0 ? (f(x) * f(x)) / g / steps : 0;
  }
  return Math.max(0, s - exact * exact);
}
