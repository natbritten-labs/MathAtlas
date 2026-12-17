/**
 * A cache simulator: direct-mapped, set-associative or fully associative, with LRU, FIFO or
 * (seeded) random replacement, plus generators for the access patterns the caches lesson runs
 * (matrix traversals by row and by column, an array scan, a linked list in shuffled order).
 *
 * An address splits into tag | set index | block offset. A hit is a lookup whose set holds a line
 * with the address's tag; a miss loads the block, evicting a line if the set is full.
 */

export type Policy = 'LRU' | 'FIFO' | 'random';

export interface CacheConfig {
  /** Number of sets (a power of two). */
  sets: number;
  /** Lines per set: 1 for direct-mapped. */
  ways: number;
  /** Block (line) size in bytes, a power of two. */
  blockSize: number;
  policy: Policy;
}

export interface Line {
  valid: boolean;
  tag: number;
  /** Time of last use (LRU) or of loading (FIFO). */
  stamp: number;
}

export interface AccessResult {
  address: number;
  hit: boolean;
  set: number;
  tag: number;
  offset: number;
  way: number;
  /** Tag of the evicted line, if any. */
  evicted: number | null;
}

const log2 = (n: number) => Math.round(Math.log2(n));
export const isPowerOfTwo = (n: number) => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;

/** A small deterministic random generator (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Cache {
  readonly config: CacheConfig;
  readonly lines: Line[][];
  hits = 0;
  misses = 0;
  private clock = 0;
  private readonly random: () => number;
  readonly offsetBits: number;
  readonly indexBits: number;

  constructor(config: CacheConfig, seed = 1) {
    if (!isPowerOfTwo(config.sets) || !isPowerOfTwo(config.blockSize) || config.ways < 1 || !Number.isInteger(config.ways)) throw new Error('sets and block size must be powers of two, ways at least 1');
    this.config = config;
    this.lines = Array.from({ length: config.sets }, () => Array.from({ length: config.ways }, () => ({ valid: false, tag: 0, stamp: 0 })));
    this.random = seededRandom(seed);
    this.offsetBits = log2(config.blockSize);
    this.indexBits = log2(config.sets);
  }

  /** Capacity in bytes. */
  get size() {
    return this.config.sets * this.config.ways * this.config.blockSize;
  }

  split(address: number) {
    const a = address >>> 0;
    const offset = a & (this.config.blockSize - 1);
    const set = (a >>> this.offsetBits) & (this.config.sets - 1);
    const tag = Math.floor(a / 2 ** (this.offsetBits + this.indexBits));
    return { set, tag, offset };
  }

  access(address: number): AccessResult {
    const { set, tag, offset } = this.split(address);
    const lines = this.lines[set];
    this.clock++;
    const way = lines.findIndex((l) => l.valid && l.tag === tag);
    if (way >= 0) {
      this.hits++;
      if (this.config.policy === 'LRU') lines[way].stamp = this.clock;
      return { address, hit: true, set, tag, offset, way, evicted: null };
    }
    this.misses++;
    let victim = lines.findIndex((l) => !l.valid);
    let evicted: number | null = null;
    if (victim < 0) {
      if (this.config.policy === 'random') victim = Math.floor(this.random() * lines.length);
      else victim = lines.reduce((best, l, i) => (l.stamp < lines[best].stamp ? i : best), 0);
      evicted = lines[victim].tag;
    }
    lines[victim] = { valid: true, tag, stamp: this.clock };
    return { address, hit: false, set, tag, offset, way: victim, evicted };
  }

  get hitRate() {
    const n = this.hits + this.misses;
    return n ? this.hits / n : 0;
  }
}

/** Run a whole trace through a fresh cache. */
export function simulate(config: CacheConfig, trace: readonly number[], seed = 1): { hits: number; misses: number; hitRate: number } {
  const c = new Cache(config, seed);
  for (const a of trace) c.access(a);
  return { hits: c.hits, misses: c.misses, hitRate: c.hitRate };
}

/** Addresses of an n × m matrix of `elem`-byte elements stored row by row from `base`, read row by row. */
export function rowMajorTrace(n: number, m: number, elem = 4, base = 0): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(base + (i * m + j) * elem);
  return out;
}

/** The same matrix read column by column: consecutive reads are a whole row apart. */
export function columnMajorTrace(n: number, m: number, elem = 4, base = 0): number[] {
  const out: number[] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) out.push(base + (i * m + j) * elem);
  return out;
}

/** Visit n nodes of `nodeSize` bytes laid out in shuffled order (seeded), as a linked list allocated at random would be. */
export function linkedListTrace(n: number, nodeSize = 16, base = 0, seed = 7): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  const rand = seededRandom(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((k) => base + k * nodeSize);
}

/** A straight scan of n elements. */
export const arrayTrace = (n: number, elem = 4, base = 0) => Array.from({ length: n }, (_, i) => base + i * elem);

/** Average memory access time for a hierarchy: hit time + miss rate × (next level's time). */
export function amat(levels: readonly { hitTime: number; missRate: number }[], memoryTime: number): number {
  let t = memoryTime;
  for (let i = levels.length - 1; i >= 0; i--) t = levels[i].hitTime + levels[i].missRate * t;
  return t;
}
