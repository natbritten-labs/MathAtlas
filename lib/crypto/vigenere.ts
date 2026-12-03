/**
 * The Vigenère cipher and the classic attacks on it.
 *
 *  - `vigenere(text, key, decrypt?)`: shift each letter by the next letter of a repeating keyword
 *    (A = 0, B = 1, …). Only A–Z advance the key; case is kept and everything else passes through.
 *  - `repeatedFragments` and `kasiskiLengths`: Kasiski's method. A fragment of ciphertext that repeats is
 *    usually the same plaintext under the same part of the key, so the gap between repeats is a multiple
 *    of the key length.
 *  - `averageIoCByLength`: Friedman's method. Write the ciphertext in L columns; when L is the key length
 *    (or a multiple) every column is one Caesar cipher and its index of coincidence is English (≈ 0.066),
 *    otherwise the columns mix alphabets and their IoC falls towards 1/26 ≈ 0.0385.
 *  - `friedmanEstimate`: the key length estimated from the IoC of the whole ciphertext.
 *  - `solveColumn`, `crackWithLength`, `crackVigenere`: with the length known, each column is a Caesar
 *    cipher, solved by chi-squared against English letter frequencies (`columnChiSquared`).
 *  - `vigenereTrial`: one encrypt-then-crack experiment with a random key, for the success-rate plot.
 *
 * Ciphertext analysis works on the letters only (`lettersOnly`): positions and distances count letters,
 * not characters.
 */

import { ALPHABET, ENGLISH_FREQUENCIES, letterCounts, lettersOnly, quadgramScore } from './english';
import { randomInt, type Rng } from './random';

const mod26 = (x: number) => ((x % 26) + 26) % 26;

/** Index of coincidence of English: Σ pᵢ² over the letter frequencies, ≈ 0.0655. */
export const ENGLISH_IOC: number = ENGLISH_FREQUENCIES.reduce((s, p) => s + p * p, 0);

/** Index of coincidence of uniformly random letters: 1/26 ≈ 0.0385. */
export const RANDOM_IOC = 1 / 26;

/** The shifts of a keyword's letters (A = 0, …, Z = 25); non-letters are ignored, accents dropped. */
export function keyShifts(key: string): number[] {
  return Array.from(lettersOnly(key), (c) => c.charCodeAt(0) - 65);
}

/**
 * Vigenère encryption (or decryption with `decrypt`): the i-th letter of the text is shifted by the
 * (i mod L)-th letter of the key. Only the letters A–Z advance the key; case is kept, and everything else
 * (spaces, punctuation, digits, accented letters, emoji) passes through unchanged. A key with no letters
 * leaves the text unchanged.
 */
export function vigenere(text: string, key: string, decrypt = false): string {
  const shifts = keyShifts(key);
  if (shifts.length === 0) return text;
  const sign = decrypt ? -1 : 1;
  let out = '';
  let j = 0;
  for (let k = 0; k < text.length; k++) {
    const code = text.charCodeAt(k);
    if (code >= 65 && code <= 90) {
      out += String.fromCharCode(65 + mod26(code - 65 + sign * shifts[j++ % shifts.length]));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCharCode(97 + mod26(code - 97 + sign * shifts[j++ % shifts.length]));
    } else out += text[k];
  }
  return out;
}

/** A random keyword of `length` letters. */
export function randomKeyword(rng: Rng, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(rng, 26)];
  return out;
}

/** The shortest keyword that repeats to give `key` ("ABAB" → "AB"); the cipher only depends on this. */
export function primitiveKey(key: string): string {
  const k = lettersOnly(key);
  for (let p = 1; p < k.length; p++) {
    if (k.length % p !== 0) continue;
    let ok = true;
    for (let i = p; i < k.length && ok; i++) if (k[i] !== k[i - p]) ok = false;
    if (ok) return k.slice(0, p);
  }
  return k;
}

/** The letters of a text written row by row into `length` columns: column c holds letters c, c + L, c + 2L, …. */
export function splitColumns(letters: string, length: number): string[] {
  const L = Math.max(1, Math.floor(length));
  const cols = Array.from({ length: L }, () => '');
  for (let i = 0; i < letters.length; i++) cols[i % L] += letters[i];
  return cols;
}

/** Index of coincidence of a string of upper-case letters (null below two letters). */
function iocOfLetters(letters: string): number | null {
  const n = letters.length;
  if (n < 2) return null;
  const counts = new Array<number>(26).fill(0);
  for (let i = 0; i < n; i++) counts[letters.charCodeAt(i) - 65]++;
  let pairs = 0;
  for (const c of counts) pairs += c * (c - 1);
  return pairs / (n * (n - 1));
}

