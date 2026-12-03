/**
 * Hash functions in use and under attack, built on the tested SHA-256 in `./sha256`.
 *
 *  - Truncated SHA-256: the first b bits of the digest, a small hash that collision searches can
 *    break in a browser.
 *  - The birthday bound: the exact chance that k draws from N values repeat, the expected number of
 *    draws until the first repeat (≈ √(πN/2)), a birthday room, and step-wise collision and
 *    preimage searches on truncated SHA-256.
 *  - Yuval’s attack: a fair and a fraudulent contract, each with many optional phrasings, searched
 *    until two variants share a truncated hash.
 *  - The working of one SHA-256 round and one message-schedule word, recomputed from the trace.
 *  - Length extension: the naive MAC SHA-256(secret ‖ message) forged without the secret by carrying
 *    on from the published digest, and HMAC, which stops it.
 */
import { bytesEqual, concatBytes, utf8 } from './bytes';
import { digestToState, hmacSha256, sha256, sha256Continue, sha256Padding } from './sha256';
import { randomInt, seededRng, type Rng } from './random';
import { openSignature, signNumber, type RsaKey, type RsaPublicKey } from './rsa';

// ---------------------------------------------------------------------------------------------
// Truncated hashes
// ---------------------------------------------------------------------------------------------

/** Largest truncation held exactly as a JavaScript number. */
const MAX_TRUNCATED_BITS = 52;

/**
 * The first `bits` bits of SHA-256(data) as a number (1 ≤ bits ≤ 52, so the value is exact), or null
 * for any other bit count.
 */
export function truncatedHash(data: Uint8Array, bits: number): number | null {
  if (!Number.isInteger(bits) || bits < 1 || bits > MAX_TRUNCATED_BITS) return null;
  return truncateDigest(sha256(data), bits);
}

function truncateDigest(d: Uint8Array, bits: number): number {
  const hi = ((d[0] << 24) | (d[1] << 16) | (d[2] << 8) | d[3]) >>> 0;
  if (bits <= 32) return Math.floor(hi / 2 ** (32 - bits));
  const lo = ((d[4] << 24) | (d[5] << 16) | (d[6] << 8) | d[7]) >>> 0;
  return hi * 2 ** (bits - 32) + Math.floor(lo / 2 ** (64 - bits));
}

/** A truncated hash in lower-case hex, padded to ⌈bits/4⌉ digits. */
export function truncatedHex(value: number, bits: number): string {
  return value.toString(16).padStart(Math.ceil(bits / 4), '0');
}

// ---------------------------------------------------------------------------------------------
// The birthday problem
// ---------------------------------------------------------------------------------------------

/**
 * The chance that k values drawn uniformly from N contain a repeat: 1 − ∏ (1 − i/N) for i < k,
 * computed exactly (as a product of doubles) for k ≤ 10⁶ and by 1 − exp(−k(k−1)/2N) beyond.
 */
export function birthdayProbability(k: number, N: number): number | null {
  if (!Number.isFinite(k) || !Number.isFinite(N) || k < 0 || N < 1) return null;
  if (k > N) return 1;
  if (k > 1e6) return birthdayApproximation(k, N);
  let none = 1;
  for (let i = 1; i < k; i++) none *= 1 - i / N;
  return 1 - none;
}

/** The standard approximation 1 − e^(−k(k−1)/2N). */
export function birthdayApproximation(k: number, N: number): number | null {
  if (!Number.isFinite(k) || !Number.isFinite(N) || k < 0 || N < 1) return null;
  return -Math.expm1((-k * (k - 1)) / (2 * N));
}

/** The number of draws that gives a 50% chance of a repeat, ≈ √(2N ln 2). */
export function birthdayHalf(N: number): number | null {
  if (!Number.isFinite(N) || N < 1) return null;
  return Math.sqrt(2 * N * Math.LN2);
}

/**
 * The expected number of draws up to and including the first repeat. Exactly
 * 1 + Σₖ ∏ᵢ<ₖ (1 − i/N) (Ramanujan’s Q-function plus one) for N ≤ 2³², otherwise the asymptotic
 * √(πN/2) + 2/3, which is then accurate to better than one part in 10⁹.
 */
export function expectedFirstRepeat(N: number): number | null {
  if (!Number.isFinite(N) || N < 1) return null;
  if (N > 2 ** 32) return Math.sqrt((Math.PI * N) / 2) + 2 / 3;
  let total = 1;
  let term = 1;
  for (let k = 1; k <= N; k++) {
    term *= 1 - (k - 1) / N;
    total += term;
    if (term < 1e-17) break;
  }
  return total;
}

