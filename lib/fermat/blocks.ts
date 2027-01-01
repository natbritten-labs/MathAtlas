/**
 * Two cubes (or squares) of equal blocks, rebuilt as one. Every cell of the finished cube is one block
 * from one of the two, so the equation aᵖ + bᵖ against cᵖ can be read off by counting.
 */
import { ZERO } from '@/lib/abc/bigint';
import { iroot } from './root';
import { exactDiff } from './triples';

/** Squares or cubes */
export type Power = 2 | 3;

/** What a cell holds: nothing, a block of the first cube, or a block of the second */
export const EMPTY = 0, FIRST = 1, SECOND = 2;

export interface Packing {
  a: number;
  b: number;
  c: number;
  p: Power;
  /** One entry for each place: x + c·(z + depth·y), so layers from the bottom, and rows from the back */
  cells: Uint8Array;
  depth: number;
  missing: number;
  /** Blocks of each colour that found no place */
  spare: [number, number];
}

/** The cube closest in size to a and b together, and a^p + b^p − c^p, all in whole numbers */
export function nearest(a: number, b: number, p: Power): { c: number; diff: bigint } {
  const low = Number(iroot(BigInt(a) ** BigInt(p) + BigInt(b) ** BigInt(p), p));
  const over = exactDiff(a, b, low, p);
  const short = exactDiff(a, b, low + 1, p);
  return over <= -short ? { c: low, diff: over } : { c: low + 1, diff: short };
}

/** Cubes larger than this have their two colours finely mixed */
const FINE = 40;
const TABLE = 128;
/** Patches of colour about a quarter of the cube wide, repeating after the table ends */
function patches(): Float32Array {
  const grid = (n: number, seed: number) => Float32Array.from({ length: n * n }, (_, i) => scatter(i, seed));
  const out = new Float32Array(TABLE * TABLE);
  for (const [n, weight, seed] of [[8, 1, 5], [16, 0.5, 9]]) {
    const g = grid(n, seed);
    for (let j = 0; j < TABLE; j++) for (let i = 0; i < TABLE; i++) {
      const [x, y] = [(i * n) / TABLE, (j * n) / TABLE];
      const [x0, y0] = [Math.floor(x), Math.floor(y)];
      const ease = (t: number) => t * t * (3 - 2 * t);
      const [s, t] = [ease(x - x0), ease(y - y0)];
      const at = (u: number, v: number) => g[((x0 + u) % n) + n * ((y0 + v) % n)];
      out[i + TABLE * j] += weight * ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t);
    }
  }
  return out;
}

