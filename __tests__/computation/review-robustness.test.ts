import { describe, expect, it } from 'vitest';
import { acceptedWords, accepts, findDifference, fromTable, minimiseDFA, subsetConstruction, wordsUpTo, type Automaton, type Edge } from '@/lib/computation/automata';
import { addState, removeState } from '@/lib/computation/automaton-edit';
import { GrammarError, cyk, parseGrammar, parseTrees, toCNF } from '@/lib/computation/grammar';
import { alphaEqual, normalise, parseLambda, show, findRedex } from '@/lib/computation/lambda';
import { parseRecursive, usesMu } from '@/lib/computation/recursive';
import { MAX_REGEX_NODES, RegexError, parseRegex, stateElimination, thompson } from '@/lib/computation/regex';

/** A small deterministic pseudo-random generator, so the random checks are repeatable. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('regular expressions: size limits and edge cases', () => {
  it('rejects nested + signs before they double the expression exponentially', () => {
    const t = Date.now();
    expect(() => parseRegex('a' + '+'.repeat(79))).toThrow(RegexError);
    expect(() => parseRegex('(((((ab|ba)+)+)+)+)+')).toThrow(/nested \+/);
    expect(Date.now() - t).toBeLessThan(200);
    // An ordinary + is fine.
    expect(thompson(parseRegex('(ab|ba)+')).states).toBeLessThan(2 * MAX_REGEX_NODES);
  });

  it('round-trips ∅, ε, (a*)*, a**, (a|) and (|a)*b through Thompson and state elimination', () => {
    for (const text of ['∅', 'ε', '(a*)*', 'a**', '(a|)', '(|a)*b', 'a∅', '(a|∅)*', '|']) {
      const nfa = thompson(parseRegex(text), ['a', 'b']);
      const back = thompson(stateElimination(nfa).regex, ['a', 'b']);
      expect(findDifference(nfa, back), text).toBeNull();
    }
    expect(minimiseDFA(subsetConstruction(thompson(parseRegex('∅'), ['a'])).dfa).dfa.accepting).toEqual([false]);
  });

  it('reports malformed input with a position instead of throwing anything else', () => {
    for (const bad of ['(', ')', 'a)', '*a', '(*)', 'a|*', '.', '(()', 'ab(c']) {
      expect(() => parseRegex(bad), bad).toThrow(RegexError);
    }
  });
});

describe('acceptedWords', () => {
  it('agrees with brute force on random partial DFAs', () => {
    const rand = rng(7);
    for (let trial = 0; trial < 400; trial++) {
      const n = 1 + Math.floor(rand() * 5);
      const alphabet = ['a', 'b', 'c'].slice(0, 1 + Math.floor(rand() * 3));
      const edges: Edge[] = [];
      for (let q = 0; q < n; q++) for (const s of alphabet) if (rand() < 0.8) edges.push({ from: q, to: Math.floor(rand() * n), symbol: s });
      const a: Automaton = { states: n, alphabet, start: Math.floor(rand() * n), accepting: Array.from({ length: n }, () => rand() < 0.3), edges };
      const limit = 1 + Math.floor(rand() * 20);
      const brute = wordsUpTo(alphabet, 5).filter((w) => accepts(a, w));
      expect(acceptedWords(a, 5, limit)).toEqual(brute.slice(0, limit));
    }
  });

  it('is quick for a large alphabet whose words are rare (it used to scan 200,000 words)', () => {
    const minimal = minimiseDFA(subsetConstruction(thompson(parseRegex('abcdefghijklmnopqrstuvwxyz'))).dfa).dfa;
    const t = Date.now();
    expect(acceptedWords(minimal, 6, 14)).toEqual([]);
    expect(Date.now() - t).toBeLessThan(100);
  });
});

describe('automaton editing', () => {
  it('gives a new state a name no other state has, even after a deletion', () => {
    const a = fromTable(['a'], [{ a: 1 }, { a: 2 }, { a: 0 }], [0], 0, ['q0', 'q1', 'q2']);
    const b = addState(removeState(a, 1));
    expect(b.names).toEqual(['q0', 'q2', 'q3']);
  });
});

describe('grammars', () => {
  it('finds every parse tree even when a cut unit cycle was met first elsewhere', () => {
    // S(0,1) is derived first through S → A → S; A(0,1) must not be remembered as having no tree.
    const g = parseGrammar('T -> SB | AA\nS -> A | x\nA -> S\nB -> y');
    expect(cyk(toCNF(g), 'xx').accepted).toBe(true);
    expect(parseTrees(g, 'xx').trees).toHaveLength(1);
    const g2 = parseGrammar('T -> SA | AA\nS -> A | x\nA -> S');
    expect(parseTrees(g2, 'xx').trees).toHaveLength(2);
  });

  it('refuses a normal form too large for the CYK table to fill quickly', () => {
    const letters = 'ABCDEFGHIJKLMNOPQRTUVWXYZ';
    const alts = Array.from({ length: 8 }, (_, k) => Array.from({ length: 12 }, (_, j) => letters[(k * 7 + j * 3) % letters.length]).join(''));
    const text = ['S -> ' + alts.join(' | ') + ' | a', ...[...letters].map((L) => `${L} -> ε | a`)].join('\n');
    const g = parseGrammar(text);
    expect(() => toCNF(g)).toThrow(GrammarError);
    // Repeated nullable symbols collapse to few variants and stay allowed.
    const cnf = toCNF(parseGrammar('S -> SSSSSSSSSSSS | a | ε'));
    expect(cyk(cnf, 'aaaa').accepted).toBe(true);
  });
});

describe('lambda calculus', () => {
  it('renames bound variables to avoid capture', () => {
    expect(show(normalise(parseLambda('(λx.λy.x) y')).term)).toBe('λy1.y');
    expect(alphaEqual(normalise(parseLambda('(λx y z.x y z) y z')).term, parseLambda('λw.y z w'))).toBe(true);
    expect(show(normalise(parseLambda('(λf.λy1.f y) (λz.y1)')).term)).toBe('λy2.y1');
    expect(show(normalise(parseLambda('(λx.λx.x) a')).term)).toBe('λx.x');
  });

  it('finds redexes in time linear in the depth of the term', () => {
    const r = normalise(parseLambda('Y g'), 'normal', 10_000);
    const t = Date.now();
    expect(findRedex(r.term, 'normal')).not.toBeNull();
    const again = normalise(parseLambda('Y g'), 'normal', 10_000);
    expect(again.stop).toBe('size');
    expect(Date.now() - t).toBeLessThan(2000);
  });
});

describe('μ-recursion', () => {
  it('detects μ through named functions without expanding shared definitions', () => {
    const lines = ['f0(x) = μy[ S(y) ]', 'g0(x) = S(x)'];
    for (let k = 1; k <= 60; k++) {
      lines.push(`f${k}(x) = f${k - 1}(f${k - 1}(x))`);
      lines.push(`g${k}(x) = g${k - 1}(g${k - 1}(x))`);
    }
    const p = parseRecursive(lines.join('\n'));
    const t = Date.now();
    expect(usesMu(p.byName.get('f60')!)).toBe(true);
    expect(usesMu(p.byName.get('g60')!)).toBe(false);
    expect(Date.now() - t).toBeLessThan(100);
  });
});
