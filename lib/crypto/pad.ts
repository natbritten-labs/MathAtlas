/**
 * The one-time pad, Shannon's perfect secrecy, and the two-time pad attack.
 *
 *  - The pad itself, on letters (add the key mod 26, as Vernam and Mauborgne did on teleprinter
 *    letters) or on bytes (XOR): `padEncrypt`, `padDecrypt`, `randomPad`, and `keyForPlaintext`, the
 *    key that would "decrypt" a ciphertext to any message of the same length.
 *  - A tiny exact world of two-letter messages for Shannon's theorem: a prior over all 676 messages,
 *    four ciphers (one-time pad, Caesar, a biased key, a key from a 16-value seed), and by enumeration
 *    the posterior P(M = m | C = c), the distribution of ciphertexts and the mutual information I(M; C).
 *  - The automatic two-time pad attack: two messages of capital letters and spaces encrypted with the
 *    same byte pad leave c₁ ⊕ c₂ = m₁ ⊕ m₂. A beam search over pairs of characters, scored by a
 *    character four-gram model of English trained on `TRAINING_CORPUS`, separates the two texts.
 */
import { TRAINING_CORPUS, lettersOnly } from './english';
import { type Rng, randomInt } from './random';

// ---------------------------------------------------------------------------------------------
// The pad
// ---------------------------------------------------------------------------------------------

/** Letters (symbols 0–25, added mod 26) or bytes (0–255, combined with XOR). */
export type PadKind = 'letters' | 'bytes';

const MODULUS: Record<PadKind, number> = { letters: 26, bytes: 256 };

function inRange(values: ArrayLike<number>, kind: PadKind): boolean {
  const m = MODULUS[kind];
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isInteger(v) || v < 0 || v >= m) return false;
  }
  return true;
}

/**
 * Encrypt with a pad: letters cᵢ = (mᵢ + kᵢ) mod 26, bytes cᵢ = mᵢ ⊕ kᵢ. Only the first `message.length`
 * symbols of the key are used. Null if the key is shorter than the message or a symbol is out of range.
 */
export function padEncrypt(message: ArrayLike<number>, key: ArrayLike<number>, kind: PadKind): Uint8Array | null {
  if (key.length < message.length || !inRange(message, kind) || !inRange(key, kind)) return null;
  const out = new Uint8Array(message.length);
  for (let i = 0; i < message.length; i++) {
    out[i] = kind === 'letters' ? (message[i] + key[i]) % 26 : message[i] ^ key[i];
  }
  return out;
}

/** Decrypt with a pad: letters mᵢ = (cᵢ − kᵢ) mod 26, bytes mᵢ = cᵢ ⊕ kᵢ. Null as for `padEncrypt`. */
export function padDecrypt(ciphertext: ArrayLike<number>, key: ArrayLike<number>, kind: PadKind): Uint8Array | null {
  if (key.length < ciphertext.length || !inRange(ciphertext, kind) || !inRange(key, kind)) return null;
  const out = new Uint8Array(ciphertext.length);
  for (let i = 0; i < ciphertext.length; i++) {
    out[i] = kind === 'letters' ? (ciphertext[i] - key[i] + 26) % 26 : ciphertext[i] ^ key[i];
  }
  return out;
}

/**
 * The key that turns `ciphertext` into `desired`: letters kᵢ = (cᵢ − pᵢ) mod 26, bytes kᵢ = cᵢ ⊕ pᵢ. Every
 * message of the right length has exactly one such key, which is why a one-time pad ciphertext rules
 * nothing out. Null if the lengths differ or a symbol is out of range.
 */
export function keyForPlaintext(ciphertext: ArrayLike<number>, desired: ArrayLike<number>, kind: PadKind): Uint8Array | null {
  if (ciphertext.length !== desired.length || !inRange(ciphertext, kind) || !inRange(desired, kind)) return null;
  const out = new Uint8Array(ciphertext.length);
  for (let i = 0; i < ciphertext.length; i++) {
    out[i] = kind === 'letters' ? (ciphertext[i] - desired[i] + 26) % 26 : ciphertext[i] ^ desired[i];
  }
  return out;
}

