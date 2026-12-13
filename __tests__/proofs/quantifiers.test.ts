import { describe, expect, it } from 'vitest';
import {
  CONDITIONS,
  RELATIONS,
  checkForms,
  evaluateStatement,
  findCondition,
  findRelation,
  formatStatement,
  negateStatement,
  quantifierNegationSteps,
  type QuantifiedStatement,
} from '@/lib/proofs/quantifiers';

describe('Statements about integers', () => {
  it('a statement and its contrapositive fail on exactly the same n', () => {
    for (const p of CONDITIONS) {
      for (const q of CONDITIONS) {
        const forms = checkForms(p, q, 30);
        const get = (id: string) => forms.find((f) => f.id === id)!;
        expect(get('contrapositive').cases).toEqual(get('statement').cases);
        expect(get('inverse').cases).toEqual(get('converse').cases);
        expect(get('negation').cases).toEqual(get('statement').cases);
      }
    }
  });

  it('“if n² is even then n is even” holds; its converse too; “4 | n² ⇒ 4 | n” fails at n = ±2', () => {
    const forms = checkForms(findCondition('square-even'), findCondition('even'), 50);
    expect(forms.every((f) => f.cases.length === 0)).toBe(true);
    const fails = checkForms(findCondition('square-div4'), findCondition('div4'), 10)[0];
    expect(fails.verdict).toBe('false');
    expect(fails.cases).toContain(2);
    expect(fails.cases).toContain(-2);
  });

  it('clamps the window', () => {
    expect(() => checkForms(CONDITIONS[0], CONDITIONS[1], Number.NaN)).not.toThrow();
    expect(() => checkForms(CONDITIONS[0], CONDITIONS[1], 1e12)).not.toThrow();
  });
});

describe('Two quantifiers over a finite domain', () => {
  const st = (order: string, rel: string): QuantifiedStatement => {
    const [a, b] = order.split(' ');
    const q = (s: string) => ({ q: s[0] === '∀' ? ('forall' as const) : ('exists' as const), v: s[1] as 'x' | 'y' });
    return { quantifiers: [q(a), q(b)], relation: findRelation(rel), negatedBody: false };
  };

  it('order matters: ∀x∃y x + y ≡ 0 is true, ∃y∀x is false', () => {
    expect(evaluateStatement(st('∀x ∃y', 'sum-zero'), 7).value).toBe(true);
    expect(evaluateStatement(st('∃y ∀x', 'sum-zero'), 7).value).toBe(false);
    const inv = evaluateStatement(st('∀x ∃y', 'inverse'), 7);
    expect(inv.value).toBe(false);
    expect(inv.decisive).toBe(0);
    expect(evaluateStatement(st('∀x ∃y', 'less'), 5).decisive).toBe(4);
  });

  it('the negation, pushed through, always has the opposite value', () => {
    const orders = ['∀x ∃y', '∃x ∀y', '∀x ∀y', '∃x ∃y', '∃y ∀x', '∀y ∃x'];
    for (const o of orders) {
      for (const r of RELATIONS) {
        for (const m of [1, 2, 5, 8]) {
          const s = st(o, r.id);
          expect(evaluateStatement(negateStatement(s), m).value).toBe(!evaluateStatement(s, m).value);
        }
      }
    }
  });

  it('writes the steps of the negation', () => {
    const steps = quantifierNegationSteps(st('∀x ∃y', 'sum-zero'), 5);
    expect(steps.map((s) => s.text)).toEqual([
      '¬ ∀x ∃y x + y ≡ 0 (mod 5)',
      '∃x ¬ ∃y x + y ≡ 0 (mod 5)',
      '∃x ∀y ¬(x + y ≡ 0 (mod 5))',
      '∃x ∀y x + y ≢ 0 (mod 5)',
    ]);
    expect(formatStatement(negateStatement(st('∀x ∃y', 'less')), 4)).toBe('∃x ∀y x ≥ y');
  });
});