export interface Fragment {
  /** The repeated letters. */
  text: string;
  /** Where each occurrence starts, counted in letters of the ciphertext (0-based). */
  positions: number[];
  /** Gaps between consecutive occurrences, in letters. */
  distances: number[];
}

/**
 * Kasiski's repeated fragments: every run of at least `minLen` letters that occurs more than once in the
 * ciphertext, with the distances between consecutive occurrences. Only maximal repeats are listed: a
 * fragment is dropped when all its occurrences extend by the same letter on the left or the right (it is
 * then part of a longer repeat). Sorted longest first, then most frequent, then earliest; at most `limit`.
 */
export function repeatedFragments(ciphertext: string, minLen = 3, limit = 200): Fragment[] {
  const letters = lettersOnly(ciphertext);
  const n = letters.length;
  const min = Math.max(2, Math.floor(minLen));
  const found: Fragment[] = [];
  // Grow repeats length by length; only substrings that repeat at length L can repeat at L + 1.
  let groups: number[][] = [];
  {
    const map = new Map<string, number[]>();
    for (let i = 0; i + min <= n; i++) {
      const s = letters.slice(i, i + min);
      const list = map.get(s);
      if (list) list.push(i);
      else map.set(s, [i]);
    }
    groups = [...map.values()].filter((g) => g.length > 1);
  }
  for (let len = min; groups.length > 0 && len <= n; len++) {
    const next: number[][] = [];
    for (const g of groups) {
      // Maximal unless every occurrence extends by the same letter on one side.
      const right = g.every((p) => p + len < n && letters[p + len] === letters[g[0] + len]);
      const left = g.every((p) => p > 0 && letters[p - 1] === letters[g[0] - 1]);
      if (!right && !left) {
        found.push({
          text: letters.slice(g[0], g[0] + len),
          positions: g,
          distances: g.slice(1).map((p, i) => p - g[i]),
        });
      }
      const byNext = new Map<string, number[]>();
      for (const p of g) {
        if (p + len >= n) continue;
        const c = letters[p + len];
        const list = byNext.get(c);
        if (list) list.push(p);
        else byNext.set(c, [p]);
      }
      for (const sub of byNext.values()) if (sub.length > 1) next.push(sub);
    }
    groups = next;
  }
  found.sort(
    (a, b) => b.text.length - a.text.length || b.positions.length - a.positions.length || a.positions[0] - b.positions[0],
  );
  return found.slice(0, Math.max(0, limit));
}

export interface KasiskiCandidate {
  length: number;
  /** How many of the distances this length divides. */
  divides: number;
  /** How many it would divide by chance if the distances were random: total / length. */
  chance: number;
  /** divides − chance: the evidence for this length (a factor of the true length divides by luck too). */
  excess: number;
}

/**
 * Candidate key lengths 2…maxLen scored by how many of the fragments' distances they divide, best first
 * (by excess over chance, then by count, then shorter). Empty if there are no distances.
 *
 * Why the excess: a factor of the key length (2 or 3 for a key of 6) divides every true distance and
 * also half or a third of the accidental ones, so raw counts favour small factors. Subtracting the
 * share a random distance would give (total / L) leaves the true length on top.
 */
export function kasiskiLengths(fragments: readonly Fragment[], maxLen = 20): KasiskiCandidate[] {
  const distances = fragments.flatMap((f) => f.distances);
  const total = distances.length;
  if (total === 0) return [];
  const out: KasiskiCandidate[] = [];
  for (let L = 2; L <= Math.max(2, Math.floor(maxLen)); L++) {
    let divides = 0;
    for (const d of distances) if (d % L === 0) divides++;
    const chance = total / L;
    out.push({ length: L, divides, chance, excess: divides - chance });
  }
  return out.sort((a, b) => b.excess - a.excess || b.divides - a.divides || a.length - b.length);
}