/** A pad of `length` uniformly random symbols (letters 0–25 or bytes) from a seeded generator. */
export function randomPad(rng: Rng, length: number, kind: PadKind): Uint8Array {
  const n = Math.max(0, Math.floor(length));
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = randomInt(rng, MODULUS[kind]);
  return out;
}

/** Letter indices 0–25 of the letters of a text (case and accents ignored, everything else dropped). */
export function textToLetters(text: string): Uint8Array {
  const letters = lettersOnly(text);
  const out = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++) out[i] = letters.charCodeAt(i) - 65;
  return out;
}

/** Letter indices 0–25 back to capital letters (anything else becomes "?"). */
export function lettersToText(letters: ArrayLike<number>): string {
  let s = '';
  for (let i = 0; i < letters.length; i++) {
    const v = letters[i];
    s += v >= 0 && v < 26 ? String.fromCharCode(65 + v) : '?';
  }
  return s;
}

/** log₁₀ of the number of possible messages of `length` symbols: length × log₁₀ 26 or length × log₁₀ 256. */
export function messageCountLog10(length: number, kind: PadKind): number {
  return Math.max(0, length) * Math.log10(MODULUS[kind]);
}

/**
 * Fit a phrase to exactly `length` letters: letters only, cut if too long, padded with X if too short
 * (the old cipher clerk's filler). Reports which happened.
 */
export function fitLetters(text: string, length: number): { letters: Uint8Array; padded: boolean; cut: boolean } {
  const raw = textToLetters(text);
  const n = Math.max(0, length);
  const out = new Uint8Array(n).fill(23); // X
  out.set(raw.subarray(0, n));
  return { letters: out, padded: raw.length < n, cut: raw.length > n };
}

/** Fit bytes to exactly `length`: cut if too long, padded with spaces (0x20) if too short. */
export function fitBytes(bytes: Uint8Array, length: number): { bytes: Uint8Array; padded: boolean; cut: boolean } {
  const n = Math.max(0, length);
  const out = new Uint8Array(n).fill(0x20);
  out.set(bytes.subarray(0, n));
  return { bytes: out, padded: bytes.length < n, cut: bytes.length > n };
}

/** Phrases Eve might suspect, fitted to the intercepted length to show that every one of them is possible. */
export const SUSPECT_PHRASES: readonly string[] = [
  'ATTACK AT DAWN',
  'RETREAT AT NOON',
  'ALL IS WELL',
  'HOLD THE BRIDGE',
  'THE EAGLE HAS LANDED',
  'SELL EVERYTHING NOW',
  'MEET ME AT THE OLD MILL',
  'THE PACKAGE IS SAFE',
  'ABORT THE MISSION',
  'BUY MORE BREAD AND MILK',
  'HAPPY BIRTHDAY',
  'NOTHING TO REPORT',
  'THE TREATY IS SIGNED',
  'SEND REINFORCEMENTS',
  'THE CAKE IS IN THE OVEN',
  'I WILL BE LATE TONIGHT',
];

// ---------------------------------------------------------------------------------------------
// Shannon's perfect secrecy on two-letter messages
// ---------------------------------------------------------------------------------------------

/** Number of two-letter messages (and ciphertexts): 26 × 26. */
export const TOY_SIZE = 676;

/** Index of a two-letter message: 26 × first + second. Null unless the text is exactly two letters A–Z. */
export function toyIndex(text: string): number | null {
  if (!/^[A-Za-z]{2}$/.test(text)) return null;
  const t = text.toUpperCase();
  return (t.charCodeAt(0) - 65) * 26 + (t.charCodeAt(1) - 65);
}

/** The two letters of message (or ciphertext) number m. */
export function toyName(m: number): string {
  return String.fromCharCode(65 + Math.floor(m / 26)) + String.fromCharCode(65 + (m % 26));
}

