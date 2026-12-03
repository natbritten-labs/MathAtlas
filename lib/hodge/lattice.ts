/**
 * Complex tori, elliptic curves and the Hodge classes on a product of two of them.
 *
 * An elliptic curve over ℂ is ℂ/(ℤ + ℤτ) for τ in the upper half-plane. The holomorphic form dz has
 * periods 1 and τ round the two basic loops. On the product E₁ × E₂ (lattices with τ₁, τ₂) a class
 * in H¹(E₁) ⊗ H¹(E₂) with integer coefficients n₀₀, n₀₁, n₁₀, n₁₁ is of type (1,1), and so by the
 * Lefschetz (1,1) theorem the class of a curve, exactly when it is killed by dz₁ ∧ dz₂:
 *
 *     n₀₀ + n₀₁·τ₂ + n₁₀·τ₁ + n₁₁·τ₁τ₂ = 0.
 *
 * The independent integer solutions number 0, 1 or 2 (the rank of Hom(E₁, E₂)), and the Néron–Severi
 * rank of the product (the number of independent curve classes) is 2 + that. Solutions exist exactly
 * when τ₂ = (aτ₁ + b)/(cτ₁ + d) for an integer matrix of nonzero determinant (the curves are
 * isogenous); two independent ones exist when, in addition, τ₁ is a quadratic irrationality (complex
 * multiplication).
 *
 * Exact answers for τ in an imaginary quadratic field use `Quadratic` numbers (a + b√−D)/c;
 * `relationsNear` searches small integer vectors numerically for any τ₁, τ₂.
 */
import type { Complex } from '@/lib/complex/arithmetic';

export type { Complex };

export const cx = (re: number, im = 0): Complex => ({ re, im });
export const cadd = (a: Complex, b: Complex): Complex => cx(a.re + b.re, a.im + b.im);
export const cmul = (a: Complex, b: Complex): Complex => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const cabs = (a: Complex) => Math.hypot(a.re, a.im);
function cdiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

/** An integer 2 × 2 matrix [[a, b], [c, d]] acting on τ by (aτ + b)/(cτ + d). */
export type IntMatrix = [[number, number], [number, number]];

/** (aτ + b)/(cτ + d), or null if the denominator vanishes. */
export function mobius(m: IntMatrix, tau: Complex): Complex | null {
  const num = cx(m[0][0] * tau.re + m[0][1], m[0][0] * tau.im);
  const den = cx(m[1][0] * tau.re + m[1][1], m[1][0] * tau.im);
  if (!(den.re * den.re + den.im * den.im > 1e-300)) return null;
  return cdiv(num, den);
}

/**
 * Move τ into the standard fundamental domain |Re τ| ≤ ½, |τ| ≥ 1 by the moves τ → τ + n and τ → −1/τ,
 * which do not change the curve. Returns the new τ and the matrix used (τ_new = M·τ_old).
 */
export function reduceTau(tau: Complex): { tau: Complex; matrix: IntMatrix } {
  if (!(tau.im > 0)) throw new Error('τ must lie in the upper half-plane');
  let t = tau;
  let m: IntMatrix = [
    [1, 0],
    [0, 1],
  ];
  const times = (a: IntMatrix, b: IntMatrix): IntMatrix => [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
  ];
  for (let i = 0; i < 200; i++) {
    const n = Math.round(t.re);
    if (n !== 0) {
      t = cx(t.re - n, t.im);
      m = times(
        [
          [1, -n],
          [0, 1],
        ],
        m,
      );
    }
    if (t.re * t.re + t.im * t.im < 1 - 1e-12) {
      t = cdiv(cx(-1), t);
      m = times(
        [
          [0, -1],
          [1, 0],
        ],
        m,
      );
    } else break;
  }
  return { tau: t, matrix: m };
}

/** The periods of dz on ℂ/(ℤ + ℤτ) round the two basic loops: 1 and τ. */
export function periods(tau: Complex): [Complex, Complex] {
  return [cx(1), tau];
}

