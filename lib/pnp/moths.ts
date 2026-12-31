/**
 * The moth puzzle: square tiles whose edges carry half a moth, or nothing.
 *
 * Two edges fit when they carry the left and the right half of one species. A board of n × n tiles is solved when all of
 * its 2n(n − 1) seams fit. The 4n plain edges are exactly enough for the outside, so then every half has found its
 * partner. This is a signed edge-matching puzzle, and deciding whether such a puzzle can be solved is NP-complete:
 * E. D. Demaine and M. L. Demaine, "Jigsaw Puzzles, Edge Matching, and Polyomino Packing: Connections and Complexity",
 * Graphs and Combinatorics 23 (2007), Theorem 6. Their puzzles, like these, have edges that can only lie outside.
 */
import { mulberry32 } from '@/lib/complexity/cnf';

/** Top, right, bottom, left. 0 is plain, +s is the left half of species s and −s its right half. */
export type Tile = readonly [number, number, number, number];
/** A tile on a place, after so many quarter turns clockwise */
export interface Laid { tile: number; turn: number }
export type Board = readonly (Laid | null)[];

export interface Puzzle {
  n: number;
  tiles: Tile[];
  /** The arrangement it was cut from. It may not be the only one. */
  made: Laid[];
  /** The arrangement it is handed over in */
  start: Laid[];
}

export const SPECIES = 6;

/** The edge that faces `side` (0 top, 1 right, 2 bottom, 3 left) once the tile is turned */
export const facing = (tile: Tile, turn: number, side: number) => tile[(side - turn + 8) & 3];
export const fits = (a: number, b: number) => a !== 0 && a === -b;

export interface Seam {
  /** The places it joins: `b` is to the right of `a`, or below it */
  a: number;
  b: number;
  /** The side of `a` it lies on */
  side: 1 | 2;
}

export function seams(n: number): Seam[] {
  const all: Seam[] = [];
  for (let a = 0; a < n * n; a++) {
    if (a % n < n - 1) all.push({ a, b: a + 1, side: 1 });
    if (a + n < n * n) all.push({ a, b: a + n, side: 2 });
  }
  return all;
}

/** One look at each seam: is it whole? */
export function check({ n, tiles }: Puzzle, board: Board): boolean[] {
  return seams(n).map(({ a, b, side }) => {
    const [p, q] = [board[a], board[b]];
    return !!p && !!q && fits(facing(tiles[p.tile], p.turn, side), facing(tiles[q.tile], q.turn, side + 2));
  });
}

/** The ways to lay n × n tiles on the places, each in any of four turns: (n²)! × 4^(n²) */
export function arrangements(n: number): bigint {
  let ways = BigInt(1);
  for (let i = 1; i <= n * n; i++) ways *= BigInt(4 * i);
  return ways;
}

function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Cut a solved board into tiles, then shuffle and turn them */
export function makePuzzle(n: number, seed: number): Puzzle {
  const random = mulberry32(seed);
  const joins = seams(n);
  const kinds = shuffle(joins.map((_, i) => (i % SPECIES) + 1), random);
  const cut = Array.from({ length: n * n }, () => [0, 0, 0, 0]);
  joins.forEach(({ a, b, side }, i) => {
    const half = random() < 0.5 ? kinds[i] : -kinds[i];
    cut[a][side] = half;
    cut[b][(side + 2) & 3] = -half;
  });
  // Tile k was cut from place from[k], and `turns[k]` quarter turns bring it back
  const from = shuffle(cut.map((_, i) => i), random);
  const turns = from.map(() => Math.floor(random() * 4));
  const tiles = from.map((place, k) => [0, 1, 2, 3].map((side) => cut[place][(side + turns[k]) & 3]) as unknown as Tile);
  const made: Laid[] = [];
  from.forEach((place, tile) => { made[place] = { tile, turn: turns[tile] }; });
  return { n, tiles, made, start: tiles.map((_, tile) => ({ tile, turn: Math.floor(random() * 4) })) };
}

/**
 * Backtracking, place by place along the rows from the top left. At each place it holds up every unused tile in every
 * turn, and each of those counts as one try. A tile stays if it fits the tiles above and to the left, has plain edges on
 * the outside and halves of moths inside. When nothing fits, it takes back the last tile and goes on from there.
 */
export class Search {
  tries = 0;
  solved = false;
  /** It has been through everything */
  over = false;
  /** Places filled */
  depth = 0;
  /** For each place, the tile and turn on it, as 4 × tile + turn, and the next one to hold up */
  private readonly laid: Int32Array;
  private readonly next: Int32Array;
  private readonly used: Uint8Array;
  private readonly edges: Int8Array;

  constructor(readonly puzzle: Puzzle) {
    const { tiles } = puzzle;
    this.laid = new Int32Array(tiles.length).fill(-1);
    this.next = new Int32Array(tiles.length);
    this.used = new Uint8Array(tiles.length);
    this.edges = Int8Array.from(tiles.flatMap((t) => [0, 1, 2, 3].flatMap((turn) => [0, 1, 2, 3].map((side) => facing(t, turn, side)))));
  }

  /** Go on until it is solved, over, or has made this many tries in all */
  run(until: number): void {
    if (this.solved || this.over) return;
    const { laid, next, used, edges } = this;
    const { n } = this.puzzle;
    const all = n * n, options = 4 * all;
    let { depth, tries } = this;
    while (tries < until) {
      const row = (depth / n) | 0, column = depth - row * n;
      // What the four sides must be: an exact half, plain, or any half at all
      const top = row ? -edges[laid[depth - n] * 4 + 2] : 0;
      const left = column ? -edges[laid[depth - 1] * 4 + 1] : 0;
      const right = column === n - 1, bottom = row === n - 1;
      if (laid[depth] >= 0) { used[laid[depth] >> 2] = 0; laid[depth] = -1; }
      let k = next[depth];
      while (k < options && tries < until) {
        if (used[k >> 2]) { k = (k | 3) + 1; continue; }
        tries++;
        const e = 4 * k++;
        if (edges[e] === top && edges[e + 3] === left && (edges[e + 1] === 0) === right && (edges[e + 2] === 0) === bottom) {
          laid[depth] = k - 1;
          used[(k - 1) >> 2] = 1;
          break;
        }
      }
      next[depth] = k;
      if (laid[depth] >= 0) {
        if (++depth === all) { this.solved = true; break; }
        next[depth] = 0;
      } else if (k >= options) {
        if (depth === 0) { this.over = true; break; }
        depth--;
      }
    }
    this.depth = depth;
    this.tries = tries;
  }

  /** After a solution, take the last tile back and look for another */
  resume(): void {
    if (!this.solved) return;
    this.solved = false;
    this.depth = this.puzzle.tiles.length - 1;
  }

  board(): (Laid | null)[] {
    return Array.from(this.laid, (k) => (k < 0 ? null : { tile: k >> 2, turn: k & 3 }));
  }
}
