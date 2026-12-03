/**
 * Cyclotomic polynomial and roots-of-unity utilities for Galois Theory demos
 * Supports nth roots of unity, unit groups (Z/nZ)*, and automorphism actions.
 */

/**
 * Compute the nth roots of unity as { re, im } pairs.
 * Returns n points on the unit circle: e^{2 pi i k / n} for k = 0..n-1.
 */
export interface ComplexPoint {
  re: number;
  im: number;
}

export function nthRootsOfUnity(n: number): ComplexPoint[] {
  const roots: ComplexPoint[] = [];
  for (let k = 0; k < n; k++) {
    const angle = (2 * Math.PI * k) / n;
    roots.push({
      re: Math.cos(angle),
      im: Math.sin(angle),
    });
  }
  return roots;
}

/**
 * Greatest common divisor (Euclidean algorithm).
 */
function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

/**
 * Compute the unit group (Z/nZ)*: all k in {1, ..., n-1} with gcd(k, n) = 1.
 * These are the elements that act as automorphisms zeta_n -> zeta_n^k.
 */
export function unitGroup(n: number): number[] {
  const units: number[] = [];
  for (let k = 1; k < n; k++) {
    if (gcd(k, n) === 1) {
      units.push(k);
    }
  }
  return units;
}

/**
 * Apply automorphism to root positions (for animation).
 * Given original roots at indices 0..n-1, returns the new positions
 * after applying sigma_k: root j moves to position of root (j*k mod n).
 */
export function applyAutomorphismToRoots(
  roots: ComplexPoint[],
  k: number
): ComplexPoint[] {
  const n = roots.length;
  const result: ComplexPoint[] = new Array(n);
  for (let j = 0; j < n; j++) {
    const target = (j * k) % n;
    result[j] = roots[target];
  }
  return result;
}

/**
 * Compute the nth cyclotomic polynomial coefficients.
 * Phi_n(x) = prod_{gcd(k,n)=1} (x - zeta_n^k).
 *
 * Returns integer coefficients [a_0, a_1, ..., a_phi(n)] where
 * Phi_n(x) = a_0 + a_1*x + ... + a_phi(n)*x^phi(n).
 *
 * Computed via the identity: Phi_n(x) = (x^n - 1) / prod_{d|n, d<n} Phi_d(x).
 */
function cyclotomicPolynomial(n: number): number[] {
  // Build all cyclotomic polynomials up to n using the division formula.
  // Store as coefficient arrays.
  const cache: Map<number, number[]> = new Map();

  function getDivisors(m: number): number[] {
    const divs: number[] = [];
    for (let d = 1; d <= m; d++) {
      if (m % d === 0) divs.push(d);
    }
    return divs;
  }

  // Polynomial multiplication (coefficients)
  function polyMul(a: number[], b: number[]): number[] {
    const result = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) {
        result[i + j] += a[i] * b[j];
      }
    }
    return result.map((c) => Math.round(c));
  }

  // Polynomial division (exact, integer coefficients), a / b
  function polyDiv(a: number[], b: number[]): number[] {
    const result = new Array(a.length - b.length + 1).fill(0);
    const rem = [...a];
    for (let i = result.length - 1; i >= 0; i--) {
      result[i] = Math.round(rem[i + b.length - 1] / b[b.length - 1]);
      for (let j = 0; j < b.length; j++) {
        rem[i + j] -= result[i] * b[j];
      }
    }
    return result;
  }

  function computePhi(m: number): number[] {
    if (cache.has(m)) return cache.get(m)!;

    if (m === 1) {
      // Phi_1(x) = x - 1
      const result = [-1, 1];
      cache.set(1, result);
      return result;
    }

    // x^m - 1
    const xnMinus1 = new Array(m + 1).fill(0);
    xnMinus1[0] = -1;
    xnMinus1[m] = 1;

    // Compute product of Phi_d for all proper divisors d of m
    const divs = getDivisors(m).filter((d) => d < m);
    let product = [1];
    for (const d of divs) {
      product = polyMul(product, computePhi(d));
    }

    const result = polyDiv(xnMinus1, product);
    cache.set(m, result);
    return result;
  }

  return computePhi(n);
}

/**
 * Format cyclotomic polynomial as a readable string.
 */
export function cyclotomicToString(n: number): string {
  const coeffs = cyclotomicPolynomial(n);
  const deg = coeffs.length - 1;

  if (deg === 0) return String(coeffs[0]);

  const terms: string[] = [];
  for (let i = deg; i >= 0; i--) {
    const c = coeffs[i];
    if (c === 0) continue;

    let term = '';
    if (i === deg) {
      // Leading term
      if (c === -1 && i > 0) term = '-';
      else if (c !== 1 || i === 0) term = String(c);
    } else {
      // Non-leading term
      if (c > 0) term = '+ ';
      else term = '- ';
      const absC = Math.abs(c);
      if (absC !== 1 || i === 0) term += String(absC);
    }

    if (i > 1) term += `x^${i}`;
    else if (i === 1) term += 'x';

    terms.push(term);
  }

  return terms.join(' ') || '0';
}

/**
 * Format cyclotomic polynomial as LaTeX.
 */
function cyclotomicToLatex(n: number): string {
  const coeffs = cyclotomicPolynomial(n);
  const deg = coeffs.length - 1;

  if (deg === 0) return String(coeffs[0]);

  const terms: string[] = [];
  for (let i = deg; i >= 0; i--) {
    const c = coeffs[i];
    if (c === 0) continue;

    let term = '';
    if (i === deg) {
      if (c === -1 && i > 0) term = '-';
      else if (c !== 1 || i === 0) term = String(c);
    } else {
      if (c > 0) term = '+ ';
      else term = '- ';
      const absC = Math.abs(c);
      if (absC !== 1 || i === 0) term += String(absC);
    }

    if (i > 1) term += `x^{${i}}`;
    else if (i === 1) term += 'x';

    terms.push(term);
  }

  return terms.join(' ') || '0';
}

/**
 * For a given root zeta_n^k, determine the minimal polynomial.
 * If gcd(k, n) = 1, it is Phi_n(x).
 * Otherwise, it is Phi_{n/gcd(k,n)}(x) — the root is a primitive (n/d)th root.
 */
export function minimalPolynomialOfKthRoot(n: number, k: number): { order: number; latex: string } {
  const d = gcd(k, n);
  const primitiveOrder = n / d;
  return {
    order: primitiveOrder,
    latex: `\\Phi_{${primitiveOrder}}(x) = ${cyclotomicToLatex(primitiveOrder)}`,
  };
}
