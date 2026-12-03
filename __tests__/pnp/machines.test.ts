import { describe, expect, it } from 'vitest';
import { EQUAL_BLOCKS, INCREMENT, MACHINES, PALINDROME, history, isDeterministic, run } from '@/lib/pnp/turing';
import {
  ENUMERATION, PALINDROME_COST, SIMULATION_OVERHEAD, TWO_TAPE_PALINDROME, binaryString, createWorstCaseScan,
  diagonalCost, diagonalMachine, diagonalRow, fastRun, fitSlope, historyTwoTape, inputAt, inputCount,
  largestInputWithin, listed, log10ExponentialChain, malformation, measurePalindrome,
  outcomeTable, polynomialChain, ramPalindrome, runTwoTape, summariseGrowth, worstCase, type ModelId,
} from '@/lib/pnp/machines';

const isPalindrome = (s: string) => s === [...s].reverse().join('');
const BITS = ['0', '1'];

describe('fast runs', () => {
  it('agree with the reference runner on every preset and every short input', () => {
    for (const m of MACHINES) {
      for (let n = 0; n <= 7; n++) {
        for (let i = 0; i < inputCount(m.inputAlphabet, n); i++) {
          const input = inputAt(m.inputAlphabet, n, i);
          const slow = run(m, input, 500);
          const fast = fastRun(m, input, 500);
          expect(fast, `${m.name} on ${input}`).toEqual({
            accepted: slow.accepted, halted: slow.halted, steps: slow.steps, space: slow.space,
          });
        }
      }
    }
  });
  it('stops at the step cap on a machine that never halts', () => {
    const r = fastRun(ENUMERATION[2], '0101', 77);
    expect(r).toMatchObject({ halted: false, accepted: false, steps: 77 });
    // The shared tape is wiped between runs.
    expect(fastRun(PALINDROME, '0110', 500).accepted).toBe(true);
    expect(fastRun(PALINDROME, '0111', 500).accepted).toBe(false);
  });
  it('enumerates inputs in dictionary order', () => {
    expect(Array.from({ length: 4 }, (_, i) => inputAt(BITS, 2, i))).toEqual(['00', '01', '10', '11']);
    expect(inputAt(['a', 'b'], 3, 5)).toBe('bab');
    expect(inputAt(BITS, 0, 0)).toBe('');
  });
});

describe('worst-case time', () => {
  const palindrome = worstCase(PALINDROME, 12);
  const increment = worstCase(INCREMENT, 12);

  it('palindromes take exactly (n + 1)(n + 2)/2 steps in the worst case', () => {
    expect(palindrome.map((r) => r.n)).toEqual(Array.from({ length: 13 }, (_, n) => n));
    for (const r of palindrome) {
      expect(r.worst).toBe(((r.n + 1) * (r.n + 2)) / 2);
      expect(r.inputs).toBe(2 ** r.n);
      expect(r.unhalted).toBe(0);
      // The worst case is reached on a palindrome, and the reference runner agrees.
      expect(isPalindrome(r.worstInput)).toBe(true);
      expect(run(PALINDROME, r.worstInput).steps).toBe(r.worst);
    }
    expect(summariseGrowth(palindrome.map((r) => r.worst))).toEqual({ kind: 'quadratic', a: 0.5, b: 1.5, c: 1 });
  });
  it('adding one is linear: 2n + 2 steps', () => {
    for (const r of increment) expect(r.worst).toBe(2 * r.n + 2);
    expect(summariseGrowth(increment.map((r) => r.worst))).toEqual({ kind: 'linear', a: 0, b: 2, c: 2 });
  });
  it('a scan in slices gives the same rows as one in a single go', () => {
    const scan = createWorstCaseScan(EQUAL_BLOCKS, 8);
    let slices = 0;
    while (scan.advance(37)) slices++;
    expect(slices).toBeGreaterThan(5);
    expect(scan.done).toBe(scan.total);
    expect(scan.total).toBe(2 ** 9 - 1);
    expect(scan.rows).toEqual(worstCase(EQUAL_BLOCKS, 8));
    // Brute-force check of one row against the reference runner.
    let worst = 0;
    for (let i = 0; i < 64; i++) worst = Math.max(worst, run(EQUAL_BLOCKS, inputAt(['a', 'b'], 6, i)).steps);
    expect(scan.rows[6].worst).toBe(worst);
  });
  it('counts inputs on which a machine runs out of steps', () => {
    const rows = worstCase(ENUMERATION[2], 3, 50);
    expect(rows.map((r) => r.unhalted)).toEqual([1, 2, 4, 8]);
    expect(rows.every((r) => r.worst === 50)).toBe(true);
  });
  it('recognises curves that are not polynomials of degree two', () => {
    expect(summariseGrowth([1, 2, 4, 8, 16, 32]).kind).toBe('other');
    expect(summariseGrowth([5, 5, 5, 5]).kind).toBe('constant');
  });
});

