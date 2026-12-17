import { describe, expect, it } from 'vitest';
import { CHAMPIONS, TuringRun, parseMachine } from '@/lib/collatz/turing';
import { BUSY_BEAVER_STEPS, HaltDecider, randomMachine } from '@/lib/computation/bb-decide';

/** Run to the busy beaver bound for n states, as DeciderDemo does. */
function decide(code: string, n: number): HaltDecider {
  const d = new HaltDecider(parseMachine(code.replace(/---/g, '1RZ')));
  const limit = BUSY_BEAVER_STEPS[n];
  while (!d.finished && d.steps < limit) d.run(Math.min(1_000_000, limit - d.steps));
  return d;
}

describe('HaltDecider', () => {
  it('runs the champions to the same halt as TuringRun', () => {
    for (const c of CHAMPIONS.filter((c) => c.id !== 'bb5')) {
      const d = decide(c.code, c.code.split('_').length);
      expect(d.halted).toBe(true);
      expect(d.neverHalts).toBe(false);
      expect(d.steps).toBe(c.steps);
    }
  });

  it('never claims a halting machine loops (every random 2-, 3- and 4-state machine, checked against S(n))', () => {
    let proved = 0;
    for (let seed = 1; seed <= 400; seed++) {
      for (const n of [2, 3, 4]) {
        const code = randomMachine(n, seed * 7 + n);
        const d = decide(code, n);
        const plain = new TuringRun(code);
        plain.run(BUSY_BEAVER_STEPS[n]);
        if (d.neverHalts) {
          proved++;
          expect(plain.halted, code).toBe(false);
        }
        if (d.halted) expect(d.steps, code).toBe(plain.steps);
        if (plain.halted) expect(d.halted, code).toBe(true);
      }
    }
    expect(proved).toBeGreaterThan(100);
  });

  it('keeps the tape small for a five-state machine that walks off into blank tape (seed 2: 134M cells before the fix)', () => {
    const code = randomMachine(5, 2 * 7 + 5);
    const plain = new TuringRun(code);
    plain.run(5_000_000);
    expect(plain.halted).toBe(false);
    expect(plain.tape.length).toBeGreaterThan(1 << 20);
    const d = decide(code, 5);
    expect(d.neverHalts).toBe(true);
    expect(d.tape.length).toBeLessThan(1 << 16);
  });

  it('keeps the tape small for zig-zagging five-state machines too', () => {
    for (const code of ['1LC0RC_1LE1LB_0RD1RC_1LC0LE_0LA1RZ', '0LD1RZ_0LA0RB_1RA0RD_1RA1LB_0RD0RE', '0RB1RA_1RE1LE_1LA1RZ_0RB1RE_0LE0LB']) {
      const d = decide(code, 5);
      expect(d.neverHalts, code).toBe(true);
      expect(d.tape.length, code).toBeLessThan(1 << 20);
    }
  });
});
