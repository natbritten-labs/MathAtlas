/** Perfect shuffles of a deck, and the sliding-tile puzzle. Permutations compose left to right (see perm.ts). */
import { identity, permOrder, sign, type Perm } from './perm';

/**
 * Cut an even deck exactly in half and drop the cards alternately. In an out-shuffle the top card
 * stays on top; in an in-shuffle it becomes the second. Place i goes to p[i]; place 0 is the top.
 */
export function perfectShuffle(n: number, kind: 'in' | 'out'): number[] {
  const half = n / 2;
  return identity(n).map((i) => (kind === 'out' ? (i < half ? 2 * i : 2 * (i - half) + 1) : i < half ? 2 * i + 1 : 2 * (i - half)));
}
/** Cards after a shuffle: `deck[i]` is the card in place i. */
export function dealt<T>(deck: readonly T[], p: Perm): T[] {
  const out = new Array<T>(deck.length);
  deck.forEach((c, i) => (out[p[i]] = c));
  return out;
}
/** Alex Elmsley's trick: to send the top card down k places, write k in binary and do an in-shuffle for each 1 and an out-shuffle for each 0. */
export const recipe = (k: number): ('in' | 'out')[] => (k <= 0 ? [] : [...k.toString(2)].map((d) => (d === '1' ? 'in' : 'out')));
/** The order of 2 modulo m, by which the number of shuffles needed can be found without shuffling. */
export function orderOfTwo(m: number): number {
  if (m <= 1) return 1;
  let x = 2 % m;
  let k = 1;
  while (x !== 1) {
    x = (2 * x) % m;
    k++;
  }
  return k;
}
export const shufflesToRestore = (n: number, kind: 'in' | 'out') => permOrder(perfectShuffle(n, kind));

/* --------------------------------------------------------------- sliding tiles */

/** tiles[c] is the tile in cell c, reading along the rows; 0 is the gap. Solved is 1, 2, …, 0. */
export interface Board {
  side: number;
  tiles: readonly number[];
}
export const solvedBoard = (side: number): Board => ({ side, tiles: [...identity(side * side).slice(1), 0] });
export const isSolved = (b: Board) => b.tiles.every((t, i) => t === (i + 1) % b.tiles.length);
export function neighbours(side: number, c: number): number[] {
  const out: number[] = [];
  if (c >= side) out.push(c - side);
  if (c % side > 0) out.push(c - 1);
  if (c % side < side - 1) out.push(c + 1);
  if (c + side < side * side) out.push(c + side);
  return out;
}
const exchange = (b: Board, i: number, j: number): Board => {
  const tiles = [...b.tiles];
  [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  return { side: b.side, tiles };
};
/** Slide the tile in a cell into the gap, with any between them, if they are in line. Returns the boards passed through. */
export function slide(b: Board, cell: number): Board[] {
  const gap = b.tiles.indexOf(0);
  const [r, c, gr, gc] = [Math.floor(cell / b.side), cell % b.side, Math.floor(gap / b.side), gap % b.side];
  if (cell === gap || (r !== gr && c !== gc)) return [];
  const step = r === gr ? Math.sign(c - gc) : b.side * Math.sign(r - gr);
  const out: Board[] = [];
  let now = b;
  for (let g = gap; g !== cell; g += step) out.push((now = exchange(now, g, g + step)));
  return out;
}
/** Lift two tiles out and put them back the other way round: a move that no slide can make. */
export const swapTiles = (b: Board, i: number, j: number) => exchange(b, i, j);

/**
 * Each slide swaps a tile with the gap, so it changes the parity of the arrangement; it also moves
 * the gap by one cell, which changes how many steps the gap is from home between odd and even. The
 * two always change together, so whether they agree never changes. On a solved board they do.
 */
export function parity(b: Board): { arrangement: 1 | -1; gapSteps: number; solvable: boolean } {
  const n = b.side;
  // The cell each tile belongs in, as a permutation of the cells.
  const p = b.tiles.map((t) => (t + n * n - 1) % (n * n));
  const gap = b.tiles.indexOf(0);
  const gapSteps = n - 1 - Math.floor(gap / n) + (n - 1 - (gap % n));
  const arrangement = sign(p);
  return { arrangement, gapSteps, solvable: (arrangement === 1) === (gapSteps % 2 === 0) };
}
export function mix(b: Board, steps: number, random: () => number): Board {
  let before = -1;
  let now = b;
  for (let k = 0; k < steps; k++) {
    const gap = now.tiles.indexOf(0);
    const ways = neighbours(b.side, gap).filter((c) => c !== before);
    const to = ways[Math.floor(random() * ways.length) % ways.length];
    now = exchange(now, gap, to);
    before = gap;
  }
  return now;
}

/**
 * Find a way home by best-first search, going by steps taken plus a multiple of the tiles' distances
 * from home. With weight 1 the answer is a shortest one; the larger weight used for the fifteen
 * puzzle finds a longer answer quickly. Returns the cells to press, or null: `gaveUp` tells an
 * unsolvable board from one the search ran out of room on.
 */
export function solveBoard(b: Board, weight = b.side <= 3 ? 1 : 4, room = 400_000): { path: number[]; shortest: boolean } | { path: null; gaveUp: boolean } {
  if (!parity(b).solvable) return { path: null, gaveUp: false };
  const n = b.side;
  const away = (t: number, c: number) => (t === 0 ? 0 : Math.abs(Math.floor((t - 1) / n) - Math.floor(c / n)) + Math.abs(((t - 1) % n) - (c % n)));
  const cost = b.tiles.reduce((s, t, c) => s + away(t, c), 0);
  interface Node { tiles: readonly number[]; gap: number; g: number; h: number; from: Node | null }
  const buckets: Node[][] = [];
  const push = (x: Node) => (buckets[x.g + weight * x.h] ??= []).push(x);
  const best = new Map<string, number>();
  const start: Node = { tiles: b.tiles, gap: b.tiles.indexOf(0), g: 0, h: cost, from: null };
  push(start);
  best.set(String.fromCharCode(...b.tiles), 0);
  for (let f = 0; f < buckets.length; f++) {
    for (;;) {
      const x = buckets[f]?.pop();
      if (!x) break;
      if (x.h === 0) {
        const path: number[] = [];
        for (let y: Node = x; y.from; y = y.from) path.push(y.gap);
        return { path: path.reverse(), shortest: weight <= 1 };
      }
      if (x.g > best.get(String.fromCharCode(...x.tiles))!) continue;
      for (const c of neighbours(n, x.gap)) {
        const t = x.tiles[c];
        const tiles = [...x.tiles];
        tiles[x.gap] = t;
        tiles[c] = 0;
        const key = String.fromCharCode(...tiles);
        if (x.g + 1 >= (best.get(key) ?? Infinity)) continue;
        if (best.size >= room) return { path: null, gaveUp: true };
        best.set(key, x.g + 1);
        const h = x.h - away(t, c) + away(t, x.gap);
        const y = { tiles, gap: c, g: x.g + 1, h, from: x };
        push(y);
        // A step can lower the total when the weight is above one.
        f = Math.min(f, y.g + weight * y.h);
      }
    }
  }
  return { path: null, gaveUp: true };
}
