import { addressOf } from './hamming';
import type { Rng } from './random';

/* Hats: players see every hat but their own and must guess or pass, all at once. */

export type Guess = 0 | 1 | null;

/**
 * Hamming's strategy for n = 2^r − 1 players. Player p imagines their own hat both ways. If one choice would
 * make the whole row a codeword, they guess the other; if neither would, they pass.
 */
export function hatGuesses(hats: readonly number[]): Guess[] {
  return hats.map((_, i) => {
    const seen = hats.map((h, j) => (j === i ? 0 : h));
    const s = addressOf(seen);
    if (s === 0) return 1;
    return s === i + 1 ? 0 : null;
  });
}

/** The team wins when somebody guesses and nobody guesses wrong. */
export function hatsWin(hats: readonly number[], guesses: readonly Guess[]): boolean {
  return guesses.some((g) => g !== null) && guesses.every((g, i) => g === null || g === hats[i]);
}

/** Wins over every one of the 2^n rows of hats. */
export function countWins(n: number, strategy: (hats: number[]) => Guess[]): { wins: number; total: number } {
  let wins = 0;
  for (let w = 0; w < 1 << n; w++) {
    const hats = Array.from({ length: n }, (_, i) => (w >> i) & 1);
    if (hatsWin(hats, strategy(hats))) wins++;
  }
  return { wins, total: 1 << n };
}

/* Pooled testing. Pool j holds every sample whose number, counted from 1, has binary digit j. */

export const poolsFor = (n: number): number[][] => {
  const digits = Math.floor(Math.log2(n)) + 1;
  return Array.from({ length: digits }, (_, j) => Array.from({ length: n }, (_, i) => i + 1).filter((s) => (s >> j) & 1));
};

/** Pool results: a pool is positive when any sample in it is. */
export const poolResults = (n: number, positive: ReadonlySet<number>): number[] => poolsFor(n).map((p) => (p.some((s) => positive.has(s)) ? 1 : 0));

/** Expected tests per person in Dorfman's 1943 scheme with groups of g at infection rate p. */
export const dorfmanCost = (p: number, g: number): number => (g <= 1 ? 1 : 1 / g + 1 - (1 - p) ** g);

export function bestGroup(p: number, most = 64): number {
  let best = 1;
  for (let g = 2; g <= most; g++) if (dorfmanCost(p, g) < dorfmanCost(p, best)) best = g;
  return best;
}

/** Actually run Dorfman's scheme on a random crowd. */
export function runDorfman(p: number, g: number, people: number, rng: Rng): { tests: number; positives: number; retested: number[] } {
  let tests = 0;
  let positives = 0;
  const retested: number[] = [];
  for (let at = 0, group = 0; at < people; at += g, group++) {
    const size = Math.min(g, people - at);
    let hit = 0;
    for (let i = 0; i < size; i++) if (rng() < p) hit++;
    positives += hit;
    tests++;
    if (hit && size > 1) {
      tests += size;
      retested.push(group);
    }
  }
  return { tests, positives, retested };
}

/* A four-by-four sudoku as an erasure code. */

const UNITS: readonly (readonly number[])[] = [
  ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => 4 * r + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => 4 * r + c)),
  ...[0, 2, 8, 10].map((o) => [o, o + 1, o + 4, o + 5]),
];

export const sudokuPeers: readonly number[][] = Array.from({ length: 16 }, (_, i) => [...new Set(UNITS.filter((u) => u.includes(i)).flat())].filter((j) => j !== i));

/** Digits that a cell could still hold given the filled cells it shares a row, column or box with. */
export const candidates = (grid: readonly number[], i: number): number[] =>
  grid[i] ? [grid[i]] : [1, 2, 3, 4].filter((v) => sudokuPeers[i].every((j) => grid[j] !== v));

/** All completions, up to a limit. */
export function completions(grid: readonly number[], limit = Infinity): number[][] {
  const out: number[][] = [];
  const work = [...grid];
  const go = () => {
    if (out.length >= limit) return;
    let best = -1;
    let options: number[] = [];
    for (let i = 0; i < 16; i++) {
      if (work[i]) continue;
      const c = candidates(work, i);
      if (best < 0 || c.length < options.length) {
        best = i;
        options = c;
      }
    }
    if (best < 0) {
      out.push([...work]);
      return;
    }
    for (const v of options) {
      work[best] = v;
      go();
    }
    work[best] = 0;
  };
  go();
  return out;
}

/** Fill cells with a single candidate until none is left: the peeling an erasure decoder does. Returns the order filled. */
export function peelSudoku(grid: readonly number[]): { grid: number[]; order: number[] } {
  const work = [...grid];
  const order: number[] = [];
  for (let moved = true; moved; ) {
    moved = false;
    for (let i = 0; i < 16; i++) {
      if (work[i]) continue;
      const c = candidates(work, i);
      if (c.length === 1) {
        work[i] = c[0];
        order.push(i);
        moved = true;
      }
    }
  }
  return { grid: work, order };
}
