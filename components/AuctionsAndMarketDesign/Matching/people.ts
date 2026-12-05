/**
 * Names, colours and random preferences shared by the matching and
 * school-choice demos.
 */
import { mulberry32, shuffled } from '@/lib/auctions-and-market-design/random';
import type { Market } from '@/lib/auctions-and-market-design/matching';

export const STUDENT_NAMES = ['Ada', 'Ben', 'Cai', 'Dev', 'Eve', 'Finn', 'Gus', 'Hana'];
export const SCHOOL_NAMES = ['North', 'East', 'South', 'West'];
export const SCHOOL_COLORS = ['#38bdf8', '#fb923c', '#a78bfa', '#f472b6'];
/** A second one-to-one side for the stable-matching demos. */
export const RECEIVER_NAMES = ['Ivy', 'Jo', 'Kit', 'Lea', 'Max'];
export const RECEIVER_COLORS = ['#38bdf8', '#fb923c', '#a78bfa', '#f472b6', '#a3e635'];

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Random full rankings for one side of a market. */
export function dealRankings(rand: () => number, people: number, options: number): number[][] {
  return range(people).map(() => shuffled(range(options), rand));
}

/** A random many-to-one market with full lists. */
export function dealMarket(seed: number, students: number, capacities: number[]): Market {
  const rand = mulberry32(seed);
  return {
    studentPrefs: dealRankings(rand, students, capacities.length),
    schoolPriorities: dealRankings(rand, capacities.length, students),
    capacities,
  };
}

/** Move item `x` to the front of a list (a click on a preference chip). */
export function promote(list: readonly number[], x: number): number[] {
  return [x, ...list.filter((y) => y !== x)];
}

export const ordinal = (k: number) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][k] ?? `${k + 1}th`;
