import { describe, expect, it } from 'vitest';
import {
  PHILLIPS_DEFAULTS as P,
  flows,
  incomePath,
  injections,
  multiplier,
  multiplierRounds,
  phillipsStep,
  respendShare,
  steadyIncome,
  MAX_RESPEND,
} from '@/lib/economics/cycles-and-chaos/phillips-machine';

describe('the Phillips machine', () => {
  it('settles at the multiplier times the injections', () => {
    // 0.8 of income is left after tax and 0.75 of that is consumed: 0.6 comes back round
    expect(respendShare(P)).toBeCloseTo(0.6, 12);
    expect(multiplier(P)).toBeCloseTo(2.5, 12);
    expect(injections(P)).toBe(45);
    expect(steadyIncome(P)).toBeCloseTo(112.5, 12);
  });

  it('balances leakages against injections at the steady level', () => {
    const f = flows(112.5, P);
    expect(f.taxes).toBeCloseTo(22.5, 12);
    expect(f.saving).toBeCloseTo(13.5, 12);
    expect(f.imports).toBeCloseTo(9, 12);
    expect(f.consumption).toBeCloseTo(67.5, 12);
    expect(f.spending).toBeCloseTo(112.5, 12);
    expect(f.taxes + f.saving + f.imports).toBeCloseTo(injections(P), 12);
  });

  it('fills exponentially, at rate (1 − 0.6)/τ', () => {
    const path = incomePath(P, 0, 5, 0.05);
    expect(path[path.length - 1]).toBeCloseTo(112.5 * (1 - Math.exp(-2)), 9);
  });

  it('accumulates the budget surplus in the treasury tank', () => {
    let s = { income: 112.5, treasury: 0, bank: 0, foreign: 0 };
    for (let i = 0; i < 100; i++) s = phillipsStep(s, P, 0.1);
    // T − G = 22.5 − 20, S − I = 13.5 − 15, M − X = 9 − 10, for 10 time units
    expect(s.treasury).toBeCloseTo(25, 9);
    expect(s.bank).toBeCloseTo(-15, 9);
    expect(s.foreign).toBeCloseTo(-10, 9);
  });

  it('sums the rounds of spending to the multiplier', () => {
    const rounds = multiplierRounds(10, P, 60);
    expect(rounds[0]).toBe(10);
    expect(rounds[1]).toBeCloseTo(6, 12);
    expect(rounds[2]).toBeCloseTo(3.6, 12);
    expect(rounds.reduce((a, b) => a + b, 0)).toBeCloseTo(25, 9);
  });

  it('shows the paradox of thrift: saving more lowers income but not total saving', () => {
    const closed = { ...P, taxRate: 0, importRate: 0, government: 0, exports: 0, investment: 10 };
    const thrifty = { ...closed, savingRate: 0.2 };
    const relaxed = { ...closed, savingRate: 0.1 };
    expect(steadyIncome(relaxed)).toBeCloseTo(100, 9);
    expect(steadyIncome(thrifty)).toBeCloseTo(50, 9);
    expect(flows(steadyIncome(relaxed), relaxed).saving).toBeCloseTo(10, 9);
    expect(flows(steadyIncome(thrifty), thrifty).saving).toBeCloseTo(10, 9);
  });

  it('stays finite when every leak is shut', () => {
    const sealed = { ...P, taxRate: 0, savingRate: 0, importRate: 0 };
    expect(respendShare(sealed)).toBe(MAX_RESPEND);
    expect(Number.isFinite(multiplier(sealed))).toBe(true);
    let s = { income: 100, treasury: 0, bank: 0, foreign: 0 };
    for (let i = 0; i < 100; i++) s = phillipsStep(s, sealed, 0.05);
    expect(Number.isFinite(s.income)).toBe(true);
    // a state that went bad recovers once the leaks reopen
    const healed = phillipsStep({ income: NaN, treasury: NaN, bank: NaN, foreign: NaN }, P, 0.05);
    expect(healed.income).toBeCloseTo(steadyIncome(P), 9);
    expect([healed.treasury, healed.bank, healed.foreign].every(Number.isFinite)).toBe(true);
  });
});
