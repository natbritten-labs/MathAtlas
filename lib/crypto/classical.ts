/**
 * Classical ciphers and the attacks on them: the Caesar shift, simple substitution, and a hill-climbing
 * solver that breaks substitution using a quadgram model of English.
 *
 * Conventions: only the 26 letters A–Z (either case) are enciphered; case is kept and everything else
 * (spaces, punctuation, digits, accented letters) passes through unchanged. A substitution key is a
 * string of 26 distinct upper-case letters: key[i] is the ciphertext letter for plaintext letter i
 * (key[0] replaces A). `invertKey` turns an encryption key into the decryption key.
 */

import { ALPHABET, ENGLISH_BY_FREQUENCY, chiSquaredEnglish, letterCounts, letterIndices, quadgramScore, quadgramTable } from './english';
import { seededRng, shuffle, type Rng } from './random';

/** Apply a map of the 26 letters to every A–Z letter of a text, keeping case. */
function mapLetters(text: string, map: (i: number) => number): string {
  let out = '';
  for (let k = 0; k < text.length; k++) {
    const code = text.charCodeAt(k);
    if (code >= 65 && code <= 90) out += String.fromCharCode(65 + map(code - 65));
    else if (code >= 97 && code <= 122) out += String.fromCharCode(97 + map(code - 97));
    else out += text[k];
  }
  return out;
}

const mod26 = (x: number) => ((x % 26) + 26) % 26;

/** The Caesar cipher: every letter moves `shift` places along the alphabet (x ↦ x + shift mod 26). Decrypt with −shift. */
export function caesar(text: string, shift: number): string {
  const k = mod26(Math.round(Number.isFinite(shift) ? shift : 0));
  return mapLetters(text, (i) => (i + k) % 26);
}

export interface CaesarCandidate {
  /** The shift tried: the decryption is caesar(ciphertext, −shift). */
  shift: number;
  /** The decrypted text for this shift. */
  text: string;
  /** Chi-squared of its letter counts against English (smaller is more English-like). */
  chiSquared: number;
  /** Its quadgram score (larger is more English-like). */
  quadgram: number;
  /** 1 for the best fit by chi-squared, 26 for the worst. */
  chiRank: number;
  /** 1 for the best fit by quadgram score, 26 for the worst. */
  quadgramRank: number;
}

/**
 * Break a Caesar cipher by trying all 26 shifts. Returns every candidate, best chi-squared first, with
 * both scores and both rankings. Null if the ciphertext has no letters.
 */
export function crackCaesar(ciphertext: string): CaesarCandidate[] | null {
  const counts = letterCounts(ciphertext);
  if (counts.every((c) => c === 0)) return null;
  const candidates = Array.from({ length: 26 }, (_, shift) => {
    // Decrypting by `shift` moves the count of ciphertext letter (i + shift) to plaintext letter i.
    const shifted = counts.map((_, i) => counts[(i + shift) % 26]);
    const text = caesar(ciphertext, -shift);
    return { shift, text, chiSquared: chiSquaredEnglish(shifted), quadgram: quadgramScore(text), chiRank: 0, quadgramRank: 0 };
  });
  [...candidates].sort((a, b) => b.quadgram - a.quadgram || a.shift - b.shift).forEach((c, r) => (c.quadgramRank = r + 1));
  const byChi = [...candidates].sort((a, b) => a.chiSquared - b.chiSquared || a.shift - b.shift);
  byChi.forEach((c, r) => (c.chiRank = r + 1));
  return byChi;
}

/** A substitution key: 26 distinct letters A–Z; key[i] is the ciphertext letter for plaintext letter i. */
export type SubstitutionKey = string;

/** True if `key` is a permutation of the 26 upper-case letters. */
export function isValidKey(key: string): boolean {
  return key.length === 26 && new Set(key).size === 26 && /^[A-Z]{26}$/.test(key);
}

/** A uniformly random substitution key. */
export function randomKey(rng: Rng): SubstitutionKey {
  return shuffle(rng, ALPHABET.split('')).join('');
}

/**
 * The classic keyword key: the keyword's letters with repeats removed, then the rest of the alphabet in
 * order. keyFromKeyword('ZEBRAS') = ZEBRASCDFGHIJKLMNOPQTUVWXY. Non-letters are ignored; an empty
 * keyword gives the plain alphabet.
 */
export function keyFromKeyword(word: string): SubstitutionKey {
  const seen = new Set<string>();
  let key = '';
  for (const c of (word.toUpperCase() + ALPHABET).replace(/[^A-Z]/g, '')) {
    if (!seen.has(c)) {
      seen.add(c);
      key += c;
    }
  }
  return key;
}

