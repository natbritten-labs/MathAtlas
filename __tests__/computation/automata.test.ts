import { describe, expect, it } from 'vitest';
import {
  accepts,
  acceptedWords,
  allDFAs,
  complementDFA,
  countDFAs,
  distinguishablePrefixes,
  distinguishingSuffix,
  divisibilityDFA,
  findDifference,
  findMistake,
  findPumpingSplit,
  fromTable,
  isAnBn,
  isBalanced,
  isDeterministic,
  minimiseDFA,
  nthFromLastNFA,
  productDFA,
  runDFA,
  runNFA,
  separatingSuffix,
  subsetConstruction,
  wordsUpTo,
} from '@/lib/computation/automata';

describe('DFAs', () => {
  it('the divisibility machine accepts exactly the binary multiples of k', () => {
    for (const k of [1, 2, 3, 5, 7, 12]) {
      const dfa = divisibilityDFA(k);
      expect(isDeterministic(dfa)).toBe(true);
      for (let n = 0; n <= 600; n++) expect(accepts(dfa, n.toString(2)), `${n} mod ${k}`).toBe(n % k === 0);
    }
    const dec = divisibilityDFA(7, 10);
    for (let n = 0; n <= 400; n++) expect(accepts(dec, String(n))).toBe(n % 7 === 0);
  });

  it('records the state after each symbol, with null for the dead state', () => {
    const a = fromTable(['a', 'b'], [{ a: 1 }, { b: 1 }], [1]);
    expect(runDFA(a, 'abb')).toEqual({ trace: [0, 1, 1, 1], accepted: true });
    expect(runDFA(a, 'ba')).toEqual({ trace: [0, null, null], accepted: false });
  });

  it('minimises a redundant machine to the hand-computed one', () => {
    // Binary numbers ≡ 0 mod 3, written with 6 states: remainder r is split into r and r'.
    const six = fromTable(
      ['0', '1'],
      [
        { '0': 0, '1': 4 },
        { '0': 5, '1': 0 },
        { '0': 1, '1': 2 },
        { '0': 3, '1': 1 },
        { '0': 5, '1': 3 },
        { '0': 4, '1': 2 },
      ],
      [0, 3],
    );
    const { dfa, classes, rounds } = minimiseDFA(six);
    expect(dfa.states).toBe(3);
    expect(classes.map((c) => [...c].sort())).toEqual([[0, 3], [1, 4], [2, 5]]);
    expect(rounds.length).toBeGreaterThanOrEqual(2);
    expect(findDifference(dfa, divisibilityDFA(3))).toBeNull();
  });

  it('drops unreachable states and leaves the dead state implicit', () => {
    const a = fromTable(['a', 'b'], [{ a: 1, b: 3 }, { a: 1, b: 2 }, { a: 2, b: 2 }, { a: 3, b: 3 }, { a: 0 }], [1]);
    const { dfa, unreachable } = minimiseDFA(a);
    expect(unreachable).toEqual([4]);
    // Words a⁺: two live states (start, after a's).
    expect(dfa.states).toBe(2);
    for (const w of wordsUpTo(['a', 'b'], 6)) expect(accepts(dfa, w)).toBe(/^a+$/.test(w));
  });

  it('the empty language minimises to one rejecting state', () => {
    const a = fromTable(['a'], [{ a: 1 }, { a: 0 }], []);
    const { dfa } = minimiseDFA(a);
    expect(dfa.states).toBe(1);
    expect(acceptedWords(dfa, 5)).toEqual([]);
  });

  it('finds shortest distinguishing suffixes', () => {
    const d = divisibilityDFA(3);
    expect(distinguishingSuffix(d, 0, 0)).toBeNull();
    expect(distinguishingSuffix(d, 0, 1)).toBe('');
    // From remainder 1 and 2: appending 1 gives 3 ≡ 0 versus 5 ≡ 2.
    expect(distinguishingSuffix(d, 1, 2)).toBe('1');
  });

  it('complements and products agree with the languages', () => {
    const three = divisibilityDFA(3);
    const two = divisibilityDFA(2);
    const not3 = complementDFA(three);
    const six = productDFA(three, two, 'and');
    const either = productDFA(three, two, 'or');
    for (let n = 0; n < 200; n++) {
      const w = n.toString(2);
      expect(accepts(not3, w)).toBe(n % 3 !== 0);
      expect(accepts(six, w)).toBe(n % 6 === 0);
      expect(accepts(either, w)).toBe(n % 2 === 0 || n % 3 === 0);
    }
    // Remainders 1 and 4 (and 2 and 5) behave alike on every suffix, so four states suffice.
    expect(minimiseDFA(six).dfa.states).toBe(4);
  });
});

