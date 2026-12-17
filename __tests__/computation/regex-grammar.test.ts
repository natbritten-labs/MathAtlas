import { describe, expect, it } from 'vitest';
import { accepts, minimiseDFA, subsetConstruction, wordsUpTo } from '@/lib/computation/automata';
import { MAX_REGEX_LENGTH, RegexError, parseRegex, regexMatches, regexToString, stateElimination, thompson } from '@/lib/computation/regex';
import { cyk, generate, GrammarError, leftmostDerivation, parseGrammar, parseTrees, toCNF, treeToString, treeYield } from '@/lib/computation/grammar';
import { PDA_ANBN, PDA_BRACKETS, PDA_PALINDROMES, runPDA } from '@/lib/computation/pda';
import { isAnBn, isBalanced } from '@/lib/computation/automata';

const REGEXES = ['(a|b)*abb', 'a*b*', '(ab|ba)*', 'a(a|b)*a|a', '(a|ε)b+', '((a|b)(a|b))*', 'a?b?a?', '(aa|b)*(ab)?', '∅|a', '(a*b*)*', 'ε'];

/** JavaScript's own regex engine as an independent check. */
const jsRegex = (r: string) => new RegExp(`^(?:${r.replace(/ε/g, '').replace(/∅/g, '[^\\s\\S]')})$`);

describe('regular expressions', () => {
  it('match the same words as JavaScript regexes', () => {
    for (const src of REGEXES) {
      const r = parseRegex(src);
      const js = jsRegex(src);
      for (const w of wordsUpTo(['a', 'b'], 7)) expect(regexMatches(r, w), `${src} on "${w}"`).toBe(js.test(w));
    }
  });

  it('round-trip: regex → Thompson NFA → DFA → minimal DFA → regex keeps the language', () => {
    for (const src of REGEXES) {
      const r = parseRegex(src);
      const nfa = thompson(r, ['a', 'b']);
      const dfa = subsetConstruction(nfa).dfa;
      const min = minimiseDFA(dfa).dfa;
      const back = stateElimination(min).regex;
      const reparsed = parseRegex(regexToString(back));
      for (const w of wordsUpTo(['a', 'b'], 7)) {
        const expected = regexMatches(r, w);
        expect(accepts(nfa, w), `${src} NFA "${w}"`).toBe(expected);
        expect(accepts(min, w), `${src} minimal DFA "${w}"`).toBe(expected);
        expect(regexMatches(reparsed, w), `${src} → ${regexToString(back)} on "${w}"`).toBe(expected);
      }
    }
  });

  it('(a|b)*abb has the textbook four-state minimal DFA', () => {
    const min = minimiseDFA(subsetConstruction(thompson(parseRegex('(a|b)*abb'))).dfa).dfa;
    expect(min.states).toBe(4);
  });

  it('elimination order changes the expression but not the language', () => {
    const min = minimiseDFA(subsetConstruction(thompson(parseRegex('(a|b)*abb'))).dfa).dfa;
    const one = stateElimination(min, [0, 1, 2, 3]);
    const two = stateElimination(min, [3, 2, 1, 0]);
    expect(one.steps.length).toBe(4);
    for (const w of wordsUpTo(['a', 'b'], 7)) expect(regexMatches(one.regex, w)).toBe(regexMatches(two.regex, w));
  });

  it('prints with minimal brackets and rejects malformed input with a position', () => {
    expect(regexToString(parseRegex('((a)|(b))*c'))).toBe('(a|b)*c');
    expect(regexToString(parseRegex('a+'))).toBe('aa*');
    for (const bad of ['(', 'a)', '*a', '|*', 'a$', '(a|b']) expect(() => parseRegex(bad), bad).toThrow(RegexError);
    expect(() => parseRegex('a'.repeat(MAX_REGEX_LENGTH + 1))).toThrow(/characters/);
    expect(regexMatches(parseRegex(''), '')).toBe(true);
    expect(regexMatches(parseRegex('a||b'), '')).toBe(true);
  });
});