describe('other models', () => {
  it('the two-tape machine agrees with the one-tape machine on every input up to length 10', () => {
    for (let n = 0; n <= 10; n++) {
      let worst = 0;
      for (let i = 0; i < 2 ** n; i++) {
        const input = inputAt(BITS, n, i);
        const two = runTwoTape(TWO_TAPE_PALINDROME, input);
        expect(two.halted).toBe(true);
        expect(two.accepted, input).toBe(isPalindrome(input));
        expect(two.accepted).toBe(fastRun(PALINDROME, input).accepted);
        expect(ramPalindrome(input).accepted).toBe(two.accepted);
        worst = Math.max(worst, two.steps);
      }
      expect(worst).toBeLessThanOrEqual(3 * n + 3);
      expect(worst).toBe(PALINDROME_COST.twoTape(n));
    }
  });
  it('the two-tape history ends where the run ends', () => {
    const h = historyTwoTape(TWO_TAPE_PALINDROME, '01010');
    expect(h.length - 1).toBe(runTwoTape(TWO_TAPE_PALINDROME, '01010').steps);
    expect(h[h.length - 1].state).toBe('accept');
    expect(h[0].tapes[1].size).toBe(0);
    // After the copy sweep tape 2 holds the input.
    expect([...h[5].tapes[1].entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]).join('')).toBe('01010');
  });
  it('the cost formulas match measured worst cases', () => {
    for (let n = 0; n <= 10; n++) {
      const worst: Record<ModelId, number> = { oneTape: 0, twoTape: 0, ram: 0 };
      for (let i = 0; i < 2 ** n; i++) {
        const input = inputAt(BITS, n, i);
        for (const model of ['oneTape', 'twoTape', 'ram'] as const) {
          worst[model] = Math.max(worst[model], measurePalindrome(model, input));
        }
      }
      for (const model of ['oneTape', 'twoTape', 'ram'] as const) expect(worst[model]).toBe(PALINDROME_COST[model](n));
    }
    // A palindrome is a worst case at every length, which is what the race measures.
    for (const n of [64, 200, 512]) {
      for (const model of ['oneTape', 'twoTape', 'ram'] as const) {
        expect(measurePalindrome(model, '0'.repeat(n))).toBe(PALINDROME_COST[model](n));
      }
    }
  });
  it('fitted log–log slopes are 2, 1 and 1', () => {
    const sizes = [64, 96, 128, 192, 256, 384, 512];
    const slope = (model: ModelId) => fitSlope(sizes.map((n) => [n, measurePalindrome(model, '0'.repeat(n))]));
    expect(Math.abs(slope('oneTape') - 2)).toBeLessThan(0.1);
    expect(Math.abs(slope('twoTape') - 1)).toBeLessThan(0.1);
    expect(Math.abs(slope('ram') - 1)).toBeLessThan(0.1);
    expect(fitSlope([[1, 3], [2, 24], [4, 192]])).toBeCloseTo(3, 10);
  });
  it('finds the largest input inside a budget', () => {
    for (const budget of [0, 1, 2, 3, 10, 99, 1000, 123456, 1e9, 1e12]) {
      for (const model of ['oneTape', 'twoTape', 'ram'] as const) {
        const cost = PALINDROME_COST[model];
        const n = largestInputWithin(cost, budget);
        if (n < 0) expect(cost(0)).toBeGreaterThan(budget);
        else {
          expect(cost(n)).toBeLessThanOrEqual(budget);
          expect(cost(n + 1) > budget || cost(n + 2) > budget).toBe(true);
        }
      }
    }
    expect(largestInputWithin((n) => 2 ** n, 1e6)).toBe(19);
    expect(largestInputWithin(PALINDROME_COST.twoTape, 1000)).toBe(332);
    expect(largestInputWithin(PALINDROME_COST.oneTape, 1000)).toBe(43);
  });
  it('composing polynomials multiplies exponents; composing exponentials does not stay exponential', () => {
    expect(polynomialChain(20, 2, 3)).toEqual({ first: 400, second: 64_000_000, degree: 6 });
    for (const n of [2, 7, 30]) expect(polynomialChain(n, 3, 2).second).toBe(n ** polynomialChain(n, 3, 2).degree);
    expect(log10ExponentialChain(3)).toBeCloseTo(Math.log10(2 ** (2 ** 3)), 10);
    expect(log10ExponentialChain(20)).toBeGreaterThan(300000);
  });
});

