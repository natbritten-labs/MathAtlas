import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { binomial } from '@/lib/set-theory/counting';
import { fromMembers, size } from '@/lib/set-theory/finite';
import {
  analyse,
  canonical,
  cardinality,
  describeClause,
  evaluate,
  explain,
  firstDifference,
  formatRoster,
  formatRule,
  holds,
  inOut,
  isMember,
  isSubsetOf,
  keyOf,
  makeClause,
  normaliseClause,
  parseRoster,
  PREDICATE_ORDER,
  PREDICATES,
  RULE_PRESETS,
  sameSet,
  setsEqual,
  subsetLattice,
  type Clause,
  type Rule,
  type SetValue,
} from '@/lib/set-theory/membership';


const preset = (id: string) => RULE_PRESETS.find((p) => p.id === id)!.rule;

function roster(text: string): SetValue {
  const r = parseRoster(text);
  if (!r.ok) throw new Error(`could not parse ${text}: ${r.error}`);
  return r.value;
}

describe('set-builder rules', () => {
  it('finds the twelve primes below 40', () => {
    expect(analyse(preset('primes')).members).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]);
  });

  it('agrees with brute force for every single predicate', () => {
    const brutePrime = (x: number) => {
      if (x < 2) return false;
      for (let d = 2; d < x; d++) if (x % d === 0) return false;
      return true;
    };
    for (let x = -20; x <= 400; x++) {
      expect(holds(makeClause('prime'), x)).toBe(brutePrime(x));
      expect(holds(makeClause('square'), x)).toBe(x >= 0 && Number.isInteger(Math.sqrt(x)));
      expect(holds(makeClause('even'), x)).toBe(x % 2 === 0);
      expect(holds(makeClause('odd'), x)).toBe(Math.abs(x % 2) === 1);
      expect(holds(makeClause('divisor', false, 36), x)).toBe(x !== 0 && 36 % x === 0);
      expect(holds(makeClause('remainder', false, 4, 1), x)).toBe(((x % 4) + 4) % 4 === 1);
    }
  });

  it('lists the presets correctly', () => {
    expect(analyse(preset('divisors')).members).toEqual([1, 2, 3, 4, 6, 9, 12, 18, 36]);
    expect(analyse(preset('squares')).members).toEqual([0, 1, 4, 9, 16, 25, 36]);
    expect(analyse(preset('small-squares')).members).toEqual([0, 1, 2, 3, 4, 5]);
    expect(analyse(preset('everything')).members).toHaveLength(40);
    expect(formatRoster(analyse(preset('empty')))).toBe('∅');
  });

  it('writes "…" exactly where a set continues past the window', () => {
    expect(formatRoster(analyse(preset('evens')))).toBe(
      '{0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, …}',
    );
    expect(analyse(preset('squares')).above).toBe(49);
    expect(analyse(preset('divisors')).above).toBeNull();
    expect(formatRoster(analyse(preset('divisors')))).toBe('{1, 2, 3, 4, 6, 9, 12, 18, 36}');
    // In ℤ, the divisors of 36 include the negative ones, and −36 lies below the window.
    const z: Rule = { ...preset('divisors'), universe: 'Z' };
    const a = analyse(z);
    expect(a.below).toBe(-36);
    expect(a.members[0]).toBe(-18);
    expect(formatRoster(a).startsWith('{…, −18, −12')).toBe(true);
    // x² < 30 in ℤ is {−5, …, 5}: finite, nothing beyond the window either way.
    const sq = analyse({ ...preset('small-squares'), universe: 'Z' });
    expect(sq.members).toEqual([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]);
    expect(sq.above).toBeNull();
    expect(sq.below).toBeNull();
  });

  it('gives "and" priority over "or" and parenthesises mixed rules', () => {
    const rule: Rule = {
      universe: 'N',
      clauses: [makeClause('even'), makeClause('greater', false, 3), makeClause('prime')],
      joins: ['and', 'or'],
    };
    expect(formatRule(rule)).toBe('{x ∈ ℕ : (x is even and x > 3) or x is prime}');
    expect(analyse(rule).members.slice(0, 6)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(evaluate(rule, 2)).toBe(true); // prime
    expect(evaluate(rule, 9)).toBe(false);
    expect(explain(rule, 9)).toEqual({ clauses: [false, true, false], member: false });
    expect(formatRule(preset('evens'))).toBe('{x ∈ ℕ : x is even}');
  });

  it('negates clauses in words', () => {
    expect(describeClause(makeClause('prime', true))).toBe('x is not prime');
    expect(describeClause(makeClause('greater', true, -3))).toBe('x ≤ −3');
    expect(describeClause(makeClause('squareBelow', true, 30))).toBe('x² ≥ 30');
    expect(analyse({ universe: 'N', clauses: [makeClause('prime', true), makeClause('less', false, 10)], joins: ['and'] }).members).toEqual([
      0, 1, 4, 6, 8, 9,
    ]);
  });

  it('recognises two different rules for the same set', () => {
    const viaRemainder: Rule = { universe: 'N', clauses: [makeClause('remainder', false, 2, 0)], joins: [] };
    expect(sameSet(viaRemainder, preset('evens'))).toBe(true);
    const viaMultiple: Rule = { universe: 'N', clauses: [makeClause('multiple', false, 2)], joins: [] };
    expect(sameSet(viaMultiple, preset('evens'))).toBe(true);
    const between: Rule = { universe: 'N', clauses: [makeClause('between', false, 0, 5)], joins: [] };
    expect(sameSet(between, preset('small-squares'))).toBe(true);
    const notOdd: Rule = { universe: 'N', clauses: [makeClause('odd', true)], joins: [] };
    expect(sameSet(notOdd, preset('evens'))).toBe(true);
    expect(sameSet(preset('primes'), preset('evens'))).toBe(false);
    // Same members in the window, different beyond it: not the same set.
    const smallEvens: Rule = { universe: 'N', clauses: [makeClause('even'), makeClause('less', false, 40)], joins: ['and'] };
    expect(sameSet(smallEvens, preset('evens'))).toBe(false);
  });

  it('clamps parameters and keeps remainders below the divisor', () => {
    expect(normaliseClause({ kind: 'remainder', not: false, p: 3, q: 7 })).toEqual({ kind: 'remainder', not: false, p: 3, q: 2 });
    expect(normaliseClause({ kind: 'multiple', not: false, p: 0, q: 0 }).p).toBe(1);
    expect(normaliseClause({ kind: 'divisor', not: false, p: Number.NaN, q: 0 }).p).toBe(1);
    expect(normaliseClause({ kind: 'squareBelow', not: false, p: 1e9, q: 0 }).p).toBe(2000);
  });

  it('never throws and always finds a definite answer on random rules at the extremes', () => {
    const rng = seededRng(7);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
    for (let t = 0; t < 150; t++) {
      const n = 1 + Math.floor(rng() * 3);
      const clauses: Clause[] = [];
      for (let i = 0; i < n; i++) {
        const kind = pick(PREDICATE_ORDER);
        const spec = PREDICATES[kind];
        const end = (s?: { min: number; max: number }) => (s ? pick([s.min, s.max, s.min + Math.floor(rng() * (s.max - s.min + 1))]) : 0);
        clauses.push(makeClause(kind, rng() < 0.3, end(spec.p), end(spec.q)));
      }
      const rule: Rule = { universe: rng() < 0.5 ? 'N' : 'Z', clauses, joins: clauses.slice(1).map(() => (rng() < 0.5 ? 'and' : 'or')) };
      const a = analyse(rule);
      const text = formatRule(rule) + formatRoster(a);
      expect(text).not.toMatch(/NaN|undefined|Infinity/);
      for (const x of a.members) expect(evaluate(rule, x)).toBe(true);
    }
  });
});

