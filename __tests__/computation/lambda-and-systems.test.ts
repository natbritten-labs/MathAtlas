import { describe, expect, it } from 'vitest';
import {
  alphaEqual,
  betaStep,
  churchNumeral,
  combNormalise,
  DEFINITIONS,
  describeValue,
  fromSKI,
  LambdaError,
  normalise,
  parseLambda,
  printParts,
  readBoolean,
  readNumeral,
  show,
  showComb,
  substitute,
  toSKI,
  v,
} from '@/lib/computation/lambda';
import { equivalentRules, randomRow, rowFrom, rowString, RULE110_ETHER, ruleTable, runECA, singleCell, stepECA } from '@/lib/computation/cellular';
import { parseTagRules, POST_TAG, runCyclicTag, runTag, tagStep } from '@/lib/computation/tag';
import { checkSolution, parseDominoes, PcpSearch, solvePCP, spell } from '@/lib/computation/pcp';
import { lzBits, lzCompress, lzDecompress, lzToString } from '@/lib/computation/lz77';

const value = (src: string, strategy: 'normal' | 'applicative' = 'normal') => {
  const r = normalise(parseLambda(src), strategy, 100_000);
  expect(r.stop, src).toBe('normal');
  return r.term;
};

describe('lambda calculus', () => {
  it('Church arithmetic', () => {
    expect(readNumeral(value('PLUS 2 3'))).toBe(5);
    expect(readNumeral(value('MULT 3 4'))).toBe(12);
    expect(readNumeral(value('POW 2 3'))).toBe(8);
    expect(readNumeral(value('PRED 7'))).toBe(6);
    expect(readNumeral(value('PRED 0'))).toBe(0);
    expect(readNumeral(value('SUB 9 4'))).toBe(5);
    expect(readNumeral(value('SUCC (SUCC 0)'))).toBe(2);
    expect(readNumeral(value('MULT 3 4', 'applicative'))).toBe(12);
  });

  it('booleans', () => {
    expect(readBoolean(value('AND TRUE FALSE'))).toBe(false);
    expect(readBoolean(value('OR FALSE TRUE'))).toBe(true);
    expect(readBoolean(value('NOT FALSE'))).toBe(true);
    expect(readBoolean(value('ISZERO 0'))).toBe(true);
    expect(readBoolean(value('ISZERO 3'))).toBe(false);
    expect(describeValue(value('0'))).toMatch(/0.*false/);
    expect(describeValue(value('λx.x'))).toBeNull();
  });

  it('the Y combinator unfolds: Y g reduces to g (Y′ g) and recursion works', () => {
    let t = parseLambda('Y g');
    t = betaStep(t, 'normal')!.term;
    // (λx.g (x x)) (λx.g (x x)) → g ((λx.g (x x)) (λx.g (x x)))
    const once = t;
    t = betaStep(t, 'normal')!.term;
    expect(t.k === 'app' && t.fn.k === 'var' && t.fn.name === 'g').toBe(true);
    expect(t.k === 'app' && alphaEqual(t.arg, once)).toBe(true);
    expect(readNumeral(value('FACT 3'))).toBe(6);
    expect(readNumeral(value('FACT 4'))).toBe(24);
  });

  it('Ω has no normal form; normal order still finds one where applicative order loops', () => {
    const omega = normalise(parseLambda('OMEGA'), 'normal', 500);
    expect(omega.stop).toBe('steps');
    expect(omega.steps).toBe(500);
    expect(readNumeral(normalise(parseLambda('K 1 OMEGA'), 'normal', 500).term)).toBe(1);
    expect(normalise(parseLambda('K 1 OMEGA'), 'applicative', 500).stop).toBe('steps');
    // A term that grows: (λx.x x x)(λx.x x x) hits the size cap.
    expect(normalise(parseLambda('(λx.x x x) (λx.x x x)'), 'normal', 100_000, 2000).stop).toBe('size');
    // Y in applicative order never stops either.
    expect(normalise(parseLambda('FACT 2'), 'applicative', 2000).stop).not.toBe('normal');
  });

  it('substitution avoids capture', () => {
    // (λy.x)[x := y] must not become λy.y.
    const t = substitute(parseLambda('λy.x'), 'x', v('y'));
    expect(t.k).toBe('lam');
    expect(alphaEqual(t, parseLambda('λz.y'))).toBe(true);
    expect(alphaEqual(value('(λx y.x) y'), parseLambda('λz.y'))).toBe(true);
  });

  it('prints with few brackets and marks the redex', () => {
    expect(show(parseLambda('(λx.(x x)) (λy.y)'))).toBe('(λx.x x) (λy.y)');
    expect(show(churchNumeral(2))).toBe('λf x.f (f x)');
    const t = parseLambda('λz.(λx.x) z');
    const step = betaStep(t, 'normal')!;
    expect(printParts(t, step.path)).toEqual(['λz.', '(λx.x) z', '']);
  });

  it('rejects malformed terms with a position', () => {
    for (const bad of ['', 'λ.x', 'λx x', '(x', 'x)', 'FOO', '()', '1000', 'λX.x', '.']) {
      expect(() => parseLambda(bad), bad).toThrow(LambdaError);
    }
    expect(() => parseLambda('x'.repeat(700))).toThrow(/characters/);
  });

  it('every definition parses', () => {
    for (const name of Object.keys(DEFINITIONS)) expect(() => parseLambda(name)).not.toThrow();
  });
});

