/**
 * Block ciphers: what the lesson's demos compute on top of the real AES in `./aes`.
 *
 *  - `aesTrace`: AES-128 one step at a time, with a reduced number of rounds or with MixColumns left
 *    out. Reduced-round convention: r rounds use the round keys 0…r of the ordinary AES-128 key
 *    schedule, every round is SubBytes, ShiftRows, MixColumns, AddRoundKey, and the last round leaves
 *    out MixColumns, exactly as round 10 of real AES does. So r = 10 is real AES-128, and r = 1 has
 *    no MixColumns at all.
 *  - `avalanche`: the same block encrypted twice, once with one bit flipped (in the block or in the
 *    key), and the number of differing bits after every step.
 *  - S-box measures: differential uniformity and nonlinearity, for AES's S-box and for bad ones.
 *  - The toy 16-bit substitution–permutation network from Howard Heys's tutorial on linear and
 *    differential cryptanalysis, with a 16-bit master key, and an exhaustive key search over it.
 *  - The arithmetic of exhaustive search at a given rate, and its formatting.
 *  - Details for the step-by-step view: the key schedule word by word, and one MixColumns product.
 */
import { addRoundKey, expandKey, gmul, mixColumns, SBOX, shiftRows, subBytes, type AesStep } from './aes';
import { flipBit, hammingDistance } from './bytes';

/* ------------------------------------------------------------------ AES traces */

export interface TraceOptions {
  /** Number of rounds, 1 to 10 (default 10, real AES-128). */
  rounds?: number;
  /** Leave out MixColumns in every round (to see diffusion fail). */
  skipMixColumns?: boolean;
}

export interface TraceEntry {
  round: number;
  step: AesStep;
  state: Uint8Array;
}

function validRounds(rounds: number): boolean {
  return Number.isInteger(rounds) && rounds >= 1 && rounds <= 10;
}

/**
 * AES-128 with the state after every step: the input, then round 0's AddRoundKey, then each round's
 * steps. Null for a block or key that is not 16 bytes or a round count outside 1…10.
 */
export function aesTrace(block: Uint8Array, key: Uint8Array, options: TraceOptions = {}): TraceEntry[] | null {
  const { rounds = 10, skipMixColumns = false } = options;
  if (block.length !== 16 || key.length !== 16 || !validRounds(rounds)) return null;
  const keys = expandKey(key);
  const trace: TraceEntry[] = [{ round: 0, step: 'input', state: block.slice() }];
  let s = addRoundKey(block, keys[0]);
  trace.push({ round: 0, step: 'AddRoundKey', state: s });
  for (let r = 1; r <= rounds; r++) {
    s = subBytes(s);
    trace.push({ round: r, step: 'SubBytes', state: s });
    s = shiftRows(s);
    trace.push({ round: r, step: 'ShiftRows', state: s });
    if (r < rounds && !skipMixColumns) {
      s = mixColumns(s);
      trace.push({ round: r, step: 'MixColumns', state: s });
    }
    s = addRoundKey(s, keys[r]);
    trace.push({ round: r, step: 'AddRoundKey', state: s });
  }
  return trace;
}

/** AES-128 cut down to its first `rounds` rounds (see the convention above). Null on bad input. */
export function reducedRoundAes(block: Uint8Array, key: Uint8Array, rounds: number): Uint8Array | null {
  const trace = aesTrace(block, key, { rounds });
  return trace ? trace[trace.length - 1].state : null;
}

/* ------------------------------------------------------------------ the avalanche */

export interface AvalancheOptions extends TraceOptions {
  /** Flip a bit of the key instead of the block. */
  flipKey?: boolean;
}

export interface AvalancheResult {
  original: TraceEntry[];
  flipped: TraceEntry[];
  /** Differing bits (0…128) after every step, one per trace entry. */
  diffs: number[];
  /** Differing bits after each round's AddRoundKey: index r is round r (0 = the first key addition). */
  perRound: number[];
}