/** A number between 0 and 1 that looks random and is the same every time */
function scatter(i: number, seed: number): number {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(seed, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Lay the blocks of both cubes into the nearest cube. Places are filled from the bottom, so gaps are at
 * the end of the top layer. `along` is a direction through the cube in which colours tend to repeat:
 * light that shines this way keeps them apart. Only which places get which colour depends on it.
 */
export function pack(a: number, b: number, p: Power, along: readonly [number, number, number]): Packing {
  const { c } = nearest(a, b, p);
  const depth = p === 3 ? c : 1;
  const places = c ** p;
  const [fromA, fromB] = [a ** p, b ** p];
  const spareB = Math.min(Math.max(0, fromA + fromB - places), fromB);
  const spareA = Math.max(0, fromA + fromB - places - spareB);
  const filled = Math.min(places, fromA + fromB);
  const wanted = fromA - spareA;

  // Give every place a value, and the first colour to the lowest ones
  const BINS = 65536;
  const value = new Uint16Array(filled);
  const count = new Uint32Array(BINS);
  const table = patches();
  const [dx, dy, dz] = along;
  for (let i = 0; i < filled; i++) {
    const x = i % c, z = Math.floor(i / c) % depth, y = Math.floor(i / (c * depth));
    let v: number;
    if (p === 2) {
      // Rings, so that 9 and 16 make a square within a border
      v = Math.max(Math.abs(2 * x + 1 - c), Math.abs(2 * y + 1 - c)) / c * 0.9;
    } else {
      // Slide to the top along the light, and read the colour there
      const up = (c - y) / (c * -dy);
      const u = (x / c - dx * up) * 0.62 + 4, w = (z / c - dz * up) * 0.62 + 4;
      const patch = table[(Math.floor(u * TABLE) % TABLE) + TABLE * (Math.floor(w * TABLE) % TABLE)] / 1.5;
      if (c > FINE) {
        // So many blocks are mixed finely, in rings around the top corner that widen in proportion
        const far = Math.log2(Math.hypot(c - x, c - y, c - z));
        v = 0.36 * (0.5 + 0.5 * Math.cos(2 * Math.PI * 1.6 * far)) + 0.14 * patch + 0.48 * scatter(i, 3);
      } else v = patch * 0.74 + scatter(i, 3) * 0.24;
    }
    value[i] = Math.min(BINS - 1, Math.max(0, Math.floor(v * BINS)));
    count[value[i]]++;
  }
  let edge = 0, left = wanted;
  while (left > count[edge]) left -= count[edge++];
  const cells = new Uint8Array(places);
  for (let i = 0; i < filled; i++) {
    const first = value[i] < edge || (value[i] === edge && left > 0);
    if (first && value[i] === edge) left--;
    cells[i] = first ? FIRST : SECOND;
  }
  return { a, b, c, p, cells, depth, missing: places - filled, spare: [spareA, spareB] };
}

/** How many places hold nothing, the first colour and the second */
export function census(cells: Uint8Array): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  for (const kind of cells) out[kind]++;
  return out;
}

/** Column from the left, row from the front and layer from the bottom, each counted from 0 */
export interface Place { x: number; y: number; z: number }

export const placeOf = (i: number, n: number, depth: number): Place => ({ x: i % n, z: Math.floor(i / n) % depth, y: Math.floor(i / (n * depth)) });

/** The k-th block to leave a cube of n: from the top layer down, and from the front of each layer */
export const leaving = (k: number, n: number, p: Power): Place => placeOf(n ** p - 1 - k, n, p === 3 ? n : 1);

/** Which block of its colour the one at place i is, in the order of laying */
export function rankOf(cells: Uint8Array, i: number): number {
  let rank = 0;
  for (let j = 0; j < i; j++) if (cells[j] === cells[i]) rank++;
  return rank;
}

interface Miss { x: number; y: number; z: number; diff: number }
export interface PairSearch {
  pairs: number;
  /** x^p + y^p = z^p, the first few */
  hits: Miss[];
  hitCount: number;
  /** The smallest |x^p + y^p − z^p| above 0, with z larger than both, and the first pairs that reach it */
  closest: number;
  misses: Miss[];
  missCount: number;
}

/**
 * Try every pair 1 ≤ x ≤ y ≤ N against the whole numbers on both sides of its root. Sums stay below 2⁵³
 * up to N = 160,000, so ordinary numbers hold them exactly, and no root is ever taken.
 */
export function searchPairs(N: number, p: Power, keep = 24): PairSearch {
  if (N > 100_000) throw new RangeError('sums would no longer be exact');
  const power = (v: number) => (p === 3 ? v * v * v : v * v);
  const out: PairSearch = { pairs: 0, hits: [], hitCount: 0, closest: Infinity, misses: [], missCount: 0 };
  const consider = (x: number, y: number, z: number, diff: number) => {
    if (diff === 0) {
      if (out.hitCount++ < keep) out.hits.push({ x, y, z, diff });
      return;
    }
    const size = Math.abs(diff);
    if (size > out.closest) return;
    if (size < out.closest) { out.closest = size; out.misses = []; out.missCount = 0; }
    if (out.missCount++ < keep) out.misses.push({ x, y, z, diff });
  };
  for (let y = 1; y <= N; y++) {
    const big = power(y);
    let z = y, low = big, high = power(y + 1);
    for (let x = 1; x <= y; x++) {
      const sum = big + power(x);
      while (high <= sum) { z++; low = high; high = power(z + 1); }
      out.pairs++;
      // With z = y the smaller number would be all of the difference
      if (z > y) consider(x, y, z, sum - low);
      if (sum !== low) consider(x, y, z + 1, sum - high);
    }
  }
  return out;
}

/**
 * Near misses without end: (9t⁴)³ + (3t − 9t⁴)³ + (1 − 9t³)³ = 1 for every t. With t above 0 it says that
 * 9t³ − 1 and 9t⁴ − 3t are one block short of 9t⁴, and with t below 0 that two cubes leave one block over.
 */
export function missFamily(t: bigint): { x: bigint; y: bigint; z: bigint; diff: 1 | -1 } {
  if (t === ZERO) throw new RangeError('t = 0 gives no cubes');
  const [nine, three, one] = [BigInt(9), BigInt(3), BigInt(1)];
  const cube = nine * t ** three, fourth = cube * t;
  return t > ZERO
    ? { x: cube - one, y: fourth - three * t, z: fourth, diff: -1 }
    : { x: one - cube, y: fourth, z: fourth - three * t, diff: 1 };
}