describe('NFAs and the subset construction', () => {
  it('runs as a set of live states', () => {
    const n = nthFromLastNFA(2);
    expect(runNFA(n, '110').trace).toEqual([[0], [0, 1], [0, 1, 2], [0, 2]]);
    expect(runNFA(n, '110').accepted).toBe(true);
    expect(runNFA(n, '101').accepted).toBe(false);
  });

  it('the n-th-from-last language: n + 1 NFA states, exactly 2ⁿ DFA states, all needed', () => {
    for (let n = 1; n <= 10; n++) {
      const nfa = nthFromLastNFA(n);
      expect(nfa.states).toBe(n + 1);
      const { dfa, truncated } = subsetConstruction(nfa);
      expect(truncated).toBe(false);
      expect(dfa.states).toBe(2 ** n);
      if (n <= 8) expect(minimiseDFA(dfa).dfa.states).toBe(2 ** n);
    }
    const nfa = nthFromLastNFA(5);
    const dfa = subsetConstruction(nfa).dfa;
    for (const w of wordsUpTo(['0', '1'], 9)) expect(accepts(dfa, w)).toBe(w.length >= 5 && w[w.length - 5] === '1');
  });

  it('stops at the state cap and says so', () => {
    const r = subsetConstruction(nthFromLastNFA(12), 100);
    expect(r.truncated).toBe(true);
    expect(r.dfa.states).toBe(100);
  });

  it('handles ε-moves', () => {
    // a* ε b*
    const a = fromTable(['a', 'b'], [{ a: 0, ε: 1 }, { b: 1 }], [1]);
    for (const w of wordsUpTo(['a', 'b'], 6)) expect(accepts(a, w)).toBe(/^a*b*$/.test(w));
    const { dfa } = subsetConstruction(a);
    expect(findDifference(dfa, a)).toBeNull();
  });
});

describe('the limits of finite memory', () => {
  it('finds the loop that pumps', () => {
    const d = divisibilityDFA(3);
    const split = findPumpingSplit(d, '110011')!;
    expect(split.y.length).toBeGreaterThan(0);
    expect((split.x + split.y).length).toBeLessThanOrEqual(d.states);
    for (let i = 0; i < 5; i++) expect(accepts(d, split.x + split.y.repeat(i) + split.z)).toBe(accepts(d, '110011'));
    expect(findPumpingSplit(d, '1')).toBeNull();
  });

  it('aⁿbⁿ keeps producing distinguishable prefixes; a regular language stops at its state count', () => {
    const anbn = distinguishablePrefixes(isAnBn, ['a', 'b'], 7, 8);
    expect(anbn.prefixes.length).toBeGreaterThan(8);
    const d3 = divisibilityDFA(3);
    const reg = distinguishablePrefixes((w) => accepts(d3, w), ['0', '1'], 7, 4);
    expect(reg.prefixes.length).toBe(3);
    expect(separatingSuffix(isAnBn, ['a', 'b'], 'aa', 'aaa', 6)).toBe('bb');
  });

  it('every DFA with up to three states gets aⁿbⁿ wrong on a short word', () => {
    for (let n = 1; n <= 3; n++) {
      let count = 0;
      for (const dfa of allDFAs(n, ['a', 'b'])) {
        count++;
        // Pumping: a mistake shows up by length 2(n + 1).
        expect(findMistake(dfa, isAnBn, 2 * (n + 1))).not.toBeNull();
      }
      expect(count).toBe(countDFAs(n, 2));
    }
  });

  it('checks balanced brackets', () => {
    expect(isBalanced('(()())')).toBe(true);
    expect(isBalanced('())(')).toBe(false);
    expect(isBalanced('(a)')).toBe(false);
  });
});