/**
 * Encrypt a block, and again with bit `bit` flipped (bit 0 is the top bit of byte 0), and compare
 * them step by step. Null for a bit outside 0…127 or bad input.
 */
export function avalanche(block: Uint8Array, key: Uint8Array, bit: number, options: AvalancheOptions = {}): AvalancheResult | null {
  if (!Number.isInteger(bit) || bit < 0 || bit > 127) return null;
  const { flipKey = false, ...trace } = options;
  const original = aesTrace(block, key, trace);
  const flipped = flipKey ? aesTrace(block, flipBit(key, bit), trace) : aesTrace(flipBit(block, bit), key, trace);
  if (!original || !flipped) return null;
  const diffs = original.map((e, i) => hammingDistance(e.state, flipped[i].state));
  const perRound = original.flatMap((e, i) => (e.step === 'AddRoundKey' ? [diffs[i]] : []));
  return { original, flipped, diffs, perRound };
}

/** Final differing bits for each of several flipped bits of the same block and key. */
export function finalDifferences(block: Uint8Array, key: Uint8Array, bits: readonly number[], options: AvalancheOptions = {}): number[] {
  const out: number[] = [];
  for (const bit of bits) {
    const a = avalanche(block, key, bit, options);
    if (a) out.push(a.diffs[a.diffs.length - 1]);
  }
  return out;
}

/** The mean of a list, or null when it is empty. */
export function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/**
 * For rounds 1…10, the mean number of output bits that change when one random input bit is flipped,
 * over `trials` random (block, key, bit) triples drawn from `random` (a function giving floats in [0, 1)).
 */
export function avalancheByRounds(random: () => number, trials: number): number[] {
  const byte = () => Math.floor(random() * 256);
  const samples = Array.from({ length: Math.max(1, trials) }, () => ({
    block: Uint8Array.from({ length: 16 }, byte),
    key: Uint8Array.from({ length: 16 }, byte),
    bit: Math.floor(random() * 128),
  }));
  const out: number[] = [];
  for (let r = 1; r <= 10; r++) {
    let total = 0;
    for (const { block, key, bit } of samples) {
      const a = reducedRoundAes(block, key, r)!;
      const b = reducedRoundAes(flipBit(block, bit), key, r)!;
      total += hammingDistance(a, b);
    }
    out.push(total / samples.length);
  }
  return out;
}

/* ------------------------------------------------------------------ counter pictures */

/** The 16-byte block holding the counter n (big-endian, so small counters change only the last bytes). */
export function counterBlock(n: number): Uint8Array {
  const out = new Uint8Array(16);
  let v = Math.max(0, Math.floor(n));
  for (let i = 15; i >= 0 && v > 0; i--) {
    out[i] = v % 256;
    v = Math.floor(v / 256);
  }
  return out;
}

/** Reduced-round AES of the counters 0, 1, …, count − 1 under one key. */
export function counterOutputs(key: Uint8Array, rounds: number, count: number): Uint8Array[] {
  if (key.length !== 16 || !validRounds(rounds)) return [];
  return Array.from({ length: Math.max(0, count) }, (_, n) => reducedRoundAes(counterBlock(n), key, rounds)!);
}

/** The XOR of a list of equal-length blocks (16 zero bytes for an empty list). */
export function xorAll(blocks: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(blocks[0]?.length ?? 16);
  for (const b of blocks) for (let i = 0; i < out.length; i++) out[i] ^= b[i];
  return out;
}

/** How many of the bit positions are the same in every block of the list (all of them for fewer than two blocks). */
export function constantBitPositions(blocks: readonly Uint8Array[]): number {
  if (blocks.length === 0) return 0;
  const first = blocks[0];
  const varies = new Uint8Array(first.length);
  for (const b of blocks) for (let i = 0; i < first.length; i++) varies[i] |= b[i] ^ first[i];
  let constant = 0;
  for (let i = 0; i < first.length; i++) constant += 8 - popcount(varies[i]);
  return constant;
}

