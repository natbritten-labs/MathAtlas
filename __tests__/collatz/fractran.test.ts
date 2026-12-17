import { describe, expect, it } from 'vitest';
import {
  ADDITION,
  MULTIPLICATION,
  PRIMEGAME,
  advanceRun,
  factorise,
  firstApplicable,
  modulus,
  parseInput,
  parseProgram,
  startRun,
  stateText,
  stateValue,
} from '@/lib/collatz/fractran';

function program(text: string) {
  const p = parseProgram(text);
  if (!p.ok) throw new Error(p.error);
  return p.value;
}

function input(text: string, prog: ReturnType<typeof program>) {
  const r = parseInput(text, prog);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

describe('FRACTRAN', () => {
  it('factorises', () => {
    expect(factorise(1)).toEqual([]);
    expect(factorise(360)).toEqual([
      [2, 3],
      [3, 2],
      [5, 1],
    ]);
    expect(factorise(999_999_999_989)).toEqual([[999_999_999_989, 1]]);
  });

  it('runs PRIMEGAME through the sequence of OEIS A007542', () => {
    const p = program(PRIMEGAME);
    const run = startRun(p, input('2', p));
    const seen: string[] = [];
    for (let k = 0; k < 17; k++) {
      seen.push(stateValue(p, run.state)!.toString());
      advanceRun(p, run, 1);
    }
    expect(seen.join(',')).toBe('2,15,825,725,1925,2275,425,390,330,290,770,910,170,156,132,116,308');
  });

  it('PRIMEGAME reaches the powers 2^p for p = 2, 3, 5, 7, … in order, at the steps of OEIS A007547', () => {
    const p = program(PRIMEGAME);
    const run = startRun(p, input('2', p));
    while (run.powersOfTwo.length < 10) advanceRun(p, run, 50_000);
    expect(run.powersOfTwo.slice(0, 10).map(([, e]) => e)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    expect(run.powersOfTwo.slice(0, 10).map(([s]) => s)).toEqual([19, 69, 281, 710, 2375, 3893, 8102, 11361, 19268, 36981]);
  });

  it('adds and multiplies', () => {
    const add = program(ADDITION);
    const a = advanceRun(add, startRun(add, input('2^5 3^4', add)), 1000);
    expect(a.halted).toBe(true);
    expect(stateText(add, a.state)).toBe('3⁹');
    const mul = program(MULTIPLICATION);
    const m = advanceRun(mul, startRun(mul, input('2^6 * 3^7', mul)), 100_000);
    expect(m.halted).toBe(true);
    expect(stateText(mul, m.state)).toBe('5⁴²');
    const zero = advanceRun(mul, startRun(mul, input('3^7', mul)), 1000);
    expect(stateText(mul, zero.state)).toBe('1');
  });

  it('parses inputs in several notations', () => {
    const p = program(MULTIPLICATION);
    expect(Array.from(input('72', p))).toEqual(Array.from(input('2³·3²', p)));
    expect(Array.from(input('2^3 * 3^2', p))).toEqual(Array.from(input('8 9', p)));
  });

  it('rejects bad programs and inputs without throwing', () => {
    for (const bad of ['', 'abc', '1/0', '0/3', '3/2/1', '-3/2', '1e9/2', '9999999999999/2', Array(61).fill('1/2').join(',')]) {
      expect(parseProgram(bad).ok).toBe(false);
    }
    const p = program(ADDITION);
    for (const bad of ['', '5', 'x', '2^9999999', '2^-1', '0']) expect(parseInput(bad, p).ok).toBe(false);
  });

  it('halts when no fraction applies and stops when exponents grow too large', () => {
    const p = program('3/2');
    expect(firstApplicable(p, input('3', p))).toBe(-1);
    const grow = program('4/1');
    const run = advanceRun(grow, startRun(grow, input('2', grow)), 1_000_000, { maxExponent: 1000 });
    expect(run.halted).toBe(false);
    expect(run.steps).toBeLessThan(600);
  });

  it('reports the modulus of the equivalent generalised Collatz map', () => {
    expect(modulus(program('3/2'))).toBe(BigInt(2));
    expect(modulus(program(PRIMEGAME))).toBe(BigInt(2 * 3 * 5 * 7 * 11 * 13 * 17 * 19 * 23 * 29));
  });

  it('does not build numbers it cannot print', () => {
    const p = program(ADDITION);
    expect(stateValue(p, input('2^100000', p), 400)).toBeNull();
  });
});