/** One key of a toy cipher: shift the first letter by `s1`, the second by `s2`, chosen with probability `p`. */
export interface ToyKey {
  s1: number;
  s2: number;
  p: number;
}

export type ToyCipherId = 'otp' | 'caesar' | 'biased' | 'seeded';

export interface ToyCipher {
  id: ToyCipherId;
  /** The keys with nonzero probability; the probabilities sum to 1. */
  keys: ToyKey[];
}

/**
 * The four ciphers of the two-letter world. All shift each letter by a key letter; they differ in which
 * keys are possible:
 *  - otp: two independent uniform key letters, all 676 keys equally likely (a one-time pad);
 *  - caesar: one uniform shift used for both letters (a key shorter than the message, reused): 26 keys;
 *  - biased: two independent key letters from a bad generator that only ever outputs A–M: 169 keys;
 *  - seeded: a pad stretched from a 4-bit seed s, shifts (5s + 3, 7s + 11) mod 26: 16 keys.
 */
export function toyCipher(id: ToyCipherId): ToyCipher {
  const keys: ToyKey[] = [];
  if (id === 'otp') {
    for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) keys.push({ s1: a, s2: b, p: 1 / 676 });
  } else if (id === 'caesar') {
    for (let a = 0; a < 26; a++) keys.push({ s1: a, s2: a, p: 1 / 26 });
  } else if (id === 'biased') {
    for (let a = 0; a < 13; a++) for (let b = 0; b < 13; b++) keys.push({ s1: a, s2: b, p: 1 / 169 });
  } else {
    for (let s = 0; s < 16; s++) keys.push({ s1: (5 * s + 3) % 26, s2: (7 * s + 11) % 26, p: 1 / 16 });
  }
  return { id, keys };
}

/** Encrypt two-letter message m with a key. */
export function toyEncrypt(m: number, key: ToyKey): number {
  const a = (Math.floor(m / 26) + key.s1) % 26;
  const b = ((m % 26) + key.s2) % 26;
  return a * 26 + b;
}

/** Decrypt two-letter ciphertext c with a key. */
export function toyDecrypt(c: number, key: ToyKey): number {
  const a = (Math.floor(c / 26) - key.s1 + 26) % 26;
  const b = ((c % 26) - key.s2 + 26) % 26;
  return a * 26 + b;
}

/** The number of keys of the cipher that encrypt message m to ciphertext c (an exact count). */
export function keyCount(cipher: ToyCipher, m: number, c: number): number {
  let n = 0;
  for (const k of cipher.keys) if (toyEncrypt(m, k) === c) n++;
  return n;
}

/** The named messages whose prior the reader sets. */
export const TOY_WORDS = ['NO', 'GO', 'OK'] as const;

/**
 * A prior over the 676 messages: weight `words[i]` for TOY_WORDS[i] and `rest` spread evenly over the
 * other 673 messages, normalised to sum to 1. Null if every weight is zero (or any is negative or not finite).
 */
export function toyPrior(words: readonly number[], rest: number): Float64Array | null {
  const all = [...words, rest];
  if (all.some((w) => !Number.isFinite(w) || w < 0)) return null;
  const total = all.reduce((s, w) => s + w, 0);
  if (total <= 0) return null;
  const prior = new Float64Array(TOY_SIZE);
  const named = TOY_WORDS.map((w) => toyIndex(w)!);
  const others = TOY_SIZE - named.length;
  for (let m = 0; m < TOY_SIZE; m++) prior[m] = rest / others / total;
  named.forEach((m, i) => (prior[m] = (words[i] ?? 0) / total));
  return prior;
}

/** P(C = c) for every ciphertext c, given the prior and the cipher. */
export function ciphertextDistribution(prior: ArrayLike<number>, cipher: ToyCipher): Float64Array {
  const pc = new Float64Array(TOY_SIZE);
  for (let m = 0; m < TOY_SIZE; m++) {
    const pm = prior[m];
    if (pm <= 0) continue;
    for (const k of cipher.keys) pc[toyEncrypt(m, k)] += pm * k.p;
  }
  return pc;
}

