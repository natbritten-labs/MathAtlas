/**
 * The Mathieu group M₁₂ as a card trick.
 *
 * Diaconis, Graham and Kantor, "The mathematics of perfect shuffles",
 * Advances in Applied Mathematics 4 (1983) 175–196, §5 (p. 194): in the "up"
 * Monge shuffle, cards are taken one at a time from the top of the deck and
 * placed alternately on the top and the bottom of a new pile, the second card
 * going on top of the first. On m cards it sends the card in position j
 * (counting from 0 at the top) to position ⌊m/2⌋ + (−1)ʲ⌊(j + 1)/2⌋. Together
 * with the reversal z(j) = m − 1 − j, for m = 12 it generates M₁₂.
 *
 * Here we do not take that on trust: a breadth-first search lists every
 * ordering of a sorted 12-card deck reachable with the two shuffles, and the
 * tests check there are exactly 95,040 = 8·9·10·11·12 and that the action is
 * sharply 5-transitive, which (Jordan, 1872) pins the group down as M₁₂.
 */

export const DECK_SIZE = 12;

/** Card faces, in sorted order: card k is the (k + 1)th. */
export const CARD_LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q'] as const;

/** Position map of the up Monge shuffle: the card at position j moves to MONGE[j]. */
export const MONGE: readonly number[] = Array.from(
  { length: DECK_SIZE },
  (_, j) => Math.floor(DECK_SIZE / 2) + (j % 2 === 0 ? 1 : -1) * Math.floor((j + 1) / 2),
);

/** Position map of the reversal. */
export const REVERSE: readonly number[] = Array.from({ length: DECK_SIZE }, (_, j) => DECK_SIZE - 1 - j);

export type Shuffle = 'monge' | 'reverse';
export const SHUFFLE_MAPS: Record<Shuffle, readonly number[]> = { monge: MONGE, reverse: REVERSE };

/** deck[i] is the card at position i (0 = top). Returns the deck after the shuffle. */
export function applyShuffle(deck: readonly number[], map: readonly number[]): number[] {
  const out = new Array<number>(deck.length);
  for (let j = 0; j < deck.length; j++) out[map[j]] = deck[j];
  return out;
}

export const SORTED_DECK: readonly number[] = Array.from({ length: DECK_SIZE }, (_, i) => i);

/** Pack a deck into one exact integer (4 bits per card, 48 bits in all). */
export function deckKey(deck: ArrayLike<number>, offset = 0): number {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < 6; i++) lo = lo * 16 + deck[offset + i];
  for (let i = 6; i < 12; i++) hi = hi * 16 + deck[offset + i];
  return hi * 16777216 + lo;
}

export interface M12Exploration {
  count: number;
  /** count × 12 cards, in BFS order (the sorted deck first). */
  decks: Uint8Array;
  /** Shuffles needed to reach each deck from the sorted one. */
  depth: Uint8Array;
  /** BFS parent of each deck (−1 for the root) and the shuffle that led to it. */
  parent: Int32Array;
  move: Uint8Array;
  index: Map<number, number>;
  /** How many decks are first reached after 0, 1, 2, … shuffles. */
  layerSizes: number[];
}

const MOVES: Shuffle[] = ['monge', 'reverse'];

/** Every ordering reachable from the sorted deck, by breadth-first search. */
export function exploreM12(): M12Exploration {
  const cap = 95040;
  let decks = new Uint8Array(cap * DECK_SIZE);
  let depth = new Uint8Array(cap);
  let parent = new Int32Array(cap);
  let move = new Uint8Array(cap);
  const index = new Map<number, number>();
  decks.set(SORTED_DECK, 0);
  parent[0] = -1;
  index.set(deckKey(SORTED_DECK), 0);
  let count = 1;
  const next = new Array<number>(DECK_SIZE);
  for (let head = 0; head < count; head++) {
    for (let m = 0; m < MOVES.length; m++) {
      const map = SHUFFLE_MAPS[MOVES[m]];
      for (let j = 0; j < DECK_SIZE; j++) next[map[j]] = decks[head * DECK_SIZE + j];
      const key = deckKey(next);
      if (index.has(key)) continue;
      if (count === decks.length / DECK_SIZE) {
        // More than expected: grow rather than fail, so a wrong group still reports its true size.
        const grow = <T extends Uint8Array | Int32Array>(a: T): T => {
          const b = new (a.constructor as new (n: number) => T)(a.length * 2);
          b.set(a);
          return b;
        };
        decks = grow(decks);
        depth = grow(depth);
        parent = grow(parent);
        move = grow(move);
      }
      decks.set(next, count * DECK_SIZE);
      depth[count] = depth[head] + 1;
      parent[count] = head;
      move[count] = m;
      index.set(key, count);
      count++;
    }
  }
  const layerSizes: number[] = [];
  for (let i = 0; i < count; i++) layerSizes[depth[i]] = (layerSizes[depth[i]] ?? 0) + 1;
  return { count, decks, depth, parent, move, index, layerSizes };
}

/** The deck at a BFS index. */
export function deckAt(ex: M12Exploration, i: number): number[] {
  return Array.from(ex.decks.subarray(i * DECK_SIZE, (i + 1) * DECK_SIZE));
}

/** A shortest list of shuffles taking the sorted deck to deck i. */
export function shortestWord(ex: M12Exploration, i: number): Shuffle[] {
  const word: Shuffle[] = [];
  for (let k = i; ex.parent[k] >= 0; k = ex.parent[k]) word.push(MOVES[ex.move[k]]);
  return word.reverse();
}

/** BFS indices of the reachable decks with card c at position p for every pin [c, p]. */
export function decksMatching(ex: M12Exploration, pins: readonly (readonly [number, number])[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < ex.count; i++) {
    let ok = true;
    for (const [c, p] of pins)
      if (ex.decks[i * DECK_SIZE + p] !== c) {
        ok = false;
        break;
      }
    if (ok) out.push(i);
  }
  return out;
}

/** |M₁₂| / (12 · 11 · … · (12 − k + 1)): decks matching k pins, if the group is k-transitive. */
export function expectedMatches(k: number): number {
  let n = 95040;
  for (let i = 0; i < k; i++) n /= DECK_SIZE - i;
  return n;
}

/** 12! as a number (exact: 479,001,600). */
export const FACTORIAL_12 = 479001600;