/** Encrypt (or, with an inverted key, decrypt) a text with a substitution key, keeping case and non-letters. */
export function applySubstitution(text: string, key: SubstitutionKey): string {
  const map = key.split('').map((c) => c.charCodeAt(0) - 65);
  return mapLetters(text, (i) => map[i]);
}

/** The inverse key: invertKey(key)[j] is the plaintext letter that `key` sends to letter j. */
export function invertKey(key: SubstitutionKey): SubstitutionKey {
  const inv = new Array<string>(26);
  for (let i = 0; i < 26; i++) inv[key.charCodeAt(i) - 65] = ALPHABET[i];
  return inv.join('');
}

/** The number of substitution keys, 26! = 403291461126605635584000000 ≈ 4.03 × 10²⁶. */
export function keyspaceSize(): bigint {
  let n = BigInt(1);
  for (let i = 2; i <= 26; i++) n *= BigInt(i);
  return n;
}

/** log₂ 26! ≈ 88.38: the keyspace measured in bits. */
export function keyspaceBits(): number {
  let bits = 0;
  for (let i = 2; i <= 26; i++) bits += Math.log2(i);
  return bits;
}

/**
 * The frequency-matching guess at a decryption key: the most common ciphertext letter is taken to be E,
 * the next T, and so on down ETAOINSHRDLCUMWFGYPBVKJXQZ (ties broken alphabetically). Returned as a
 * decryption key: result[j] is the plaintext guess for ciphertext letter j.
 */
export function frequencyKey(ciphertext: string): SubstitutionKey {
  const counts = letterCounts(ciphertext);
  const order = ALPHABET.split('')
    .map((c, j) => ({ j, n: counts[j] }))
    .sort((a, b) => b.n - a.n || a.j - b.j);
  const out = new Array<string>(26);
  order.forEach(({ j }, rank) => (out[j] = ENGLISH_BY_FREQUENCY[rank]));
  return out.join('');
}

/** Fraction of the letters of `guess` that equal the letters of `truth` in the same place (letters only, case ignored). Null if no letters. */
export function letterAccuracy(guess: string, truth: string): number | null {
  const g = letterIndices(guess);
  const t = letterIndices(truth);
  const n = Math.min(g.length, t.length);
  if (n === 0) return null;
  let right = 0;
  for (let i = 0; i < n; i++) if (g[i] === t[i]) right++;
  return right / n;
}

export interface SolverOptions {
  /** Trials without improvement before a climb counts as stuck and the solver restarts (default 2000). */
  patience?: number;
  /** Total swap trials after which the solver stops (default 100,000). */
  maxTrials?: number;
  /** Climbs that must reach the best score before the solver settles early (default 3, counting the first). */
  confirmations?: number;
}

interface SolverTrial {
  /** The two ciphertext letters whose decryptions were swapped (0–25). */
  a: number;
  b: number;
  /** Change in score the swap would make. */
  delta: number;
  accepted: boolean;
}

interface ScorePoint {
  trial: number;
  /** Score per quadgram of the current climb. */
  score: number;
}

export interface Solver {
  /** Do up to `n` swap trials (fewer if the solver settles). Returns true while there is more to do. */
  step(n: number): boolean;
  /** The current climb's decryption key: key[j] is the plaintext guess for ciphertext letter j. */
  readonly key: SubstitutionKey;
  /** The current climb's quadgram score (sum over the letters given). */
  readonly score: number;
  /** The best decryption key found in any climb, and its score. */
  readonly bestKey: SubstitutionKey;
  readonly bestScore: number;
  /** The ciphertext decrypted with the current climb's key, keeping case and non-letters. */
  readonly plaintext: string;
  readonly trials: number;
  readonly accepted: number;
  readonly restarts: number;
  /** Trial numbers at which a fresh climb began. */
  readonly restartAt: readonly number[];
  /** The current score per quadgram after every accepted swap (and at each restart). */
  readonly history: readonly ScorePoint[];
  readonly lastTrial: SolverTrial | null;
  /** True once the solver has stopped: confirmed its best key or used up its budget. */
  readonly settled: boolean;
  /** Number of quadgrams scored (letters − 3); 0 if the text is too short to solve. */
  readonly quadgrams: number;
}

const HISTORY_LIMIT = 4000;