describe('the enumeration and the diagonal', () => {
  const list = ENUMERATION.slice(0, 16).map(listed);
  const budgets = [1, 2, 4, 8, 16, 32, 64, 128, 256];

  it('lists binary strings by length and then in dictionary order', () => {
    expect(Array.from({ length: 8 }, (_, i) => binaryString(i + 1))).toEqual(['', '0', '1', '00', '01', '10', '11', '000']);
    expect(binaryString(16)).toBe('0000');
  });
  it('every machine in the enumeration is well formed', () => {
    expect(ENUMERATION.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ENUMERATION.map((m) => m.name)).size).toBe(ENUMERATION.length);
    for (const m of ENUMERATION) {
      expect(malformation(m), m.name).toBeNull();
      expect(isDeterministic(m)).toBe(true);
      expect(m.inputAlphabet).toEqual(['0', '1']);
    }
    expect(malformation({ ...PALINDROME, start: 'nowhere' })).not.toBeNull();
    expect(malformation({ ...PALINDROME, rules: { start: { '0': [{ write: '0', move: 'R', next: 'lost' }] } } })).not.toBeNull();
  });
  it('budgeted runs agree with the reference runner', () => {
    for (let i = 0; i < ENUMERATION.length; i++) {
      const row = listed(ENUMERATION[i]);
      for (let column = 1; column <= 20; column++) {
        for (const budget of [1, 5, 30]) {
          const want = run(ENUMERATION[i], binaryString(column), budget);
          const got = row.within(column, budget);
          expect(got.outcome).toBe(want.halted ? (want.accepted ? 'accept' : 'reject') : 'running');
          expect(got.steps).toBe(want.steps);
        }
      }
    }
    // History length is what "needs" reports.
    const needs = listed(PALINDROME).within(14, 1).needs!;
    expect(history(PALINDROME, binaryString(14), 500).length - 1).toBe(needs);
  });
  it('the diagonal differs from every listed machine on its own input, at every budget', () => {
    for (const budget of budgets) {
      const d = diagonalRow(list, budget);
      const table = outcomeTable(list, list.length, budget);
      expect(d.length).toBe(list.length);
      for (let i = 0; i < list.length; i++) {
        const machineAccepts = table[i][i].outcome === 'accept';
        expect(d[i]).toBe(!machineAccepts);
      }
    }
  });
  it('raising the budget changes the diagonal language', () => {
    const rows = budgets.map((b) => diagonalRow(list, b).map(Number).join(''));
    expect(new Set(rows).size).toBeGreaterThan(2);
    expect(rows[0]).not.toBe(rows[rows.length - 1]);
    // Once every machine that halts has halted, the row stops changing.
    expect(diagonalRow(list, 5000)).toEqual(diagonalRow(list, 10000));
  });
  it('the diagonal machine decides D but needs more than the budget', () => {
    for (const budget of budgets) {
      const d = diagonalMachine(list, budget);
      const want = diagonalRow(list, budget);
      for (let column = 1; column <= list.length; column++) {
        const full = d.within(column, Infinity);
        expect(full.outcome).toBe(want[column - 1] ? 'accept' : 'reject');
        expect(full.needs).toBeLessThanOrEqual(SIMULATION_OVERHEAD * (budget + 1));
      }
      // On its own input it simulates itself, runs out of clock, and so is still running at the budget.
      expect(d.within(list.length + 1, budget).outcome).toBe('running');
      expect(d.within(list.length + 1, Infinity).outcome).toBe('accept');
      expect(diagonalCost(list, budget, list.length + 1)).toBe(SIMULATION_OVERHEAD * (budget + 1));
      expect(diagonalCost(list, budget, list.length + 1)).toBeGreaterThan(budget);
    }
  });
  it('appending the diagonal machine gives a new diagonal that differs from it', () => {
    for (const budget of budgets) {
      let longer = [...list];
      for (let round = 0; round < 3; round++) {
        const d = diagonalMachine(longer, budget, `D${round}`);
        longer = [...longer, d];
        const next = diagonalRow(longer, budget);
        const self = longer.length;
        // Within the budget the appended machine has not accepted its own input; the new diagonal accepts it.
        expect(d.within(self, budget).outcome).not.toBe('accept');
        expect(next[self - 1]).toBe(true);
        // The new diagonal extends the old one and is consistent with what the appended machine finally says.
        expect(next.slice(0, self - 1)).toEqual(diagonalRow(longer.slice(0, -1), budget));
        expect(d.within(self, Infinity).outcome).toBe('accept');
        // And it still differs from every row on that row's own input.
        const table = outcomeTable(longer, self, budget);
        for (let i = 0; i < self; i++) expect(next[i]).toBe(table[i][i].outcome !== 'accept');
      }
    }
  });
});
