import { fromTable, nthFromLastNFA, type Automaton } from '@/lib/computation/automata';

/** Small NFAs shared by the Nondeterminism demos. */
export type NfaPresetId = 'third' | 'abb' | 'astarbstar';

export const NFA_PRESETS: Record<NfaPresetId, { label: string; automaton: Automaton; word: string; note: string }> = {
  third: {
    label: '3rd from the end is 1',
    automaton: nthFromLastNFA(3),
    word: '0110100',
    note: 'q0 loops on everything and, on a 1, may also guess “this 1 is third from the end” and move to q1. The guess is right if the word ends exactly two symbols later.',
  },
  abb: {
    label: 'Contains abb',
    automaton: fromTable(['a', 'b'], [{ a: [0, 1], b: 0 }, { b: 2 }, { b: 3 }, { a: 3, b: 3 }], [3]),
    word: 'babbab',
    note: 'q0 waits; on any a it may guess that abb starts here.',
  },
  astarbstar: {
    label: 'a*b* with an ε-move',
    automaton: fromTable(['a', 'b'], [{ a: 0, ε: 1 }, { b: 1 }], [1]),
    word: 'aabbb',
    note: 'The ε-arrow lets the machine move from q0 to q1 without reading anything, so q1 is live whenever q0 is.',
  },
};
