/**
 * Which door does Wiles's argument use? For an elliptic curve and a prime q, the q-torsion points carry
 * a two-dimensional representation of the Galois group. It is reducible when a line of points is
 * carried to itself. A single good prime ℓ with aₗ² − 4ℓ not a square mod q proves it irreducible. For
 * q = 3 reducibility is also decided exactly, by looking for a rational root of the 3-division polynomial.
 */
import { ZERO, abs } from '@/lib/abc/bigint';
import { countPointsModP } from '@/lib/abc/frey';
import { invariants, type Weierstrass } from '@/lib/abc/tate';
import { legendre, primesUpTo } from '@/lib/langlands/arith';
import { curveData } from './forms';

export interface Witness {
  ell: number;
  trace: number;
  /** (aₗ² − 4ℓ) mod q. */
  value: number;
}

/** The first good prime ℓ ≤ limit whose Frobenius fixes no line mod q: a proof of irreducibility. */
export function irreducibilityWitness(A: Weierstrass, q: 3 | 5, limit = 1000): { witness: Witness | null; tested: number } {
  const { disc } = invariants(A);
  let tested = 0;
  for (const ell of primesUpTo(limit)) {
    if (ell === q || disc % BigInt(ell) === ZERO) continue;
    tested++;
    const trace = ell + 1 - countPointsModP(A, ell);
    const value = (((trace * trace - 4 * ell) % q) + q) % q;
    if (value !== 0 && legendre(value, q) === -1) return { witness: { ell, trace, value }, tested };
  }
  return { witness: null, tested };
}

/** Integer roots of a monic integer polynomial (highest coefficient first), by lifting roots modulo a small prime. */
export function integerRoots(coefficients: readonly bigint[]): bigint[] {
  const evaluate = (x: bigint, m: bigint | null) => coefficients.reduce((v, c) => (m === null ? v * x + c : (((v * x + c) % m) + m) % m), ZERO);
  const degree = coefficients.length - 1;
  const derivative = coefficients.slice(0, -1).map((c, i) => c * BigInt(degree - i));
  const slope = (x: bigint, m: bigint) => derivative.reduce((v, c) => (((v * x + c) % m) + m) % m, ZERO);
  let bound = BigInt(1);
  for (const c of coefficients) if (abs(c) >= bound) bound = abs(c) + BigInt(1);
  for (const small of primesUpTo(400)) {
    const p = BigInt(small);
    const roots: bigint[] = [];
    let simple = true;
    for (let x = ZERO; x < p; x++) {
      if (evaluate(x, p) !== ZERO) continue;
      if (slope(x, p) === ZERO) simple = false;
      roots.push(x);
    }
    if (!simple) continue;
    const found: bigint[] = [];
    for (const r of roots) {
      // Lift one p-adic digit at a time: f(x + tm) ≡ f(x) + tm·f′(x) (mod mp).
      let x = r;
      let m = p;
      const inverse = BigInt([...Array(small).keys()].find((k) => (slope(r, p) * BigInt(k)) % p === BigInt(1))!);
      while (m <= bound * BigInt(2)) {
        const next = m * p;
        const digit = ((((-evaluate(x, next) / m) * inverse) % p) + p) % p;
        x += digit * m;
        m = next;
      }
      if (x * BigInt(2) > m) x -= m;
      if (evaluate(x, null) === ZERO) found.push(x);
    }
    return found.sort((s, t) => (s < t ? -1 : 1));
  }
  throw new Error('no suitable prime found');
}

/** Whether the curve has a rational line of 3-torsion: the 3-division polynomial 3x⁴ + b₂x³ + 3b₄x² + 3b₆x + b₈ has a rational root. */
export function hasRationalThreeLine(A: Weierstrass): boolean {
  const { b2, b4, b6, b8 } = invariants(A);
  const B = (n: number) => BigInt(n);
  // With X = 3x the polynomial becomes monic.
  return integerRoots([B(1), b2, B(9) * b4, B(27) * b6, B(27) * b8]).length > 0;
}

export type Route = 'three' | 'switch' | 'outside';

export interface SwitchReport {
  conductor: bigint;
  semistable: boolean;
  /** Exact: decided by the 3-division polynomial, with a witness prime when irreducible. */
  threeReducible: boolean;
  three: { witness: Witness | null; tested: number };
  /** Irreducible is proved by the witness; without one, reducible is only what the test suggests. */
  five: { witness: Witness | null; tested: number };
  route: Route;
}

export function switchReport(A: Weierstrass, limit = 1000): SwitchReport | null {
  const data = curveData(A);
  if (!data) return null;
  const threeReducible = hasRationalThreeLine(A);
  const three = irreducibilityWitness(A, 3, limit);
  const five = irreducibilityWitness(A, 5, limit);
  return {
    conductor: data.conductor,
    semistable: data.local.every((L) => L.f <= 1),
    threeReducible,
    three,
    five,
    route: !threeReducible ? 'three' : five.witness ? 'switch' : 'outside',
  };
}
