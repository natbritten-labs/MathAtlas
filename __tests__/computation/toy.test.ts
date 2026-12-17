import { describe, expect, it } from 'vitest';
import { CHECKERS, checkerVerdict, DIAGONAL, MAX_DEPTH, parseToy, QUINE, repr, reproduces, runToy, selfReferential, startToy, ToyError } from '@/lib/computation/toy';
import { Dovetailer, INPUT_A, programsOfLength, programText } from '@/lib/computation/dovetail';
import { parseCounterProgram, runCounter } from '@/lib/computation/counter';

describe('the toy language', () => {
  it('runs arithmetic, strings, loops and conditionals', () => {
    expect(runToy('n = 5\nt = 0\nwhile n > 0 { t = t + n; n = n - 1 }\nprint t').output).toBe('15\n');
    expect(runToy('print 7 - 9\nprint 17 / 5\nprint 17 % 5\nprint 3 * 4').output).toBe('0\n3\n2\n12\n');
    expect(runToy('print "ab" + 3 + nl + "c"').output).toBe('ab3\nc\n');
    expect(runToy('if len(input) == 3 { print "three" } else { print "other" }', 'abc').output).toBe('three\n');
    expect(runToy('if len(input) == 3 { print "three" } else { print "other" }', 'abcd').output).toBe('other\n');
    expect(runToy('print has("while x", "while")\nprint not(0)\nprint str(12) + "!"').output).toBe('1\n1\n12!\n');
    expect(runToy('print 1\nhalt\nprint 2').output).toBe('1\n');
    expect(runToy('print input', 42).output).toBe('42\n');
    expect(runToy('print x').output).toBe('0\n');
  });

  it('reports parse errors with line numbers instead of throwing anything else', () => {
    const bad: [string, number][] = [
      ['x = ', 1],
      ['print 1\nwhile { }', 2],
      ['print "abc', 1],
      ['x = foo(1)', 1],
      ['}', 1],
      ['if 1 { print 1 }\nelse { print 2 }', 2],
      ['x = len(1, 2)', 1],
      ['print 1 print 2', 1],
      ['x = 1234567890123456', 1],
      ['x = "\\q"', 1],
      ['nl = 3', 1],
      ['x = @', 1],
      ['while 1 {', 1],
    ];
    for (const [src, line] of bad) {
      let err: unknown = null;
      try {
        parseToy(src);
      } catch (e) {
        err = e;
      }
      expect(err, src).toBeInstanceOf(ToyError);
      expect((err as ToyError).line, src).toBe(line);
    }
    expect(() => parseToy('x'.repeat(5000))).toThrow(ToyError);
    expect(parseToy('').code).toHaveLength(0);
    expect(runToy('').status).toBe('halted');
  });

  it('stops at the budget, at runtime errors and at repeated configurations', () => {
    expect(runToy('while 1 { }', '', 500)).toMatchObject({ status: 'budget', steps: 500 });
    expect(runToy('while 1 { }', '', 500, {}, true).status).toBe('loops');
    expect(runToy('n = 0\nwhile 1 { n = n + 1 }', '', 3000, {}, true).status).toBe('budget');
    expect(runToy('print 1 / 0')).toMatchObject({ status: 'error', error: 'division by zero' });
    expect(runToy('x = "a" - 1').status).toBe('error');
    expect(runToy('x = 1\nwhile 1 { x = x * 10 }').status).toBe('error');
    expect(runToy('s = "ab"\nwhile 1 { s = s + s }').status).toBe('error');
    expect(runToy('while 1 { print 1 }', '', 1e6).status).toBe('error');
  });

  it('repeat detection stays cheap when a variable holds a long string', () => {
    // A 16,384-character string, then a counter that never repeats a configuration. Every key
    // holds the string, so recording 200,000 of them took gigabytes; recording now stops at a cap.
    const src = 's = "x"\nwhile len(s) < 10000 { s = s + s }\ni = 0\nwhile 1 { i = i + 1 }';
    const t0 = Date.now();
    const r = runToy(src, 0, 200_000, {}, true);
    expect(r.status).toBe('budget');
    expect(Date.now() - t0).toBeLessThan(5000);
    // Small programs still have their loops proved.
    expect(runToy('n = 3\nwhile 1 { n = 3 }', 0, 1000, {}, true).status).toBe('loops');
  });

  it('steps line by line with the right line numbers', () => {
    const r = startToy(parseToy('n = 2\nwhile n > 0 {\n  n = n - 1\n}\nprint n'), '', 100);
    const lines: number[] = [];
    while (r.line !== null) {
      lines.push(r.line);
      r.step();
    }
    expect(lines).toEqual([1, 2, 3, 2, 2, 3, 2, 2, 5]);
    expect(r.output).toBe('0\n');
  });

  it('run, exec and check run other programs within the shared budget', () => {
    expect(runToy('print run("print 1", 0, 10)').output).toBe('1\n');
    expect(runToy('print run("while 1 { }", 0, 50)').output).toBe('0\n');
    expect(runToy('print exec("print input * 2", 21)').output).toBe('42\n');
    expect(runToy('print exec("this is not a program", 1)').output).toBe('\n');
    const r = runToy('x = exec("while 1 { }", 0)\nprint 1', '', 1000);
    expect(r.status).toBe('budget');
    expect(r.output).toBe('');
    expect(r.work).toBe(1000);
    // Nested runs count towards the outer budget.
    const nested = runToy('x = run("n = 0\\nwhile n < 100 { n = n + 1 }", 0, 10000)\nprint x', '', 100000);
    expect(nested.output).toBe('1\n');
    expect(nested.work).toBeGreaterThan(200);
  });

  it('every checker is wrong about D run on itself', () => {
    for (const c of CHECKERS) {
      const opts = { checker: c.id, checkLimit: 1000 };
      const said = checkerVerdict(DIAGONAL, DIAGONAL, opts);
      const truth = runToy(DIAGONAL, DIAGONAL, 200_000, opts, true);
      // D halts exactly when the checker said it loops; when it loops, the repeat proves it.
      if (said === 1) expect(truth.status, c.id).toBe('loops');
      else expect(truth.status, c.id).toBe('halted');
    }
  });

  it('self-reference through nested checks always terminates', () => {
    const t0 = Date.now();
    for (const limit of [10, 1000, 100_000]) {
      const r = runToy(DIAGONAL, DIAGONAL, 300_000, { checker: 'run', checkLimit: limit }, true);
      expect(['halted', 'loops', 'budget']).toContain(r.status);
    }
    expect(MAX_DEPTH).toBeGreaterThan(10);
    expect(Date.now() - t0).toBeLessThan(5000);
  });

  it('the quine prints itself, and repr round-trips through the parser', () => {
    const r = runToy(QUINE);
    expect(r.status).toBe('halted');
    expect(reproduces(QUINE, r.output)).toBe(true);
    expect(r.output).toBe(`${QUINE}\n`);
    for (const s of ['', 'a"b', 'back\\slash', 'two\nlines', '"\\n"']) expect(runToy(`print ${repr(s)}`).output).toBe(`${s}\n`);
    expect(reproduces('print 1', runToy('print 1').output)).toBe(false);
  });

  it('the recursion theorem: a program that knows its own text', () => {
    for (const body of ['print me', 'print len(me)', 'if me == "" { print 0 } else { print 1 }']) {
      const p = selfReferential(body);
      const r = runToy(p);
      expect(r.status, body).toBe('halted');
      if (body === 'print me') expect(reproduces(p, r.output)).toBe(true);
      if (body === 'print len(me)') expect(r.output).toBe(`${p.length}\n`);
    }
    // The self-referential diagonal: ask the checker about yourself, do the opposite.
    const d = selfReferential('if check(me, input) {\n  while 1 { }\n}');
    for (const c of CHECKERS) {
      const opts = { checker: c.id };
      const said = checkerVerdict(d, '', opts);
      const truth = runToy(d, '', 200_000, opts, true);
      expect(truth.status, c.id).toBe(said === 1 ? 'loops' : 'halted');
    }
  });
});

