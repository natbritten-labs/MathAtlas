import { describe, expect, it } from 'vitest';
import { accepts, allDFAs, countDFAs, findMistake, fromTable, type Automaton } from '@/lib/computation/automata';
import { ANBN, BRACKETS, DfaEnumeration, pump, pumpingAttack, pumpingConsistent, shortestMistake } from '@/lib/computation/finite-memory';

/** Shortest-first, alphabet-order mistake by brute force. */
const bruteMistake = (a: Automaton, lang: typeof ANBN, maxLength: number) => findMistake(a, lang.contains, maxLength);

// Accepts ε, ab and aabb: counts up to two a's and back down.
const UP_TO_TWO = fromTable(
  ['a', 'b'],
  [{ a: 1 }, { a: 2, b: 3 }, { b: 4 }, {}, { b: 3 }],
  [0, 3],
);

describe('counter languages', () => {
  it('ANBN and BRACKETS agree with their membership tests', () => {
    for (const lang of [ANBN, BRACKETS]) {
      const [u, d] = lang.alphabet;
      const words = [''];
      for (let i = 0; i < words.length && words.length < 2000; i++) if (words[i].length < 9) words.push(words[i] + u, words[i] + d);
      for (const w of words) {
        let s = lang.start;
        for (const c of w) s = lang.step(s, c === u ? 0 : 1);
        expect(lang.accept(s)).toBe(lang.contains(w));
      }
    }
  });

  it('shortestMistake matches brute force', () => {
    expect(shortestMistake(UP_TO_TWO, ANBN)).toBe('aaabbb');
    expect(bruteMistake(UP_TO_TWO, ANBN, 8)).toBe('aaabbb');
    for (const a of allDFAs(2, ['a', 'b'])) expect(shortestMistake(a, ANBN)).toBe(bruteMistake(a, ANBN, 10));
    let k = 0;
    for (const a of allDFAs(3, ['(', ')'])) {
      if (k++ % 7) continue;
      expect(shortestMistake(a, BRACKETS)).toBe(bruteMistake(a, BRACKETS, 10));
    }
  });
});

describe('enumerating every small DFA', () => {
  for (const lang of [ANBN, BRACKETS]) {
    it(`agrees with brute force for 1 to 3 states (${lang.name})`, () => {
      for (const n of [1, 2, 3]) {
        const e = new DfaEnumeration(n, lang);
        while (!e.done) e.advance(100);
        expect(e.stats.checked).toBe(countDFAs(n, 2));
        expect(e.stats.survivors).toBe(0);
        const histogram = Array(e.stats.histogram.length).fill(0);
        let best = 0;
        for (const a of allDFAs(n, lang.alphabet)) {
          const m = shortestMistake(a, lang, 30)!;
          histogram[m.length]++;
          best = Math.max(best, m.length);
        }
        expect(e.stats.histogram).toEqual(histogram);
        expect(e.stats.best!.length).toBe(best);
        const champion = e.machine(e.stats.best!.table, e.stats.best!.mask);
        expect(shortestMistake(champion, lang)!.length).toBe(best);
      }
    });
  }

  it('records the champions: the longest any n-state machine survives', () => {
    const champions = (lang: typeof ANBN) =>
      [1, 2, 3, 4].map((n) => {
        const e = new DfaEnumeration(n, lang);
        while (!e.done) e.advance(5000);
        expect(e.stats.checked).toBe(countDFAs(n, 2));
        expect(e.stats.survivors).toBe(0);
        return e.stats.best!.length;
      });
    // The first mistake of the best machine with 1, 2, 3, 4 states is on a word of this length.
    // For aⁿbⁿ a fourth state buys nothing: being right on every word up to length 4 needs the
    // five classes of ε, a, aa, b and ab.
    expect(champions(ANBN)).toEqual([1, 2, 4, 4]);
    expect(champions(BRACKETS)).toEqual([1, 2, 4, 6]);
  }, 30_000);
});

describe('the pumping attack', () => {
  it('finds a word the counting machine gets wrong', () => {
    const attack = pumpingAttack(UP_TO_TWO, ANBN);
    expect(attack.p).toBe(6);
    expect(attack.word).toBe('aaaaaabbbbbb');
    expect(attack.split.y).toMatch(/^a+$/);
    expect(attack.acceptsWord).toBe(false);
    expect(attack.wrongWord).toBe(attack.word);
    expect(pumpingConsistent(UP_TO_TWO, attack.split)).toBe(true);
  });

  it('when the machine accepts aᵖbᵖ, pumping down gives a wrong acceptance', () => {
    // Accepts a*b*: right on every aⁿbⁿ but wrong elsewhere.
    const aStarBStar = fromTable(['a', 'b'], [{ a: 0, b: 1 }, { b: 1 }], [0, 1]);
    const attack = pumpingAttack(aStarBStar, ANBN);
    expect(attack.acceptsWord).toBe(true);
    expect(attack.wrongIsInLanguage).toBe(false);
    expect(accepts(aStarBStar, attack.wrongWord)).toBe(true);
    expect(attack.wrongWord).toBe(pump(attack.split, 0));
  });

  it('works for brackets and for every 2-state machine', () => {
    for (const a of allDFAs(2, ['(', ')'])) {
      const attack = pumpingAttack(a, BRACKETS);
      expect(accepts(a, attack.wrongWord)).not.toBe(BRACKETS.contains(attack.wrongWord));
      expect(pumpingConsistent(a, attack.split)).toBe(true);
    }
  });
});
