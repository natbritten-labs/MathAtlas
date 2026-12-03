/**
 * RSA: key generation, textbook encryption and signatures, and the classic attacks on textbook RSA.
 *
 * A key is two primes p and q of half the size each, n = pq, a public exponent e and a private
 * exponent d with ed ≡ 1 (mod λ(n)), where λ(n) = lcm(p − 1, q − 1) is the Carmichael function.
 * PKCS#1 (RFC 8017) allows d modulo λ(n) or modulo φ(n) = (p − 1)(q − 1); this file uses λ(n), the
 * smaller of the two, as OpenSSL does. Both p and q have their top two bits set, so n has exactly
 * the number of bits asked for.
 *
 * Everything here is "textbook" RSA: a message is a number m < n and the ciphertext is mᵉ mod n,
 * with no padding. That is what makes the attacks below work; real RSA pads with fresh randomness
 * (OAEP for encryption, PSS for signatures) and encrypts only a short symmetric key.
 *
 * Key generation is a generator that yields after every prime candidate, so a page can spread it
 * over animation frames; `generateKeyPair` runs it to the end. Functions that can fail return null
 * or { ok: false, reason } rather than throwing. The repo targets ES2017: no BigInt literals.
 */

import { bitLength, crt, egcd, gcd, iroot, isProbablePrime, modInv, modPow } from './bigint';
import { bigToBytes, bytesToBig, concatBytes } from './bytes';
import { randomBelow, randomBits, type Rng } from './random';
import { sha256 } from './sha256';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

/** The exponent almost every real RSA key uses: 2¹⁶ + 1, a prime with only two 1 bits. */
export const E_STANDARD = BigInt(65537);

export interface RsaPublicKey {
  n: bigint;
  e: bigint;
}

export interface RsaKey extends RsaPublicKey {
  p: bigint;
  q: bigint;
  /** φ(n) = (p − 1)(q − 1). */
  phi: bigint;
  /** λ(n) = lcm(p − 1, q − 1). */
  lambda: bigint;
  /** e⁻¹ mod λ(n) (for a Wiener-weak key, the small d it was built from, which also works mod λ). */
  d: bigint;
  /** CRT parameters from PKCS#1: d mod (p − 1), d mod (q − 1), q⁻¹ mod p. */
  dP: bigint;
  dQ: bigint;
  qInv: bigint;
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; reason: string };

// ---------------------------------------------------------------------------------------------
// Keys
// ---------------------------------------------------------------------------------------------

function lcm(a: bigint, b: bigint): bigint {
  return (a / gcd(a, b)) * b;
}

/**
 * Assemble a key from two primes and e, or say why not: p = q, an exponent below 3 or even, or e
 * sharing a factor with λ(n) (then no d exists, because e has no inverse modulo λ(n)).
 */
export function buildKey(p: bigint, q: bigint, e: bigint): Outcome<RsaKey> {
  if (p === q) return { ok: false, reason: 'p and q must be different primes: with p = q, φ(n) = p(p − 1) is easy to find from n = p².' };
  if (p < BigInt(3) || q < BigInt(3)) return { ok: false, reason: 'p and q must be odd primes.' };
  if (!isProbablePrime(p) || !isProbablePrime(q)) return { ok: false, reason: 'p and q must both be prime.' };
  if (e < BigInt(3) || (e & ONE) === ZERO) return { ok: false, reason: 'e must be odd and at least 3, since λ(n) is even.' };
  const phi = (p - ONE) * (q - ONE);
  const lambda = lcm(p - ONE, q - ONE);
  const g = gcd(e, lambda);
  if (g !== ONE) {
    const which = gcd(e, p - ONE) !== ONE ? 'p − 1' : 'q − 1';
    return {
      ok: false,
      reason: `e = ${e} and λ(n) = ${lambda} share the factor ${g} (it divides ${which}), so e has no inverse modulo λ(n) and there is no d.`,
    };
  }
  const d = modInv(e, lambda) as bigint;
  return { ok: true, value: withCrt({ n: p * q, e, p, q, phi, lambda, d }) };
}

function withCrt(k: Omit<RsaKey, 'dP' | 'dQ' | 'qInv'>): RsaKey {
  return { ...k, dP: k.d % (k.p - ONE), dQ: k.d % (k.q - ONE), qInv: modInv(k.q, k.p) as bigint };
}

