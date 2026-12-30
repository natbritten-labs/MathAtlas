/** What the floor of the Game Theory room needs beside the rules themselves, which are in evolution.ts */
import type { Grid } from './evolution';

/** Beyond this many generations of doing the same, a player's tile grows no deeper in colour */
export const SETTLED = 9;

/**
 * What a player does and for how long, in one number: 1 has just turned to cooperating, 2 did so a generation
 * ago, and so on, while −1 has just turned to defecting. This gives the number one generation later.
 */
export function mood(before: number, cooperates: number): number {
  if (cooperates) return before > 0 ? Math.min(before + 1, SETTLED) : 1;
  return before < 0 ? Math.max(before - 1, -SETTLED) : -1;
}

/** Where the pattern changes its character. Scores are whole numbers up to 9 against b times whole numbers, so only such ratios matter. */
export const CHASE = { from: 9 / 5, to: 2 } as const;

export type Regime = 'cooperators' | 'chase' | 'defectors';
export const regime = (b: number): Regime => (b <= CHASE.from ? 'cooperators' : b < CHASE.to ? 'chase' : 'defectors');

/** How many of a player's eight neighbours cooperate. The edges join up, as they do in the game. */
export function helpers({ size, cells }: Grid, row: number, column: number): number {
  let n = -cells[row * size + column];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += cells[((row + i + size) % size) * size + ((column + j + size) % size)];
  return n;
}

/** The same grid after one player, or everybody within `reach` of it, is made to cooperate (1) or defect (0) */
export function changed({ size, cells }: Grid, row: number, column: number, to: 0 | 1, reach = 0): Grid {
  const next = cells.slice();
  for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) next[((row + i + size) % size) * size + ((column + j + size) % size)] = to;
  return { size, cells: next };
}