describe('SKI combinators', () => {
  it('translation preserves meaning: PLUS 2 3 in S, K and I computes 5', () => {
    const c = toSKI(parseLambda('PLUS 2 3'));
    expect(showComb(c)).toMatch(/^[SKI()]+$/);
    const r = combNormalise(c, 100_000);
    expect(r.stop).toBe('normal');
    expect(readNumeral(normalise(fromSKI(r.comb), 'normal', 10_000).term)).toBe(5);
  });

  it('S K K behaves as I, and K x Ω reduces in normal order', () => {
    const skk = combNormalise(toSKI(parseLambda('S K K y')));
    expect(showComb(skk.comb)).toBe('y');
    expect(showComb(toSKI(parseLambda('λx.x')))).toBe('I');
    expect(showComb(toSKI(parseLambda('λx y.x')))).toBe('K');
    const r = combNormalise(toSKI(parseLambda('K a OMEGA')), 1000);
    expect(r.stop).toBe('normal');
    expect(showComb(r.comb)).toBe('a');
    expect(combNormalise(toSKI(parseLambda('OMEGA')), 300).stop).not.toBe('normal');
  });
});

describe('elementary cellular automata', () => {
  it('rule tables and symmetries', () => {
    expect(ruleTable(110)).toEqual([0, 1, 1, 0, 1, 1, 1, 0]);
    expect(ruleTable(30)).toEqual([0, 0, 0, 1, 1, 1, 1, 0]);
    expect(equivalentRules(110)).toEqual({ mirror: 124, complement: 137, both: 193 });
    expect(equivalentRules(30)).toEqual({ mirror: 86, complement: 135, both: 149 });
    expect(() => ruleTable(256)).toThrow();
  });

  it('Rule 90 from one cell draws Pascal’s triangle mod 2', () => {
    const rows = runECA(singleCell(81), 90, 32, 'zero');
    for (let t = 0; t <= 32; t++) {
      for (let k = -t; k <= t; k++) {
        const binom = (t + k) % 2 === 0 ? choose(t, (t + k) / 2) : 0;
        expect(rows[t][40 + k], `t ${t} k ${k}`).toBe(binom % 2);
      }
    }
  });

  it('Rule 110’s ether repeats every 7 generations and not sooner', () => {
    const rows = runECA(rowFrom(RULE110_ETHER, 14 * 10), 110, 7);
    expect(rowString(rows[7])).toBe(rowString(rows[0]));
    for (let t = 1; t < 7; t++) expect(rowString(rows[t])).not.toBe(rowString(rows[0]));
    // Its spatial period is 14.
    for (let t = 0; t <= 7; t++) {
      const s = rowString(rows[t]);
      expect(s.slice(14)).toBe(s.slice(0, s.length - 14));
    }
  });

  it('Rule 110 grows to the left from one cell, one cell per step', () => {
    const rows = runECA(singleCell(101, 100), 110, 60, 'zero');
    for (let t = 1; t <= 60; t++) {
      const first = rowString(rows[t]).indexOf('1');
      expect(first).toBe(100 - t);
    }
  });

  it('random rows are seeded', () => {
    expect(rowString(randomRow(50, 7))).toBe(rowString(randomRow(50, 7)));
    expect(rowString(stepECA(rowFrom('010'), 0))).toBe('000');
  });
});

