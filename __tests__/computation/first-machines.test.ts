import { describe, expect, it } from 'vitest';
import { accepts, isDeterministic, runDFA } from '@/lib/computation/automata';
import { ADDITION_TABLE, TURNSTILE, VENDING, addByTable, binaryInputError, ruleIndex } from '@/lib/computation/first-machines';

describe('first machines', () => {
  it('the turnstile opens on a coin and locks after a push', () => {
    expect(isDeterministic(TURNSTILE)).toBe(true);
    expect(runDFA(TURNSTILE, 'cp').trace).toEqual([0, 1, 0]);
    expect(runDFA(TURNSTILE, 'ccp').trace).toEqual([0, 1, 1, 0]);
    expect(runDFA(TURNSTILE, 'pp').trace).toEqual([0, 0, 0]);
  });

  it('the vending machine counts credit up to 20p', () => {
    expect(isDeterministic(VENDING)).toBe(true);
    expect(accepts(VENDING, 'tt')).toBe(true);
    expect(accepts(VENDING, '5555')).toBe(true);
    expect(accepts(VENDING, '5t')).toBe(false);
    expect(accepts(VENDING, '5tt')).toBe(true);
    expect(runDFA(VENDING, 'ttv').trace).toEqual([0, 2, 4, 0]);
    expect(runDFA(VENDING, '5v').trace).toEqual([0, 1, 1]);
  });

  it('the addition table is binary addition', () => {
    expect(ADDITION_TABLE).toHaveLength(8);
    for (const r of ADDITION_TABLE) expect(r.a + r.b + r.carryIn).toBe(r.sum + 2 * r.carryOut);
    expect(ruleIndex(1, 1, 1)).toBe(7);
  });

  it('adds by table and agrees with BigInt on many pairs', () => {
    expect(addByTable('1011', '110').result).toBe('10001');
    expect(addByTable('1', '1').steps.map((s) => s.rule)).toEqual([ruleIndex(1, 1, 0)]);
    let seed = 7;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31);
    for (let k = 0; k < 300; k++) {
      const x = (rand() % 2 ** 20).toString(2);
      const y = (rand() % 2 ** 24).toString(2);
      const run = addByTable(x, y);
      expect(BigInt('0b' + run.result)).toBe(BigInt('0b' + x) + BigInt('0b' + y));
      expect(run.steps).toHaveLength(Math.max(x.length, y.length));
    }
    expect(addByTable('111111111111111111111111', '1').result).toBe('1' + '0'.repeat(24));
  });

  it('rejects bad input with a message', () => {
    expect(binaryInputError('')).toMatch(/type/);
    expect(binaryInputError('102')).toMatch(/0 and 1/);
    expect(binaryInputError('1'.repeat(25))).toMatch(/24/);
    expect(binaryInputError('0')).toBeNull();
    expect(() => addByTable('2', '1')).toThrow();
  });
});