function popcount(b: number): number {
  let n = 0;
  while (b) {
    n += b & 1;
    b >>= 1;
  }
  return n;
}

/** The fraction of 1 bits over a list of blocks (null for no bits). */
export function onesFraction(blocks: readonly Uint8Array[]): number | null {
  let ones = 0;
  let total = 0;
  for (const b of blocks) {
    for (const v of b) ones += popcount(v);
    total += 8 * b.length;
  }
  return total ? ones / total : null;
}

/* ------------------------------------------------------------------ S-box measures */

/** The affine part of AES's S-box on its own, without the inversion: a deliberately bad S-box. */
export const AFFINE_SBOX: readonly number[] = Array.from({ length: 256 }, (_, b) => {
  const rot = (s: number) => ((b << s) | (b >> (8 - s))) & 0xff;
  return b ^ rot(1) ^ rot(2) ^ rot(3) ^ rot(4) ^ 0x63;
});

function sboxBits(sbox: readonly number[]): number | null {
  const n = Math.log2(sbox.length);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

/**
 * The largest entry of the difference distribution table: the maximum over input differences a ≠ 0
 * and output differences b of #{x : S(x) ⊕ S(x ⊕ a) = b}. 2 is the best possible, the table size the worst.
 */
export function differentialUniformity(sbox: readonly number[]): number | null {
  if (sboxBits(sbox) === null) return null;
  const size = sbox.length;
  let worst = 0;
  const counts = new Array<number>(size);
  for (let a = 1; a < size; a++) {
    counts.fill(0);
    for (let x = 0; x < size; x++) counts[sbox[x] ^ sbox[x ^ a]]++;
    for (const c of counts) if (c > worst) worst = c;
  }
  return worst;
}

function parity(x: number): number {
  let p = 0;
  while (x) {
    p ^= 1;
    x &= x - 1;
  }
  return p;
}

/**
 * Nonlinearity: the distance from the nearest affine function, minimised over every nonzero
 * combination b·S(x) of output bits: 2ⁿ⁻¹ − max |W(a, b)| / 2, with W the Walsh transform.
 */
export function nonlinearity(sbox: readonly number[]): number | null {
  if (sboxBits(sbox) === null) return null;
  const size = sbox.length;
  let best = Infinity;
  const w = new Array<number>(size);
  for (let b = 1; b < size; b++) {
    for (let x = 0; x < size; x++) w[x] = parity(b & sbox[x]) ? -1 : 1;
    // Fast Walsh–Hadamard transform.
    for (let h = 1; h < size; h <<= 1) {
      for (let i = 0; i < size; i += h << 1) {
        for (let j = i; j < i + h; j++) {
          const u = w[j];
          const v = w[j + h];
          w[j] = u + v;
          w[j + h] = u - v;
        }
      }
    }
    let peak = 0;
    for (const v of w) if (Math.abs(v) > peak) peak = Math.abs(v);
    best = Math.min(best, size / 2 - peak / 2);
  }
  return best;
}

export interface SboxProperties {
  bits: number;
  isPermutation: boolean;
  differentialUniformity: number;
  nonlinearity: number;
}

/** Both measures for an S-box (AES's by default). Null if its length is not a power of two. */
export function sboxProperties(sbox: readonly number[] = SBOX): SboxProperties | null {
  const bits = sboxBits(sbox);
  if (bits === null) return null;
  return {
    bits,
    isPermutation: new Set(sbox).size === sbox.length && sbox.every((v) => v >= 0 && v < sbox.length),
    differentialUniformity: differentialUniformity(sbox)!,
    nonlinearity: nonlinearity(sbox)!,
  };
}

/* ------------------------------------------------------------------ the toy SPN */

/** Heys's 4-bit S-box: E 4 D 1 2 F B 8 3 A 6 C 5 9 0 7. */
export const TOY_SBOX: readonly number[] = [0xe, 0x4, 0xd, 0x1, 0x2, 0xf, 0xb, 0x8, 0x3, 0xa, 0x6, 0xc, 0x5, 0x9, 0x0, 0x7];

function toySubstitute(x: number): number {
  return (
    (TOY_SBOX[(x >> 12) & 0xf] << 12) | (TOY_SBOX[(x >> 8) & 0xf] << 8) | (TOY_SBOX[(x >> 4) & 0xf] << 4) | TOY_SBOX[x & 0xf]
  );
}

/** The bit permutation: bit i of nibble j goes to bit j of nibble i (bits and nibbles counted from the left). */
export function toyPermute(x: number): number {
  let out = 0;
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      const bit = (x >> (15 - (4 * j + i))) & 1;
      out |= bit << (15 - (4 * i + j));
    }
  }
  return out;
}

