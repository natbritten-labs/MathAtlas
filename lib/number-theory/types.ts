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

/** A continued fraction representation [a0; a1, a2, ...] */
export interface ContinuedFraction {
  integerPart: number;
  coefficients: number[];
  isRepeating: boolean;
  period?: number;
}

/** A convergent p/q in a continued fraction */
export interface Convergent {
  index: number;
  p: number;
  q: number;
  value: number;
  error: number;
}

/** A congruence equation x ≡ a (mod m) */
export interface Congruence {
  residue: number;
  modulus: number;
}

/** Solution to Pell's equation x² - Dy² = 1 */
export interface PellSolution {
  x: number;
  y: number;
  D: number;
}

/** Positioned node for Hasse diagram layout */
export interface HasseDiagramNode {
  value: number;
  x: number;
  y: number;
  level: number;
}

/** Ford circle geometry */
export interface FordCircle {
  p: number;
  q: number;
  cx: number;
  cy: number;
  r: number;
}
