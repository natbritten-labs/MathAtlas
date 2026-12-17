import { describe, expect, it } from 'vitest';
import { bbToText, parseTM, runTM, TM_PRESETS, TmError, TmRun } from '@/lib/computation/turing';
import {
  decodeDescription,
  descriptionNumber,
  encodeForUniversal,
  SIMULATED_STEP_STATE,
  standardDescription,
  TURING_FIRST_DN,
  TURING_FIRST_MACHINE,
  universalInputs,
  universalMachine,
  WOLFRAM_2_3,
} from '@/lib/computation/universal';
import { SMALL_UTMS } from '@/lib/computation/data/small-universal-machines';
import { evalRec, parseRecursive, RecError, RECURSIVE_PRESET, showRec } from '@/lib/computation/recursive';
import { MODELS, runModel, startTwoCounter, TM_MULTIPLY, tmInput, twoCounterValue } from '@/lib/computation/models';
import { counterRun } from '@/lib/computation/counter';

function runUniversal(code: string, cap = 2_000_000) {
  const run = new TmRun(universalMachine(), universalInputs(code));
  let simulated = 0;
  while (!run.halted && run.steps < cap) {
    run.step();
    if (run.state === SIMULATED_STEP_STATE) simulated++;
  }
  return { run, simulated };
}

describe('Turing’s description numbers', () => {
  it('reproduces the description number of Turing’s first machine', () => {
    const m = parseTM(TURING_FIRST_MACHINE);
    const sd = standardDescription(m);
    expect(sd).toBe('DADDCRDAA;DAADDRDAAA;DAAADDCCRDAAAA;DAAAADDRDA;');
    expect(descriptionNumber(sd)).toBe(TURING_FIRST_DN);
  });

  it('decodes back to the same machine, for many machines', () => {
    const machines = [TURING_FIRST_MACHINE, ...TM_PRESETS.map((p) => p.text), bbToText('1RB1LB_1LA1RZ'), bbToText('1RB1LB_1LA0LC_1RZ1LD_1RD0RA')];
    for (const text of machines) {
      const m = parseTM(text);
      const dn = descriptionNumber(standardDescription(m));
      const back = parseTM(decodeDescription(dn));
      expect(descriptionNumber(standardDescription(back))).toBe(dn);
      expect(back.rules).toHaveLength(m.rules.length);
    }
    // The decoded binary increment machine still increments (symbols relabelled: blank _, 0, 1).
    const inc = parseTM(TM_PRESETS[0].text);
    const decoded = parseTM(decodeDescription(descriptionNumber(standardDescription(inc))));
    expect(runTM(decoded, '1011').output).toBe('1100');
  });

  it('rejects malformed numbers with a message', () => {
    for (const bad of ['', '8', '3133', '313325311', '31332531173133253117', 'hello']) expect(() => decodeDescription(bad)).toThrow(TmError);
    expect(() => standardDescription(parseTM('a ab -> a ba RR'))).toThrow(TmError);
    expect(() => standardDescription(parseTM('a * -> a 1 R'))).toThrow(TmError);
  });
});

describe('the universal machine', () => {
  it('is a fixed, modest set of rules', () => {
    const u = universalMachine();
    expect(u.tapes).toBe(3);
    expect(u.rules.length).toBeLessThan(40);
    expect(encodeForUniversal('1RB1LB_1LA1RZ')).toBe('$|1Rxx|1Lxx|1Lx|1R');
    expect(() => encodeForUniversal('nonsense')).toThrow(TmError);
  });

  it('runs the busy beaver champions exactly as they run directly', () => {
    for (const [code, steps, ones] of [
      ['1RB1LB_1LA1RZ', 6, 4],
      ['1RB1RZ_1LB0RC_1LC1LA', 21, 5],
      ['1RB1RZ_0RC1RB_1LC1LA', 14, 6],
      ['1RB1LB_1LA0LC_1RZ1LD_1RD0RA', 107, 13],
    ] as const) {
      const direct = new TmRun(parseTM(bbToText(code)));
      direct.run(1000);
      expect(direct.steps).toBe(steps);
      const { run, simulated } = runUniversal(code);
      expect(run.halted).toBe(true);
      expect(simulated).toBe(steps);
      expect(run.marks(1, '1')).toBe(ones);
      // Same tape, cell by cell, relative to where each head started.
      for (let p = -20; p <= 20; p++) expect(run.cell(1, p) === '1', `${code} at ${p}`).toBe(direct.cell(0, p) === '1');
      expect(run.head(1)).toBe(direct.head(0));
      expect(run.steps).toBeGreaterThan(10 * steps);
    }
  });

  it('halts at once on a missing transition, without acting', () => {
    const { run, simulated } = runUniversal('---1RB_1LA1RZ');
    expect(run.halted).toBe(true);
    expect(simulated).toBe(0);
    expect(run.marks(1, '1')).toBe(0);
  });

  it('Wolfram’s 2,3 machine runs from a blank tape and keeps growing', () => {
    const run = new TmRun(parseTM(WOLFRAM_2_3));
    run.run(2000);
    expect(run.halted).toBe(false);
    expect(run.marks(0)).toBeGreaterThan(10);
  });

  it('small universal machine data is consistent', () => {
    for (const m of SMALL_UTMS) {
      expect(m.states).toBeGreaterThan(1);
      expect(m.symbols).toBeGreaterThan(1);
    }
    expect(SMALL_UTMS.some((m) => m.who === 'Minsky' && m.states === 7 && m.symbols === 4 && m.year === 1962)).toBe(true);
  });
});

