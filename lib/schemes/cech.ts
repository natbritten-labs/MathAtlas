/**
 * Čech cohomology of the line bundle O(n) on P¹ = U₀ ∪ U₁.
 *
 * On the overlap U₀₁ = Spec k[t, t⁻¹] (t = x₁/x₀) a section of O(n) is a
 * Laurent polynomial; write the monomial x₀^(n−j) x₁^j as t^j. It extends over
 * U₀ (where x₀ ≠ 0) when the power of x₁ is non-negative, j ≥ 0, and over U₁
 * (where x₁ ≠ 0) when the power of x₀ is non-negative, j ≤ n.
 *
 * The Čech complex is C⁰ = O(U₀) ⊕ O(U₁) → C¹ = O(U₀₁), d(σ₀, σ₁) = σ₁ − σ₀.
 * Its kernel is H⁰ (monomials with 0 ≤ j ≤ n) and its cokernel is H¹
 * (monomials with n < j < 0, which neither chart can supply).
 */

export type MonomialClass = 'both' | 'U0' | 'U1' | 'neither';

/** Which charts the monomial t^j = x₀^(n−j) x₁^j of O(n) extends over. */
export function classify(j: number, n: number): MonomialClass {
  const on0 = j >= 0;
  const on1 = j <= n;
  if (on0 && on1) return 'both';
  if (on0) return 'U0';
  if (on1) return 'U1';
  return 'neither';
}

export function h0(n: number): number {
  return Math.max(n + 1, 0);
}

export function h1(n: number): number {
  return Math.max(-n - 1, 0);
}

/** Exponents (a, b) of x₀^a x₁^b for the monomial t^j of O(n). */
export function exponents(j: number, n: number): [number, number] {
  return [n - j, j];
}

/** Global sections of O(n): exponents j with 0 ≤ j ≤ n. */
export function globalSections(n: number): number[] {
  return Array.from({ length: h0(n) }, (_, j) => j);
}

/** Basis of H¹(O(n)): exponents j with n < j < 0. */
export function h1Basis(n: number): number[] {
  return Array.from({ length: h1(n) }, (_, i) => n + 1 + i);
}

/**
 * Serre duality on P¹ (canonical bundle O(−2)) pairs the H¹ class
 * x₀^a x₁^b (a, b < 0) of O(n) with the global section x₀^(−a−1) x₁^(−b−1)
 * of O(−n−2). Returns that section's exponent j' = −b − 1.
 */
export function serreDual(j: number, n: number): number {
  const [, b] = exponents(j, n);
  return -b - 1;
}

/** The window of exponents to draw: everything interesting, plus `margin` on each side. */
export function exponentWindow(n: number, margin = 3): number[] {
  const lo = Math.min(0, n + 1) - margin;
  const hi = Math.max(n, -1) + margin;
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

/** Rank of a rational matrix by Gaussian elimination (entries here are 0 and ±1). */
function rank(matrix: number[][]): number {
  const m = matrix.map((row) => [...row]);
  const rows = m.length;
  const cols = rows ? m[0].length : 0;
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    let pivot = -1;
    for (let i = r; i < rows; i++) if (Math.abs(m[i][c]) > 1e-12) { pivot = i; break; }
    if (pivot < 0) continue;
    [m[r], m[pivot]] = [m[pivot], m[r]];
    for (let i = 0; i < rows; i++) {
      if (i === r) continue;
      const factor = m[i][c] / m[r][c];
      if (factor !== 0) for (let k = c; k < cols; k++) m[i][k] -= factor * m[r][k];
    }
    r++;
  }
  return r;
}

/**
 * The Čech differential restricted to the exponents j in [lo, hi], as an
 * explicit matrix, and the dimensions of its kernel and cokernel computed by
 * linear algebra rather than by the closed formulas. Rows are C¹ monomials,
 * columns are the C⁰ monomials (U₀ ones, then U₁ ones). Once the window
 * contains [n+1, −1] and [0, n], the answers are h⁰ and h¹ exactly.
 */
export function cechByLinearAlgebra(n: number, lo: number, hi: number) {
  const window = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const u0 = window.filter((j) => j >= 0);
  const u1 = window.filter((j) => j <= n);
  const matrix = window.map((row) => [
    ...u0.map((j) => (j === row ? -1 : 0)),
    ...u1.map((j) => (j === row ? 1 : 0)),
  ]);
  const r = rank(matrix);
  return {
    dimC0: u0.length + u1.length,
    dimC1: window.length,
    kernel: u0.length + u1.length - r,
    cokernel: window.length - r,
  };
}