/**
 * Bayes' rule by enumeration: P(M = m | C = c) ∝ P(M = m) × Σ P(K = k) over the keys k with E_k(m) = c.
 * Null if this ciphertext cannot occur (probability zero under the prior and the cipher).
 */
export function posteriorAfterCiphertext(prior: ArrayLike<number>, cipher: ToyCipher, c: number): Float64Array | null {
  const post = new Float64Array(TOY_SIZE);
  if (!Number.isInteger(c) || c < 0 || c >= TOY_SIZE) return null;
  for (const k of cipher.keys) {
    const m = toyDecrypt(c, k);
    post[m] += prior[m] * k.p;
  }
  let total = 0;
  for (let m = 0; m < TOY_SIZE; m++) total += post[m];
  if (!(total > 0)) return null;
  for (let m = 0; m < TOY_SIZE; m++) post[m] /= total;
  return post;
}

/** Keys (of nonzero probability) that decrypt c to a message the prior allows. */
export function consistentKeys(prior: ArrayLike<number>, cipher: ToyCipher, c: number): number {
  let n = 0;
  for (const k of cipher.keys) if (prior[toyDecrypt(c, k)] > 0) n++;
  return n;
}

/** Shannon entropy in bits of a distribution (zero entries contribute nothing). */
export function entropyBits(p: ArrayLike<number>): number {
  let h = 0;
  for (let i = 0; i < p.length; i++) if (p[i] > 0) h -= p[i] * Math.log2(p[i]);
  return h;
}

/**
 * The mutual information I(M; C) in bits: how much, on average, seeing the ciphertext tells Eve about the
 * message. I(M; C) = Σ P(m, c) log₂ [P(m, c) / (P(m) P(c))]. Zero exactly when M and C are independent:
 * perfect secrecy.
 */
export function mutualInformation(prior: ArrayLike<number>, cipher: ToyCipher): number {
  const pc = ciphertextDistribution(prior, cipher);
  let info = 0;
  const joint = new Float64Array(TOY_SIZE);
  for (let m = 0; m < TOY_SIZE; m++) {
    const pm = prior[m];
    if (pm <= 0) continue;
    joint.fill(0);
    for (const k of cipher.keys) joint[toyEncrypt(m, k)] += pm * k.p;
    for (let c = 0; c < TOY_SIZE; c++) {
      const j = joint[c];
      if (j > 0) info += j * Math.log2(j / (pm * pc[c]));
    }
  }
  // Rounding can leave a value like −1e−17 for an independent pair.
  return Math.max(0, info);
}

/** Draw a message from the prior and a key from the cipher, and encrypt: what Eve intercepts. */
export function interceptToy(rng: Rng, prior: ArrayLike<number>, cipher: ToyCipher): { m: number; key: ToyKey; c: number } {
  let u = rng();
  let m = TOY_SIZE - 1;
  for (let i = 0; i < TOY_SIZE; i++) {
    u -= prior[i];
    if (u < 0) {
      m = i;
      break;
    }
  }
  // Rounding may leave u ≥ 0 after the loop: take the last message with nonzero prior.
  if (u >= 0) for (let i = TOY_SIZE - 1; i >= 0; i--) if (prior[i] > 0) { m = i; break; }
  const key = cipher.keys[Math.min(cipher.keys.length - 1, randomInt(rng, cipher.keys.length))];
  return { m, key, c: toyEncrypt(m, key) };
}

// ---------------------------------------------------------------------------------------------
// The two-time pad: a language model and a beam search
// ---------------------------------------------------------------------------------------------

/** Symbols of the two-time pad messages: 0–25 are A–Z, 26 is the space. */
export const SPACE = 26;
const NSYM = 27;
/** Characters of context the language model looks back on (a four-gram model). */
const ORDER = 3;
const CTX_SIZE = NSYM ** ORDER;

/**
 * Text to symbols: capital letters A–Z (accents dropped, lower case raised) and single spaces. Any run of
 * other characters becomes one space; leading and trailing spaces are removed.
 */
