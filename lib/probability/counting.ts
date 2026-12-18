/**
 * Counting: arrangements and selections, the birthday problem, and poker hands. Exact counts
 * come from formulas; the tests check them against brute-force enumeration.
 */

import { choose } from '@/lib/statistics/distributions';
import { randInt, type Rng } from './random';

/** n! as a float (exact below 2^53, that is up to 18!). */
export function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export type SelectionMode = 'ordered-without' | 'unordered-without' | 'ordered-with' | 'unordered-with';

/** The number of ways to choose k of n items under each of the four rules. */
export function selectionCount(n: number, k: number, mode: SelectionMode): number {
  if (k < 0 || n < 0) return 0;
  switch (mode) {
    case 'ordered-without': {
      if (k > n) return 0;
      let r = 1;
      for (let i = 0; i < k; i++) r *= n - i;
      return r;
    }
    case 'unordered-without':
      return choose(n, k);
    case 'ordered-with':
      return Math.pow(n, k);
    case 'unordered-with':
      return n === 0 ? (k === 0 ? 1 : 0) : choose(n + k - 1, k);
  }
}

/** Every selection of k items from n (labelled 0..n−1), listed in order. For small n and k. */
export function listSelections(n: number, k: number, mode: SelectionMode, limit = 5000): number[][] {
  const out: number[][] = [];
  const ordered = mode.startsWith('ordered');
  const repeat = mode.endsWith('with');
  const walk = (prefix: number[]) => {
    if (out.length >= limit) return;
    if (prefix.length === k) {
      out.push(prefix.slice());
      return;
    }
    const start = ordered ? 0 : prefix.length ? prefix[prefix.length - 1] + (repeat ? 0 : 1) : 0;
    for (let i = start; i < n; i++) {
      if (!repeat && prefix.includes(i)) continue;
      prefix.push(i);
      walk(prefix);
      prefix.pop();
    }
  };
  walk([]);
  return out;
}

// ---------------------------------------------------------------------------
// The birthday problem
// ---------------------------------------------------------------------------

/** P(at least two of n people share a birthday) with `days` equally likely birthdays. */
export function birthdayShared(n: number, days = 365): number {
  if (n > days) return 1;
  let allDifferent = 1;
  for (let i = 0; i < n; i++) allDifferent *= (days - i) / days;
  return 1 - allDifferent;
}

/** The smallest group with a shared birthday at least as likely as `target`. */
export function birthdayThreshold(days = 365, target = 0.5): number {
  let n = 1;
  while (birthdayShared(n, days) < target && n <= days) n++;
  return n;
}

/** Expected number of pairs sharing a birthday: C(n, 2)/days. */
export function expectedSharedPairs(n: number, days = 365): number {
  return (n * (n - 1)) / 2 / days;
}

/** One random group: the birthdays, and the first pair of people who share one (or null). */
export function birthdayGroup(rng: Rng, n: number, days = 365): { birthdays: number[]; pair: [number, number] | null } {
  const birthdays = Array.from({ length: n }, () => randInt(rng, days));
  const seen = new Map<number, number>();
  let pair: [number, number] | null = null;
  birthdays.forEach((d, i) => {
    if (pair) return;
    const j = seen.get(d);
    if (j !== undefined) pair = [j, i];
    else seen.set(d, i);
  });
  return { birthdays, pair };
}

// ---------------------------------------------------------------------------
// Poker hands
// ---------------------------------------------------------------------------

export const HAND_CATEGORIES = [
  'Straight flush',
  'Four of a kind',
  'Full house',
  'Flush',
  'Straight',
  'Three of a kind',
  'Two pair',
  'One pair',
  'High card',
] as const;

export type HandCategory = (typeof HAND_CATEGORIES)[number];

/** Number of 5-card hands in each category, from counting arguments. Royal flushes count as straight flushes. */
export const HAND_COUNTS: Record<HandCategory, number> = {
  'Straight flush': 10 * 4,
  'Four of a kind': 13 * 48,
  'Full house': 13 * choose(4, 3) * 12 * choose(4, 2),
  Flush: 4 * (choose(13, 5) - 10),
  Straight: 10 * (4 ** 5 - 4),
  'Three of a kind': 13 * choose(4, 3) * choose(12, 2) * 4 * 4,
  'Two pair': choose(13, 2) * choose(4, 2) ** 2 * 11 * 4,
  'One pair': 13 * choose(4, 2) * choose(12, 3) * 4 ** 3,
  'High card': (choose(13, 5) - 10) * (4 ** 5 - 4),
};

export const TOTAL_HANDS = choose(52, 5);

/** A card is 0..51: rank = card % 13 (0 = two … 12 = ace), suit = floor(card / 13). */
export const rankOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13);

const RANKS = '23456789TJQKA';
const SUITS = '♠♥♦♣';
export const cardLabel = (card: number) => `${RANKS[rankOf(card)]}${SUITS[suitOf(card)]}`;
export const isRed = (card: number) => suitOf(card) === 1 || suitOf(card) === 2;

/** The category of a five-card hand. */
export function classifyHand(cards: readonly number[]): HandCategory {
  const counts = new Array<number>(13).fill(0);
  for (const c of cards) counts[rankOf(c)]++;
  const flush = cards.every((c) => suitOf(c) === suitOf(cards[0]));
  const ranks = counts.map((c, r) => (c ? r : -1)).filter((r) => r >= 0);
  const straight =
    ranks.length === 5 && (ranks[4] - ranks[0] === 4 || (ranks[4] === 12 && ranks[3] === 3)); // A-2-3-4-5 wheel
  if (straight && flush) return 'Straight flush';
  const shape = counts.filter((c) => c > 0).sort((a, b) => b - a).join('');
  if (shape === '41') return 'Four of a kind';
  if (shape === '32') return 'Full house';
  if (flush) return 'Flush';
  if (straight) return 'Straight';
  if (shape === '311') return 'Three of a kind';
  if (shape === '221') return 'Two pair';
  if (shape === '2111') return 'One pair';
  return 'High card';
}

/** Five distinct cards from a shuffled deck. */
export function dealHand(rng: Rng): number[] {
  const hand: number[] = [];
  while (hand.length < 5) {
    const c = randInt(rng, 52);
    if (!hand.includes(c)) hand.push(c);
  }
  return hand.sort((a, b) => rankOf(a) - rankOf(b) || a - b);
}
