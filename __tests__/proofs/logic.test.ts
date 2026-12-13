import { describe, expect, it } from 'vitest';
import {
  assignments,
  classify,
  differingRows,
  evaluate,
  formatFormula,
  formulaForTable,
  formulaSize,
  negationSteps,
  parseFormula,
  subformulas,
  truthMask,
  variables,
  type Formula,
} from '@/lib/proofs/logic';

const parse = (s: string): Formula => {
  const r = parseFormula(s);
  if (!r.ok) throw new Error(r.error);
  return r.formula;
};

describe('Propositional formulas', () => {
  it('parses symbols, ASCII and words with the usual precedence', () => {
    expect(formatFormula(parse('P -> Q & R'))).toBe('P → Q ∧ R');
    expect(formatFormula(parse('(P -> Q) -> R'))).toBe('(P → Q) → R');
    expect(formatFormula(parse('P implies Q implies R'))).toBe('P → Q → R');
    expect(formatFormula(parse('not (P or Q)'))).toBe('¬(P ∨ Q)');
    expect(formatFormula(parse('~P \\/ Q <-> P => Q'))).toBe('¬P ∨ Q ↔ P → Q');
    expect(variables(parse('R ∧ P ∨ Q'))).toEqual(['P', 'Q', 'R']);
  });

  it('rejects bad input with a message', () => {
    for (const bad of ['', ' ', 'P ∧', '(P', 'P)', 'P Q', 'abc', '1/0', '()', '√2', 'A∧B∧C∧D∧E∧F', 'P'.repeat(300)]) {
      const r = parseFormula(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(5);
    }
    expect(parseFormula('('.repeat(60) + 'P' + ')'.repeat(60)).ok).toBe(false);
  });

  it('builds truth tables in textbook order and classifies', () => {
    expect(assignments(['P', 'Q'])).toEqual([
      { P: true, Q: true },
      { P: true, Q: false },
      { P: false, Q: true },
      { P: false, Q: false },
    ]);
    const imp = parse('P → Q');
    expect(assignments(['P', 'Q']).map((e) => evaluate(imp, e))).toEqual([true, false, true, true]);
    expect(classify(parse('P ∨ ¬P'))).toBe('tautology');
    expect(classify(parse('P ∧ ¬P'))).toBe('contradiction');
    expect(classify(parse('((P → Q) ∧ P) → Q'))).toBe('tautology');
    expect(classify(imp)).toBe('contingent');
  });

  it('finds equivalences and the rows where formulas differ', () => {
    expect(differingRows(parse('P → Q'), parse('¬Q → ¬P')).rows).toEqual([]);
    expect(differingRows(parse('P → Q'), parse('¬P ∨ Q')).rows).toEqual([]);
    expect(differingRows(parse('P → Q'), parse('Q → P')).rows).toEqual([1, 2]);
  });

  it('lists subformulas innermost first', () => {
    expect(subformulas(parse('¬(P ∧ Q) → R')).map(formatFormula)).toEqual(['P ∧ Q', '¬(P ∧ Q)', '¬(P ∧ Q) → R']);
  });

  it('finds a shortest formula for every truth table on two and three letters', () => {
    for (const vars of [['P', 'Q'], ['P', 'Q', 'R']]) {
      const rows = 2 ** vars.length;
      for (let mask = 0; mask < 2 ** rows; mask++) {
        const outputs = Array.from({ length: rows }, (_, r) => ((mask >> r) & 1) === 1);
        const f = formulaForTable(vars, outputs);
        expect(assignments(vars).map((env) => evaluate(f, env))).toEqual(outputs);
      }
    }
    expect(formatFormula(formulaForTable(['P', 'Q'], [true, false, true, true]))).toBe('P → Q');
    expect(formulaSize(formulaForTable(['P', 'Q'], [false, true, true, false]))).toBe(4);
    // Four letters fall back to disjunctive normal form, which is still right.
    const four = ['P', 'Q', 'R', 'S'];
    const outputs = Array.from({ length: 16 }, (_, r) => r % 3 === 0);
    const f = formulaForTable(four, outputs);
    expect(assignments(four).map((env) => evaluate(f, env))).toEqual(outputs);
  });

  it('pushes negation inward, each step equivalent to the last', () => {
    const f = parse('(P → Q) ∧ (Q ∨ ¬R)');
    const steps = negationSteps(f);
    expect(formatFormula(steps[steps.length - 1].formula)).toBe('P ∧ ¬Q ∨ ¬Q ∧ R');
    const vars = variables(f);
    const mask = truthMask(steps[0].formula, vars);
    for (const s of steps) expect(truthMask(s.formula, vars)).toBe(mask);
    expect(steps.map((s) => s.law)[1]).toMatch(/De Morgan/);
  });
});
