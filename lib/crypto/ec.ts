/**
 * Elliptic curves over a prime field, y² = x³ + ax + b (mod p), exactly on BigInt.
 *
 * Same chord-and-tangent law as the Birch and Swinnerton-Dyer module's rational points
 * (`lib/bsd/curve.ts`), with division replaced by a modular inverse, so the points form a finite
 * group. Scalar multiplication is double-and-add. Real curves (secp256k1 for Bitcoin, P-256 from
 * NIST) are included with their published base points and orders; the tests check that each base
 * point is on its curve and that n·G = O, which a single wrong digit would break.
 */

import { mod, modInv } from './bigint';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const THREE = BigInt(3);

export interface FieldCurve {
  name: string;
  p: bigint;
  a: bigint;
  b: bigint;
  /** Base point and its order, when the curve has a standard one. */
  G?: ECPoint;
  n?: bigint;
  /** Cofactor: #E(𝔽ₚ) = h·n. */
  h?: bigint;
}

/** A point, or null for the point at infinity O (the identity). */
export type ECPoint = { x: bigint; y: bigint } | null;

export function fieldCurve(name: string, p: bigint | number, a: bigint | number, b: bigint | number): FieldCurve {
  const P = BigInt(p);
  return { name, p: P, a: mod(BigInt(a), P), b: mod(BigInt(b), P) };
}

/** 4a³ + 27b² mod p is non-zero: the curve has no cusp or node. */
export function isNonSingular(E: FieldCurve): boolean {
  return mod(BigInt(4) * E.a ** THREE + BigInt(27) * E.b * E.b, E.p) !== ZERO;
}

export function ecPoint(x: bigint | number, y: bigint | number): ECPoint {
  return { x: BigInt(x), y: BigInt(y) };
}

export function ecOnCurve(E: FieldCurve, P: ECPoint): boolean {
  if (P === null) return true;
  return mod(P.y * P.y - (P.x * P.x * P.x + E.a * P.x + E.b), E.p) === ZERO;
}

export function ecEqual(P: ECPoint, Q: ECPoint): boolean {
  if (P === null || Q === null) return P === Q;
  return P.x === Q.x && P.y === Q.y;
}

export function ecNegate(E: FieldCurve, P: ECPoint): ECPoint {
  return P === null ? null : { x: P.x, y: mod(-P.y, E.p) };
}

export function ecAdd(E: FieldCurve, P: ECPoint, Q: ECPoint): ECPoint {
  if (P === null) return Q;
  if (Q === null) return P;
  const p = E.p;
  let lambda: bigint;
  if (P.x === Q.x) {
    if (mod(P.y + Q.y, p) === ZERO) return null;
    const inv = modInv(TWO * P.y, p);
    if (inv === null) return null;
    lambda = mod((THREE * P.x * P.x + E.a) * inv, p);
  } else {
    const inv = modInv(Q.x - P.x, p);
    if (inv === null) return null;
    lambda = mod((Q.y - P.y) * inv, p);
  }
  const x = mod(lambda * lambda - P.x - Q.x, p);
  const y = mod(lambda * (P.x - x) - P.y, p);
  return { x, y };
}

/** k·P by double-and-add (k may be negative or zero). */
export function ecMultiply(E: FieldCurve, k: bigint | number, P: ECPoint): ECPoint {
  let n = BigInt(k);
  if (n < ZERO) return ecMultiply(E, -n, ecNegate(E, P));
  let result: ECPoint = null;
  let addend = P;
  while (n > ZERO) {
    if (n & ONE) result = ecAdd(E, result, addend);
    addend = ecAdd(E, addend, addend);
    n >>= ONE;
  }
  return result;
}

/** Every point of a small curve (p up to a few thousand), O first, then by x and y. */
export function ecAllPoints(E: FieldCurve): ECPoint[] {
  const p = Number(E.p);
  if (p > 20000) throw new RangeError('ecAllPoints is for small fields');
  const squares = new Map<number, number[]>();
  for (let y = 0; y < p; y++) {
    const s = (y * y) % p;
    const list = squares.get(s);
    if (list) list.push(y);
    else squares.set(s, [y]);
  }
  const a = Number(E.a);
  const b = Number(E.b);
  const out: ECPoint[] = [null];
  for (let x = 0; x < p; x++) {
    const rhs = (((x * x) % p) * x + a * x + b) % p;
    for (const y of squares.get(rhs) ?? []) out.push({ x: BigInt(x), y: BigInt(y) });
  }
  return out;
}

/** The order of P (smallest k ≥ 1 with k·P = O) by stepping, up to `limit`; 0 if not reached. */
export function ecOrder(E: FieldCurve, P: ECPoint, limit = 100000): number {
  let Q = P;
  for (let k = 1; k <= limit; k++) {
    if (Q === null) return k;
    Q = ecAdd(E, Q, P);
  }
  return 0;
}

/** A point as "(x, y)" or "O". */
export function formatPoint(P: ECPoint): string {
  return P === null ? 'O' : `(${P.x}, ${P.y})`;
}

const hex = (h: string) => BigInt(`0x${h.replace(/\s+/g, '')}`);

/** secp256k1 (SEC 2), the curve of Bitcoin and Ethereum signatures: y² = x³ + 7. */
export const SECP256K1: FieldCurve = {
  name: 'secp256k1',
  p: hex('FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFE FFFFFC2F'),
  a: ZERO,
  b: BigInt(7),
  G: {
    x: hex('79BE667E F9DCBBAC 55A06295 CE870B07 029BFCDB 2DCE28D9 59F2815B 16F81798'),
    y: hex('483ADA77 26A3C465 5DA4FBFC 0E1108A8 FD17B448 A6855419 9C47D08F FB10D4B8'),
  },
  n: hex('FFFFFFFF FFFFFFFF FFFFFFFF FFFFFFFE BAAEDCE6 AF48A03B BFD25E8C D0364141'),
  h: ONE,
};

/** NIST P-256 (FIPS 186), also called secp256r1: y² = x³ − 3x + b. */
export const P256: FieldCurve = (() => {
  const p = hex('ffffffff 00000001 00000000 00000000 00000000 ffffffff ffffffff ffffffff');
  return {
    name: 'P-256',
    p,
    a: p - THREE,
    b: hex('5ac635d8 aa3a93e7 b3ebbd55 769886bc 651d06b0 cc53b0f6 3bce3c3e 27d2604b'),
    G: {
      x: hex('6b17d1f2 e12c4247 f8bce6e5 63a440f2 77037d81 2deb33a0 f4a13945 d898c296'),
      y: hex('4fe342e2 fe1a7f9b 8ee7eb4a 7c0f9e16 2bce3357 6b315ece cbb64068 37bf51f5'),
    },
    n: hex('ffffffff 00000000 ffffffff ffffffff bce6faad a7179e84 f3b9cac2 fc632551'),
    h: ONE,
  };
})();
