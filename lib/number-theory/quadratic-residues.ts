import { modPow } from './modular';
import { primeFactorization, isPrime } from './primes';


/**
 * Legendre symbol (a/p) for prime p.
 * Returns 1 if a is a quadratic residue mod p,
 * -1 if a is a quadratic non-residue, 0 if p | a.
 */
export function legendreSymbol(a: number, p: number): number {
  if (p < 2 || !isPrime(p)) return 0;
  const amod = ((a % p) + p) % p;
  if (amod === 0) return 0;
  const result = modPow(amod, (p - 1) / 2, p);
  return result === p - 1 ? -1 : result;
}

/**
 * Jacobi symbol (a/n) - generalization of Legendre symbol.
 */
export function jacobiSymbol(a: number, n: number): number {
  if (n <= 0 || n % 2 === 0) return 0;
  a = ((a % n) + n) % n;
  let result = 1;
  let tempA = a;
  let tempN = n;

  while (tempA !== 0) {
    while (tempA % 2 === 0) {
      tempA /= 2;
      if (tempN % 8 === 3 || tempN % 8 === 5) result = -result;
    }
    [tempA, tempN] = [tempN, tempA];
    if (tempA % 4 === 3 && tempN % 4 === 3) result = -result;
    tempA = tempA % tempN;
  }

  return tempN === 1 ? result : 0;
}

/**
 * Check if a is a quadratic residue mod p (prime).
 */
export function isQuadraticResidue(a: number, p: number): boolean {
  return legendreSymbol(a, p) === 1;
}

/**
 * All quadratic residues mod p (prime).
 */
export function quadraticResidues(p: number): number[] {
  const residues = new Set<number>();
  for (let a = 1; a < p; a++) {
    residues.add(modPow(a, 2, p));
  }
  return Array.from(residues).sort((a, b) => a - b);
}

/**
 * All quadratic non-residues mod p.
 */
export function quadraticNonResidues(p: number): number[] {
  const qr = new Set(quadraticResidues(p));
  const result: number[] = [];
  for (let a = 1; a < p; a++) {
    if (!qr.has(a)) result.push(a);
  }
  return result;
}

/**
 * Check if a Gaussian integer z = a + bi is a Gaussian prime.
 */
export function isGaussianPrime(z: { re: number; im: number }): boolean {
  const a = Math.abs(z.re);
  const b = Math.abs(z.im);

  // If one component is zero: the other must be a prime ≡ 3 (mod 4)
  if (b === 0) return isPrime(a) && a % 4 === 3;
  if (a === 0) return isPrime(b) && b % 4 === 3;

  // Both nonzero: a² + b² must be prime
  const norm = a * a + b * b;
  return isPrime(norm);
}

/**
 * Compute the norm of a Gaussian integer: N(a + bi) = a² + b².
 */
export function gaussianNorm(z: { re: number; im: number }): number {
  return z.re * z.re + z.im * z.im;
}

/**
 * Find representations of n as a sum of two squares.
 * Returns array of [a, b] pairs with a >= b >= 0 and a² + b² = n.
 */
export function sumOfTwoSquares(n: number): Array<[number, number]> | null {
  if (n < 0) return null;
  if (n === 0) return [[0, 0]];

  // Check if representation exists: n must not have a prime factor p ≡ 3 (mod 4)
  // appearing to an odd power
  const { factors } = primeFactorization(n);
  for (const { prime, exponent } of factors) {
    if (prime % 4 === 3 && exponent % 2 !== 0) return null;
  }

  const results: Array<[number, number]> = [];
  const limit = Math.floor(Math.sqrt(n));
  for (let a = limit; a >= 0; a--) {
    const bSquared = n - a * a;
    const b = Math.round(Math.sqrt(bSquared));
    if (b * b === bSquared && a >= b && b >= 0) {
      results.push([a, b]);
    }
  }
  return results.length > 0 ? results : null;
}

/**
 * Square root modulo p using Tonelli-Shanks algorithm.
 * Returns x such that x² ≡ a (mod p), or null if a is not a QR.
 */
export function squareRootMod(a: number, p: number): number | null {
  if (legendreSymbol(a, p) !== 1) return null;
  if (a === 0) return 0;

  // Simple cases
  if (p % 4 === 3) {
    return modPow(a, (p + 1) / 4, p);
  }

  // Tonelli-Shanks
  let q = p - 1;
  let s = 0;
  while (q % 2 === 0) { q /= 2; s++; }

  // Find a non-residue z
  let z = 2;
  while (legendreSymbol(z, p) !== -1) z++;

  let m = s;
  let c = modPow(z, q, p);
  let t = modPow(a, q, p);
  let r = modPow(a, (q + 1) / 2, p);

  while (true) {
    if (t === 1) return r;
    let i = 1;
    let temp = modPow(t, 2, p);
    while (temp !== 1) { temp = modPow(temp, 2, p); i++; }
    const b = modPow(c, Math.pow(2, m - i - 1), p);
    m = i;
    c = modPow(b, 2, p);
    t = (t * c) % p;
    r = (r * b) % p;
  }
}