/** The value n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂: the pairing of an integer class with dz₁ ∧ dz₂. */
export function pairing(n: [number, number, number, number], tau1: Complex, tau2: Complex): Complex {
  const [n00, n01, n10, n11] = n;
  return cadd(cadd(cx(n00), cmul(cx(n01), tau2)), cadd(cmul(cx(n10), tau1), cmul(cx(n11), cmul(tau1, tau2))));
}

/**
 * The isogeny a relation describes: n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂ = 0 says τ₂ = −(n₁₀τ₁ + n₀₀)/(n₁₁τ₁ + n₀₁),
 * that is τ₂ = M·τ₁ with M = [[−n₁₀, −n₀₀], [n₁₁, n₀₁]]. |det M| is the degree of the isogeny.
 */
export function relationMatrix(n: [number, number, number, number]): IntMatrix {
  const [n00, n01, n10, n11] = n;
  return [
    [-n10 || 0, -n00 || 0],
    [n11, n01],
  ];
}

export interface Relation {
  coefficients: [number, number, number, number];
  /** |pairing| / |coefficients|: how nearly the class is of type (1,1) */
  residual: number;
}

/**
 * Integer vectors (n₀₀, n₀₁, n₁₀, n₁₁) with entries at most `bound` in size whose pairing with
 * dz₁ ∧ dz₂ is below `tolerance` (relative to their length), reduced to an independent set (at most
 * two) and sorted by length. A numerical search: it finds relations with small coefficients, and a
 * τ given only to finite precision can never be shown to have none.
 */
export function relationsNear(tau1: Complex, tau2: Complex, bound = 6, tolerance = 1e-9): Relation[] {
  const found: Relation[] = [];
  for (let a = -bound; a <= bound; a++)
    for (let b = -bound; b <= bound; b++)
      for (let c = -bound; c <= bound; c++)
        for (let d = -bound; d <= bound; d++) {
          if (a === 0 && b === 0 && c === 0 && d === 0) continue;
          // One of ±v: make the first nonzero entry positive.
          const first = a !== 0 ? a : b !== 0 ? b : c !== 0 ? c : d;
          if (first < 0) continue;
          const v: [number, number, number, number] = [a, b, c, d];
          const size = Math.hypot(a, b, c, d);
          const residual = cabs(pairing(v, tau1, tau2)) / size;
          if (residual < tolerance) found.push({ coefficients: v, residual });
        }
  found.sort((x, y) => Math.hypot(...x.coefficients) - Math.hypot(...y.coefficients));
  const basis: Relation[] = [];
  for (const r of found) {
    if (rankOf([...basis.map((b) => b.coefficients), r.coefficients]) > basis.length) basis.push(r);
    if (basis.length === 2) break;
  }
  return basis;
}

/**
 * The smallest |pairing| / |n| over integer vectors with entries at most `bound`: how close the
 * product comes to having an extra curve class with small coefficients.
 */
export function nearestRelation(tau1: Complex, tau2: Complex, bound = 6): Relation {
  let best: Relation = { coefficients: [1, 0, 0, 0], residual: Infinity };
  for (let a = -bound; a <= bound; a++)
    for (let b = -bound; b <= bound; b++)
      for (let c = -bound; c <= bound; c++)
        for (let d = -bound; d <= bound; d++) {
          if (a === 0 && b === 0 && c === 0 && d === 0) continue;
          const first = a !== 0 ? a : b !== 0 ? b : c !== 0 ? c : d;
          if (first < 0) continue;
          const v: [number, number, number, number] = [a, b, c, d];
          const residual = cabs(pairing(v, tau1, tau2)) / Math.hypot(a, b, c, d);
          if (residual < best.residual) best = { coefficients: v, residual };
        }
  return best;
}

/** The rank of a list of integer (or rational) vectors, by elimination with a small tolerance. */
export function rankOf(rows: number[][]): number {
  const m = rows.map((r) => r.slice());
  let rank = 0;
  const cols = m[0]?.length ?? 0;
  for (let c = 0; c < cols && rank < m.length; c++) {
    let pivot = -1;
    let best = 1e-9;
    for (let r = rank; r < m.length; r++)
      if (Math.abs(m[r][c]) > best) {
        best = Math.abs(m[r][c]);
        pivot = r;
      }
    if (pivot < 0) continue;
    [m[rank], m[pivot]] = [m[pivot], m[rank]];
    for (let r = 0; r < m.length; r++) {
      if (r === rank) continue;
      const f = m[r][c] / m[rank][c];
      for (let k = c; k < cols; k++) m[r][k] -= f * m[rank][k];
    }
    rank++;
  }
  return rank;
}

