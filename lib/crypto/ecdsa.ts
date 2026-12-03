/**
 * Elliptic-curve Diffie–Hellman, ECDSA signatures and the classic ECDSA failure: a reused nonce.
 *
 * Built on the curve arithmetic of `./ec` (affine coordinates on BigInt, double-and-add), which is
 * fast enough for a 256-bit scalar multiplication in a few milliseconds. Conventions follow SEC 1
 * and FIPS 186:
 *  - a private key d is a whole number 1 ≤ d < n, the public key is Q = d·G;
 *  - a message is hashed (SHA-256) and the hash turned into a number e by keeping its leftmost
 *    bitLength(n) bits (`hashToInt`);
 *  - a signature with nonce k is r = x(k·G) mod n, s = k⁻¹(e + r·d) mod n;
 *  - verification computes R = u₁·G + u₂·Q with u₁ = e·s⁻¹, u₂ = r·s⁻¹ and checks x(R) mod n = r.
 * Nonces are either supplied (so the demos are reproducible and the reused-nonce attack can be
 * staged) or derived deterministically from the key and the hash as in RFC 6979.
 *
 * The toy curves are small enough to draw and to check by hand; the third has a prime number of
 * points, so every point except O generates the whole group and ECDSA works on it as on P-256.
 *
 * Every function that can fail returns null rather than throwing. The repo targets ES2017, so there
 * are no BigInt literals.
 */

import { bitLength, isqrt, mod, modInv } from './bigint';
import { bigToBytes, bytesToBig, concatBytes } from './bytes';
import { ecAdd, ecEqual, ecMultiply, ecNegate, ecOnCurve, type ECPoint, type FieldCurve } from './ec';
import { randomBelow, type Rng } from './random';
import { hmacSha256 } from './sha256';

const ZERO = BigInt(0);
const ONE = BigInt(1);

// ---------------------------------------------------------------------------------------------
// Toy curves
// ---------------------------------------------------------------------------------------------

/** A small curve with a base point G of order n and cofactor h = #E / n. */
export interface ToyCurve extends FieldCurve {
  G: ECPoint;
  n: bigint;
  h: bigint;
}

function toy(name: string, p: number, a: number, b: number, G: [number, number], n: number, h: number): ToyCurve {
  return { name, p: BigInt(p), a: BigInt(a), b: BigInt(b), G: { x: BigInt(G[0]), y: BigInt(G[1]) }, n: BigInt(n), h: BigInt(h) };
}

/** y² = x³ + 2x + 3 over 𝔽₉₇: 100 points; G = (0, 10) has order 50. */
export const TOY_97 = toy('y² = x³ + 2x + 3 over 𝔽₉₇', 97, 2, 3, [0, 10], 50, 2);

/** y² = x³ + 7 over 𝔽₁₀₃, a miniature secp256k1: 111 = 3 · 37 points, and G = (1, 27) generates them all. */
export const TOY_103 = toy('y² = x³ + 7 over 𝔽₁₀₃', 103, 0, 7, [1, 27], 111, 1);

/**
 * y² = x³ + 4x + 10 over 𝔽₁₀₁₃: 1019 points, a prime, found by searching small curves (the test
 * repeats the count). Used for the toy runs of ECDH and ECDSA.
 */
export const TOY_PRIME = toy('y² = x³ + 4x + 10 over 𝔽₁₀₁₃', 1013, 4, 10, [3, 7], 1019, 1);

// ---------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------

/** Hasse's bound: #E(𝔽ₚ) lies between p + 1 − 2√p and p + 1 + 2√p. */
export function hasseInterval(p: number): [number, number] {
  const s = 2 * Math.sqrt(p);
  return [Math.ceil(p + 1 - s), Math.floor(p + 1 + s)];
}

/** A uniformly random scalar 1 ≤ k < n (seeded: real keys need a secure generator). */
export function randomScalar(rng: Rng, n: bigint): bigint {
  return randomBelow(rng, n - ONE) + ONE;
}

/** A flawed nonce: uniform below n / 2^zeroBits, so its top `zeroBits` bits are always zero (and never 0). */
export function biasedNonce(rng: Rng, n: bigint, zeroBits: number): bigint {
  const bound = n >> BigInt(Math.max(0, zeroBits));
  return bound <= ONE ? ONE : randomBelow(rng, bound - ONE) + ONE;
}

/** Bits a generic attack (baby-step giant-step, Pollard's rho) needs: about √n operations, i.e. bitLength(n)/2. */
export function genericAttackBits(n: bigint): number {
  return bitLength(n) / 2;
}

