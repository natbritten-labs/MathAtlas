import { describe, expect, it } from 'vitest';
import { bbToText, parseTM, runTM, singleTapeSimulationCost, TM_PRESETS, TmError, TmRun, TWO_TAPE_PALINDROME } from '@/lib/computation/turing';
import { compileToTwoCounter, COUNTER_PRESETS, CounterError, godelPack, godelUnpack, parseCounterProgram, runCounter } from '@/lib/computation/counter';
import { BbEnumerator, enumerateBusyBeavers } from '@/lib/computation/busy-beaver';
import { wordsUpTo } from '@/lib/computation/automata';
import { TuringRun } from '@/lib/collatz/turing';

const preset = (id: string) => parseTM(TM_PRESETS.find((p) => p.id === id)!.text);

describe('Turing machines', () => {
  it('binary increment', () => {
    const m = preset('increment');
    for (let n = 0; n < 300; n++) {
      const r = runTM(m, n.toString(2));
      expect(r.accepted).toBe(true);
      expect(r.output).toBe((n + 1).toString(2));
    }
  });

  it('palindromes, in about n²/2 steps', () => {
    const m = preset('palindrome');
    for (const w of wordsUpTo(['a', 'b'], 8)) {
      const r = runTM(m, w);
      expect(r.halted).toBe(true);
      expect(r.accepted, w).toBe(w === [...w].reverse().join(''));
    }
    const long = 'ab'.repeat(20) + 'ba'.repeat(20);
    const steps = runTM(m, long).steps;
    expect(steps).toBeGreaterThan(long.length ** 2 / 3);
    expect(steps).toBeLessThan(long.length ** 2);
  });

  it('unary addition and copying', () => {
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 6; b++) {
        const r = runTM(preset('addition'), `${'1'.repeat(a)}+${'1'.repeat(b)}`);
        expect(r.accepted).toBe(true);
        expect(r.output).toBe('1'.repeat(a + b));
      }
    for (let n = 0; n < 8; n++) {
      const r = runTM(preset('copy'), '1'.repeat(n));
      expect(r.accepted).toBe(true);
      expect(r.output).toBe(`${'1'.repeat(n)}0${'1'.repeat(n)}`);
    }
  });

  it('runs the busy beaver champions to their known step counts', () => {
    const champions: [string, number, number][] = [
      ['1RB1LB_1LA1RZ', 6, 4],
      ['1RB1RZ_1LB0RC_1LC1LA', 21, 5],
      ['1RB1RZ_0RC1RB_1LC1LA', 14, 6],
      ['1RB1LB_1LA0LC_1RZ1LD_1RD0RA', 107, 13],
    ];
    for (const [code, steps, ones] of champions) {
      const run = new TmRun(parseTM(bbToText(code)));
      run.run(10_000);
      expect(run.halted).toBe(true);
      expect(run.steps, code).toBe(steps);
      expect(run.marks(0, '1'), code).toBe(ones);
    }
  });

  it('the five-state champion: 47,176,870 steps and 4,098 ones (fast runner)', () => {
    const run = new TuringRun('1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA');
    run.run(50_000_000);
    expect(run.halted).toBe(true);
    expect(run.steps).toBe(47_176_870);
    expect(run.ones).toBe(4098);
  });

  it('two tapes check palindromes in linear time; one tape simulating them takes quadratic time', () => {
    const m = parseTM(TWO_TAPE_PALINDROME);
    expect(m.tapes).toBe(2);
    for (const w of wordsUpTo(['a', 'b'], 7)) expect(runTM(m, w).accepted, w).toBe(w === [...w].reverse().join(''));
    const costs = [20, 40, 80].map((n) => singleTapeSimulationCost(m, 'a'.repeat(n)));
    for (const [i, n] of [20, 40, 80].entries()) {
      expect(costs[i].halted).toBe(true);
      expect(costs[i].multiSteps).toBe(3 * n + 3);
    }
    // Doubling n roughly quadruples the one-tape cost.
    expect(costs[2].singleSteps / costs[1].singleSteps).toBeGreaterThan(3.5);
    expect(costs[2].singleSteps / costs[1].singleSteps).toBeLessThan(4.5);
  });

  it('wildcards and exact rules: exact wins', () => {
    const m = parseTM('start: s\naccept: x y\ns * -> y * S\ns a -> x a S');
    expect(runTM(m, 'a').state).toBe('x');
    expect(runTM(m, 'b').state).toBe('y');
  });

  it('rejects malformed machines with a line number, and caps runaway machines', () => {
    const bad: [string, RegExp][] = [
      ['', /at least one/],
      ['q0 1 q1 0 R', /looks like/],
      ['q0 1 -> q1 0 X', /moves/],
      ['q0 1 -> q1 0 R\nq1 11 -> q1 11 RR', /1 symbol/],
      ['blank: __', /one character/],
    ];
    for (const [text, msg] of bad) expect(() => parseTM(text), text).toThrow(msg);
    try {
      parseTM('a 1 -> b 1 R\nnonsense');
    } catch (e) {
      expect((e as TmError).line).toBe(2);
    }
    const forever = parseTM('a _ -> a 1 R');
    const r = runTM(forever, '', 5000);
    expect(r.halted).toBe(false);
    expect(r.steps).toBe(5000);
    expect(() => bbToText('1RB')).toThrow();
  });

  it('snapshots keep the head and the written cells in view', () => {
    const run = new TmRun(preset('copy'), '111');
    run.run(10);
    const snap = run.snapshot(21);
    expect(snap.windows[0].cells.length).toBe(21);
    const head = snap.heads[0] - snap.windows[0].from;
    expect(head).toBeGreaterThanOrEqual(0);
    expect(head).toBeLessThan(21);
  });
});