/** Birthdays (0 … days−1) of people entering a room, stopping at the first one already taken. */
export function birthdayRoom(rng: Rng, days = 365): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (;;) {
    const d = randomInt(rng, days);
    out.push(d);
    if (seen.has(d)) return out;
    seen.add(d);
  }
}

// ---------------------------------------------------------------------------------------------
// Collision and preimage searches
// ---------------------------------------------------------------------------------------------

/** A short tag that makes each search’s messages different. */
function runTag(seed: number): string {
  const rng = seededRng(seed);
  return Array.from({ length: 4 }, () => randomInt(rng, 256).toString(16).padStart(2, '0')).join('');
}

export interface CollisionSearch {
  readonly bits: number;
  /** Messages hashed so far. */
  readonly count: number;
  /** Two different messages with the same truncated hash, once found. */
  readonly pair: { first: string; second: string; hash: number } | null;
  /** The i-th message tried (0-based). */
  message(i: number): string;
  /** Truncated hash of the most recent message, or null before the first. */
  readonly lastHash: number | null;
  /** Hash up to n more messages, stopping at a collision; returns true once one is found. */
  step(n: number): boolean;
  /** Call `visit` with every stored truncated hash (for drawing). */
  forEachHash(visit: (hash: number) => void): void;
}

/**
 * The birthday attack on b-bit truncated SHA-256: hash "run ‹tag›, message 0", "… message 1", … and
 * store each truncated hash until one repeats. Expected work ≈ √(π/2 · 2ᵇ) ≈ 1.2533 · 2^(b/2).
 */
export function birthdayCollision(bits: number, seed: number): CollisionSearch | null {
  if (!Number.isInteger(bits) || bits < 1 || bits > MAX_TRUNCATED_BITS) return null;
  const tag = runTag(seed);
  const message = (i: number) => `run ${tag}, message ${i}`;
  const seen = new Map<number, number>();
  let count = 0;
  let lastHash: number | null = null;
  let pair: CollisionSearch['pair'] = null;
  return {
    bits,
    get count() {
      return count;
    },
    get pair() {
      return pair;
    },
    get lastHash() {
      return lastHash;
    },
    message,
    step(n: number) {
      for (let j = 0; j < n && !pair; j++) {
        const h = truncateDigest(sha256(utf8(message(count))), bits);
        lastHash = h;
        const earlier = seen.get(h);
        if (earlier !== undefined) pair = { first: message(earlier), second: message(count), hash: h };
        else seen.set(h, count);
        count++;
      }
      return pair !== null;
    },
    forEachHash(visit) {
      seen.forEach((_, h) => visit(h));
    },
  };
}

export interface PreimageSearch {
  readonly bits: number;
  readonly target: number;
  readonly count: number;
  /** A message whose truncated hash equals the target, once found. */
  readonly found: string | null;
  readonly lastHash: number | null;
  message(i: number): string;
  step(n: number): boolean;
}

/**
 * A preimage search on b-bit truncated SHA-256: try messages until one hits a fixed target.
 * Every try is a fresh chance of 2⁻ᵇ, so the expected work is 2ᵇ, the square of the collision cost.
 */