export function toSymbols(text: string): Uint8Array {
  const cleaned = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]+/g, ' ')
    .trim();
  const out = new Uint8Array(cleaned.length);
  for (let i = 0; i < cleaned.length; i++) out[i] = cleaned[i] === ' ' ? SPACE : cleaned.charCodeAt(i) - 65;
  return out;
}

/** Symbols back to text (letters and spaces). */
export function symbolsToText(symbols: ArrayLike<number>): string {
  let s = '';
  for (let i = 0; i < symbols.length; i++) s += symbolChar(symbols[i]);
  return s;
}

/** One symbol as a character: A–Z or a space ("?" for anything else). */
export function symbolChar(s: number): string {
  return s === SPACE ? ' ' : s >= 0 && s < 26 ? String.fromCharCode(65 + s) : '?';
}

/** The ASCII byte of a symbol: 0x41–0x5a for A–Z, 0x20 for the space. */
export function symbolByte(s: number): number {
  return s === SPACE ? 0x20 : 0x41 + s;
}

/** Symbols to ASCII bytes, the form in which the messages are encrypted. */
export function symbolsToBytes(symbols: ArrayLike<number>): Uint8Array {
  return Uint8Array.from({ length: symbols.length }, (_, i) => symbolByte(symbols[i]));
}

const PAIRS_BY_XOR: [number, number][][] = (() => {
  const table: [number, number][][] = Array.from({ length: 256 }, () => []);
  for (let a = 0; a < NSYM; a++) for (let b = 0; b < NSYM; b++) table[symbolByte(a) ^ symbolByte(b)].push([a, b]);
  return table;
})();

/**
 * Every ordered pair of symbols (a, b) whose bytes XOR to x. A letter XOR a letter is below 0x20, a letter
 * XOR a space is 0x60 or more, and 0 means the two characters are equal (27 pairs).
 */
export function candidatePairs(x: number): readonly [number, number][] {
  return x >= 0 && x < 256 ? PAIRS_BY_XOR[x] : [];
}

interface LanguageModel {
  /** Natural-log probability of symbol s after the context (the last ORDER symbols in base 27, most recent in the lowest digit). */
  logProb(context: number, s: number): number;
}

let languageModel: LanguageModel | null = null;

/**
 * A character four-gram model of English over letters and spaces (three characters of context), trained on `TRAINING_CORPUS` (the
 * module's sample passages and extra prose), with Witten–Bell interpolation: the probability of a
 * symbol after a context mixes how often it followed that context with the estimate from one character
 * less of context, weighted by how many different symbols the context has been seen with. Unseen
 * contexts fall back all the way to single-symbol frequencies with add-one smoothing. Built once.
 */
function getLanguageModel(): LanguageModel {
  if (languageModel) return languageModel;
  const text = toSymbols(TRAINING_CORPUS);
  // counts[n] maps (context of n symbols) × 27 + symbol → count; totals[n] and types[n] per context.
  const counts: Map<number, number>[] = [];
  const totals: Map<number, number>[] = [];
  const types: Map<number, number>[] = [];
  for (let n = 0; n <= ORDER; n++) {
    counts.push(new Map());
    totals.push(new Map());
    types.push(new Map());
  }
  // Pad the start with spaces so the first characters have a context.
  const padded = new Uint8Array(text.length + ORDER);
  padded.fill(SPACE, 0, ORDER);
  padded.set(text, ORDER);
  for (let i = ORDER; i < padded.length; i++) {
    const s = padded[i];
    let ctx = 0;
    for (let n = 0; n <= ORDER; n++) {
      // Base 27 with the most recent symbol in the lowest digit, as `pushContext` builds it.
      if (n > 0) ctx = padded[i - n] * NSYM ** (n - 1) + ctx;
      const key = ctx * NSYM + s;
      const before = counts[n].get(key) ?? 0;
      counts[n].set(key, before + 1);
      totals[n].set(ctx, (totals[n].get(ctx) ?? 0) + 1);
      if (before === 0) types[n].set(ctx, (types[n].get(ctx) ?? 0) + 1);
    }
  }
  const unigramTotal = totals[0].get(0) ?? 0;
  const cache = new Map<number, number>();
  const prob = (context: number, s: number): number => {
    let p = ((counts[0].get(s) ?? 0) + 1) / (unigramTotal + NSYM);
    for (let n = 1; n <= ORDER; n++) {
      const ctx = context % NSYM ** n; // the n most recent symbols
      const total = totals[n].get(ctx);
      if (!total) continue;
      const t = types[n].get(ctx) ?? 0;
      const c = counts[n].get(ctx * NSYM + s) ?? 0;
      p = (c + t * p) / (total + t);
    }
    return p;
  };
  languageModel = {
    logProb(context: number, s: number): number {
      const key = context * NSYM + s;
      let v = cache.get(key);
      if (v === undefined) {
        v = Math.log(prob(context, s));
        cache.set(key, v);
      }
      return v;
    },
  };
  return languageModel;
}