/** What a prime search went through: candidates tried and why the rejected ones failed. */
export interface PrimeSearchStats {
  candidates: number;
  /** Rejected because a prime below 100 divides them. */
  smallFactor: number;
  /** Passed that, but failed Miller–Rabin. */
  failedMillerRabin: number;
  /** Prime, but e shares a factor with it minus one. */
  badForE: number;
}

const SMALL_ODD_PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97].map((x) => BigInt(x));

/** Search for a prime of `bits` bits (top two bits set) with gcd(e, prime − 1) = 1, one candidate per yield. */
function* primeSearch(rng: Rng, bits: number, e: bigint, stats: PrimeSearchStats): Generator<void, bigint, void> {
  const topTwo = bits >= 2 ? BigInt(3) << BigInt(bits - 2) : ONE;
  for (;;) {
    const c = randomBits(rng, bits) | topTwo | ONE;
    stats.candidates++;
    if (SMALL_ODD_PRIMES.some((s) => c !== s && c % s === ZERO)) stats.smallFactor++;
    else if (!isProbablePrime(c, rng)) stats.failedMillerRabin++;
    else if (gcd(e, c - ONE) !== ONE) stats.badForE++;
    else return c;
    yield;
  }
}

export interface KeyGenProgress {
  phase: 'p' | 'q';
  p: PrimeSearchStats;
  q: PrimeSearchStats;
}

const emptyStats = (): PrimeSearchStats => ({ candidates: 0, smallFactor: 0, failedMillerRabin: 0, badForE: 0 });

/** Key generation, one prime candidate per step. Smallest size 16 bits (two 8-bit primes). */
export function* keyGenSteps(rng: Rng, bits: number, e: bigint = E_STANDARD): Generator<KeyGenProgress, { key: RsaKey; progress: KeyGenProgress }, void> {
  const half = Math.max(8, Math.floor(bits / 2));
  const progress: KeyGenProgress = { phase: 'p', p: emptyStats(), q: emptyStats() };
  for (;;) {
    const ps = primeSearch(rng, half, e, progress.p);
    let r = ps.next();
    while (!r.done) {
      yield progress;
      r = ps.next();
    }
    const p = r.value;
    progress.phase = 'q';
    const qs = primeSearch(rng, bits - half, e, progress.q);
    r = qs.next();
    while (!r.done) {
      yield progress;
      r = qs.next();
    }
    const built = buildKey(p, r.value, e);
    if (built.ok) return { key: built.value, progress };
    progress.phase = 'p';
  }
}

/** Run a generator to the end. */
export function runToEnd<T>(gen: Generator<unknown, T, void>): T {
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}

/** A key pair of `bits` bits with public exponent e (deterministic for a seeded rng). */
export function generateKeyPair(rng: Rng, bits: number, e: bigint = E_STANDARD): RsaKey {
  return runToEnd(keyGenSteps(rng, bits, e)).key;
}

// ---------------------------------------------------------------------------------------------
// Encryption
// ---------------------------------------------------------------------------------------------

/** c = mᵉ mod n, or null unless 0 ≤ m < n. */
export function encrypt(m: bigint, pub: RsaPublicKey): bigint | null {
  if (m < ZERO || m >= pub.n) return null;
  return modPow(m, pub.e, pub.n);
}

/** m = cᵈ mod n, or null unless 0 ≤ c < n. */
export function decrypt(c: bigint, key: RsaKey): bigint | null {
  if (c < ZERO || c >= key.n) return null;
  return modPow(c, key.d, key.n);
}

/** Decryption by the Chinese remainder theorem (Garner's formula): two half-size exponentiations. */
export function decryptCRT(c: bigint, key: RsaKey): bigint | null {
  if (c < ZERO || c >= key.n) return null;
  const m1 = modPow(c, key.dP, key.p);
  const m2 = modPow(c, key.dQ, key.q);
  let h = (key.qInv * (m1 - m2)) % key.p;
  if (h < ZERO) h += key.p;
  return m2 + h * key.q;
}

/**
 * A message's UTF-8 bytes read as one big-endian number, or null when that number is not below n.
 * The empty message is 0. (Leading zero bytes would be lost; UTF-8 text never starts with one.)
 */
export function messageToNumber(bytes: Uint8Array, n: bigint): bigint | null {
  const m = bytesToBig(bytes);
  return m < n ? m : null;
}

/** The bytes of a number, big-endian; 0 gives the empty message. */
export function numberToMessage(m: bigint): Uint8Array {
  if (m <= ZERO) return new Uint8Array(0);
  return bigToBytes(m) as Uint8Array;
}