describe('counter machines', () => {
  it('add and multiply', () => {
    const add = parseCounterProgram(COUNTER_PRESETS.add);
    const mul = parseCounterProgram(COUNTER_PRESETS.multiply);
    const dbl = parseCounterProgram(COUNTER_PRESETS.double);
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 7; b++) {
        expect(runCounter(add, { a, b }).regs.a).toBe(BigInt(a + b));
        const m = runCounter(mul, { a, b });
        expect(m.halted).toBe(true);
        expect(m.regs.c).toBe(BigInt(a * b));
      }
    expect(runCounter(dbl, { a: 21 }).regs.b).toBe(BigInt(42));
  });

  it('packs registers into 2^a 3^b 5^c', () => {
    expect(godelPack([3, 2, 1])).toBe(BigInt(360));
    expect(godelUnpack(BigInt(360), 3)).toEqual([BigInt(3), BigInt(2), BigInt(1)]);
  });

  it('Minsky’s two-counter machine computes the same results, much more slowly', () => {
    const add = parseCounterProgram(COUNTER_PRESETS.add);
    const two = compileToTwoCounter(add);
    expect(two.registers).toEqual(['x', 'y']);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 2],
      [2, 3],
      [3, 1],
    ]) {
      const direct = runCounter(add, { a, b });
      // Registers are packed in the order the program first mentions them: b, then a.
      expect(add.registers).toEqual(['b', 'a']);
      const packed = runCounter(two, { x: godelPack([b, a]), y: 0 }, 50_000_000);
      expect(packed.halted).toBe(true);
      expect(godelUnpack(packed.regs.x, 2)).toEqual([BigInt(0), BigInt(a + b)]);
      if (a + b > 1) expect(packed.steps).toBeGreaterThan(10 * direct.steps);
    }
    const mul = parseCounterProgram(COUNTER_PRESETS.multiply);
    expect(mul.registers).toEqual(['a', 'b', 'c', 't']);
    const packed = runCounter(compileToTwoCounter(mul), { x: godelPack([2, 2, 0, 0]) }, 50_000_000);
    expect(packed.halted).toBe(true);
    expect(godelUnpack(packed.regs.x, 4)).toEqual([BigInt(0), BigInt(2), BigInt(4), BigInt(0)]);
  });

  it('reports errors with line numbers and caps loops', () => {
    for (const [text, msg] of [
      ['', /at least one/],
      ['INC a', /label/],
      ['a: JMP b', /unknown/],
      ['a: INC b c', /no line/],
      ['a: INC b\nb: HALT\na: HALT', /twice/],
      ['a: INC B a', /lower-case/],
    ] as const)
      expect(() => parseCounterProgram(text), text).toThrow(msg);
    try {
      parseCounterProgram('a: HALT\nb: FOO');
    } catch (e) {
      expect((e as CounterError).line).toBe(2);
    }
    const loop = parseCounterProgram('a: INC r a');
    const s = runCounter(loop, {}, 1000);
    expect(s.halted).toBe(false);
    expect(s.regs.r).toBe(BigInt(1000));
  });
});

describe('busy beaver enumeration', () => {
  it('finds S(1) = 1, S(2) = 6 and Σ(2) = 4', () => {
    expect(enumerateBusyBeavers(1).champion!.steps).toBe(1);
    const two = enumerateBusyBeavers(2);
    expect(two.champion!.steps).toBe(6);
    expect(two.onesChampion!.ones).toBe(4);
    expect(two.undecided).toBe(0);
    expect(two.halting + two.cyclers + two.translated).toBe(two.machines);
  });

  it('finds S(3) = 21 and Σ(3) = 6, and every champion really runs that long', () => {
    const three = enumerateBusyBeavers(3);
    expect(three.champion!.steps).toBe(21);
    expect(three.onesChampion!.ones).toBe(6);
    const run = new TmRun(parseTM(bbToText(three.champion!.code)));
    run.run(1000);
    expect(run.steps).toBe(21);
    // The simple deciders leave a few machines (bouncers) undecided, and say so.
    expect(three.undecided).toBeLessThan(100);
    expect(three.machines).toBe(three.halting + three.cyclers + three.translated + three.undecided);
  });

  it('advances in chunks', () => {
    const e = new BbEnumerator(3);
    let s = e.advance(100);
    expect(s.done).toBe(false);
    while (!s.done) s = e.advance(500);
    expect(s.champion!.steps).toBe(21);
    expect(() => new BbEnumerator(4)).toThrow();
  });
});
