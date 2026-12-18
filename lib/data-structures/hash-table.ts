/**
 * A hash set of strings with either separate chaining or open addressing by linear probing, which
 * counts every key it compares (a "probe") so the demos can plot cost against load factor.
 *
 * Linear probing deletes by leaving a tombstone, a marker that says "something was here, keep
 * looking", because emptying the slot would cut the run and hide keys stored past it. Tombstones
 * count towards the load that triggers a rebuild.
 */
import { stringHash, type StringHashName } from './hashing';

export type Collision = 'chaining' | 'linear';

export const TOMBSTONE = Symbol('tombstone');
type Slot = string | null | typeof TOMBSTONE;

export interface HashTableOptions {
  collision: Collision;
  hash: StringHashName;
  capacity?: number;
  /** Rebuild at double the size when the load factor would pass this (none: never resize). */
  maxLoad?: number | null;
}

export interface OpResult {
  /** Keys compared (for chaining) or slots inspected (for probing). */
  probes: number;
  /** The slot or bucket the key hashed to. */
  home: number;
  /** For an insert or a successful search: where the key is (bucket, or slot). */
  at: number | null;
  /** True if the key was found (search, delete) or was new (insert). */
  ok: boolean;
  /** Set when this operation triggered a rebuild into a larger table. */
  resizedTo: number | null;
  /** For linear probing with no resize: the table was full and the key could not be stored. */
  full?: boolean;
}

const MAX_CAPACITY = 1 << 20;

export class HashTable {
  readonly collision: Collision;
  readonly hash: StringHashName;
  readonly maxLoad: number | null;
  capacity: number;
  size = 0;
  tombstones = 0;
  /** Total slots copied by rebuilds so far. */
  rehashWork = 0;
  buckets: string[][] = [];
  slots: Slot[] = [];

  constructor(opts: HashTableOptions) {
    this.collision = opts.collision;
    this.hash = opts.hash;
    this.capacity = Math.max(1, Math.min(MAX_CAPACITY, Math.floor(opts.capacity ?? 16)));
    this.maxLoad = opts.maxLoad === undefined ? (opts.collision === 'chaining' ? 1 : 0.7) : opts.maxLoad;
    this.reset(this.capacity);
  }

  private reset(capacity: number) {
    this.capacity = capacity;
    this.buckets = this.collision === 'chaining' ? Array.from({ length: capacity }, () => []) : [];
    this.slots = this.collision === 'linear' ? new Array<Slot>(capacity).fill(null) : [];
    this.size = 0;
    this.tombstones = 0;
  }

  homeOf(key: string): number {
    return stringHash(this.hash, key) % this.capacity;
  }

  get loadFactor(): number {
    return this.size / this.capacity;
  }

  keys(): string[] {
    if (this.collision === 'chaining') return this.buckets.flat();
    return this.slots.filter((s): s is string => typeof s === 'string');
  }

  /** Rebuild into a table of the given capacity, re-inserting every key. */
  private rebuild(capacity: number) {
    const keys = this.keys();
    this.rehashWork += keys.length;
    this.reset(capacity);
    for (const k of keys) this.place(k);
  }

  /** Insert a key known to be absent, without resizing. Returns where it went and the probes used. */
  private place(key: string): { at: number; probes: number } | null {
    const home = this.homeOf(key);
    if (this.collision === 'chaining') {
      const b = this.buckets[home];
      b.push(key);
      this.size++;
      return { at: home, probes: b.length - 1 };
    }
    for (let i = 0; i < this.capacity; i++) {
      const j = (home + i) % this.capacity;
      const s = this.slots[j];
      if (s === null || s === TOMBSTONE) {
        if (s === TOMBSTONE) this.tombstones--;
        this.slots[j] = key;
        this.size++;
        return { at: j, probes: i + 1 };
      }
    }
    return null;
  }

  private needsGrowth(): boolean {
    if (this.maxLoad === null || this.capacity >= MAX_CAPACITY) return false;
    const used = this.collision === 'linear' ? this.size + this.tombstones + 1 : this.size + 1;
    return used / this.capacity > this.maxLoad;
  }

  /** Look a key up, counting probes. */
  find(key: string): OpResult {
    const home = this.homeOf(key);
    if (this.collision === 'chaining') {
      const b = this.buckets[home];
      for (let i = 0; i < b.length; i++) if (b[i] === key) return { probes: i + 1, home, at: home, ok: true, resizedTo: null };
      return { probes: b.length, home, at: null, ok: false, resizedTo: null };
    }
    for (let i = 0; i < this.capacity; i++) {
      const j = (home + i) % this.capacity;
      const s = this.slots[j];
      if (s === null) return { probes: i + 1, home, at: null, ok: false, resizedTo: null };
      if (s === key) return { probes: i + 1, home, at: j, ok: true, resizedTo: null };
    }
    return { probes: this.capacity, home, at: null, ok: false, resizedTo: null };
  }