export interface MessageBlock {
  /** The block as a number below n. */
  m: bigint;
  /** How many bytes it holds (so leading zero bytes come back). */
  length: number;
}

/** Bytes per block for a modulus: the most whole bytes whose value is always below n. */
export function blockBytes(n: bigint): number {
  return Math.floor((bitLength(n) - 1) / 8);
}

/** Split a message into blocks that each fit below n (empty for an empty message or n < 256). */
export function messageBlocks(bytes: Uint8Array, n: bigint): MessageBlock[] {
  const size = blockBytes(n);
  if (size < 1) return [];
  const out: MessageBlock[] = [];
  for (let i = 0; i < bytes.length; i += size) {
    const part = bytes.subarray(i, i + size);
    out.push({ m: bytesToBig(part), length: part.length });
  }
  return out;
}

/** Join blocks back into bytes (null if a block does not fit its stated length). */
export function blocksToMessage(blocks: readonly MessageBlock[]): Uint8Array | null {
  const parts: Uint8Array[] = [];
  for (const b of blocks) {
    const part = bigToBytes(b.m, b.length);
    if (part === null) return null;
    parts.push(part);
  }
  return concatBytes(...parts);
}

// ---------------------------------------------------------------------------------------------
// The arithmetic, step by step (for display)
// ---------------------------------------------------------------------------------------------

export interface PowStep {
  /** The exponent bit this step handles (left to right, the top bit first). */
  bit: number;
  op: 'start' | 'square' | 'multiply';
  value: bigint;
}

/** bᵉ mod n by left-to-right square-and-multiply, every step recorded (e ≥ 1). */
export function modPowTrace(b: bigint, e: bigint, n: bigint): { steps: PowStep[]; result: bigint; squarings: number; multiplications: number } {
  const bits = e.toString(2);
  const base = ((b % n) + n) % n;
  let value = base;
  const steps: PowStep[] = [{ bit: 1, op: 'start', value }];
  let squarings = 0;
  let multiplications = 0;
  for (let i = 1; i < bits.length; i++) {
    value = (value * value) % n;
    squarings++;
    steps.push({ bit: Number(bits[i]), op: 'square', value });
    if (bits[i] === '1') {
      value = (value * base) % n;
      multiplications++;
      steps.push({ bit: 1, op: 'multiply', value });
    }
  }
  return { steps, result: n === ONE ? ZERO : value, squarings, multiplications };
}

export interface EuclidRow {
  /** Quotient that produced this row (null for the first two rows). */
  quotient: bigint | null;
  /** Remainder. */
  r: bigint;
  /** Coefficient with r ≡ t · e (mod m). */
  t: bigint;
}

/** The extended Euclidean algorithm for e⁻¹ mod m, row by row; inverse null when gcd(e, m) ≠ 1. */
export function inverseSteps(e: bigint, m: bigint): { rows: EuclidRow[]; inverse: bigint | null } {
  const rows: EuclidRow[] = [
    { quotient: null, r: m, t: ZERO },
    { quotient: null, r: ((e % m) + m) % m, t: ONE },
  ];
  while (rows[rows.length - 1].r !== ZERO) {
    const a = rows[rows.length - 2];
    const b = rows[rows.length - 1];
    const q = a.r / b.r;
    rows.push({ quotient: q, r: a.r - q * b.r, t: a.t - q * b.t });
  }
  const last = rows[rows.length - 2];
  if (last.r !== ONE) return { rows, inverse: null };
  return { rows, inverse: ((last.t % m) + m) % m };
}

/**
 * One Miller–Rabin round for odd n > 3 with base a: n − 1 = 2ˢ · d, then aᵈ, a²ᵈ, … mod n. n passes
 * when the sequence starts at 1 or reaches n − 1; a composite that fails is proved composite.
 */
export function millerRabinTrace(n: bigint, a: bigint): { s: number; d: bigint; sequence: bigint[]; passes: boolean } {
  let d = n - ONE;
  let s = 0;
  while (d > ZERO && (d & ONE) === ZERO) {
    d >>= ONE;
    s++;
  }
  const sequence = [modPow(a, d, n)];
  for (let i = 1; i < s; i++) sequence.push((sequence[i - 1] * sequence[i - 1]) % n);
  const passes = sequence[0] === ONE || sequence.some((x) => x === n - ONE);
  return { s, d, sequence, passes };
}

// ---------------------------------------------------------------------------------------------
// Signatures
// ---------------------------------------------------------------------------------------------

