/**
 * The order-five wall: two conjugate pairs on one circle and a smaller real root.
 *
 * For such a sequence the closed form is
 *   u(n) = Mⁿ·F(nθ₁, nθ₂) + c₃·rⁿ,   F(s, t) = 2|c₁|cos(s + φ₁) + 2|c₂|cos(t + φ₂),
 * where M is the common modulus of the four dominant roots, θ₁, θ₂ their arguments, cᵢ = |cᵢ|e^(iφᵢ)
 * their coefficients, and r the real root with |r| < M. The point (nθ₁, nθ₂) mod 2π walks over the
 * torus, filling it densely when θ₁, θ₂ and π are linearly independent over ℚ. A zero needs
 * |F(nθ₁, nθ₂)| = |c₃|·(|r|/M)ⁿ: the point must land in a band around the curve F = 0 whose width
 * shrinks exponentially. For one pair the curve is a pair of points on a circle and Baker’s theorem
 * bounds how close the orbit gets; here it is a whole curve, and no known theorem bounds how close
 * the orbit can come to it.
 */
import { type Recurrence } from './recurrence';
import { analyseDominant } from './dominant';
import { cabs, carg } from './complex';

export interface WallAnalysis {
  modulus: number;
  theta1: number;
  theta2: number;
  c1: number;
  phi1: number;
  c2: number;
  phi2: number;
  /** The small real root r and its coefficient c₃ (real). */
  r: number;
  c3: number;
  /** |r|/M < 1. */
  rho: number;
}

/** The wall data, or null unless the minimal recurrence has exactly this shape with simple roots. */
export function analyseWall(rec: Recurrence): WallAnalysis | null {
  const a = analyseDominant(rec);
  if (a.kind !== 'crowded' || a.dominant.length !== 4 || a.rest.length !== 1) return null;
  if (a.dominant.some((p) => p.root.multiplicity !== 1 || p.root.z.im === 0)) return null;
  const small = a.rest[0];
  if (small.root.multiplicity !== 1 || small.root.z.im !== 0) return null;
  const upper = a.dominant.filter((p) => p.root.z.im > 0).sort((x, y) => x.root.arg - y.root.arg);
  if (upper.length !== 2) return null;
  const [p1, p2] = upper;
  const M = p1.root.modulus;
  return {
    modulus: M,
    theta1: p1.root.arg,
    theta2: p2.root.arg,
    c1: cabs(p1.poly[0]),
    phi1: carg(p1.poly[0]),
    c2: cabs(p2.poly[0]),
    phi2: carg(p2.poly[0]),
    r: small.root.z.re,
    c3: small.poly[0].re,
    rho: Math.abs(small.root.z.re) / M,
  };
}

const TWO_PI = 2 * Math.PI;
const wrap = (x: number) => {
  const y = x % TWO_PI;
  return y < 0 ? y + TWO_PI : y;
};

/** F(s, t), the dominant part divided by Mⁿ, at a point of the torus. */
export function F(w: WallAnalysis, s: number, t: number): number {
  return 2 * w.c1 * Math.cos(s + w.phi1) + 2 * w.c2 * Math.cos(t + w.phi2);
}

/** The point (nθ₁, nθ₂) reduced to [0, 2π)². */
export function orbitPoint(w: WallAnalysis, n: number): [number, number] {
  return [wrap(n * w.theta1), wrap(n * w.theta2)];
}

/** F at the n-th orbit point. */
export const Fn = (w: WallAnalysis, n: number): number => {
  const [s, t] = orbitPoint(w, n);
  return F(w, s, t);
};

/**
 * The curve F = 0 as two branches t = ±arccos(−(|c₁|/|c₂|)cos(s + φ₁)) − φ₂, sampled at `samples`
 * values of s. Points where the arccos is undefined (the curve does not reach that s) are NaN, so
 * a plotter lifts the pen there. Values are reduced to [0, 2π).
 */
