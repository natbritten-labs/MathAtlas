import { describe, it, expect } from 'vitest';
import {
  MONGE,
  REVERSE,
  SORTED_DECK,
  applyShuffle,
  deckAt,
  decksMatching,
  expectedMatches,
  exploreM12,
  shortestWord,
} from '@/lib/simple-groups/mathieu';

const ex = exploreM12();

describe('the Mongean shuffle', () => {
  it('deals alternately to the top and bottom, second card on top', () => {
    // 1-based: 1…12 becomes 12 10 8 6 4 2 1 3 5 7 9 11 (top to bottom).
    expect(applyShuffle(SORTED_DECK, MONGE).map((c) => c + 1)).toEqual([12, 10, 8, 6, 4, 2, 1, 3, 5, 7, 9, 11]);
    expect(applyShuffle(SORTED_DECK, REVERSE)).toEqual([...SORTED_DECK].reverse());
  });

  it('has order 10 on 12 cards', () => {
    let d = [...SORTED_DECK];
    let k = 0;
    do {
      d = applyShuffle(d, MONGE);
      k++;
    } while (d.join() !== SORTED_DECK.join());
    expect(k).toBe(10);
  });
});

describe('the group generated with reversal', () => {
  it('reaches exactly 95,040 orderings', () => {
    expect(ex.count).toBe(95040);
    expect(ex.layerSizes.reduce((a, b) => a + b, 0)).toBe(95040);
  });

  it('is sharply 5-transitive: the first five cards’ positions determine the deck', () => {
    const seen = new Set<string>();
    for (let i = 0; i < ex.count; i++) {
      const d = deckAt(ex, i);
      seen.add([0, 1, 2, 3, 4].map((c) => d.indexOf(c)).join(','));
    }
    expect(seen.size).toBe(12 * 11 * 10 * 9 * 8);
  });

  it('matches the transitivity counts for k pins', () => {
    const pins: [number, number][] = [[3, 0], [7, 5], [0, 11], [10, 2], [5, 6], [1, 1]];
    for (let k = 1; k <= 5; k++) expect(decksMatching(ex, pins.slice(0, k))).toHaveLength(expectedMatches(k));
    expect(decksMatching(ex, pins).length).toBeLessThanOrEqual(1);
  });

  it('replays a shortest word to the right deck', () => {
    for (const i of [1, 500, 12345, 95039]) {
      let d = [...SORTED_DECK];
      for (const s of shortestWord(ex, i)) d = applyShuffle(d, s === 'monge' ? MONGE : REVERSE);
      expect(d).toEqual(deckAt(ex, i));
      expect(shortestWord(ex, i)).toHaveLength(ex.depth[i]);
    }
  });
});