  has(key: string): boolean {
    return this.find(key).ok;
  }

  /** Insert a key (a set: inserting a key already present does nothing). */
  insert(key: string): OpResult {
    const found = this.find(key);
    if (found.ok) return { ...found, ok: false };
    let resizedTo: number | null = null;
    if (this.needsGrowth()) {
      // Tombstones alone can push the load up: then a rebuild at the same size clears them.
      const live = this.collision === 'linear' ? (this.size + 1) / this.capacity : 0;
      const next = this.collision === 'linear' && this.maxLoad !== null && live <= this.maxLoad / 2 ? this.capacity : Math.min(MAX_CAPACITY, this.capacity * 2);
      this.rebuild(next);
      resizedTo = next;
    }
    const placed = this.place(key);
    if (!placed) return { probes: found.probes, home: this.homeOf(key), at: null, ok: false, resizedTo, full: true };
    // The probes of an insert are the probes of the search that proved the key absent.
    return { probes: resizedTo === null ? found.probes : this.find(key).probes, home: this.homeOf(key), at: placed.at, ok: true, resizedTo };
  }

  /** Delete a key, leaving a tombstone under linear probing. */
  delete(key: string): OpResult {
    const found = this.find(key);
    if (!found.ok || found.at === null) return { ...found, ok: false };
    if (this.collision === 'chaining') {
      const b = this.buckets[found.at];
      b.splice(b.indexOf(key), 1);
    } else {
      this.slots[found.at] = TOMBSTONE;
      this.tombstones++;
    }
    this.size--;
    return found;
  }

  /** Lengths of the runs of occupied (or tombstoned) slots under linear probing, or chain lengths under chaining. */
  clusterLengths(): number[] {
    if (this.collision === 'chaining') return this.buckets.map((b) => b.length).filter((l) => l > 0);
    const out: number[] = [];
    let run = 0;
    // Start just after an empty slot so a run that wraps round the end is counted once.
    const start = this.slots.indexOf(null);
    if (start < 0) return [this.capacity];
    for (let i = 1; i <= this.capacity; i++) {
      const s = this.slots[(start + i) % this.capacity];
      if (s === null) {
        if (run) out.push(run);
        run = 0;
      } else run++;
    }
    if (run) out.push(run);
    return out;
  }

  /** Average probes to find each stored key, and to miss a key that hashes to each slot. */
  averageProbes(): { hit: number; miss: number } {
    const keys = this.keys();
    const hit = keys.length ? keys.reduce((s, k) => s + this.find(k).probes, 0) / keys.length : 0;
    let miss = 0;
    if (this.collision === 'chaining') miss = this.buckets.reduce((s, b) => s + b.length, 0) / this.capacity;
    else {
      for (let h = 0; h < this.capacity; h++) {
        let i = 0;
        while (i < this.capacity && this.slots[(h + i) % this.capacity] !== null) i++;
        miss += Math.min(this.capacity, i + 1);
      }
      miss /= this.capacity;
    }
    return { hit, miss };
  }
}

/**
 * Keys that all collide under a hash, found by search: the adversary's trick. For the sum hash,
 * anagrams collide; for the polynomial hash, the two-letter blocks "Aa" and "BB" have the same hash,
 * so every string made of them does too. For FNV-1a the search is by brute force over short
 * strings, keeping those that land in the target bucket of a table with `capacity` slots.
 */
export function collidingKeys(hash: StringHashName, count: number, capacity: number): string[] {
  const n = Math.max(0, Math.min(4096, Math.floor(count)));
  if (hash === 'sum') {
    // All arrangements of a multiset of letters, then words with the same letter total.
    const out: string[] = [];
    const base = 'listen';
    const seen = new Set<string>();
    const permute = (prefix: string, rest: string) => {
      if (out.length >= n) return;
      if (!rest) {
        if (!seen.has(prefix)) {
          seen.add(prefix);
          out.push(prefix);
        }
        return;
      }
      for (let i = 0; i < rest.length; i++) permute(prefix + rest[i], rest.slice(0, i) + rest.slice(i + 1));
    };
    permute('', base);
    return out.slice(0, n);
  }
  if (hash === 'poly31') {
    const out: string[] = [];
    const blocks = Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));
    for (let m = 0; out.length < n && m < 2 ** blocks; m++) {
      let s = '';
      for (let b = 0; b < blocks; b++) s += (m >> b) & 1 ? 'BB' : 'Aa';
      out.push(s);
    }
    return out;
  }
  const target = 0;
  const out: string[] = [];
  const cap = Math.max(1, capacity);
  for (let i = 0; out.length < n && i < 4_000_000; i++) {
    const s = 'k' + i.toString(36);
    if (fnvIndex(s, cap) === target) out.push(s);
  }
  return out;
}

const fnvIndex = (s: string, cap: number) => stringHash('fnv1a', s) % cap;
