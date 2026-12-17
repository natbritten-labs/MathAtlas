/**
 * Access patterns for the caches lesson, built on cache.ts: each access carries the address and
 * which element of which data structure it touches, so a demo can colour the data by hit or miss.
 */
import { Cache, arrayTrace, columnMajorTrace, linkedListTrace, rowMajorTrace, type AccessResult, type CacheConfig } from './cache';

export interface Access {
  address: number;
  /** Which structure (0, 1, 2 … for arrays a, b, c) and which element of it. */
  structure: number;
  element: number;
}

export type Pattern = 'rows' | 'columns' | 'array' | 'list';

/** Elements per row of the square matrix, and bytes per element or list node. */
export const GRID = 16;
export const ELEMENT = 4;
export const NODE = 16;

/** The accesses of one pattern over a GRID × GRID matrix (or GRID² array elements or list nodes). */
export function patternTrace(p: Pattern): Access[] {
  const n = GRID * GRID;
  switch (p) {
    case 'rows':
      return rowMajorTrace(GRID, GRID, ELEMENT).map((address) => ({
        address,
        structure: 0,
        element: address / ELEMENT,
      }));
    case 'columns':
      return columnMajorTrace(GRID, GRID, ELEMENT).map((address) => ({
        address,
        structure: 0,
        element: address / ELEMENT,
      }));
    case 'array':
      return arrayTrace(n, ELEMENT).map((address) => ({
        address,
        structure: 0,
        element: address / ELEMENT,
      }));
    case 'list':
      return linkedListTrace(n, NODE).map((address) => ({
        address,
        structure: 0,
        element: address / NODE,
      }));
  }
}

/**
 * Walk `count` arrays of `length` elements in step, reading a[i], b[i], c[i], … for each i. Array k
 * starts at k × `spacing` bytes: with the spacing equal to a direct-mapped cache's size, a[i], b[i]
 * and c[i] all map to the same set.
 */
export function interleavedTrace(count: number, length: number, spacing: number, elem = ELEMENT): Access[] {
  const out: Access[] = [];
  for (let i = 0; i < length; i++) for (let k = 0; k < count; k++) out.push({ address: k * spacing + i * elem, structure: k, element: i });
  return out;
}

/** Run a trace through a fresh cache, keeping every result. */
export function runTrace(config: CacheConfig, trace: readonly Access[], seed = 1): { cache: Cache; results: AccessResult[] } {
  const cache = new Cache(config, seed);
  return { cache, results: trace.map((a) => cache.access(a.address)) };
}