/** The context after appending symbol s (oldest symbol dropped). */
const pushContext = (context: number, s: number) => (context * NSYM + s) % CTX_SIZE;
/** A context of ORDER spaces: the start of a message. */
const START_CONTEXT = (() => {
  let c = 0;
  for (let i = 0; i < ORDER; i++) c = pushContext(c, SPACE);
  return c;
})();

/**
 * Natural-log likelihood of a text (symbols) under the language model, per character: how English it
 * looks. Typical English is around −1.5 to −2; random letters and spaces about −5. Null for an empty text.
 */
export function languageScorePerChar(symbols: ArrayLike<number>): number | null {
  if (symbols.length === 0) return null;
  const lm = getLanguageModel();
  let ctx = START_CONTEXT;
  let total = 0;
  for (let i = 0; i < symbols.length; i++) {
    total += lm.logProb(ctx, symbols[i]);
    ctx = pushContext(ctx, symbols[i]);
  }
  return total / symbols.length;
}

interface PathNode {
  a: number;
  b: number;
  prev: PathNode | null;
}

interface BeamEntry {
  ctx1: number;
  ctx2: number;
  score: number;
  path: PathNode | null;
}

/** One hypothesis pair at a position, with its share of the beam's probability. */
interface PairWeight {
  a: number;
  b: number;
  weight: number;
}

/** The beam's current best reading of both messages, as far as it has got. */
export interface AttackReading {
  first: Uint8Array;
  second: Uint8Array;
  /** Per position: the share of the beam's probability that agrees with this reading there (0–1). */
  confidence: Float64Array;
  /** Natural-log score of the reading under the language model (both texts together). */
  score: number;
}

export interface TwoTimeAttack {
  /** Length of c₁ ⊕ c₂. */
  readonly length: number;
  /** Positions processed so far. */
  readonly position: number;
  readonly done: boolean;
  /** Hypotheses kept after the last step. */
  readonly beamSize: number;
  /** Total hypotheses scored so far (pairs tried × beam entries). */
  readonly scored: number;
  /** Process up to k more positions. */
  step(k: number): void;
  /** The best reading so far (positions 0 … position − 1). */
  reading(): AttackReading;
  /** The beam's alternatives at a processed position, aligned to the best reading, most likely first. */
  alternatives(pos: number, limit?: number): PairWeight[];
}

/**
 * The automatic two-time pad attack. `x` is c₁ ⊕ c₂, byte by byte, for two messages of capital letters
 * and spaces encrypted with the same pad. Left to right, every hypothesis (a pair of partial messages) is
 * extended by each pair of characters whose bytes XOR to xᵢ and scored by the language model on both
 * texts; the best `beamWidth` survive. Hypotheses that end in the same pair of contexts (in either
 * order: swapping the two messages leaves c₁ ⊕ c₂ unchanged) have the same future, so only the better is
 * kept. Recovery is therefore only ever up to which message is which.
 */
