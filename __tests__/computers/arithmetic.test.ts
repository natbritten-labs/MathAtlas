import { describe, expect, it } from 'vitest';
import { alu } from '@/lib/computers/alu';
import { allResults, columnCarries, overflowRule } from '@/lib/computers/arithmetic';

describe('column carries', () => {
  it('match the hand-worked 0111 + 0001', () => {
    expect(columnCarries(BigInt(0b0111), BigInt(0b0001), 0, 4)).toEqual([0, 1, 1, 1, 0]);
    expect(columnCarries(BigInt(0b1111), BigInt(0b0000), 1, 4)).toEqual([1, 1, 1, 1, 1]);
  });
});

describe('the overflow rule', () => {
  it('both forms agree with the ALU’s V flag for every 4-bit addition and subtraction', () => {
    for (let a = BigInt(0); a < BigInt(16); a++)
      for (let b = BigInt(0); b < BigInt(16); b++)
        for (const op of ['ADD', 'SUB'] as const) {
          const r = alu(op, a, b, 4);
          const rule = overflowRule(a, r.adderB!, r.carryIn!, 4);
          expect(rule.bySigns).toBe(r.flags.V);
          expect(rule.byCarries).toBe(r.flags.V);
          expect(rule.carryOut === 1).toBe(r.flags.C);
        }
  });

  it('flags 100 + 50 in 8 bits', () => {
    const r = alu('ADD', BigInt(100), BigInt(50), 8);
    expect(r.result).toBe(BigInt(150));
    expect(r.flags).toEqual({ Z: false, N: true, C: false, V: true });
  });
});

describe('all results', () => {
  it('computes every operation', () => {
    const all = allResults(BigInt(0b1001_0110), BigInt(3), 8);
    expect(all.ADD.result).toBe(BigInt(0b1001_1001));
    expect(all.SRL.result).toBe(BigInt(0b0001_0010));
    expect(all.SRA.result).toBe(BigInt(0b1111_0010));
    expect(all.SLT.result).toBe(BigInt(1));
    expect(all.SLTU.result).toBe(BigInt(0));
  });
});