describe('dovetailing', () => {
  it('numbers every counter program exactly once', () => {
    expect(programsOfLength(1)).toBe(5);
    expect(programsOfLength(2)).toBe(169);
    expect(programText(0)).toBe('L0: HALT');
    expect(programText(1)).toBe('L0: INC a L0');
    expect(programText(5)).toBe('L0: HALT\nL1: HALT');
    expect(programText(6)).toBe('L0: INC a L0\nL1: HALT');
    const texts = new Set<string>();
    for (let n = 0; n < 5 + 169; n++) texts.add(programText(n));
    expect(texts.size).toBe(174);
    for (let n = 0; n < 400; n++) expect(() => parseCounterProgram(programText(n))).not.toThrow();
    expect(() => programText(-1)).toThrow();
  });

  it('lists exactly the programs that halt, each at admission stage plus halting time', () => {
    const d = new Dovetailer(200).run(400);
    expect(d.entries).toHaveLength(200);
    for (const e of d.entries) {
      const direct = runCounter(e.program, { a: INPUT_A }, 1000);
      if (e.found !== null) {
        expect(direct.halted).toBe(true);
        expect(e.found).toBe(e.admitted + Math.max(0, direct.steps - 1));
      } else expect(direct.halted && e.admitted + direct.steps - 1 <= d.stage).toBe(false);
    }
    expect(d.found.length).toBeGreaterThan(20);
    expect(d.running).toBeGreaterThan(20);
    // Found out of numerical order: dovetailing lists by halting time.
    expect([...d.found].sort((a, b) => a - b)).not.toEqual(d.found);
  });
});