/**
 * A hill-climbing solver for simple substitution, run a few trials at a time so a page can animate it.
 *
 * It starts from the frequency-matching key. Each trial swaps the decryptions of two ciphertext letters
 * and keeps the swap if the quadgram score of the decryption rises. When `patience` trials pass without
 * a rise, the climb is stuck at a peak; the solver remembers the best key so far and starts a new climb
 * from a random key. It settles when `confirmations` climbs have reached the same best score (the peak
 * looks like the summit) or after `maxTrials` trials. After settling, the current key is the best key.
 */
export function createSolver(ciphertext: string, seed: number, options: SolverOptions = {}): Solver {
  const patience = options.patience ?? 2000;
  const maxTrials = options.maxTrials ?? 100000;
  const needed = options.confirmations ?? 3;
  const rng = seededRng(seed);
  const table = quadgramTable();
  const cipher = letterIndices(ciphertext);
  const n = cipher.length;
  const quadgrams = Math.max(0, n - 3);

  // A trial rescores the whole decryption: n table lookups.
  const key = new Uint8Array(26);
  const plain = new Uint8Array(n);
  const scoreOf = (k: Uint8Array) => {
    for (let i = 0; i < n; i++) plain[i] = k[cipher[i]];
    let s = 0;
    for (let i = 0; i + 3 < n; i++) s += table[((plain[i] * 26 + plain[i + 1]) * 26 + plain[i + 2]) * 26 + plain[i + 3]];
    return s;
  };

  const fromString = (s: string) => {
    for (let j = 0; j < 26; j++) key[j] = s.charCodeAt(j) - 65;
  };
  const toString = (k: Uint8Array) => Array.from(k, (x) => ALPHABET[x]).join('');

  fromString(frequencyKey(ciphertext));
  let score = scoreOf(key);
  let bestKey = toString(key);
  let bestScore = score;
  let trials = 0;
  let accepted = 0;
  let restarts = 0;
  let sinceImprovement = 0;
  // The best score of the climbs that have finished, and how many of them reached it.
  let finishedBest = -Infinity;
  let hits = 0;
  let settled = quadgrams < 1;
  let lastTrial: SolverTrial | null = null;
  const restartAt: number[] = [];
  const history: ScorePoint[] = [{ trial: 0, score: quadgrams ? score / quadgrams : 0 }];
  const record = () => {
    if (history.length >= HISTORY_LIMIT) {
      // Thin the history to every other point, keeping the latest.
      for (let i = 0; i < history.length / 2; i++) history[i] = history[2 * i];
      history.length = Math.floor(history.length / 2);
    }
    history.push({ trial: trials, score: score / quadgrams });
  };
  const endClimb = () => {
    if (score > finishedBest + 1e-6) {
      finishedBest = score;
      hits = 1;
    } else if (score > finishedBest - 1e-6) hits++;
    if (hits >= needed || trials >= maxTrials) {
      settled = true;
      fromString(bestKey);
      score = bestScore;
      record();
      return;
    }
    restarts++;
    restartAt.push(trials);
    fromString(randomKey(rng));
    score = scoreOf(key);
    sinceImprovement = 0;
    record();
  };

  const solver: Solver = {
    step(count: number) {
      for (let t = 0; t < count && !settled; t++) {
        const a = Math.floor(rng() * 26);
        let b = Math.floor(rng() * 25);
        if (b >= a) b++;
        const ka = key[a];
        key[a] = key[b];
        key[b] = ka;
        const s = scoreOf(key);
        trials++;
        const delta = s - score;
        if (delta > 0) {
          score = s;
          accepted++;
          sinceImprovement = 0;
          lastTrial = { a, b, delta, accepted: true };
          record();
        } else {
          key[b] = key[a];
          key[a] = ka;
          sinceImprovement++;
          lastTrial = { a, b, delta, accepted: false };
        }
        if (score > bestScore) {
          bestScore = score;
          bestKey = toString(key);
        }
        if (sinceImprovement >= patience || trials >= maxTrials) endClimb();
      }
      return !settled;
    },
    get key() {
      return toString(key);
    },
    get score() {
      return score;
    },
    get bestKey() {
      return bestKey;
    },
    get bestScore() {
      return bestScore;
    },
    get plaintext() {
      return applySubstitution(ciphertext, toString(key));
    },
    get trials() {
      return trials;
    },
    get accepted() {
      return accepted;
    },
    get restarts() {
      return restarts;
    },
    get restartAt() {
      return restartAt;
    },
    get history() {
      return history;
    },
    get lastTrial() {
      return lastTrial;
    },
    get settled() {
      return settled;
    },
    get quadgrams() {
      return quadgrams;
    },
  };
  return solver;
}