describe('rosters and nested sets', () => {
  it('ignores order and repetition (extensionality)', () => {
    expect(setsEqual(roster('{1, 2, 2, 3}'), roster('{3, 2, 1}'))).toBe(true);
    expect(setsEqual(roster('{3, 1, 2}'), roster('{1,2,3,3,3}'))).toBe(true);
    expect(keyOf(roster('{b, a, 10, 2, b}'))).toBe('{2, 10, a, b}');
    expect(cardinality(roster('{1, 2, 2, 3}'))).toBe(3);
    const rng = seededRng(11);
    for (let t = 0; t < 200; t++) {
      const xs = Array.from({ length: 1 + Math.floor(rng() * 8) }, () => Math.floor(rng() * 6));
      const shuffled = [...xs, ...xs.slice(0, 2)].sort(() => rng() - 0.5);
      expect(setsEqual(roster(`{${xs.join(', ')}}`), roster(`{${shuffled.join(', ')}}`))).toBe(true);
    }
  });

  it('tells apart ∅ and {∅}, and 1 and {1}', () => {
    const empty = roster('∅');
    const braces = roster('{}');
    const boxed = roster('{∅}');
    expect(setsEqual(empty, braces)).toBe(true);
    expect(setsEqual(empty, boxed)).toBe(false);
    expect(cardinality(empty)).toBe(0);
    expect(cardinality(boxed)).toBe(1);
    expect(isMember(empty, boxed)).toBe(true);
    expect(isSubsetOf(empty, boxed)).toBe(true);
    expect(isMember(roster('{1}'), roster('{{1}}'))).toBe(true);
    expect(isSubsetOf(roster('{1}'), roster('{{1}}'))).toBe(false);
    const both = roster('{1, {1}}');
    expect(cardinality(both)).toBe(2);
    expect(isMember(roster('{1}'), both)).toBe(true);
    expect(isSubsetOf(roster('{1}'), both)).toBe(true);
  });

  it('has a ∈ {a} but not a ⊆ {a} when a is not a set', () => {
    const a = { kind: 'atom' as const, name: 'a' };
    expect(isMember(a, roster('{a}'))).toBe(true);
    // a is not a set, so "a ⊆ {a}" is not even a question; as a set, {a} ⊆ {a} but {a} ∉ {a}.
    expect(isSubsetOf(roster('{a}'), roster('{a}'))).toBe(true);
    expect(isMember(roster('{a}'), roster('{a}'))).toBe(false);
  });

  it('makes the empty set a subset of everything', () => {
    for (const t of ['∅', '{1}', '{a, {b}, ∅}', '{{{∅}}}', '{1, 2, 3, 4, 5}']) expect(isSubsetOf(roster('∅'), roster(t))).toBe(true);
  });

  it('canonicalises nested sets all the way down', () => {
    expect(setsEqual(roster('{{2, 1}, {1, 2}, a}'), roster('{a, {1, 2}}'))).toBe(true);
    expect(keyOf(roster('{{b}, a, ∅, {}}'))).toBe('{a, ∅, {b}}');
    expect(canonical(roster('{{1, 1}, {1}}')).items).toHaveLength(1);
    expect(keyOf(roster('{−3, -3, 03}'))).toBe('{−3, 3}');
    expect(keyOf(roster('{12345678901234567891, 12345678901234567890, 9, −0, 0, −10, −2}'))).toBe(
      '{−10, −2, 0, 9, 12345678901234567890, 12345678901234567891}',
    );
  });

  it('finds a witness when two sets differ', () => {
    expect(firstDifference(roster('{1, 2, 4}'), roster('{1, 2, 3}'))).toEqual({ item: { kind: 'atom', name: '4' }, inFirst: true });
    expect(firstDifference(roster('{1}'), roster('{1, 3}'))).toEqual({ item: { kind: 'atom', name: '3' }, inFirst: false });
    expect(firstDifference(roster('{1, 2, 2}'), roster('{2, 1}'))).toBeNull();
    const w = firstDifference(roster('∅'), roster('{∅}'));
    expect(w && keyOf(w.item)).toBe('∅');
  });

  it('returns messages instead of throwing on bad input', () => {
    for (const bad of ['', '   ', '{1, 2', '{1,, 2}', '{1, 2,}', '1, 2', '{1.5}', '{1} x', '{{{{{1}}}}}', '{#}', '}', '{1 2}']) {
      const r = parseRoster(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(5);
    }
    expect(parseRoster(`{${Array.from({ length: 13 }, (_, i) => i).join(', ')}}`).ok).toBe(false);
    expect(parseRoster('{{{∅}}}').ok).toBe(true);
    expect(parseRoster('{a, {b}, ∅}').ok).toBe(true);
  });
});

describe('the subset lattice', () => {
  it('has binomial rows, 2ⁿ subsets and n·2ⁿ⁻¹ edges', () => {
    for (let n = 0; n <= 5; n++) {
      const chosen = fromMembers(Array.from({ length: n }, (_, i) => i));
      const { rows, edges } = subsetLattice(chosen);
      expect(rows.map((r) => r.length)).toEqual(rows.map((_, k) => Number(binomial(n, k))));
      expect(rows.flat()).toHaveLength(2 ** n);
      expect(new Set(rows.flat()).size).toBe(2 ** n);
      expect(edges).toHaveLength(n === 0 ? 0 : n * 2 ** (n - 1));
      for (const [s, t] of edges) expect(size(t)).toBe(size(s) + 1);
    }
  });

  it('works for any chosen elements, not just the first n', () => {
    const chosen = fromMembers([0, 2, 3]); // {a, c, d}
    const { rows } = subsetLattice(chosen);
    expect(rows[0]).toEqual([0]);
    expect(rows[3]).toEqual([chosen]);
    expect(inOut(fromMembers([0, 3]), chosen)).toEqual([true, false, true]);
    expect(inOut(0, 0)).toEqual([]);
  });
});