// ---------------------------------------------------------------- exact quadratic numbers

/** The number (a + b√−D)/c with integers a, b, c ≠ 0 and D ≥ 1: a point of an imaginary quadratic field. */
export interface Quadratic {
  a: number;
  b: number;
  c: number;
  D: number;
}

/** Write D as s²·D₀ with D₀ squarefree, moving s into b. */
export function normaliseQuadratic(q: Quadratic): Quadratic {
  if (!(q.c !== 0 && q.D >= 1 && [q.a, q.b, q.c, q.D].every(Number.isInteger))) throw new Error('need integers a, b, c ≠ 0 and D ≥ 1');
  let D = q.D;
  let s = 1;
  for (let k = 2; k * k <= D; k++)
    while (D % (k * k) === 0) {
      D /= k * k;
      s *= k;
    }
  return { a: q.a, b: q.b * s, c: q.c, D };
}

export function quadraticToComplex(q: Quadratic): Complex {
  return cx(q.a / q.c, (q.b * Math.sqrt(q.D)) / q.c);
}

/**
 * The exact rank of Hom(E₁, E₂) for τ₁, τ₂ in imaginary quadratic fields: 4 minus the dimension over ℚ
 * of the span of 1, τ₁, τ₂, τ₁τ₂. It is 2 when both lie in the same field (isogenous curves with
 * complex multiplication) and 0 when the fields differ.
 */
export function exactHomRank(t1: Quadratic, t2: Quadratic): number {
  const p = normaliseQuadratic(t1);
  const q = normaliseQuadratic(t2);
  if (p.b === 0 || q.b === 0) throw new Error('τ must have positive imaginary part');
  if (p.D !== q.D) return 0;
  // Coordinates (x, y) of x + y√−D: 1 = (1, 0), τ₁, τ₂, and τ₁τ₂ = (x₁x₂ − D·y₁y₂, x₁y₂ + x₂y₁).
  const x1 = p.a / p.c;
  const y1 = p.b / p.c;
  const x2 = q.a / q.c;
  const y2 = q.b / q.c;
  const rows = [
    [1, 0],
    [x1, y1],
    [x2, y2],
    [x1 * x2 - p.D * y1 * y2, x1 * y2 + x2 * y1],
  ];
  return 4 - rankOf(rows);
}

/** The Picard (Néron–Severi) rank of E₁ × E₂: two classes always (a fibre of each projection) plus Hom. */
export function neronSeveriRank(homRank: number): number {
  return 2 + homRank;
}

/**
 * The discriminant B² − 4AC of the primitive integer equation Aτ² + Bτ + C = 0 that a quadratic τ
 * satisfies (negative: τ is a CM point). For τ = (a + b√−D)/c: c²τ² − 2acτ + (a² + b²D) = 0, divided
 * by the gcd.
 */
export function cmDiscriminant(q: Quadratic): number {
  const n = normaliseQuadratic(q);
  let A = n.c * n.c;
  let B = -2 * n.a * n.c;
  let C = n.a * n.a + n.b * n.b * n.D;
  const g = gcd(gcd(Math.abs(A), Math.abs(B)), Math.abs(C));
  A /= g;
  B /= g;
  C /= g;
  return B * B - 4 * A * C;
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Points of the upper half-plane with famous symmetry: i (the square lattice) and ρ = e^{2πi/3} (hexagonal). */
export const SPECIAL_TAUS = {
  square: { a: 0, b: 1, c: 1, D: 1 } as Quadratic,
  hexagonal: { a: -1, b: 1, c: 2, D: 3 } as Quadratic,
  sqrt2: { a: 0, b: 1, c: 1, D: 2 } as Quadratic,
} as const;