/**
 * Comparable strengths from NIST SP 800-57 Part 1 Rev. 5 (2020), Table 2: the symmetric key, RSA
 * modulus and elliptic-curve order sizes that resist the best known attacks about equally well.
 * `eccBits` is the smallest order size in the row's range (160–223, 224–255, 256–383, 384–511, 512+).
 */
export const EQUAL_SECURITY: readonly { securityBits: number; rsaBits: number; eccBits: number }[] = [
  { securityBits: 80, rsaBits: 1024, eccBits: 160 },
  { securityBits: 112, rsaBits: 2048, eccBits: 224 },
  { securityBits: 128, rsaBits: 3072, eccBits: 256 },
  { securityBits: 192, rsaBits: 7680, eccBits: 384 },
  { securityBits: 256, rsaBits: 15360, eccBits: 512 },
];

// ---------------------------------------------------------------------------------------------
// The group law, shown
// ---------------------------------------------------------------------------------------------

export interface ModLine {
  kind: 'chord' | 'tangent' | 'vertical' | 'identity';
  /** Slope and intercept modulo p of y = λx + ν (null for a vertical line or when a point is O). */
  lambda: bigint | null;
  nu: bigint | null;
  /** The third meeting point R* (before reflecting), and the sum P + Q = −R*. */
  third: ECPoint;
  sum: ECPoint;
}

/** The line through P and Q over 𝔽ₚ (the tangent when P = Q), its third point and the sum. */
export function lineThrough(E: FieldCurve, P: ECPoint, Q: ECPoint): ModLine {
  const sum = ecAdd(E, P, Q);
  if (P === null || Q === null) return { kind: 'identity', lambda: null, nu: null, third: ecNegate(E, sum), sum };
  if (sum === null) return { kind: 'vertical', lambda: null, nu: null, third: null, sum: null };
  const p = E.p;
  const tangent = P.x === Q.x;
  const lambda = tangent
    ? mod((BigInt(3) * P.x * P.x + E.a) * (modInv(BigInt(2) * P.y, p) as bigint), p)
    : mod((Q.y - P.y) * (modInv(Q.x - P.x, p) as bigint), p);
  const nu = mod(P.y - lambda * P.x, p);
  return { kind: tangent ? 'tangent' : 'chord', lambda, nu, third: ecNegate(E, sum), sum };
}

export interface DoubleAddStep {
  op: 'start' | 'double' | 'add';
  /** The bit of k being read (for start and double); the multiple reached after this step. */
  bit: number;
  multiple: bigint;
  point: ECPoint;
}

/** k·P read left to right through the binary digits of k: double for every digit, add P for every 1. */
export function doubleAndAddSteps(E: FieldCurve, k: bigint, P: ECPoint): { steps: DoubleAddStep[]; doublings: number; additions: number; result: ECPoint } {
  if (k <= ZERO) return { steps: [], doublings: 0, additions: 0, result: null };
  const bits = k.toString(2);
  const steps: DoubleAddStep[] = [{ op: 'start', bit: 1, multiple: ONE, point: P }];
  let R = P;
  let m = ONE;
  let doublings = 0;
  let additions = 0;
  for (let i = 1; i < bits.length; i++) {
    R = ecAdd(E, R, R);
    m *= BigInt(2);
    doublings++;
    const bit = bits[i] === '1' ? 1 : 0;
    steps.push({ op: 'double', bit, multiple: m, point: R });
    if (bit) {
      R = ecAdd(E, R, P);
      m += ONE;
      additions++;
      steps.push({ op: 'add', bit, multiple: m, point: R });
    }
  }
  return { steps, doublings, additions, result: R };
}

/** Eve's brute force: add P to itself until Q appears; k and the number of additions, or null past `limit`. */
export function bruteForceLog(E: FieldCurve, P: ECPoint, Q: ECPoint, limit = 1000000): { k: number; additions: number } | null {
  if (Q === null) return { k: 0, additions: 0 };
  let R = P;
  for (let k = 1; k <= limit; k++) {
    if (ecEqual(R, Q)) return { k, additions: k - 1 };
    if (R === null) return null;
    R = ecAdd(E, R, P);
  }
  return null;
}

const key = (P: ECPoint) => (P === null ? 'O' : `${P.x},${P.y}`);

/**
 * Baby-step giant-step on a small curve: k with k·G = Q, 0 ≤ k < n, where n is the order of G
 * (n up to about 10¹², table of √n points). Null if Q is not a multiple of G.
 */