export function createTwoTimeAttack(x: Uint8Array, beamWidth = 200): TwoTimeAttack {
  const lm = getLanguageModel();
  const width = Math.max(1, Math.floor(beamWidth));
  let beam: BeamEntry[] = [{ ctx1: START_CONTEXT, ctx2: START_CONTEXT, score: 0, path: null }];
  let position = 0;
  let scored = 0;
  let cached: { reading: AttackReading; aligned: { a: Uint8Array; b: Uint8Array; w: number }[] } | null = null;

  const advance = () => {
    const xi = x[position];
    const pairs = candidatePairs(xi);
    const best = new Map<number, BeamEntry>();
    for (const e of beam) {
      for (const [a, b] of pairs) {
        const ctx1 = pushContext(e.ctx1, a);
        const ctx2 = pushContext(e.ctx2, b);
        const score = e.score + lm.logProb(e.ctx1, a) + lm.logProb(e.ctx2, b);
        scored++;
        const key = ctx1 <= ctx2 ? ctx1 * CTX_SIZE + ctx2 : ctx2 * CTX_SIZE + ctx1;
        const prev = best.get(key);
        if (!prev || score > prev.score) best.set(key, { ctx1, ctx2, score, path: { a, b, prev: e.path } });
      }
    }
    let next = Array.from(best.values());
    if (next.length === 0) {
      // A byte no pair of letters and spaces can produce: the messages contain other characters. Keep the
      // hypotheses going with a placeholder so the rest can still be read.
      next = beam.map((e) => ({ ...e, path: { a: -1, b: -1, prev: e.path } }));
    }
    next.sort((p, q) => q.score - p.score);
    if (next.length > width) next.length = width;
    beam = next;
    position++;
    cached = null;
  };

  const compute = () => {
    if (cached) return cached;
    const n = position;
    const unpack = (e: BeamEntry) => {
      const a = new Uint8Array(n);
      const b = new Uint8Array(n);
      let node = e.path;
      for (let i = n - 1; i >= 0 && node; i--, node = node.prev) {
        a[i] = node.a < 0 ? 255 : node.a;
        b[i] = node.b < 0 ? 255 : node.b;
      }
      return { a, b };
    };
    const top = beam[0];
    const { a: first, b: second } = unpack(top);
    const maxScore = top.score;
    let totalW = 0;
    const aligned = beam.map((e) => {
      const { a, b } = unpack(e);
      // Orient each hypothesis the way that agrees best with the leader.
      let same = 0;
      let swapped = 0;
      for (let i = 0; i < n; i++) {
        if (a[i] === first[i]) same++;
        if (b[i] === first[i]) swapped++;
      }
      const w = Math.exp(e.score - maxScore);
      totalW += w;
      return swapped > same ? { a: b, b: a, w } : { a, b, w };
    });
    for (const h of aligned) h.w /= totalW;
    const confidence = new Float64Array(n);
    for (const h of aligned) {
      for (let i = 0; i < n; i++) if (h.a[i] === first[i] && h.b[i] === second[i]) confidence[i] += h.w;
    }
    cached = { reading: { first, second, confidence, score: top.score }, aligned };
    return cached;
  };

  return {
    length: x.length,
    get position() {
      return position;
    },
    get done() {
      return position >= x.length;
    },
    get beamSize() {
      return beam.length;
    },
    get scored() {
      return scored;
    },
    step(k: number) {
      for (let i = 0; i < k && position < x.length; i++) advance();
    },
    reading() {
      return compute().reading;
    },
    alternatives(pos: number, limit = 5) {
      if (!Number.isInteger(pos) || pos < 0 || pos >= position) return [];
      const totals = new Map<number, number>();
      for (const h of compute().aligned) {
        const key = h.a[pos] * 256 + h.b[pos];
        totals.set(key, (totals.get(key) ?? 0) + h.w);
      }
      return Array.from(totals, ([key, weight]) => ({ a: Math.floor(key / 256), b: key % 256, weight }))
        .sort((p, q) => q.weight - p.weight)
        .slice(0, Math.max(0, limit));
    },
  };
}

