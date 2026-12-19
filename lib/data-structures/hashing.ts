/**
 * Hash functions and the probability behind them, for the hash table, Bloom filter, count–min
 * sketch and HyperLogLog demos. All hashes are 32-bit unsigned integers computed with Math.imul,
 * so the server and every browser agree bit for bit.
 */

/** The string hash families the hash table lesson compares. */
export type StringHashName = 'sum' | 'poly31' | 'fnv1a';

export const STRING_HASHES: readonly { value: StringHashName; label: string; blurb: string }[] = [
  { value: 'sum', label: 'Sum of letters', blurb: 'adds the character codes, so anagrams always collide' },
  { value: 'poly31', label: 'Polynomial (×31)', blurb: 'h ← 31h + c, the rule Java uses for strings' },
  { value: 'fnv1a', label: 'FNV-1a', blurb: 'xor each byte in, then multiply by a large prime' },
];

/** Adds the character codes: a deliberately poor hash. */
function sumHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h + s.charCodeAt(i)) >>> 0;
  return h;
}

/** h ← 31·h + c mod 2³², the polynomial hash Java's String.hashCode uses (as an unsigned value). */
function poly31(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0;
  return h;
}

/** 32-bit FNV-1a over UTF-16 code units, starting from the offset basis xor a seed. */
function fnv1a(s: string, seed = 0): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** The finaliser of MurmurHash3: a bijection on 32-bit integers that mixes every input bit into every output bit. */
export function mix32(x: number): number {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

export function stringHash(name: StringHashName, s: string): number {
  if (name === 'sum') return sumHash(s);
  if (name === 'poly31') return poly31(s);
  return fnv1a(s);
}

/** A well-mixed seeded 32-bit hash of a string or integer, for sketches that need several independent hashes. */
export function seededHash(key: string | number, seed: number): number {
  if (typeof key === 'number') return mix32((Math.imul(key | 0, 0x9e3779b1) ^ mix32(seed + 0x27d4eb2f)) >>> 0);
  return mix32(fnv1a(key, mix32(seed + 1)));
}

/**
 * The birthday bound: the probability that n keys thrown uniformly into m slots include at least
 * one collision, 1 − ∏_{i<n} (1 − i/m), summed in logs so it stays accurate for large m.
 */
export function birthdayCollisionProbability(n: number, m: number): number {
  if (!(m >= 1) || !(n >= 0)) return NaN;
  if (n > m) return 1;
  let logNone = 0;
  for (let i = 1; i < n; i++) logNone += Math.log1p(-i / m);
  return 1 - Math.exp(logNone);
}

/** The smallest n with a collision probability of at least one half among m slots. */
export function birthdayHalf(m: number): number {
  let logNone = 0;
  for (let n = 1; n <= m + 1; n++) {
    if (1 - Math.exp(logNone) >= 0.5) return n;
    logNone += Math.log1p(-n / m);
  }
  return m + 1;
}

/**
 * Knuth's expected probe counts for linear probing at load factor α < 1 in a large table, with a random hash:
 * ½(1 + 1/(1 − α)) for a successful search and ½(1 + 1/(1 − α)²) for an unsuccessful one.
 */
export function linearProbingExpected(alpha: number, successful: boolean): number {
  if (!(alpha >= 0) || alpha >= 1) return Infinity;
  const q = 1 / (1 - alpha);
  return successful ? 0.5 * (1 + q) : 0.5 * (1 + q * q);
}

/**
 * The exact expected probes for linear probing with n keys in m slots (Knuth): ½(1 + Q₀(m, n − 1))
 * to find a stored key and ½(1 + Q₁(m, n)) to miss, where Qᵣ(m, n) = Σₖ C(k + r, k) n(n − 1)⋯(n − k + 1)/mᵏ.
 * The formulas in α are the limit for a large table; near α = 1 a small table costs much less.
 */
export function linearProbingExact(m: number, n: number, successful: boolean): number {
  if (!(m >= 1) || !(n >= 0) || n >= m) return NaN;
  if (successful && n < 1) return NaN;
  const top = successful ? n - 1 : n;
  let term = 1;
  let q = 1;
  for (let k = 1; k <= top; k++) {
    term *= (top - k + 1) / m;
    q += successful ? term : (k + 1) * term;
  }
  return 0.5 * (1 + q);
}

/** Expected keys examined with separate chaining at load factor α: 1 + α/2 to find a key, α to miss one. */
export function chainingExpected(alpha: number, successful: boolean): number {
  if (!(alpha >= 0)) return NaN;
  return successful ? 1 + alpha / 2 : alpha;
}
