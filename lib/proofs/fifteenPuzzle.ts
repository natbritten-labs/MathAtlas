/**
 * The 15-puzzle and its 3 × 3 cousin. A position lists the tiles square by square in reading
 * order, with 0 for the blank. Every slide swaps the blank with a neighbouring tile, so it is
 * one transposition of the squares (flipping the parity of the permutation) and it moves the
 * blank one step (flipping the parity of its taxicab distance from the bottom-right corner).
 * The sum of the two parities is therefore invariant: the argument of Johnson (1879).
 */
import { seededRandom } from '@/lib/topology/plane-curves';

export function solvedPosition(size: number): number[] {
  return Array.from({ length: size * size }, (_, i) => (i === size * size - 1 ? 0 : i + 1));
}

/** The solved position with tiles 14 and 15 (in general, the last two) exchanged. */
export function swappedPosition(size: number): number[] {
  const p = solvedPosition(size);
  const last = size * size - 2;
  [p[last - 1], p[last]] = [p[last], p[last - 1]];
  return p;
}

/** Squares whose tile can slide into the blank. */
export function movableSquares(pos: readonly number[], size: number): number[] {
  const b = pos.indexOf(0);
  const r = Math.floor(b / size);
  const c = b % size;
  const out: number[] = [];
  if (r > 0) out.push(b - size);
  if (r < size - 1) out.push(b + size);
  if (c > 0) out.push(b - 1);
  if (c < size - 1) out.push(b + 1);
  return out;
}

/** Slide the tile on `square` into the blank if they are neighbours; otherwise unchanged. */
export function slide(pos: readonly number[], size: number, square: number): number[] {
  if (!movableSquares(pos, size).includes(square)) return [...pos];
  const next = [...pos];
  const b = pos.indexOf(0);
  [next[b], next[square]] = [next[square], next[b]];
  return next;
}

/**
 * Parity (0 even, 1 odd) of the permutation of the squares that takes the solved position to
 * this one, the blank counted as the last tile: n minus the number of cycles.
 */
export function permutationParity(pos: readonly number[]): number {
  const N = pos.length;
  const target = pos.map((t) => (t === 0 ? N - 1 : t - 1));
  const seen = new Array<boolean>(N).fill(false);
  let cycles = 0;
  for (let i = 0; i < N; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = target[j]) seen[j] = true;
  }
  return (N - cycles) % 2;
}

/** Number of pairs of tiles (blank ignored) in the wrong order, reading row by row. */
export function inversions(pos: readonly number[]): number {
  const tiles = pos.filter((t) => t !== 0);
  let count = 0;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) count++;
  return count;
}

/** Taxicab distance of the blank from the bottom-right corner. */
export function blankDistance(pos: readonly number[], size: number): number {
  const b = pos.indexOf(0);
  return size - 1 - Math.floor(b / size) + (size - 1 - (b % size));
}

/** The invariant: (permutation parity + blank distance) mod 2. It is 0 for the solved position. */
export function invariant(pos: readonly number[], size: number): number {
  return (permutationParity(pos) + blankDistance(pos, size)) % 2;
}

/** `moves` random slides from the solved position (never undoing the previous one), seeded. */
export function scramble(size: number, moves: number, seed: number): number[] {
  const rand = seededRandom(seed);
  let pos = solvedPosition(size);
  let previousBlank = -1;
  for (let m = 0; m < moves; m++) {
    const options = movableSquares(pos, size).filter((s) => s !== previousBlank);
    const pick = options[Math.floor(rand() * options.length)];
    previousBlank = pos.indexOf(0);
    pos = slide(pos, size, pick);
  }
  return pos;
}

/* ---------- The whole 3 × 3 state space, explored breadth first ---------- */

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];

/** Lehmer-code rank of a permutation of 0..8, in 0..9! − 1. */
function rank9(p: readonly number[]): number {
  let r = 0;
  for (let i = 0; i < 9; i++) {
    let smaller = 0;
    for (let j = i + 1; j < 9; j++) if (p[j] < p[i]) smaller++;
    r += smaller * FACT[8 - i];
  }
  return r;
}

function unrank9(r: number): number[] {
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const out: number[] = [];
  for (let i = 0; i < 9; i++) {
    const f = FACT[8 - i];
    const k = Math.floor(r / f);
    r %= f;
    out.push(pool.splice(k, 1)[0]);
  }
  return out;
}

export interface EightExploration {
  seen: Uint8Array;
  queue: Int32Array;
  head: number;
  tail: number;
  /** Positions reached so far, and how many of them have invariant 0 (should be all). */
  reached: number;
  evenInvariant: number;
  /** Depth (moves from solved) of the most recently processed position. */
  depth: number;
  depths: Uint8Array;
}

export const EIGHT_TOTAL = 362880;

export function startEightExploration(): EightExploration {
  const seen = new Uint8Array(EIGHT_TOTAL);
  const queue = new Int32Array(EIGHT_TOTAL / 2 + 1);
  const depths = new Uint8Array(EIGHT_TOTAL);
  const r = rank9(solvedPosition(3));
  seen[r] = 1;
  queue[0] = r;
  return { seen, queue, head: 0, tail: 1, reached: 1, evenInvariant: 1, depth: 0, depths };
}

/** Process up to `budget` positions from the queue, returning the new state (the arrays are shared). */
export function stepEightExploration(previous: EightExploration, budget = 8000): EightExploration {
  const s = { ...previous };
  let done = 0;
  while (s.head < s.tail && done < budget) {
    const r = s.queue[s.head++];
    const pos = unrank9(r);
    const d = s.depths[r];
    s.depth = d;
    for (const sq of movableSquares(pos, 3)) {
      const next = slide(pos, 3, sq);
      const nr = rank9(next);
      if (s.seen[nr]) continue;
      s.seen[nr] = 1;
      s.depths[nr] = d + 1;
      s.queue[s.tail++] = nr;
      s.reached++;
      if (invariant(next, 3) === 0) s.evenInvariant++;
    }
    done++;
  }
  return s;
}

export const eightExplorationRunning = (s: EightExploration) => s.head < s.tail;
