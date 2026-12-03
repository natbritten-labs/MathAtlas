import { primeFactorization } from './primes';
import { divisors } from './divisibility';

export function eulerTotient(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  const { factors } = primeFactorization(n);
  let result = n;
  for (const { prime } of factors) {
    result = (result / prime) * (prime - 1);
  }
  return result;
}

export function divisorSigma(n: number, k = 1): number {
  if (n <= 0) return 0;
  const divs = divisors(n);
  return divs.reduce((sum, d) => sum + Math.pow(d, k), 0);
}

export function divisorCount(n: number): number {
  if (n <= 0) return 0;
  return divisors(n).length;
}

export function mobiusFunction(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  const { factors } = primeFactorization(n);
  for (const { exponent } of factors) {
    if (exponent > 1) return 0;
  }
  return factors.length % 2 === 0 ? 1 : -1;
}

export function liouvilleFunction(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  const { factors } = primeFactorization(n);
  const omega = factors.reduce((sum, { exponent }) => sum + exponent, 0);
  return omega % 2 === 0 ? 1 : -1;
}

export function vonMangoldt(n: number): number {
  if (n <= 1) return 0;
  const { factors } = primeFactorization(n);
  if (factors.length !== 1) return 0;
  return Math.log(factors[0].prime);
}

export function mobiusInversion(g: (n: number) => number, n: number): number {
  const divs = divisors(n);
  let sum = 0;
  for (const d of divs) {
    sum += mobiusFunction(n / d) * g(d);
  }
  return sum;
}