export function smallCurveDiscreteLog(E: FieldCurve, G: ECPoint, Q: ECPoint, n: bigint): { k: bigint; babySteps: number; giantSteps: number; operations: number } | null {
  if (n < ONE || n > BigInt(1e12)) return null;
  const m = isqrt(n - ONE) + ONE;
  const mNum = Number(m);
  const table = new Map<string, number>();
  let R: ECPoint = null;
  for (let j = 0; j < mNum; j++) {
    if (!table.has(key(R))) table.set(key(R), j);
    R = ecAdd(E, R, G);
  }
  const step = ecNegate(E, ecMultiply(E, m, G));
  let gamma = Q;
  for (let i = 0; i <= mNum; i++) {
    const j = table.get(key(gamma));
    if (j !== undefined) {
      const k = mod(BigInt(i) * m + BigInt(j), n);
      return { k, babySteps: mNum, giantSteps: i + 1, operations: mNum + i };
    }
    gamma = ecAdd(E, gamma, step);
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// ECDH
// ---------------------------------------------------------------------------------------------

export interface Ecdh {
  A: ECPoint;
  B: ECPoint;
  aliceShared: ECPoint;
  bobShared: ECPoint;
  agree: boolean;
}

/** Alice sends A = a·G, Bob sends B = b·G; Alice computes a·B and Bob b·A, which are the same point. */
export function ecdh(E: FieldCurve, G: ECPoint, n: bigint, a: bigint, b: bigint): Ecdh {
  const sa = mod(a, n);
  const sb = mod(b, n);
  const A = ecMultiply(E, sa, G);
  const B = ecMultiply(E, sb, G);
  const aliceShared = ecMultiply(E, sa, B);
  const bobShared = ecMultiply(E, sb, A);
  return { A, B, aliceShared, bobShared, agree: ecEqual(aliceShared, bobShared) };
}

// ---------------------------------------------------------------------------------------------
// ECDSA
// ---------------------------------------------------------------------------------------------

export interface Signature {
  r: bigint;
  s: bigint;
}

/** The leftmost bitLength(n) bits of a hash as a number (FIPS 186, SEC 1; RFC 6979's bits2int). */
export function hashToInt(hash: Uint8Array, n: bigint): bigint {
  const e = bytesToBig(hash);
  const extra = hash.length * 8 - bitLength(n);
  return extra > 0 ? e >> BigInt(extra) : e;
}

export interface SignSteps {
  e: bigint;
  R: ECPoint;
  r: bigint;
  kInv: bigint;
  s: bigint;
}

/** ECDSA signing with every intermediate value; null if k is 0 mod n or r or s comes out 0. */
export function ecdsaSignSteps(E: FieldCurve, G: ECPoint, n: bigint, d: bigint, messageHash: Uint8Array, k: bigint): SignSteps | null {
  const kk = mod(k, n);
  if (kk === ZERO) return null;
  const e = hashToInt(messageHash, n);
  const R = ecMultiply(E, kk, G);
  if (R === null) return null;
  const r = mod(R.x, n);
  if (r === ZERO) return null;
  const kInv = modInv(kk, n);
  if (kInv === null) return null;
  const s = mod(kInv * (e + r * d), n);
  if (s === ZERO) return null;
  return { e, R, r, kInv, s };
}

export function ecdsaSign(E: FieldCurve, G: ECPoint, n: bigint, d: bigint, messageHash: Uint8Array, k: bigint): Signature | null {
  const steps = ecdsaSignSteps(E, G, n, d, messageHash, k);
  return steps && { r: steps.r, s: steps.s };
}

export interface VerifySteps {
  valid: boolean;
  /** Why it failed before the main check, if it did. */
  reason: string | null;
  e: bigint;
  w: bigint | null;
  u1: bigint | null;
  u2: bigint | null;
  R: ECPoint;
  /** x(R) mod n, compared with r. */
  v: bigint | null;
}

/** ECDSA verification with every intermediate value. */
export function ecdsaVerifySteps(E: FieldCurve, G: ECPoint, n: bigint, Q: ECPoint, messageHash: Uint8Array, sig: Signature): VerifySteps {
  const e = hashToInt(messageHash, n);
  const fail = (reason: string): VerifySteps => ({ valid: false, reason, e, w: null, u1: null, u2: null, R: null, v: null });
  if (Q === null || !ecOnCurve(E, Q)) return fail('the public key is not a point of the curve');
  if (sig.r < ONE || sig.r >= n || sig.s < ONE || sig.s >= n) return fail('r and s must lie between 1 and n − 1');
  const w = modInv(sig.s, n);
  if (w === null) return fail('s has no inverse modulo n');
  const u1 = mod(e * w, n);
  const u2 = mod(sig.r * w, n);
  const R = ecAdd(E, ecMultiply(E, u1, G), ecMultiply(E, u2, Q));
  if (R === null) return { valid: false, reason: 'R is the point at infinity', e, w, u1, u2, R, v: null };
  const v = mod(R.x, n);
  return { valid: v === sig.r, reason: null, e, w, u1, u2, R, v };
}

export function ecdsaVerify(E: FieldCurve, G: ECPoint, n: bigint, Q: ECPoint, messageHash: Uint8Array, sig: Signature): boolean {
  return ecdsaVerifySteps(E, G, n, Q, messageHash, sig).valid;
}

/**
 * RFC 6979 deterministic nonce (section 3.2) with HMAC-SHA-256: k depends only on the private key
 * and the message hash, so the same message always gets the same k and different messages get
 * unrelated ones. No random number generator is involved, so a bad one cannot leak the key.
 */
export function rfc6979Nonce(d: bigint, hash: Uint8Array, n: bigint): bigint {
  const qlen = bitLength(n);
  const rlen = Math.ceil(qlen / 8);
  const bits2int = (b: Uint8Array) => {
    const v = bytesToBig(b);
    const extra = b.length * 8 - qlen;
    return extra > 0 ? v >> BigInt(extra) : v;
  };
  const int2octets = (x: bigint) => bigToBytes(x, rlen) as Uint8Array;
  const x = int2octets(d);
  const h = int2octets(mod(bits2int(hash), n));
  let V: Uint8Array = new Uint8Array(32).fill(1);
  let K: Uint8Array = new Uint8Array(32);
  K = hmacSha256(K, concatBytes(V, Uint8Array.of(0), x, h));
  V = hmacSha256(K, V);
  K = hmacSha256(K, concatBytes(V, Uint8Array.of(1), x, h));
  V = hmacSha256(K, V);
  for (;;) {
    let T: Uint8Array = new Uint8Array(0);
    while (T.length < rlen) {
      V = hmacSha256(K, V);
      T = concatBytes(T, V);
    }
    const k = bits2int(T.subarray(0, rlen));
    if (k >= ONE && k < n) return k;
    K = hmacSha256(K, concatBytes(V, Uint8Array.of(0)));
    V = hmacSha256(K, V);
  }
}

// ---------------------------------------------------------------------------------------------
// The reused nonce
// ---------------------------------------------------------------------------------------------

/**
 * Two signatures made with the same nonce k (same r) on hashes h₁ ≠ h₂:
 *   s₁ − s₂ = k⁻¹(h₁ − h₂), so k = (h₁ − h₂)/(s₁ − s₂) mod n, then d = (s₁k − h₁)/r mod n.
 * h₁ and h₂ are the hashes as numbers (`hashToInt`). Null if the r values differ (different nonces)
 * or s₁ = s₂ (then h₁ ≡ h₂ and there is nothing to solve). n must be prime.
 */
export function recoverKeyFromReusedNonce(sig1: Signature, sig2: Signature, h1: bigint, h2: bigint, n: bigint): { k: bigint; d: bigint } | null {
  if (sig1.r !== sig2.r) return null;
  const ds = mod(sig1.s - sig2.s, n);
  if (ds === ZERO) return null;
  const dsInv = modInv(ds, n);
  const rInv = modInv(sig1.r, n);
  if (dsInv === null || rInv === null) return null;
  const k = mod((h1 - h2) * dsInv, n);
  const d = mod((sig1.s * k - h1) * rInv, n);
  return { k, d };
}

export interface ReusedNonceScenario {
  d: bigint;
  Q: ECPoint;
  k: bigint;
  h1: bigint;
  h2: bigint;
  sig1: Signature | null;
  sig2: Signature | null;
}

/** A flawed signer: a seeded key d and one seeded nonce k used for both message hashes. */
export function reusedNonceScenario(E: FieldCurve, G: ECPoint, n: bigint, rng: Rng, hash1: Uint8Array, hash2: Uint8Array): ReusedNonceScenario {
  const d = randomScalar(rng, n);
  const k = randomScalar(rng, n);
  return {
    d,
    Q: ecMultiply(E, d, G),
    k,
    h1: hashToInt(hash1, n),
    h2: hashToInt(hash2, n),
    sig1: ecdsaSign(E, G, n, d, hash1, k),
    sig2: ecdsaSign(E, G, n, d, hash2, k),
  };
}