/** Run the attack to the end in one go. */
export function solveTwoTimePad(x: Uint8Array, beamWidth = 200): AttackReading {
  const attack = createTwoTimeAttack(x, beamWidth);
  attack.step(x.length);
  return attack.reading();
}

/**
 * How much of both messages a reading recovers.
 *  - `recovered`: the fraction of the 2n characters found, position by position, whichever message they are
 *    attributed to. c₁ ⊕ c₂ says nothing about which character belongs to which message, and the search
 *    can switch the two streams where they cross over, so this is the fair measure of what was learned.
 *  - `strict`: the fraction right with one fixed assignment of the guesses to the messages (whichever of
 *    the two assignments scores better), so a mid-line switch counts against it.
 * Null for empty messages or unequal lengths.
 */
export function twoTimeAccuracy(
  guess1: ArrayLike<number>,
  guess2: ArrayLike<number>,
  true1: ArrayLike<number>,
  true2: ArrayLike<number>,
): { recovered: number; strict: number; swapped: boolean } | null {
  const n = true1.length;
  if (n === 0 || true2.length !== n || guess1.length !== n || guess2.length !== n) return null;
  let same = 0;
  let swapped = 0;
  let either = 0;
  for (let i = 0; i < n; i++) {
    const g1 = guess1[i];
    const g2 = guess2[i];
    const t1 = true1[i];
    const t2 = true2[i];
    if (g1 === t1) same++;
    if (g2 === t2) same++;
    if (g1 === t2) swapped++;
    if (g2 === t1) swapped++;
    // Size of the multiset intersection of {g1, g2} and {t1, t2}.
    if ((g1 === t1 && g2 === t2) || (g1 === t2 && g2 === t1)) either += 2;
    else if (g1 === t1 || g1 === t2 || g2 === t1 || g2 === t2) either += 1;
  }
  const strict = Math.max(same, swapped) / (2 * n);
  return { recovered: either / (2 * n), strict, swapped: swapped > same };
}

/**
 * Sentences for the two-time pad demo, capital letters and spaces, 60–90 characters. None of them is in
 * the training corpus, so the attack is tested on text the model has never seen.
 */
export const PAD_SENTENCES: readonly string[] = [
  'THE COURIER WILL ARRIVE AT THE NORTH GATE SHORTLY BEFORE MIDNIGHT ON FRIDAY',
  'PLEASE BURN THIS LETTER AS SOON AS YOU HAVE READ IT AND TELL NOBODY WHAT IT SAYS',
  'OUR FRIEND IN THE EMBASSY HAS AGREED TO PASS THE PAPERS TO US NEXT WEEK',
  'THE SHIP LEAVES THE HARBOUR AT FIRST LIGHT WITH ALL OF THE CARGO ON BOARD',
  'WE HAVE NOT HEARD FROM THE OTHER TEAM FOR THREE DAYS AND FEAR THE WORST',
  'BRING THE MAPS AND AS MUCH MONEY AS YOU CAN CARRY WHEN YOU COME TO THE HOUSE',
  'THE MEETING IN THE OLD CHURCH HAS BEEN MOVED TO THE FOLLOWING SUNDAY MORNING',
  'THERE IS A GUARD AT THE BRIDGE NOW SO TAKE THE LONG ROAD THROUGH THE FOREST',
  'TELL YOUR BROTHER THAT THE TRAIN TICKETS ARE IN THE DRAWER OF THE KITCHEN TABLE',
  'THE NEW CODE BOOKS WILL BE SENT BY DIPLOMATIC BAG AT THE END OF THE MONTH',
  'IF THE WEATHER TURNS BAD WE WILL WAIT IN THE VILLAGE UNTIL THE STORM HAS PASSED',
  'SHE SAYS THE FACTORY IS MAKING TWICE AS MANY ENGINES AS IT DID LAST YEAR',
  'DO NOT USE THE TELEPHONE IN THE HOTEL BECAUSE WE BELIEVE THAT IT IS BEING HEARD',
  'THE DOCTOR HAS ASKED FOR MORE MEDICINE AND CLEAN WATER FOR THE CHILDREN',
];