/** SHA-256 of the message, as a number reduced mod n. */
export function hashToNumber(bytes: Uint8Array, n: bigint): bigint {
  return bytesToBig(sha256(bytes)) % n;
}

/** Textbook signature of a number m < n: s = mᵈ mod n (null if m is out of range). */
export function signNumber(m: bigint, key: RsaKey): bigint | null {
  return decrypt(m, key);
}

/** What a signature opens to under the public key: sᵉ mod n (null unless 0 ≤ s < n). */
export function openSignature(s: bigint, pub: RsaPublicKey): bigint | null {
  return encrypt(s, pub);
}

/**
 * Hash-then-sign: s = (SHA-256(message) mod n)ᵈ mod n. A toy: real schemes put the hash inside a
 * padding (PKCS#1 v1.5 or PSS) that fills the whole width of n.
 */
export function sign(bytes: Uint8Array, key: RsaKey): bigint {
  return modPow(hashToNumber(bytes, key.n), key.d, key.n);
}

/** Check a hash-then-sign signature: sᵉ mod n must equal SHA-256(message) mod n. */
export function verify(bytes: Uint8Array, s: bigint, pub: RsaPublicKey): boolean {
  const opened = openSignature(s, pub);
  return opened !== null && opened === hashToNumber(bytes, pub.n);
}

/** Textbook forgery by multiplying: signatures of m₁ and m₂ give one of m₁m₂ mod n. */
export function multiplySignatures(m1: bigint, s1: bigint, m2: bigint, s2: bigint, n: bigint): { m: bigint; s: bigint } {
  return { m: (m1 * m2) % n, s: (s1 * s2) % n };
}

// ---------------------------------------------------------------------------------------------
// Attacks on textbook RSA
// ---------------------------------------------------------------------------------------------

/**
 * Small exponent, no padding: if mᵉ < n, then c = mᵉ exactly (no reduction happened) and m is the
 * ordinary integer e-th root of c.
 */
export function smallExponentNoPadding(c: bigint, e: bigint, n: bigint): Outcome<{ m: bigint }> {
  if (c < ZERO || c >= n) return { ok: false, reason: 'c must lie between 0 and n − 1.' };
  if (e < TWO || e > BigInt(64)) return { ok: false, reason: 'This attack needs a small e, such as 3.' };
  const m = iroot(c, Number(e));
  if (m ** e !== c) {
    return {
      ok: false,
      reason: `c is not an exact ${e === BigInt(3) ? 'cube' : `power of ${e}`}: m^${e} was larger than n and wrapped around, so the root of c says nothing about m.`,
    };
  }
  return { ok: true, value: { m } };
}

/**
 * Håstad's broadcast attack: the same m sent to e recipients with exponent e. The Chinese remainder
 * theorem gives mᵉ mod n₁n₂…; since m < every nᵢ, mᵉ is below the product, so it is mᵉ exactly.
 */
export function hastadBroadcast(
  ciphertexts: readonly bigint[],
  moduli: readonly bigint[],
  e: bigint = BigInt(3),
): Outcome<{ m: bigint; combined: bigint; product: bigint }> {
  const k = Number(e);
  if (ciphertexts.length !== moduli.length) return { ok: false, reason: 'Each ciphertext needs its modulus.' };
  if (ciphertexts.length < k) return { ok: false, reason: `With e = ${e}, Eve needs at least ${e} ciphertexts of the same message.` };
  const cs = ciphertexts.slice(0, k);
  const ns = moduli.slice(0, k);
  const combined = crt(cs, ns);
  if (combined === null) return { ok: false, reason: 'The moduli share a factor (then a gcd breaks them directly).' };
  const product = ns.reduce((a, b) => a * b, ONE);
  const m = iroot(combined, k);
  if (m ** e !== combined) {
    return { ok: false, reason: 'The combined number is not an exact cube: the recipients did not all receive the same number (padding with fresh randomness each time stops this attack).' };
  }
  return { ok: true, value: { m, combined, product } };
}

/**
 * Common modulus: the same m encrypted under one n with two exponents e₁, e₂ with gcd 1. With
 * a·e₁ + b·e₂ = 1 (Bézout), c₁ᵃ · c₂ᵇ = m^(a·e₁ + b·e₂) = m (mod n); a negative power uses the inverse.
 */