/**
 * Encrypt a 16-bit block with round keys K₀ … K_R (R = roundKeys.length − 1 S-box rounds): every
 * round but the last is key, S-boxes, permutation; the last is key, S-boxes, key.
 */
export function toySpnEncrypt(block: number, roundKeys: readonly number[]): number {
  const rounds = roundKeys.length - 1;
  let x = block & 0xffff;
  for (let r = 0; r < rounds - 1; r++) x = toyPermute(toySubstitute(x ^ roundKeys[r]));
  x = toySubstitute(x ^ roundKeys[rounds - 1]);
  return (x ^ roundKeys[rounds]) & 0xffff;
}

const TOY_CONSTANTS = [0x0000, 0x3a5c, 0x7c21, 0xb4e6, 0xe98d];

/** Five round keys from a 16-bit master key: rotate left by 3r bits and add a round constant. */
export function toyKeySchedule(master: number): number[] {
  const m = master & 0xffff;
  return TOY_CONSTANTS.map((c, r) => {
    const s = (3 * r) % 16;
    return (((m << s) | (m >>> (16 - s))) & 0xffff) ^ c;
  });
}

export interface KnownPair {
  plaintext: number;
  ciphertext: number;
}

/** The master keys in [start, end) that turn every plaintext into its ciphertext. */
export function toyKeySearch(pairs: readonly KnownPair[], start: number, end: number): number[] {
  const found: number[] = [];
  const hi = Math.min(0x10000, end);
  for (let k = Math.max(0, start); k < hi; k++) {
    const keys = toyKeySchedule(k);
    if (pairs.every((p) => toySpnEncrypt(p.plaintext, keys) === p.ciphertext)) found.push(k);
  }
  return found;
}

/* ------------------------------------------------------------------ exhaustive search arithmetic */

/** A Julian year. */
export const SECONDS_PER_YEAR = 365.25 * 24 * 3600;

/** Seconds to try all 2^bits keys at `keysPerSecond`; null for a rate that is not positive. */
export function exhaustiveSearchSeconds(bits: number, keysPerSecond: number): number | null {
  if (!(keysPerSecond > 0) || !Number.isFinite(bits)) return null;
  return Math.pow(2, bits) / keysPerSecond;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function superscript(n: number): string {
  return String(n)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUPERSCRIPT[Number(d)]))
    .join('');
}

