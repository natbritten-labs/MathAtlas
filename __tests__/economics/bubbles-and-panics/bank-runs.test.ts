import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BANK,
  bankOutcome,
  breakEven,
  createBankRun,
  settle,
  stepBankRun,
  waitingPayout,
  withdrawalEquilibria,
} from '@/lib/economics/bubbles-and-panics/bank-runs';

const b = DEFAULT_BANK;

describe('the Diamond–Dybvig bank', () => {
  it('pays patient depositors more for waiting when only the impatient withdraw', () => {
    // reserves 0.275 exactly cover 0.25 × 1.1; the 0.725 invested pays 1.0875 to the 0.75 who wait
    const good = bankOutcome(b, b.pi);
    expect(good.liquidated).toBe(0);
    expect(good.wait).toBeCloseTo(1.45, 12);
    expect(good.withdraw).toBe(1.1);
  });

  it('fails when everyone withdraws', () => {
    // all it can raise is 0.275 + 0.725 × 0.6 = 0.71, against 1.1 promised to each
    const run = bankOutcome(b, 1);
    expect(run.fails).toBe(true);
    expect(run.withdraw).toBeCloseTo(0.71, 12);
    expect(run.wait).toBe(0);
  });

  it('tips at the break-even fraction', () => {
    // waiting pays r1 when (0.725 − (1.1f − 0.275)/0.6) · 1.5 = 1.1(1 − f), i.e. f = 0.9 / 2.2
    expect(breakEven(b)).toBeCloseTo(0.9 / 2.2, 9);
    const o = bankOutcome(b, 0.9 / 2.2);
    expect(o.wait).toBeCloseTo(b.r1, 6);
  });

  it('is calmed by deposit insurance and suspension of convertibility', () => {
    expect(bankOutcome(b, 1, 'insurance').wait).toBe(b.r1);
    expect(breakEven(b, 'insurance')).toBe(1);
    expect(bankOutcome(b, 0.8, 'suspension').wait).toBeCloseTo(1.45, 12);
    expect(breakEven(b, 'suspension')).toBe(1);
  });
});

describe('tipping', () => {
  it('has calm and run equilibria at low panic, and only a run at high panic', () => {
    const calm = withdrawalEquilibria(0, b, 0.02);
    expect(calm).toHaveLength(3);
    expect(calm[0].f).toBeCloseTo(0.25, 2);
    expect(calm[0].stable).toBe(true);
    expect(calm[1].stable).toBe(false);
    expect(calm[2].f).toBeGreaterThan(0.999);
    expect(withdrawalEquilibria(0.12, b, 0.02)).toHaveLength(1);
    expect(settle(b.pi, 0, b, 0.02)).toBeLessThan(0.26);
    expect(settle(b.pi, 0.12, b, 0.02)).toBeGreaterThan(0.999);
    expect(settle(b.pi, 0.12, b, 0.02, 'insurance')).toBe(b.pi);
  });

  it('plays out at the bank door', () => {
    const play = (panic: number, protection: 'none' | 'insurance' | 'suspension' = 'none') => {
      const run = createBankRun({ seed: 3 });
      for (let t = 0; t < 120; t++) stepBankRun(run, { panic, protection });
      return run;
    };
    const calm = play(0);
    expect(calm.failed).toBe(false);
    expect(calm.paid).toBe(15);
    expect(waitingPayout(calm)).toBeCloseTo(1.45, 9);
    expect(play(0.15).failed).toBe(true);
    expect(play(0.15, 'insurance').failed).toBe(false);
    expect(play(0.15, 'suspension').failed).toBe(false);
  });
});