export function commonModulus(c1: bigint, c2: bigint, e1: bigint, e2: bigint, n: bigint): Outcome<{ m: bigint; a: bigint; b: bigint }> {
  const [g, a, b] = egcd(e1, e2);
  if (g !== ONE) return { ok: false, reason: `gcd(e₁, e₂) = ${g}, not 1, so no combination of the exponents gives 1.` };
  const power = (c: bigint, x: bigint): bigint | null => {
    if (x >= ZERO) return modPow(c, x, n);
    const inv = modInv(c, n);
    return inv === null ? null : modPow(inv, -x, n);
  };
  const p1 = power(c1, a);
  const p2 = power(c2, b);
  if (p1 === null || p2 === null) return { ok: false, reason: 'A ciphertext shares a factor with n, so it has no inverse (and that factor breaks n outright).' };
  return { ok: true, value: { m: (p1 * p2) % n, a, b } };
}

export interface WienerStep {
  /** The convergent k/d of e/n tried. */
  k: bigint;
  d: bigint;
  /** φ = (ed − 1)/k when it is a whole number. */
  phi: bigint | null;
  /** Why it failed, or 'factors n'. */
  note: string;
  success: boolean;
}

/** The continued fraction expansion of a/b (a, b > 0). */
export function continuedFraction(a: bigint, b: bigint): bigint[] {
  const out: bigint[] = [];
  while (b !== ZERO) {
    out.push(a / b);
    [a, b] = [b, a % b];
  }
  return out;
}

/**
 * Wiener's attack (1990): when d < n^(1/4)/3 and q < p < 2q, k/d appears among the convergents of
 * e/n, where ed − 1 = kφ(n). Each convergent gives a guess for φ; the right one makes
 * x² − (n − φ + 1)x + n have whole-number roots, which are p and q.
 */
export function wienerAttack(e: bigint, n: bigint): { found: { d: bigint; p: bigint; q: bigint; phi: bigint; k: bigint } | null; tried: WienerStep[]; reason: string | null } {
  const terms = continuedFraction(e, n);
  const tried: WienerStep[] = [];
  let [h0, h1] = [ZERO, ONE]; // numerators h₋₂, h₋₁
  let [k0, k1] = [ONE, ZERO]; // denominators
  for (const a of terms) {
    const h = a * h1 + h0;
    const kk = a * k1 + k0;
    [h0, h1] = [h1, h];
    [k0, k1] = [k1, kk];
    const k = h;
    const d = kk;
    if (k === ZERO) {
      tried.push({ k, d, phi: null, note: 'k = 0: skip', success: false });
      continue;
    }
    const top = e * d - ONE;
    if (top % k !== ZERO) {
      tried.push({ k, d, phi: null, note: '(ed − 1)/k is not a whole number', success: false });
      continue;
    }
    const phi = top / k;
    const s = n - phi + ONE;
    const disc = s * s - BigInt(4) * n;
    if (disc < ZERO) {
      tried.push({ k, d, phi, note: 'no real roots', success: false });
      continue;
    }
    const r = iroot(disc, 2);
    if (r * r !== disc || ((s + r) & ONE) !== ZERO) {
      tried.push({ k, d, phi, note: 'roots are not whole numbers', success: false });
      continue;
    }
    const p = (s + r) / TWO;
    const q = (s - r) / TWO;
    if (p * q !== n || q <= ONE) {
      tried.push({ k, d, phi, note: 'roots do not multiply to n', success: false });
      continue;
    }
    tried.push({ k, d, phi, note: 'factors n', success: true });
    return { found: { d, p, q, phi, k }, tried, reason: null };
  }
  return { found: null, tried, reason: `None of the ${tried.length} convergents of e/n factors n: d is too large for Wiener’s attack.` };
}

/** A key with a deliberately small private exponent, d < n^(1/4)/3, and e = d⁻¹ mod φ(n). */
export function wienerVulnerableKey(rng: Rng, bits: number): RsaKey {
  const half = Math.max(8, Math.floor(bits / 2));
  for (;;) {
    const p = runToEnd(primeSearch(rng, half, ONE, emptyStats()));
    const q = runToEnd(primeSearch(rng, bits - half, ONE, emptyStats()));
    if (p === q) continue;
    const n = p * q;
    const phi = (p - ONE) * (q - ONE);
    const limit = iroot(n, 4) / BigInt(3);
    const dBits = Math.max(2, bitLength(limit) - 1);
    for (let tries = 0; tries < 200; tries++) {
      const d = randomBits(rng, dBits) | ONE;
      if (d >= limit || d < BigInt(3) || gcd(d, phi) !== ONE) continue;
      const e = modInv(d, phi) as bigint;
      return withCrt({ n, e, p, q, phi, lambda: lcm(p - ONE, q - ONE), d });
    }
  }
}

