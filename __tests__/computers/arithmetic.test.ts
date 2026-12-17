import { describe, expect, it } from 'vitest';
import { alu } from '@/lib/computers/alu';
import { allResults, columnCarries, overflowRule } from '@/lib/computers/arithmetic';

describe('column carries', () => {
  it('match the hand-worked 0111 + 0001', () => {
    expect(columnCarries(0b0111n, 0b0001n, 0, 4)).toEqual([0, 1, 1, 1, 0]);
    expect(columnCarries(0b1111n, 0b0000n, 1, 4)).toEqual([1, 1, 1, 1, 1]);
  });
});

describe('the overflow rule', () => {
  it('both forms agree with the ALU’s V flag for every 4-bit addition and subtraction', () => {
    for (let a = 0n; a < 16n; a++)
      for (let b = 0n; b < 16n; b++)
        for (const op of ['ADD', 'SUB'] as const) {
          const r = alu(op, a, b, 4);
          const rule = overflowRule(a, r.adderB!, r.carryIn!, 4);
          expect(rule.bySigns).toBe(r.flags.V);
          expect(rule.byCarries).toBe(r.flags.V);
          expect(rule.carryOut === 1).toBe(r.flags.C);
        }
  });

  it('flags 100 + 50 in 8 bits', () => {
    const r = alu('ADD', 100n, 50n, 8);
    expect(r.result).toBe(150n);
    expect(r.flags).toEqual({ Z: false, N: true, C: false, V: true });
  });
});

describe('all results', () => {
  it('computes every operation', () => {
    const all = allResults(0b1001_0110n, 3n, 8);
    expect(all.ADD.result).toBe(0b1001_1001n);
    expect(all.SRL.result).toBe(0b0001_0010n);
    expect(all.SRA.result).toBe(0b1111_0010n);
    expect(all.SLT.result).toBe(1n);
    expect(all.SLTU.result).toBe(0n);
  });
});