/** 1234567 → "1,234,567" (independent of the reader's locale). */
export function groupDigits(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  return sign + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A number in scientific form with two significant figures: 1.08e19 → "1.1 × 10¹⁹". */
export function scientific(x: number): string {
  if (!Number.isFinite(x) || x <= 0) return '—';
  let e = Math.floor(Math.log10(x));
  let m = Math.round((x / Math.pow(10, e)) * 10) / 10;
  if (m >= 10) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(1)} × 10${superscript(e)}`;
}

/** A duration in words: "20 hours", "1.1 × 10¹⁹ years". "—" for anything not finite and positive. */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 1e-6) return 'under a microsecond';
  const units: [number, string][] = [
    [1e-6, 'microsecond'],
    [1e-3, 'millisecond'],
    [1, 'second'],
    [60, 'minute'],
    [3600, 'hour'],
    [86400, 'day'],
    [SECONDS_PER_YEAR, 'year'],
  ];
  let k = 0;
  units.forEach((u, i) => {
    if (seconds >= u[0]) k = i;
  });
  const unit = units[k];
  const value = seconds / unit[0];
  if (unit[1] === 'year' && value >= 1e4) return `${scientific(value)} years`;
  const shown = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);
  // 59.9 seconds rounds to 60: say "1 minute" instead.
  if (k < units.length - 1 && shown * unit[0] >= units[k + 1][0]) return formatDuration(units[k + 1][0]);
  const text = shown < 10 ? String(shown) : groupDigits(shown);
  return `${text} ${unit[1]}${shown === 1 ? '' : 's'}`;
}

/* ------------------------------------------------------------------ step-by-step details */

export interface KeyScheduleWord {
  /** Word index i, 0…43. */
  index: number;
  /** The word itself, 4 bytes. */
  word: number[];
  /** For i ≥ 4: w[i − 4], and the value XORed into it. */
  back?: number[];
  temp?: number[];
  /** For i a multiple of 4 (from 4 on): w[i − 1] rotated, then substituted, and the round constant. */
  rotated?: number[];
  substituted?: number[];
  rcon?: number;
}

/** The AES-128 key schedule word by word, with the intermediate values of every fourth word. Null unless 16 bytes. */
export function keyScheduleWords(key: Uint8Array): KeyScheduleWord[] | null {
  if (key.length !== 16) return null;
  const words: KeyScheduleWord[] = [];
  for (let i = 0; i < 4; i++) words.push({ index: i, word: Array.from(key.slice(4 * i, 4 * i + 4)) });
  let rcon = 1;
  for (let i = 4; i < 44; i++) {
    const prev = words[i - 1].word;
    const back = words[i - 4].word;
    if (i % 4 === 0) {
      const rotated = [prev[1], prev[2], prev[3], prev[0]];
      const substituted = rotated.map((b) => SBOX[b]);
      const temp = [substituted[0] ^ rcon, substituted[1], substituted[2], substituted[3]];
      words.push({ index: i, word: back.map((b, j) => b ^ temp[j]), back, temp, rotated, substituted, rcon });
      rcon = gmul(rcon, 2);
    } else {
      words.push({ index: i, word: back.map((b, j) => b ^ prev[j]), back, temp: prev.slice() });
    }
  }
  return words;
}

export interface MixProducts {
  /** The matrix row used: [2 3 1 1] turned right by `row`. */
  coefficients: number[];
  /** coefficient × input byte in GF(2⁸), for each of the four input bytes. */
  products: number[];
  /** Their XOR: the output byte. */
  result: number;
}

/** Output byte `row` (0…3) of MixColumns on one column: the four GF(2⁸) products and their XOR. */
export function mixColumnProducts(column: readonly number[], row: number): MixProducts | null {
  if (column.length !== 4 || !Number.isInteger(row) || row < 0 || row > 3) return null;
  const base = [2, 3, 1, 1];
  const coefficients = [0, 1, 2, 3].map((k) => base[(k - row + 4) % 4]);
  const products = coefficients.map((c, k) => gmul(c, column[k]));
  return { coefficients, products, result: products.reduce((a, b) => a ^ b, 0) };
}

/** The binomial probability C(n, k)/2ⁿ: what a fair coin per bit (a random output) would give. 0 outside 0…n. */
export function binomialHalf(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return 0;
  // Work in logarithms so n = 128 neither overflows nor underflows.
  let log = -n * Math.LN2;
  for (let i = 1; i <= k; i++) log += Math.log(n - k + i) - Math.log(i);
  return Math.exp(log);
}