describe('context-free grammars', () => {
  const anbn = parseGrammar('S -> a S b | ε');
  const expr = parseGrammar('E -> E + E | E * E | ( E ) | a');
  const brackets = parseGrammar('S → ( S ) S | ε');

  it('parse and generate their languages', () => {
    expect(anbn.start).toBe('S');
    expect(anbn.terminals).toEqual(['a', 'b']);
    expect(generate(anbn, 8).words).toEqual(['', 'ab', 'aabb', 'aaabbb', 'aaaabbbb']);
    const bal = generate(brackets, 6).words;
    expect(bal.filter((w) => w.length === 6).length).toBe(5); // Catalan number C₃
    expect(bal.every((w) => isBalanced(w))).toBe(true);
  });

  it('CYK decides membership and agrees with the languages', () => {
    const c1 = toCNF(anbn);
    const c2 = toCNF(brackets);
    for (const w of wordsUpTo(['a', 'b'], 8)) expect(cyk(c1, w).accepted, w).toBe(isAnBn(w));
    for (const w of wordsUpTo(['(', ')'], 8)) expect(cyk(c2, w).accepted, w).toBe(isBalanced(w));
    const pal = toCNF(parseGrammar('S -> a S a | b S b | a | b | ε'));
    for (const w of wordsUpTo(['a', 'b'], 7)) expect(cyk(pal, w).accepted).toBe(w === [...w].reverse().join(''));
  });

  it('counts the ambiguous parses of an expression: Catalan numbers', () => {
    const cnf = toCNF(expr);
    const words = ['a', 'a+a', 'a+a*a', 'a+a+a+a', 'a*a+a*a+a'];
    const catalan = [1, 1, 2, 5, 14];
    words.forEach((w, i) => {
      expect(cyk(cnf, w).trees, w).toBe(BigInt(catalan[i]));
      expect(parseTrees(expr, w, 50).trees.length, w).toBe(catalan[i]);
    });
    expect(cyk(cnf, 'a+').accepted).toBe(false);
    expect(cyk(cnf, '(a+a)*a').trees).toBe(BigInt(1));
  });

  it('parse trees yield the word, and give leftmost derivations', () => {
    const { trees } = parseTrees(expr, 'a+a*a');
    const shapes = trees.map(treeToString).sort();
    expect(shapes).toEqual(['E[E[E[a] + E[a]] * E[a]]', 'E[E[a] + E[E[a] * E[a]]]']);
    for (const t of trees) expect(treeYield(t)).toBe('a+a*a');
    const d = leftmostDerivation(trees[0], expr);
    expect(d[0]).toEqual(['E']);
    expect(d[d.length - 1].join('')).toBe('a+a*a');
    const eps = parseTrees(anbn, '').trees;
    expect(eps.length).toBe(1);
  });

  it('stays finite on unit cycles, and rejects bad grammars with a line number', () => {
    const cyclic = parseGrammar('S -> T | a\nT -> S | b');
    expect(parseTrees(cyclic, 'a').trees.length).toBeGreaterThan(0);
    expect(generate(cyclic, 3).words).toEqual(['a', 'b']);
    expect(cyk(toCNF(cyclic), 'b').accepted).toBe(true);
    const bad: [string, RegExp][] = [
      ['', /at least one/],
      ['S a b', /arrow/],
      ['s -> a', /capital/],
      ['S -> A', /no rule/],
    ];
    for (const [text, msg] of bad) expect(() => parseGrammar(text)).toThrow(msg);
    try {
      parseGrammar('S -> a\nbad line');
    } catch (e) {
      expect((e as GrammarError).line).toBe(2);
    }
    // A grammar that grows fast is capped rather than run for ever.
    const wild = parseGrammar('S -> S S | S S S | a | ε');
    const r = generate(wild, 6, 40, 2000);
    expect(r.words.length).toBeGreaterThan(0);
  });
});

describe('pushdown automata', () => {
  it('recognise aⁿbⁿ, balanced brackets and even palindromes', () => {
    for (const w of wordsUpTo(['a', 'b'], 8)) {
      expect(runPDA(PDA_ANBN, w).accepted, w).toBe(isAnBn(w));
      expect(runPDA(PDA_PALINDROMES, w).accepted, w).toBe(w.length % 2 === 0 && w === [...w].reverse().join(''));
    }
    for (const w of wordsUpTo(['(', ')'], 8)) expect(runPDA(PDA_BRACKETS, w).accepted, w).toBe(isBalanced(w));
  });

  it('returns the accepting run, configuration by configuration', () => {
    const run = runPDA(PDA_ANBN, 'aabb');
    expect(run.path.map((c) => c.stack)).toEqual(['', '$', '$X', '$XX', '$X', '$', '']);
    expect(run.path[run.path.length - 1].pos).toBe(4);
    expect(run.maxStack).toBeGreaterThanOrEqual(3);
  });

  it('caps a machine that pushes for ever', () => {
    const forever = { ...PDA_ANBN, rules: [...PDA_ANBN.rules, { from: 1, read: '', pop: '', push: 'X', to: 1 }] };
    const run = runPDA(forever, 'ab', 5000, 50);
    expect(run.accepted).toBe(true);
    const rejected = runPDA(forever, 'ba', 5000, 50);
    expect(rejected.accepted).toBe(false);
    expect(rejected.capped).toBe(true);
  });
});