/** Two moduli that share a prime fall to one gcd: p = gcd(n₁, n₂), then each cofactor by division. */
export function sharedFactor(n1: bigint, n2: bigint): Outcome<{ p: bigint; q1: bigint; q2: bigint }> {
  const g = gcd(n1, n2);
  if (g === ONE) return { ok: false, reason: 'gcd = 1: these two moduli share no prime.' };
  if (g === n1 || g === n2) return { ok: false, reason: 'One modulus divides the other (the same key twice): the gcd is the whole modulus.' };
  return { ok: true, value: { p: g, q1: n1 / g, q2: n2 / g } };
}

/**
 * A batch of "device keys" with e = 65537 in which two keys share a prime, as happens when devices
 * generate keys right after booting with too little randomness. `pair` and `sharedPrime` are the
 * planted answer, for checking.
 */
export function deviceKeyBatch(rng: Rng, count: number, bits: number): { moduli: bigint[]; pair: [number, number]; sharedPrime: bigint } {
  const half = Math.floor(bits / 2);
  const seen = new Set<string>();
  const prime = () => {
    for (;;) {
      const p = runToEnd(primeSearch(rng, half, E_STANDARD, emptyStats()));
      if (!seen.has(p.toString())) {
        seen.add(p.toString());
        return p;
      }
    }
  };
  const i = Math.floor(rng() * count);
  let j = Math.floor(rng() * (count - 1));
  if (j >= i) j++;
  const pairs = Array.from({ length: count }, () => [prime(), prime()] as [bigint, bigint]);
  pairs[j][0] = pairs[i][0];
  return { moduli: pairs.map(([p, q]) => p * q), pair: [Math.min(i, j), Math.max(i, j)], sharedPrime: pairs[i][0] };
}

/**
 * Random padding in the shape of PKCS#1 v1.5 (0x00 0x02, at least eight random non-zero bytes,
 * 0x00, the message), filling the width of n: a simplified stand-in for OAEP that turns the same
 * message into a different large number every time. Null when the message is too long to pad.
 */
export function randomPad(rng: Rng, message: Uint8Array, n: bigint): bigint | null {
  const k = Math.ceil(bitLength(n) / 8);
  const fill = k - 3 - message.length;
  if (fill < 8) return null;
  const ps = new Uint8Array(fill);
  for (let i = 0; i < fill; i++) ps[i] = 1 + Math.floor(rng() * 255);
  return bytesToBig(concatBytes(Uint8Array.from([0, 2]), ps, Uint8Array.from([0]), message));
}

/** The message inside `randomPad`, or null if the shape is wrong. */
export function unpad(m: bigint, n: bigint): Uint8Array | null {
  const k = Math.ceil(bitLength(n) / 8);
  const bytes = bigToBytes(m, k);
  if (!bytes || bytes[0] !== 0 || bytes[1] !== 2) return null;
  const sep = bytes.indexOf(0, 2);
  if (sep < 10) return null;
  return bytes.slice(sep + 1);
}

/** A uniformly random number in [2, n − 1), for forging demonstrations. */
export function randomResidue(rng: Rng, n: bigint): bigint {
  return TWO + randomBelow(rng, n - BigInt(3));
}

// ---------------------------------------------------------------------------------------------
// Real sizes
// ---------------------------------------------------------------------------------------------

/**
 * Comparable strengths from NIST SP 800-57 Part 1 Rev. 5 (2020), Table 2: the RSA modulus size whose
 * best known attack (the general number field sieve) costs about as much as a brute-force search of a
 * symmetric key of the given number of bits.
 */
export function keySizeTable(): { source: string; rows: { modulusBits: number; securityBits: number; note: string }[] } {
  return {
    source: 'NIST SP 800-57 Part 1 Rev. 5 (2020), Table 2',
    rows: [
      { modulusBits: 1024, securityBits: 80, note: 'no longer allowed' },
      { modulusBits: 2048, securityBits: 112, note: 'today’s minimum' },
      { modulusBits: 3072, securityBits: 128, note: 'matches AES-128' },
      { modulusBits: 7680, securityBits: 192, note: 'matches AES-192' },
      { modulusBits: 15360, securityBits: 256, note: 'matches AES-256' },
    ],
  };
}
