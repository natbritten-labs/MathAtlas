/**
 * Probabilistic structures, which answer approximately in far less memory than an exact answer
 * needs:
 *  - Bloom filters (Bloom, 1970): set membership with false positives but no false negatives;
 *  - count–min sketches (Cormode and Muthukrishnan, 2005): counts that are never too low and
 *    rarely much too high;
 *  - HyperLogLog (Flajolet, Fusy, Gandouet and Meunier, 2007): the number of distinct items from
 *    the longest runs of leading zeros in their hashes, to within about 1.04/√m with m registers.
 */
import { seededHash } from './hashing';

// ---------------------------------------------------------------------------------------------
// Bloom filter
// ---------------------------------------------------------------------------------------------

export class BloomFilter {
  readonly m: number;
  readonly k: number;
  readonly bits: Uint8Array;
  inserted = 0;

  constructor(m: number, k: number) {
    this.m = Math.max(1, Math.min(1 << 24, Math.floor(m)));
    this.k = Math.max(1, Math.min(32, Math.floor(k)));
    this.bits = new Uint8Array(this.m);
  }

  /** The k bit positions of a key, by double hashing: h₁ + i·h₂ mod m (Kirsch and Mitzenmacher, 2006). */
  positions(key: string | number): number[] {
    const h1 = seededHash(key, 11);
    const h2 = seededHash(key, 23) | 1;
    const out: number[] = [];
    for (let i = 0; i < this.k; i++) out.push((h1 + Math.imul(i, h2) >>> 0) % this.m);
    return out;
  }

  add(key: string | number): number[] {
    const p = this.positions(key);
    for (const i of p) this.bits[i] = 1;
    this.inserted++;
    return p;
  }

  mightContain(key: string | number): boolean {
    return this.positions(key).every((i) => this.bits[i] === 1);
  }

  /** Fraction of bits set. */
  fill(): number {
    let s = 0;
    for (let i = 0; i < this.m; i++) s += this.bits[i];
    return s / this.m;
  }
}

/** The standard estimate of the false positive rate after n insertions: (1 − e^(−kn/m))^k. */
export function bloomFalsePositiveRate(m: number, n: number, k: number): number {
  if (m <= 0) return 1;
  return (1 - Math.exp((-k * n) / m)) ** k;
}

/** The k that minimises the false positive rate: (m/n) ln 2, rounded, at least 1. */
export function bloomOptimalK(m: number, n: number): number {
  if (n <= 0) return 1;
  return Math.max(1, Math.round((m / n) * Math.LN2));
}

/** Bits per key needed for false positive rate p with the best k: −ln p / (ln 2)². */
export function bloomBitsPerKey(p: number): number {
  return -Math.log(p) / (Math.LN2 * Math.LN2);
}

/** Insert n distinct keys, then test `trials` keys never inserted; the measured false positive rate. */
export function measureBloom(m: number, k: number, n: number, trials: number, seed = 1): number {
  const f = new BloomFilter(m, k);
  const base = seed * 10_000_019;
  for (let i = 0; i < n; i++) f.add(base + i);
  let fp = 0;
  for (let j = 0; j < trials; j++) if (f.mightContain(base + n + 1_000_003 + j)) fp++;
  return trials ? fp / trials : 0;
}

// ---------------------------------------------------------------------------------------------
// Count–min sketch
// ---------------------------------------------------------------------------------------------

export class CountMinSketch {
  readonly width: number;
  readonly depth: number;
  readonly table: Uint32Array;
  total = 0;

  constructor(width: number, depth: number) {
    this.width = Math.max(1, Math.min(1 << 16, Math.floor(width)));
    this.depth = Math.max(1, Math.min(16, Math.floor(depth)));
    this.table = new Uint32Array(this.width * this.depth);
  }

  column(key: string | number, row: number): number {
    return seededHash(key, 101 + row * 7919) % this.width;
  }

  add(key: string | number, count = 1) {
    for (let r = 0; r < this.depth; r++) this.table[r * this.width + this.column(key, r)] += count;
    this.total += count;
  }

  /** The smallest of the key's counters: never below the true count. */
  estimate(key: string | number): number {
    let best = Infinity;
    for (let r = 0; r < this.depth; r++) best = Math.min(best, this.table[r * this.width + this.column(key, r)]);
    return best === Infinity ? 0 : best;
  }
}

/** The guarantee: with probability at least 1 − e^(−depth), an estimate exceeds the truth by at most (e / width) × total. */
export function countMinBound(width: number, depth: number, total: number): { overBy: number; confidence: number } {
  return { overBy: (Math.E / width) * total, confidence: 1 - Math.exp(-depth) };
}

// ---------------------------------------------------------------------------------------------
// HyperLogLog
// ---------------------------------------------------------------------------------------------

/** Leading zeros of a 32-bit value within its low `bits` bits, plus one (the "rank" ρ). */
function rho(w: number, bits: number): number {
  let r = 1;
  for (let b = bits - 1; b >= 0 && ((w >>> b) & 1) === 0; b--) r++;
  return r;
}

export class HyperLogLog {
  readonly p: number;
  readonly m: number;
  readonly registers: Uint8Array;

  constructor(p: number) {
    this.p = Math.max(4, Math.min(16, Math.floor(p)));
    this.m = 1 << this.p;
    this.registers = new Uint8Array(this.m);
  }

  /** Add an item: the first p bits of its hash pick a register, which keeps the longest run of zeros seen in the rest. */
  add(key: string | number): { register: number; rank: number } {
    const x = seededHash(key, 7);
    const j = x >>> (32 - this.p);
    const w = x & ((2 ** (32 - this.p)) - 1);
    const r = rho(w, 32 - this.p);
    if (r > this.registers[j]) this.registers[j] = r;
    return { register: j, rank: r };
  }

  /** The raw harmonic-mean estimate, with linear counting for small cardinalities (as in the 2007 paper). */
  estimate(): number {
    const m = this.m;
    const alpha = m === 16 ? 0.673 : m === 32 ? 0.697 : m === 64 ? 0.709 : 0.7213 / (1 + 1.079 / m);
    let sum = 0;
    let zeros = 0;
    for (let j = 0; j < m; j++) {
      sum += 2 ** -this.registers[j];
      if (this.registers[j] === 0) zeros++;
    }
    const raw = (alpha * m * m) / sum;
    if (raw <= 2.5 * m && zeros > 0) return m * Math.log(m / zeros);
    return raw;
  }
}

/** The standard error of HyperLogLog with m registers: about 1.04/√m. */
export function hllStandardError(m: number): number {
  return 1.04 / Math.sqrt(m);
}

/** Count `distinct` different integers (each seen `repeats` times) with a fresh sketch; the relative error. */
export function measureHll(p: number, distinct: number, seed: number, repeats = 1): { estimate: number; error: number } {
  const h = new HyperLogLog(p);
  const base = seed * 1_000_003;
  for (let r = 0; r < repeats; r++) for (let i = 0; i < distinct; i++) h.add(base + i);
  const e = h.estimate();
  return { estimate: e, error: distinct ? (e - distinct) / distinct : 0 };
}