export function preimageSearch(bits: number, target: number, seed: number): PreimageSearch | null {
  if (!Number.isInteger(bits) || bits < 1 || bits > MAX_TRUNCATED_BITS) return null;
  if (!Number.isInteger(target) || target < 0 || target >= 2 ** bits) return null;
  const tag = runTag(seed);
  const message = (i: number) => `run ${tag}, guess ${i}`;
  let count = 0;
  let lastHash: number | null = null;
  let found: string | null = null;
  return {
    bits,
    target,
    get count() {
      return count;
    },
    get found() {
      return found;
    },
    get lastHash() {
      return lastHash;
    },
    message,
    step(n: number) {
      for (let j = 0; j < n && found === null; j++) {
        const m = message(count);
        const h = truncateDigest(sha256(utf8(m)), bits);
        lastHash = h;
        count++;
        if (h === target) found = m;
      }
      return found !== null;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Yuval’s attack: a meaningful collision
// ---------------------------------------------------------------------------------------------

/** A contract: fixed text and slots where either of two phrasings may be used. */
export type ContractPart = string | readonly [string, string];

const CONTRACT_SLOTS = (item: string, price: string): ContractPart[] => [
  ['This', 'The present'],
  ' agreement ',
  ['is made', 'is entered into'],
  ' on ',
  ['1 March 2027', 'the first of March 2027'],
  ' between Alice (',
  ['the seller', '“the Seller”'],
  ') and Eve (',
  ['the buyer', '“the Buyer”'],
  '). Alice ',
  ['agrees to', 'will'],
  ' sell ',
  ['to Eve', 'to the buyer'],
  ' ',
  item,
  ' for ',
  price,
  '.',
  [' ', '  '],
  ['Payment', 'The full price'],
  ' ',
  ['is due', 'must be paid'],
  ' ',
  ['within', 'no later than'],
  ' ',
  ['30', 'thirty'],
  ' days',
  [' of', ' after'],
  ' ',
  ['signing', 'the date of signing'],
  '.',
  [' ', '  '],
  ['Both', 'The two'],
  ' parties ',
  ['agree', 'confirm'],
  ' that ',
  ['the', 'this'],
  ' sale ',
  ['is final', 'cannot be reversed'],
  [',', ''],
  ' and ',
  ['sign', 'put their names to'],
  ' it ',
  ['freely', 'of their own free will'],
  '.',
];

export const FAIR_CONTRACT: readonly ContractPart[] = CONTRACT_SLOTS('her old bicycle', '£500');
export const FRAUD_CONTRACT: readonly ContractPart[] = CONTRACT_SLOTS('her house and everything in it', '£500');

/** The number of two-way slots in a contract, so it has 2^slots variants. */
export function contractSlots(parts: readonly ContractPart[]): number {
  return parts.filter((p) => typeof p !== 'string').length;
}

/**
 * The variant numbered `index`: bit j of the index (least significant first) picks the phrasing of
 * slot j. Returns the pieces, each marked fixed or variable, and which option was used.
 */
export function contractVariant(
  parts: readonly ContractPart[],
  index: number,
): { text: string; pieces: { text: string; slot: number | null; option: 0 | 1 }[] } {
  const pieces: { text: string; slot: number | null; option: 0 | 1 }[] = [];
  let slot = 0;
  for (const p of parts) {
    if (typeof p === 'string') pieces.push({ text: p, slot: null, option: 0 });
    else {
      const option = (Math.floor(index / 2 ** slot) % 2) as 0 | 1;
      pieces.push({ text: p[option], slot, option });
      slot++;
    }
  }
  return { text: pieces.map((p) => p.text).join(''), pieces };
}

export interface MeaningfulCollision {
  readonly bits: number;
  /** Variants hashed of each contract (the fair and the fraudulent one alternate). */
  readonly fairCount: number;
  readonly fraudCount: number;
  readonly found: { fair: number; fraud: number; hash: number } | null;
  /** The variant indices tried most recently (−1 before the first). */
  readonly lastFair: number;
  readonly lastFraud: number;
  /** True when every variant has been tried without success. */
  readonly exhausted: boolean;
  step(n: number): boolean;
}

/**
 * Yuval’s birthday attack: hash variants of the fair and the fraudulent contract in turn, keeping a
 * table of each, until a fair variant and a fraudulent variant share a b-bit truncated hash. With t
 * variants of each there are t² cross pairs, so about 2^(b/2) of each are expected. Variants are
 * taken in a seeded random order so different seeds give different pairs.
 */
export function meaningfulCollision(bits: number, seed: number): MeaningfulCollision | null {
  if (!Number.isInteger(bits) || bits < 1 || bits > MAX_TRUNCATED_BITS) return null;
  const slots = Math.min(contractSlots(FAIR_CONTRACT), contractSlots(FRAUD_CONTRACT));
  const total = 2 ** slots;
  const rng = seededRng(seed);
  // An odd multiplier and an offset walk through every index below 2^slots exactly once.
  const mult = 2 * randomInt(rng, total / 2) + 1;
  const offset = randomInt(rng, total);
  // With at most 2²⁶ variants the product stays below 2⁵³, so this is exact.
  const order = (i: number) => (i * mult + offset) % total;
  const fair = new Map<number, number>();
  const fraud = new Map<number, number>();
  let fairCount = 0;
  let fraudCount = 0;
  let found: MeaningfulCollision['found'] = null;
  let lastFair = -1;
  let lastFraud = -1;
  const hashOf = (parts: readonly ContractPart[], index: number) =>
    truncateDigest(sha256(utf8(contractVariant(parts, index).text)), bits);
  return {
    bits,
    get fairCount() {
      return fairCount;
    },
    get fraudCount() {
      return fraudCount;
    },
    get found() {
      return found;
    },
    get lastFair() {
      return lastFair;
    },
    get lastFraud() {
      return lastFraud;
    },
    get exhausted() {
      return found === null && fairCount >= total && fraudCount >= total;
    },
    step(n: number) {
      for (let j = 0; j < n && !found; j++) {
        if (fairCount >= total && fraudCount >= total) break;
        if (fairCount <= fraudCount && fairCount < total) {
          const index = order(fairCount++);
          lastFair = index;
          const h = hashOf(FAIR_CONTRACT, index);
          const match = fraud.get(h);
          if (match !== undefined) found = { fair: index, fraud: match, hash: h };
          else if (!fair.has(h)) fair.set(h, index);
        } else {
          const index = order(fraudCount++);
          lastFraud = index;
          const h = hashOf(FRAUD_CONTRACT, index);
          const match = fair.get(h);
          if (match !== undefined) found = { fair: match, fraud: index, hash: h };
          else if (!fraud.has(h)) fraud.set(h, index);
        }
      }
      return found !== null;
    },
  };
}

/**
 * Sign a document by signing its b-bit fingerprint with textbook RSA: s = hᵈ mod n. (Real schemes
 * sign a full-width padded hash; the point here is that only the fingerprint is signed.)
 */
export function signFingerprint(text: string, bits: number, key: RsaKey): bigint | null {
  const h = truncatedHash(utf8(text), bits);
  return h === null ? null : signNumber(BigInt(h), key);
}

/** Check a fingerprint signature against a document: sᵉ mod n must equal the document’s fingerprint. */
export function verifyFingerprint(text: string, bits: number, s: bigint, pub: RsaPublicKey): boolean {
  const h = truncatedHash(utf8(text), bits);
  const opened = openSignature(s, pub);
  return h !== null && opened !== null && opened === BigInt(h);
}

// ---------------------------------------------------------------------------------------------
// Inside SHA-256: one round and one schedule word, recomputed
// ---------------------------------------------------------------------------------------------

const rotr = (x: number, n: number) => ((x >>> n) | (x << (32 - n))) >>> 0;

const FIRST_64_PRIMES: number[] = (() => {
  const out: number[] = [];
  for (let n = 2; out.length < 64; n++) if (out.every((p) => n % p !== 0)) out.push(n);
  return out;
})();

/**
 * The round constants K₀…K₆₃: the first 32 bits of the fractional parts of the cube roots of the
 * first 64 primes (FIPS 180-4 §4.2.2). A double holds the cube root to about 50 bits, so the first
 * 32 bits of the fraction come out exactly; the tests check the result against the reference trace.
 */
export const SHA256_K: readonly number[] = FIRST_64_PRIMES.map((p) => {
  const c = Math.cbrt(p);
  return Math.floor((c - Math.floor(c)) * 2 ** 32) >>> 0;
});

export interface RoundDetail {
  /** Σ₁(e) = (e ⋙ 6) ⊕ (e ⋙ 11) ⊕ (e ⋙ 25) */
  bigSigma1: number;
  /** Ch(e, f, g) = (e ∧ f) ⊕ (¬e ∧ g): e chooses between f and g bit by bit. */
  ch: number;
  /** Σ₀(a) = (a ⋙ 2) ⊕ (a ⋙ 13) ⊕ (a ⋙ 22) */
  bigSigma0: number;
  /** Maj(a, b, c): the majority of the three bits in each position. */
  maj: number;
  k: number;
  w: number;
  /** T₁ = h + Σ₁(e) + Ch(e, f, g) + Kᵢ + Wᵢ */
  t1: number;
  /** T₂ = Σ₀(a) + Maj(a, b, c) */
  t2: number;
  /** The state after the round: new a = T₁ + T₂, new e = d + T₁, the rest shifted along. */
  after: number[];
}

/** Round i of the SHA-256 compression function applied to `before` = [a, …, h] with schedule word w. */
export function roundDetail(before: readonly number[], w: number, i: number): RoundDetail | null {
  if (before.length !== 8 || !Number.isInteger(i) || i < 0 || i > 63) return null;
  const [a, b, c, d, e, f, g, h] = before;
  const bigSigma1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
  const ch = ((e & f) ^ (~e & g)) >>> 0;
  const bigSigma0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
  const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
  const k = SHA256_K[i];
  const t1 = (h + (bigSigma1 >>> 0) + ch + k + w) >>> 0;
  const t2 = ((bigSigma0 >>> 0) + maj) >>> 0;
  return {
    bigSigma1: bigSigma1 >>> 0,
    ch,
    bigSigma0: bigSigma0 >>> 0,
    maj,
    k,
    w,
    t1,
    t2,
    after: [(t1 + t2) >>> 0, a, b, c, (d + t1) >>> 0, e, f, g],
  };
}

export interface ScheduleDetail {
  /** Indices of the four earlier words used: i−2, i−7, i−15, i−16. */
  sources: [number, number, number, number];
  /** σ₁(Wᵢ₋₂) = (x ⋙ 17) ⊕ (x ⋙ 19) ⊕ (x ≫ 10) */
  smallSigma1: number;
  /** σ₀(Wᵢ₋₁₅) = (x ⋙ 7) ⊕ (x ⋙ 18) ⊕ (x ≫ 3) */
  smallSigma0: number;
  value: number;
}

/** How schedule word i (16 ≤ i ≤ 63) is built from four earlier words; null for i < 16. */
export function scheduleDetail(schedule: readonly number[], i: number): ScheduleDetail | null {
  if (!Number.isInteger(i) || i < 16 || i > 63 || schedule.length < i) return null;
  const x2 = schedule[i - 2];
  const x15 = schedule[i - 15];
  const smallSigma1 = (rotr(x2, 17) ^ rotr(x2, 19) ^ (x2 >>> 10)) >>> 0;
  const smallSigma0 = (rotr(x15, 7) ^ rotr(x15, 18) ^ (x15 >>> 3)) >>> 0;
  return {
    sources: [i - 2, i - 7, i - 15, i - 16],
    smallSigma1,
    smallSigma0,
    value: (smallSigma1 + schedule[i - 7] + smallSigma0 + schedule[i - 16]) >>> 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Length extension
// ---------------------------------------------------------------------------------------------

export interface Forgery {
  /** The padding SHA-256 added after secret ‖ message, which becomes part of the forged message. */
  glue: Uint8Array;
  /** knownMessage ‖ glue ‖ extension: what Eve sends (the server prepends the secret). */
  message: Uint8Array;
  /** The eight state words read straight out of the known MAC. */
  state: number[];
  /** Bytes the hash has processed before the extension: secret, message and glue (a multiple of 64). */
  prefixLength: number;
  /** SHA-256 carried on from that state over the extension: the forged MAC. */
  mac: Uint8Array;
}

/**
 * Forge a MAC for knownMessage ‖ glue ‖ extension from the MAC of knownMessage alone, guessing that
 * the secret is `secretLength` bytes long. Null when the inputs are malformed.
 */
export function lengthExtensionForge(
  knownMac: Uint8Array,
  knownMessage: Uint8Array,
  secretLength: number,
  extension: Uint8Array,
): Forgery | null {
  if (knownMac.length !== 32 || !Number.isInteger(secretLength) || secretLength < 0) return null;
  const glue = sha256Padding(secretLength + knownMessage.length);
  const prefixLength = secretLength + knownMessage.length + glue.length;
  const state = digestToState(knownMac);
  return {
    glue,
    message: concatBytes(knownMessage, glue, extension),
    state,
    prefixLength,
    mac: sha256Continue(state, prefixLength, extension),
  };
}

export interface MacServer {
  /** The naive tag SHA-256(secret ‖ message). */
  mac(message: Uint8Array): Uint8Array;
  verify(message: Uint8Array, tag: Uint8Array): boolean;
  /** HMAC-SHA-256 keyed with the same secret. */
  hmac(message: Uint8Array): Uint8Array;
  hmacVerify(message: Uint8Array, tag: Uint8Array): boolean;
}

/** A toy server holding `secret`, signing requests with either MAC. */
export function createMacServer(secret: Uint8Array): MacServer {
  const key = secret.slice();
  const mac = (m: Uint8Array) => sha256(concatBytes(key, m));
  const hmac = (m: Uint8Array) => hmacSha256(key, m);
  return {
    mac,
    verify: (m, tag) => tag.length === 32 && bytesEqual(mac(m), tag),
    hmac,
    hmacVerify: (m, tag) => tag.length === 32 && bytesEqual(hmac(m), tag),
  };
}

/**
 * How the toy server reads a request such as "user=alice&amount=10": fields split on "&" and "=",
 * bytes taken as Latin-1, and a repeated field keeps its last value.
 */
export function parseRequest(message: Uint8Array): Record<string, string> {
  const text = Array.from(message, (b) => String.fromCharCode(b)).join('');
  const out: Record<string, string> = {};
  for (const field of text.split('&')) {
    const eq = field.indexOf('=');
    if (eq <= 0) continue;
    out[field.slice(0, eq)] = field.slice(eq + 1);
  }
  return out;
}

/** Bytes as text with anything outside printable ASCII written \xNN, for showing forged messages. */
export function escapeBytes(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => (b >= 0x20 && b < 0x7f && b !== 0x5c ? String.fromCharCode(b) : `\\x${b.toString(16).padStart(2, '0')}`)).join('');
}