describe('μ-recursive functions', () => {
  const prog = parseRecursive(RECURSIVE_PRESET);
  const f = (name: string, ...args: number[]) => evalRec(prog.byName.get(name)!, args).value;

  it('compute the usual functions', () => {
    for (let x = 0; x <= 6; x++) {
      for (let y = 0; y <= 6; y++) {
        expect(f('add', x, y)).toBe(x + y);
        expect(f('mult', x, y)).toBe(x * y);
        expect(f('monus', x, y)).toBe(Math.max(0, x - y));
      }
      expect(f('pred', x)).toBe(Math.max(0, x - 1));
      expect(f('isqrt', x * x + x)).toBe(x);
    }
    expect([0, 1, 2, 3, 4, 5].map((n) => f('fact', n))).toEqual([1, 1, 2, 6, 24, 120]);
    for (let x = 0; x <= 40; x++) expect(f('isqrt', x)).toBe(Math.floor(Math.sqrt(x)));
  });

  it('show their formal terms', () => {
    const add = prog.functions.find((g) => g.name === 'add')!;
    expect(showRec(add.term)).toBe('Pr[P(1,1), Cn[S, P(3,3)]]');
    expect(showRec(prog.functions.find((g) => g.name === 'pred')!.term)).toBe('Pr[Z0, P(1,2)]');
    expect(showRec(prog.functions.find((g) => g.name === 'isqrt')!.term)).toMatch(/^Mn\[Cn\[monus/);
  });

  it('stop at the step cap when μ finds nothing', () => {
    const r = evalRec(prog.byName.get('never')!, [3], 10_000);
    expect(r).toMatchObject({ value: null, stop: 'steps', steps: 10_000 });
    const big = evalRec(prog.byName.get('fact')!, [12], 50_000);
    expect(big.stop).toBe('steps');
  });

  it('report errors with line numbers', () => {
    const bad: [string, number][] = [
      ['f(x) = g(x)', 1],
      ['f(x, 0) = x', 1],
      ['f(x, 0) = x\nf(x, y+1) = f(y, x)', 2],
      ['f(x) = y', 1],
      ['f(x, x) = x', 1],
      ['F(x) = x', 1],
      ['f(x) = x\nf(x) = x', 2],
      ['f(x) = S(x, x)', 1],
      ['f(x) = x + 2', 1],
      ['f(x) = μx[ x ]', 1],
      ['no equation here', 1],
      ['', 1],
      ['add(x, 0) = x\nadd(x, y+1) = S(add(x, y))\ng(x) = add(x)', 3],
    ];
    for (const [src, line] of bad) {
      let err: unknown = null;
      try {
        parseRecursive(src);
      } catch (e) {
        err = e;
      }
      expect(err, src).toBeInstanceOf(RecError);
      expect((err as RecError).line, src).toBe(line);
    }
  });
});

describe('five models, one function', () => {
  it('the unary multiplication machine multiplies', () => {
    const m = parseTM(TM_MULTIPLY);
    for (let a = 0; a <= 5; a++) {
      for (let b = 0; b <= 5; b++) {
        const r = runTM(m, tmInput('mult', a, b), 100_000);
        expect(r.halted && r.accepted, `${a}×${b}`).toBe(true);
        expect(r.output).toBe('1'.repeat(a * b));
      }
    }
  });

  it('every model agrees on addition and multiplication', () => {
    for (const op of ['add', 'mult'] as const) {
      for (let a = 0; a <= 3; a++) {
        for (let b = 0; b <= 3; b++) {
          const expected = op === 'add' ? a + b : a * b;
          for (const m of MODELS) {
            if (m.id === 'twoCounter' && op === 'mult' && a * b > 4) continue;
            const r = runModel(m.id, op, a, b, 20_000_000);
            expect(r.value, `${m.id} ${op} ${a} ${b}`).toBe(expected);
          }
        }
      }
    }
  });

  it('the two-counter machine is far slower than the register machine', () => {
    const reg = runModel('register', 'add', 4, 4);
    const two = runModel('twoCounter', 'add', 4, 4);
    expect(two.value).toBe(8);
    expect(two.steps).toBeGreaterThan(100 * reg.steps);
    const run = startTwoCounter('mult', 2, 2);
    counterRun(run.program, run.state, 20_000_000);
    expect(twoCounterValue('mult', run)).toBe(4);
    expect(runModel('twoCounter', 'mult', 3, 3, 10_000).stop).toBe('cap');
  });
});
