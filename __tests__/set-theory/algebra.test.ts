import { describe, expect, it } from 'vitest';
import { seededRng, randomInt, type Rng } from '@/lib/crypto/random';
import { formatSet, size, union, vennRegions } from '@/lib/set-theory/finite';
import {
  EXAMPLE,
  LAWS,
  binary,
  buildSteps,
  counterexample,
  equivalent,
  evaluate,
  exprLength,
  format,
  hex,
  inclusionExclusion,
  parse,
  regionCode,
  regionLabel,
  regionsOf,
  setRegions,
  setsNeeded,
  simplest,
  type BinaryOp,
  type SetExpr,
} from '@/lib/set-theory/algebra';

function p(text: string): SetExpr {
  const r = parse(text);
  if (!r.ok) throw new Error(`${text}: ${r.message} at ${r.position}`);
  return r.expr;
}

const OPS: BinaryOp[] = ['union', 'inter', 'minus', 'xor'];

function randomExpr(rng: Rng, depth: number, k = 3): SetExpr {
  const roll = randomInt(rng, 10);
  if (depth <= 0 || roll < 3) {
    const leaf = randomInt(rng, k + 2);
    if (leaf < k) return { kind: 'set', index: leaf };
    return leaf === k ? { kind: 'empty' } : { kind: 'universe' };
  }
  if (roll < 5) return { kind: 'not', arg: randomExpr(rng, depth - 1, k) };
  return { kind: 'bin', op: OPS[randomInt(rng, 4)], left: randomExpr(rng, depth - 1, k), right: randomExpr(rng, depth - 1, k) };
}

describe('parse and format', () => {
  it('reads symbols, words and keyboard shorthands alike', () => {
    const want = '(A ∪ B)′ ∩ C';
    for (const text of ['(A ∪ B)′ ∩ C', "(A u B)' n C", 'not (a union b) inter c', 'complement(a or b) and c', 'not (A + B) & C', '(AuB)\'nC', '~(A|B)*C', '[A ∪ B]ᶜ ∩ C']) {
      expect(format(p(text)), text).toBe(want);
    }
    expect(format(p('A minus B xor C'))).toBe('(A ∖ B) △ C');
    expect(format(p('A - B ^ C'))).toBe('(A ∖ B) △ C');
    expect(format(p('empty ∪ U'))).toBe('∅ ∪ U');
    expect(format(p('A ∪ ∅'))).toBe('A ∪ ∅');
  });

  it('gives ∩ priority over ∪, ∖ and △, which group from the left', () => {
    expect(format(p('A ∪ B ∩ C'))).toBe('A ∪ (B ∩ C)');
    expect(format(p('A ∩ B ∪ C'))).toBe('(A ∩ B) ∪ C');
    expect(format(p('A ∖ B ∖ C'))).toBe('A ∖ B ∖ C');
    expect(format(p('A ∖ (B ∖ C)'))).toBe('A ∖ (B ∖ C)');
    expect(format(p('not A ∪ B'))).toBe('A′ ∪ B');
    expect(format(p("A''"))).toBe('A′′');
  });

  it('round-trips random expressions through the printer exactly', () => {
    const rng = seededRng(2);
    for (let t = 0; t < 2000; t++) {
      const e = randomExpr(rng, 5);
      const text = format(e);
      expect(p(text), text).toEqual(e);
    }
  });

  it('reports errors with a message and the position where reading failed', () => {
    const cases: [string, number][] = [
      ['', 0],
      ['   ', 0],
      ['A ∪', 3],
      ['A ∪ ∪ B', 4],
      ['(A ∪ B', 6],
      ['A ∪ B)', 5],
      ['A B', 2],
      ['A ∪ D', 4],
      ['A ? B', 2],
      [')', 0],
      ['()', 1],
    ];
    for (const [text, position] of cases) {
      const r = parse(text);
      expect(r.ok, text).toBe(false);
      if (!r.ok) {
        expect(r.position, text).toBe(position);
        expect(r.message.length).toBeGreaterThan(5);
      }
    }
  });
});

describe('regions', () => {
  it('numbers the regions as finite.ts does: bit j of the region means in set j', () => {
    expect(setRegions(0, 2)).toBe(0b1010);
    expect(setRegions(1, 2)).toBe(0b1100);
    expect(regionsOf(p('A ∩ B ∩ C'), 3)).toBe(1 << 7);
    expect(regionsOf(p('(A ∪ B ∪ C)′'), 3)).toBe(1);
    expect(regionsOf(p('U'), 3)).toBe(255);
    expect(regionsOf(p('∅'), 2)).toBe(0);
    expect(regionLabel(5, 3)).toBe('in A, not in B, in C');
    expect(regionCode(5, 3)).toBe('AB′C');
    expect(regionCode(0, 1)).toBe('A′');
  });

  it('refuses a set that is not drawn', () => {
    expect(() => regionsOf(p('A ∪ C'), 2)).toThrow(RangeError);
    expect(() => regionsOf(p('A'), 4)).toThrow(RangeError);
    expect(setsNeeded(p('A ∪ C'))).toBe(3);
    expect(setsNeeded(p('U ∖ ∅'))).toBe(0);
  });

  it('agrees with evaluation on actual sets (random sets in a 12-element universe)', () => {
    const rng = seededRng(7);
    for (let t = 0; t < 1500; t++) {
      const e = randomExpr(rng, 4);
      const n = 1 + randomInt(rng, 12);
      const sets = [0, 1, 2].map(() => randomInt(rng, 1 << n));
      const regions = vennRegions(n, sets);
      const shaded = regionsOf(e, 3);
      let fromRegions = 0;
      for (let r = 0; r < 8; r++) if (shaded & (1 << r)) fromRegions = union(fromRegions, regions[r]);
      expect(evaluate(e, sets, n), format(e)).toBe(fromRegions);
    }
  });

  it('evaluates the lesson’s example sets on 1…12 (evens, multiples of 3, primes)', () => {
    const { n, names, sets } = EXAMPLE;
    expect(formatSet(sets[0], names)).toBe('{2, 4, 6, 8, 10, 12}');
    expect(formatSet(sets[1], names)).toBe('{3, 6, 9, 12}');
    expect(formatSet(sets[2], names)).toBe('{2, 3, 5, 7, 11}');
    expect(formatSet(evaluate(p('A ∩ B'), sets, n), names)).toBe('{6, 12}');
    expect(formatSet(evaluate(p('(A ∪ B ∪ C)′'), sets, n), names)).toBe('{1}');
    expect(formatSet(evaluate(p('(A ∪ B) ∖ C'), sets, n), names)).toBe('{4, 6, 8, 9, 10, 12}');
    expect(formatSet(evaluate(p('A ∩ B ∩ C'), sets, n), names)).toBe('∅');
  });
});

