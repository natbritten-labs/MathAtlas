import { extendedEuclidean } from './divisibility';

/** Proper modulus: always returns a value in [0, m). */
export function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

/** Modular exponentiation: (base^exp) mod m using repeated squaring. */
export function modPow(base: number, exp: number, m: number): number {
  if (m === 1) return 0;
  let result = 1;
  base = mod(base, m);
  while (exp > 0) {
    if (exp % 2 === 1) {
      result = mod(result * base, m);
    }
    exp = Math.floor(exp / 2);
    base = mod(base * base, m);
  }
  return result;
}

/** Modular inverse of a mod m, or null if it doesn't exist. */
export function modInverse(a: number, m: number): number | null {
  const { gcd: g, x } = extendedEuclidean(a, m);
  if (g !== 1) return null;
  return mod(x, m);
}