function choose(n: number, k: number): number {
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

describe('tag systems', () => {
  it('Post’s 3-tag system steps by the rule', () => {
    expect(tagStep(POST_TAG, 'baa')).toBe('bbab');
    expect(tagStep(POST_TAG, 'ab')).toBeNull();
    const r = runTag(POST_TAG, 'baabaa', 1000);
    expect(r.steps).toBeGreaterThan(0);
    expect(r.halted || r.period !== null || r.steps === 1000).toBe(true);
  });

  it('detects cycles and halts', () => {
    const r = runTag({ m: 2, rules: { a: 'ab', b: 'a' } }, 'ab', 1000);
    expect(r.period !== null || r.halted).toBe(true);
    const h = runTag({ m: 2, rules: { a: 'b' } }, 'aaa', 100);
    expect(h.halted).toBe(true);
    expect(parseTagRules('a -> bc\nb → ε')).toEqual({ a: 'bc', b: '' });
    expect(() => parseTagRules('ab cd')).toThrow();
  });

  it('cyclic tag systems', () => {
    const r = runCyclicTag(['11', '0'], '1', 5);
    expect(r.words.slice(0, 4)).toEqual(['1', '11', '10', '011']);
    expect(runCyclicTag(['0'], '0', 10).halted).toBe(true);
  });
});

describe('Post correspondence', () => {
  it('finds the shortest solution of A New Kind of Science’s 8-domino example', () => {
    const d = parseDominoes('ABB/B B/BA A/B');
    const p = solvePCP(d);
    expect(p.status).toBe('solved');
    // Wolfram (2002), p. 1139: s = {2, 3, 2, 2, 3, 2, 1, 1}, counting from 1.
    expect(p.solution).toEqual([1, 2, 1, 1, 2, 1, 0, 0]);
    expect(checkSolution(d, p.solution!)).toBe(true);
  });

  it('finds the 120-domino minimal solution of {AABAAB/B, B/A, A/AB}', () => {
    const d = parseDominoes('AABAAB/B B/A A/AB');
    const p = solvePCP(d, 400_000, 200);
    expect(p.status).toBe('solved');
    expect(p.solution!.length).toBe(120);
    expect(checkSolution(d, p.solution!)).toBe(true);
    const { top, bottom } = spell(d, p.solution!);
    expect(top).toBe(bottom);
  });

  it('proves there is no solution when every branch dies, and gives up at its caps', () => {
    expect(solvePCP(parseDominoes('a/ab b/ca')).status).toBe('none');
    // Tops always longer than bottoms: the overhang only grows until the cap.
    expect(solvePCP(parseDominoes('aa/a'), 1000, 30).status).toBe('gave-up');
    const s = new PcpSearch(parseDominoes('A/AABB AAB/B B/AA'), 20_000);
    let p = s.advance(1000);
    expect(p.status).toBe('searching');
    while (p.status === 'searching') p = s.advance(5000);
    expect(p.status).toBe('gave-up');
  });

  it('parses dominoes and rejects bad ones', () => {
    expect(parseDominoes('1/111, 10111/10\n10/0')).toEqual([
      { top: '1', bottom: '111' },
      { top: '10111', bottom: '10' },
      { top: '10', bottom: '0' },
    ]);
    for (const bad of ['', 'abc', 'a/b/c', '/', 'a/b '.repeat(9)]) expect(() => parseDominoes(bad), bad).toThrow();
  });
});

describe('LZ77', () => {
  it('round-trips many strings', () => {
    let seed = 1;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const samples = ['', 'a', 'abababababababab', 'a'.repeat(1000), 'the cat sat on the mat with the hat', '0110100110010110'.repeat(40)];
    for (let k = 0; k < 40; k++) samples.push(Array.from({ length: Math.floor(rand() * 400) }, () => 'ab01'[Math.floor(rand() * 4)]).join(''));
    for (const s of samples) expect(lzDecompress(lzCompress(s))).toBe(s);
  });

  it('compresses repetition and not randomness', () => {
    const rep = lzCompress('ab'.repeat(500));
    expect(rep.length).toBeLessThan(10);
    expect(lzToString(lzCompress('aaaaaaa'))).toBe('a⟨1,6⟩');
    let seed = 42;
    const random = Array.from({ length: 2000 }, () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed & 1024 ? '1' : '0';
    }).join('');
    // A random bit string costs about as many bits as it has once coded with 1-bit literals.
    expect(lzBits(lzCompress(random), { literalBits: 1 })).toBeGreaterThan(random.length * 0.9);
    expect(lzBits(rep)).toBeLessThan(200);
  });
});