describe('reductions from halting', () => {
  it('each constructed program answers its question exactly when P halts on x', async () => {
    const { REDUCTION_PROGRAMS, printsOneProgram, blankInputProgram, echoAfterProgram, ECHO, riceProgram, RICE_PROPERTIES, inputValue } = await import('@/lib/computation/toy');
    for (const p of REDUCTION_PROGRAMS) {
      const x = inputValue(p.input);
      const halts = runToy(p.source, x, 50_000, {}, true).status === 'halted';
      expect(halts, p.id).toBe(p.id === 'double' || p.id === 'collatz');
      const q = runToy(printsOneProgram(p.source, x), '', 50_000);
      expect(q.output === '1\n', p.id).toBe(halts);
      expect(runToy(blankInputProgram(p.source, x), '', 50_000).status === 'halted', p.id).toBe(halts);
      for (const y of [0, 3, 'abc']) {
        const a = runToy(echoAfterProgram(p.source, x), y, 50_000);
        const b = runToy(ECHO, y, 50_000);
        expect(a.status === 'halted' && a.output === b.output, `${p.id} ${y}`).toBe(halts);
      }
      for (const prop of RICE_PROPERTIES) {
        const outs = [0, 1, 2, 3, 4, 5].map((y) => {
          const r = runToy(riceProgram(p.source, x, prop.witness), y, 50_000);
          return r.status === 'halted' ? r.output.replace(/\n$/, '') : null;
        });
        expect(prop.holds(outs), `${p.id} ${prop.id}`).toBe(halts);
        const wOuts = [0, 1, 2, 3, 4, 5].map((y) => runToy(prop.witness, y).output.replace(/\n$/, ''));
        expect(prop.holds(wOuts)).toBe(true);
        expect(prop.holds([0, 1, 2, 3, 4, 5].map(() => null))).toBe(false);
      }
    }
    expect(inputValue('42')).toBe(42);
    expect(inputValue('4x')).toBe('4x');
  });
});