/** Prime factorisation of a positive integer as [prime, exponent] pairs (empty for 1 or less). */
export function factorise(n: number): [number, number][] {
  const out: [number, number][] = [];
  let m = Math.floor(n);
  if (!Number.isFinite(m) || m < 2) return out;
  for (let p = 2; p * p <= m; p++) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

export interface IoCRow {
  length: number;
  /** IoC of each column (null for a column of fewer than two letters). */
  columns: (number | null)[];
  /** Mean IoC over the columns that have one; null if none does. */
  average: number | null;
}

/** For each candidate length L = 1…maxLen, the IoC of each of the L columns and their average. */
export function averageIoCByLength(ciphertext: string, maxLen: number): IoCRow[] {
  const letters = lettersOnly(ciphertext);
  const rows: IoCRow[] = [];
  for (let L = 1; L <= Math.max(1, Math.floor(maxLen)); L++) {
    const columns = splitColumns(letters, L).map(iocOfLetters);
    const known = columns.filter((c): c is number => c !== null);
    rows.push({ length: L, columns, average: known.length ? known.reduce((s, c) => s + c, 0) / known.length : null });
  }
  return rows;
}

/**
 * The Friedman test: an estimate of the key length from the IoC of the whole ciphertext.
 *
 * Derivation. Let the ciphertext have N letters and a key of length L, so each column has about N/L
 * letters. Pick two different positions at random. With probability (N/L − 1)/(N − 1) they lie in the
 * same column, enciphered by the same shift, and then match with probability κₚ (the IoC of English);
 * otherwise they lie in different columns and match with probability about κᵣ = 1/26 (different shifts
 * scramble the alignment). So the observed IoC is
 *   κₒ ≈ [(N/L − 1) κₚ + (N − N/L) κᵣ] / (N − 1).
 * Solving for L:
 *   κₒ (N − 1) + κₚ − N κᵣ = (N/L)(κₚ − κᵣ),  so  L ≈ N (κₚ − κᵣ) / ((N − 1) κₒ − N κᵣ + κₚ).
 * Null when there are fewer than two letters or the text looks at least as flat as random letters (the
 * denominator is not positive), when the formula says only "longer than anything this text can show".
 * A text more repetitive than English would give L < 1; the estimate is then reported as 1.
 *
 * It is a rough guide: right on average, but the IoC of a few hundred letters is noisy and the formula
 * amplifies the noise, so a single estimate is often off by a factor of 1.5 and occasionally by 3 or more.
 */
export function friedmanEstimate(ciphertext: string): number | null {
  const letters = lettersOnly(ciphertext);
  const N = letters.length;
  const ko = iocOfLetters(letters);
  if (ko === null) return null;
  const denominator = (N - 1) * ko - N * RANDOM_IOC + ENGLISH_IOC;
  if (!(denominator > 0)) return null;
  const L = (N * (ENGLISH_IOC - RANDOM_IOC)) / denominator;
  return Number.isFinite(L) ? Math.max(1, L) : null;
}

export interface ColumnSolution {
  /** The best shift: the key letter is ALPHABET[shift]. Null for an empty column. */
  shift: number | null;
  /** Chi-squared against English of the column decrypted with each shift 0…25 (smaller is better). */
  chi: number[];
}

/** The letters rarer than 1% in English (J, K, Q, V, X, Z), pooled into one bin by `columnChiSquared`. */
const RARE: readonly boolean[] = ENGLISH_FREQUENCIES.map((f) => f < 0.01);
const RARE_FREQUENCY = ENGLISH_FREQUENCIES.reduce((s, f, i) => (RARE[i] ? s + f : s), 0);

/**
 * Chi-squared of letter counts against English, Σ (observed − expected)² / expected, with the six letters
 * rarer than 1% (J, K, Q, V, X, Z) pooled into one bin. The pooling is the textbook rule that every
 * expected count should not be tiny: in a column of 50 letters a Z is expected 0.04 times, so one stray
 * Z would add about 25 on its own and swamp the evidence of the common letters. Zero for no letters.
 */
export function columnChiSquared(counts: readonly number[]): number {
  let n = 0;
  for (const c of counts) n += c;
  if (n === 0) return 0;
  let chi = 0;
  let rare = 0;
  for (let i = 0; i < 26; i++) {
    if (RARE[i]) {
      rare += counts[i] ?? 0;
      continue;
    }
    const expected = n * ENGLISH_FREQUENCIES[i];
    const d = (counts[i] ?? 0) - expected;
    chi += (d * d) / expected;
  }
  const expected = n * RARE_FREQUENCY;
  return chi + ((rare - expected) * (rare - expected)) / expected;
}

/** Letter counts of a column after undoing a shift: index i counts the ciphertext letter i + shift. */
export function shiftedCounts(column: string, shift: number): number[] {
  const counts = letterCounts(column);
  const k = mod26(Math.round(shift));
  return counts.map((_, i) => counts[(i + k) % 26]);
}

/** Solve one column as a Caesar cipher: try all 26 shifts and keep the smallest chi-squared. */
export function solveColumn(column: string): ColumnSolution {
  const counts = letterCounts(column);
  const total = counts.reduce((s, c) => s + c, 0);
  const chi = Array.from({ length: 26 }, (_, k) => columnChiSquared(counts.map((_, i) => counts[(i + k) % 26])));
  if (total === 0) return { shift: null, chi };
  let best = 0;
  for (let k = 1; k < 26; k++) if (chi[k] < chi[best]) best = k;
  return { shift: best, chi };
}

export interface VigenereCrack {
  /** The key length used. */
  length: number;
  /** The recovered key. */
  key: string;
  /** The ciphertext decrypted with the recovered key (non-letters kept). */
  plaintext: string;
  /** Each column's solution. */
  columns: ColumnSolution[];
}

/** With the key length given, solve each column by chi-squared. Null if there are no letters or L < 1. */
export function crackWithLength(ciphertext: string, length: number): VigenereCrack | null {
  const letters = lettersOnly(ciphertext);
  const L = Math.floor(length);
  if (letters.length === 0 || !(L >= 1)) return null;
  const columns = splitColumns(letters, L).map(solveColumn);
  const key = columns.map((c) => ALPHABET[c.shift ?? 0]).join('');
  return { length: L, key, plaintext: vigenere(ciphertext, key, true), columns };
}

export interface LengthChoice {
  /** The chosen key length. */
  length: number;
  /** The IoC table for every length tried. */
  rows: IoCRow[];
  /** The lengths whose average IoC cleared the bar, smallest first. */
  shortlist: number[];
  /** The bar: 60% of the way from random (1/26) up to the best average. */
  bar: number;
}

/**
 * Choose the key length. First the IoC shortlist: every L whose average column IoC is at least 60% of the
 * way from random (1/26) up to the best average found, which keeps the true length and its multiples and
 * drops lengths whose columns mix alphabets. Then the shortlist is checked by reading: each length is
 * cracked and its decryption scored with the quadgram model of English, and the best reading wins, the
 * smallest length on a tie (a multiple of the true length decrypts to exactly the same text). The check
 * catches keys with a repeated letter, where a factor of the true length can look English too.
 * Lengths are capped so columns have at least three letters. Null if there are fewer than six letters.
 */
export function chooseLength(ciphertext: string, maxLen: number): LengthChoice | null {
  const letters = lettersOnly(ciphertext);
  const N = letters.length;
  const cap = Math.min(Math.max(1, Math.floor(maxLen)), Math.floor(N / 3));
  if (N < 6 || cap < 1) return null;
  const rows = averageIoCByLength(letters, cap);
  let best = -Infinity;
  for (const r of rows) if (r.average !== null && r.average > best) best = r.average;
  if (!Number.isFinite(best)) return null;
  const bar = RANDOM_IOC + 0.6 * (best - RANDOM_IOC);
  const shortlist = rows.filter((r) => r.average !== null && r.average >= bar).map((r) => r.length);
  let length = shortlist[0] ?? 1;
  let bestScore = -Infinity;
  for (const L of shortlist) {
    const crack = crackWithLength(letters, L);
    const score = crack ? quadgramScore(crack.plaintext) : -Infinity;
    if (score > bestScore + 1e-9) {
      bestScore = score;
      length = L;
    }
  }
  return { length, rows, shortlist, bar };
}

/**
 * Break a Vigenère cipher from the ciphertext alone: choose the length (`chooseLength`), then solve each
 * column by chi-squared. Null if there is too little text (fewer than six letters).
 */
export function crackVigenere(ciphertext: string, maxLen = 20): (VigenereCrack & { choice: LengthChoice }) | null {
  const choice = chooseLength(ciphertext, maxLen);
  if (!choice) return null;
  const crack = crackWithLength(ciphertext, choice.length);
  return crack ? { ...crack, choice } : null;
}

export interface TrialResult {
  /** Whether every letter of the plaintext was recovered. */
  success: boolean;
  trueKey: string;
  /** The recovered key, or null if the text was too short to try. */
  foundKey: string | null;
}

/**
 * One experiment: encrypt the first `letters` letters of `plaintext` with a random key of `keyLength`
 * letters, crack it with `crackVigenere`, and report whether the plaintext came back exactly.
 */
export function vigenereTrial(plaintext: string, letters: number, keyLength: number, rng: Rng, maxLen = 20): TrialResult {
  const text = lettersOnly(plaintext).slice(0, Math.max(0, Math.floor(letters)));
  const trueKey = randomKeyword(rng, Math.max(1, Math.floor(keyLength)));
  const crack = crackVigenere(vigenere(text, trueKey), maxLen);
  return { success: crack !== null && crack.plaintext === text, trueKey, foundKey: crack ? crack.key : null };
}
