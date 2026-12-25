/** A prime factorization as a list of (prime, exponent) pairs */
export interface PrimeFactorization {
  factors: Array<{ prime: number; exponent: number }>;
  n: number;
}

/** A step in the Euclidean algorithm */
export interface EuclideanStep {
  a: number;
  b: number;
  quotient: number;
  remainder: number;
}

/** Bezout coefficients: ax + by = gcd(a,b) */
export interface BezoutResult {
  gcd: number;
  x: number;
  y: number;
  steps: EuclideanStep[];
}
