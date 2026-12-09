import { describe, expect, it } from 'vitest';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { obstructingModulus, residueCycle } from '@/lib/skolem/residues';

describe('residues mod m', () => {
  it('finds the Pisano period of the Fibonacci numbers', () => {
    const fib = makeRecurrence([1, 1], [0, 1]);
    expect(residueCycle(fib, 10)!.period).toBe(60);
    expect(residueCycle(fib, 5)!.period).toBe(20);
    expect(residueCycle(fib, 7)!.preperiod).toBe(0);
  });

  it('proves the Lucas numbers are never zero: never divisible by 5', () => {
    const lucas = makeRecurrence([1, 1], [2, 1]);
    const c = obstructingModulus(lucas)!;
    expect(c.m).toBe(5);
    expect(c.zeroIndices).toEqual([]);
    expect(residueCycle(lucas, 5)!.residues).toEqual([2, 1, 3, 4]);
  });

  it('handles a modulus sharing a factor with a_k (eventually periodic)', () => {
    // u(n+1) = 2u(n), u(0) = 3: mod 8 the residues are 3, 6, 4, 0, 0, …
    const c = residueCycle(makeRecurrence([2], [3]), 8)!;
    expect(c.residues).toEqual([3, 6, 4, 0]);
    expect(c.preperiod).toBe(3);
    expect(c.period).toBe(1);
  });

  it('finds no obstruction for a sequence that has a zero', () => {
    expect(obstructingModulus(makeRecurrence([2, -4, 4], [0, 0, 1]), 60)).toBeNull();
  });
});
