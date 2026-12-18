/**
 * Arrays as memory: an element's address is arithmetic on its index, and the order in which a
 * program visits addresses decides how often the cache has the data ready. Runs on the cache
 * simulator from the How Computers Work module.
 */
import { Cache, type CacheConfig } from '@/lib/computers/cache';

export const ARRAY_CACHE: CacheConfig = { sets: 16, ways: 2, blockSize: 64, policy: 'LRU' };

/** Address of element (i, j) of an rows × cols array of `elem`-byte elements, stored row by row or column by column. */
export function addressOf(i: number, j: number, rows: number, cols: number, elem: number, base: number, order: 'row' | 'column'): number {
  const index = order === 'row' ? i * cols + j : j * rows + i;
  return base + index * elem;
}

/** The arithmetic as a string, for display: base + (i·cols + j)·elem. */
export function addressFormula(i: number, j: number, rows: number, cols: number, elem: number, base: number, order: 'row' | 'column'): string {
  return order === 'row' ? `${base} + (${i}·${cols} + ${j})·${elem}` : `${base} + (${j}·${rows} + ${i})·${elem}`;
}

export interface StrideResult {
  stride: number;
  misses: number;
  accesses: number;
  /** Misses per element read. */
  missRate: number;
}

/**
 * Read `count` elements of `elem` bytes, every `stride`-th element, from a cold cache. With stride 1
 * a 64-byte block serves 64/elem reads; once stride × elem reaches the block size, every read misses.
 */
export function strideMisses(count: number, stride: number, elem = 8, config: CacheConfig = ARRAY_CACHE): StrideResult {
  const c = new Cache(config);
  const n = Math.max(1, Math.min(100_000, Math.floor(count)));
  const s = Math.max(1, Math.floor(stride));
  for (let k = 0; k < n; k++) c.access(k * s * elem);
  return { stride: s, misses: c.misses, accesses: n, missRate: c.misses / n };
}

/**
 * Summing one field of n records two ways. Array of structs: each record's `fields` 4-byte fields
 * sit together, so reading one field skips over the others. Struct of arrays: each field is its own
 * array, so the field read is a straight scan.
 */
export function fieldScanMisses(layout: 'aos' | 'soa', n: number, fields: number, config: CacheConfig = ARRAY_CACHE): { misses: number; bytesLoaded: number } {
  const c = new Cache(config);
  const N = Math.max(1, Math.min(100_000, Math.floor(n)));
  const F = Math.max(1, Math.min(64, Math.floor(fields)));
  for (let r = 0; r < N; r++) c.access(layout === 'aos' ? r * F * 4 : r * 4);
  return { misses: c.misses, bytesLoaded: c.misses * config.blockSize };
}