export function zeroCurve(w: WallAnalysis, samples = 400): { s: number; t: number }[][] {
  const branches: { s: number; t: number }[][] = [[], []];
  for (let i = 0; i <= samples; i++) {
    const s = (TWO_PI * i) / samples;
    const v = (-w.c1 / w.c2) * Math.cos(s + w.phi1);
    if (Math.abs(v) > 1) {
      branches[0].push({ s, t: NaN });
      branches[1].push({ s, t: NaN });
      continue;
    }
    const a = Math.acos(v);
    branches[0].push({ s, t: wrap(a - w.phi2) });
    branches[1].push({ s, t: wrap(-a - w.phi2) });
  }
  return branches;
}

/** log₁₀ of the band half-width |c₃|·ρⁿ around F = 0 that a zero at n must land in. */
export function log10Band(w: WallAnalysis, n: number): number {
  return Math.abs(w.c3) > 0 ? Math.log10(Math.abs(w.c3)) + n * Math.log10(w.rho) : -Infinity;
}

/**
 * log₁₀|dominant part| − log₁₀|small term| at n: positive means the small term cannot cancel the
 * dominant part, so u(n) ≠ 0. A zero needs this to be exactly 0 (and the signs to be opposite).
 */
export function gap(w: WallAnalysis, n: number): number {
  const f = Math.abs(Fn(w, n));
  const lf = f > 0 ? Math.log10(f) : -300;
  return lf - log10Band(w, n);
}

export interface NearMissRecord {
  n: number;
  gap: number;
  /** log₁₀|F(nθ₁, nθ₂)|: how close the orbit came to the curve. */
  log10F: number;
}

/**
 * A resumable scan of n = 0, 1, 2, …: the smallest gap seen, the closest approach to the curve, and
 * the record-setting approaches (each closer to the curve than every earlier n).
 */
export class WallScan {
  readonly w: WallAnalysis;
  n = 0;
  minGap: NearMissRecord | null = null;
  readonly records: NearMissRecord[] = [];
  private best = Infinity;

  constructor(w: WallAnalysis) {
    this.w = w;
  }

  advance(steps: number): void {
    for (let i = 0; i < steps; i++) {
      const n = this.n;
      const f = Math.abs(Fn(this.w, n));
      const lf = f > 0 ? Math.log10(f) : -300;
      const g = lf - log10Band(this.w, n);
      const rec = { n, gap: g, log10F: lf };
      if (!this.minGap || g < this.minGap.gap) this.minGap = rec;
      if (lf < this.best) {
        this.best = lf;
        this.records.push(rec);
      }
      this.n++;
    }
  }
}

export interface WallExample {
  id: string;
  label: string;
  coeffs: readonly number[];
  init: readonly number[];
  note: string;
  /** Every zero, proved complete in the tests by a p-adic certificate. */
  zeros: readonly number[];
}

/** Order-5 recurrences of the wall shape. The last two come from the census of small coefficients. */
export const WALL_EXAMPLES: readonly WallExample[] = [
  {
    id: 'order-five-wall',
    label: 'Two pairs on one circle',
    coeffs: [6, -21, 41, -50, 25],
    init: [0, 1, 3, -2, 1],
    note: '(x² − 2x + 5)(x² − 3x + 5)(x − 1): four roots of modulus √5 and the root 1.',
    zeros: [0],
  },
  {
    id: 'eight-zeros',
    label: 'Eight zeros',
    coeffs: [0, -2, -1, -2, -4],
    init: [0, 0, 0, 0, 1],
    note: '(x + 1)(x⁴ − x³ + 3x² − 2x + 4): an irreducible quartic with all four roots of modulus √2, and the root −1.',
    zeros: [0, 1, 2, 3, 5, 9, 17, 21],
  },
  {
    id: 'seven-zeros',
    label: 'Seven zeros',
    coeffs: [0, 0, 1, -2, -4],
    init: [0, 0, 0, 0, 1],
    note: '(x + 1)(x⁴ − x³ + x² − 2x + 4): again four roots of modulus √2 and the root −1.',
    zeros: [0, 1, 2, 3, 5, 6, 15],
  },
];