describe('laws', () => {
  it('every named law covers the same regions on both sides, and every non-law does not', () => {
    expect(LAWS.some((l) => !l.law)).toBe(true);
    for (const law of LAWS) {
      const { equal } = equivalent(p(law.left), p(law.right));
      expect(equal, `${law.left} = ${law.right}`).toBe(law.law);
    }
  });

  it('holds the laws on random concrete sets too', () => {
    const rng = seededRng(11);
    for (const law of LAWS.filter((l) => l.law)) {
      for (let t = 0; t < 200; t++) {
        const n = randomInt(rng, 13);
        const sets = [0, 1, 2].map(() => randomInt(rng, 1 << n));
        expect(evaluate(p(law.left), sets, n)).toBe(evaluate(p(law.right), sets, n));
      }
    }
  });

  it('finds a one-element counterexample for A ∖ (B ∖ C) ≠ (A ∖ B) ∖ C', () => {
    const c = counterexample(p('A ∖ (B ∖ C)'), p('(A ∖ B) ∖ C'));
    expect(c).not.toBeNull();
    if (!c) return;
    // The two sides differ on "in A, in B, in C" and on "in A, not in B, in C"; the first is region 5.
    expect(equivalent(p('A ∖ (B ∖ C)'), p('(A ∖ B) ∖ C')).differing).toBe((1 << 5) | (1 << 7));
    expect(c.region).toBe(5);
    expect(c.sets).toEqual([1, 0, 1]);
    expect(c.left).toBe(1);
    expect(c.right).toBe(0);
    for (const law of LAWS.filter((l) => !l.law)) {
      const ce = counterexample(p(law.left), p(law.right));
      expect(ce && ce.left !== ce.right, law.id).toBe(true);
    }
    expect(counterexample(p('A ∪ B'), p('B ∪ A'))).toBeNull();
  });
});

describe('simplest', () => {
  it('finds an expression for every collection of regions, covering exactly those regions', () => {
    for (const k of [1, 2, 3]) {
      for (let m = 0; m < 1 << (1 << k); m++) expect(regionsOf(simplest(m, k), k)).toBe(m);
    }
  });

  it('is never longer than a random expression with the same regions', () => {
    const rng = seededRng(5);
    for (let t = 0; t < 3000; t++) {
      const e = randomExpr(rng, 4);
      expect(exprLength(simplest(regionsOf(e, 3), 3))).toBeLessThanOrEqual(exprLength(e));
    }
  });

  it('gives the familiar short forms', () => {
    expect(format(simplest(regionsOf(p('(A ∖ B) ∪ (B ∖ A)'), 2), 2))).toBe('A △ B');
    expect(format(simplest(regionsOf(p('A ∩ B′'), 2), 2))).toBe('A ∖ B');
    expect(format(simplest(0, 3))).toBe('∅');
    expect(format(simplest(255, 3))).toBe('U');
    expect(exprLength(simplest(1, 3))).toBe(6); // (A ∪ B ∪ C)′ and nothing shorter
  });
});

describe('steps, bits and counting', () => {
  it('builds an expression one operation at a time, ending with the whole expression', () => {
    const steps = buildSteps(p('(A ∪ B)′ ∩ C'));
    expect(steps.map(format)).toEqual(['A ∪ B', '(A ∪ B)′', '(A ∪ B)′ ∩ C']);
    expect(buildSteps(p('A')).map(format)).toEqual(['A']);
  });

  it('writes bit strings with element 0 as the last bit, matching the number', () => {
    expect(binary(0b10110100, 8)).toBe('10110100');
    expect(hex(0b10110100, 8)).toBe('0xB4');
    expect(binary(0, 4)).toBe('0000');
    expect(hex(0xffff, 16)).toBe('0xFFFF');
    expect(parseInt(binary(45678, 16), 2)).toBe(45678);
  });

  it('inclusion–exclusion matches the size of the union', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 500; t++) {
      const k = 1 + randomInt(rng, 3);
      const sets = Array.from({ length: k }, () => randomInt(rng, 1 << 16));
      const ie = inclusionExclusion(sets);
      expect(ie.terms.length).toBe((1 << k) - 1);
      expect(ie.total).toBe(size(sets.reduce(union, 0)));
    }
    expect(inclusionExclusion([0, 0]).total).toBe(0);
    expect(inclusionExclusion([]).terms).toEqual([]);
  });
});
