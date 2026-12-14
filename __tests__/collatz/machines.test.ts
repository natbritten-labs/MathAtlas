import { describe, expect, it } from 'vitest';
import { DE_MOL, TagRun, tagCollatzStep, unary } from '@/lib/collatz/tag';
import { CHAMPIONS, TuringRun, parseMachine } from '@/lib/collatz/turing';
import {
  ANTIHYDRA_START,
  RUIN_RATIO,
  antihydraMachine,
  antihydraRun,
  antihydraStep,
  modelHaltProbability,
  runToConfiguration,
} from '@/lib/collatz/antihydra';
import { shortcutStep } from '@/lib/collatz/core';

describe('De Mol’s tag system', () => {
  it('runs the worked example: aaa → abc → cbc → caaa → aaaaa', () => {
    const run = new TagRun(DE_MOL, unary(3));
    const words = [run.word()];
    for (let i = 0; i < 4; i++) {
      run.step();
      words.push(run.word());
    }
    expect(words).toEqual(['aaa', 'abc', 'cbc', 'caaa', 'aaaaa']);
    expect(run.uniform).toBe(true);
  });

  it('turns aⁿ into a^{T(n)} for every n from 2 to 2000', () => {
    for (let n = 2; n <= 2000; n++) {
      const r = tagCollatzStep(n)!;
      expect(r.length).toBe(Number(shortcutStep(BigInt(n))));
    }
  });

  it('halts on a and on the empty word, and follows 27 down to 1', () => {
    expect(new TagRun(DE_MOL, unary(1)).halted).toBe(true);
    expect(new TagRun(DE_MOL, []).halted).toBe(true);
    let n = 27;
    let passes = 0;
    while (n > 1) {
      n = tagCollatzStep(n)!.length;
      passes++;
    }
    expect(passes).toBe(70); // the shortcut stopping time of 27
    expect(tagCollatzStep(27, 3)).toBeNull();
  });
});

describe('Turing machines', () => {
  it('parses the text format and rejects junk', () => {
    const m = parseMachine('1RB1LB_1LA1RZ');
    expect(m[0][0]).toEqual({ write: 1, move: 1, next: 1 });
    expect(m[1][1]).toEqual({ write: 1, move: 1, next: -1 });
    expect(parseMachine('1RB---_1LA1RZ')[0][1]).toBeNull();
    expect(() => parseMachine('1RB1L')).toThrow();
    expect(() => parseMachine('1XB1LB_1LA1RZ')).toThrow();
  });

  for (const c of CHAMPIONS.filter((c) => c.id !== 'bb5')) {
    it(`${c.label} halts after ${c.steps} steps leaving ${c.ones} ones`, () => {
      const run = new TuringRun(c.code, 8);
      run.run(10_000);
      expect(run.halted).toBe(true);
      expect(run.steps).toBe(c.steps);
      expect(run.ones).toBe(c.ones);
    });
  }

  it('BB(5) halts after 47,176,870 steps leaving 4,098 ones', () => {
    const c = CHAMPIONS.find((c) => c.id === 'bb5')!;
    const run = new TuringRun(c.code);
    while (!run.halted) run.run(5_000_000);
    expect(run.steps).toBe(47_176_870);
    expect(run.ones).toBe(4098);
    let ones = 0;
    for (const v of run.nonBlank().cells) ones += v;
    expect(ones).toBe(4098);
  });
});

describe('Antihydra', () => {
  it('the high-level iteration starts 4, 8, 14, 23, 36, … with the counter', () => {
    const values: string[] = [];
    let s = ANTIHYDRA_START;
    for (let i = 0; i < 6; i++) {
      values.push(`${s.b}:${s.a}`);
      s = antihydraStep(s);
    }
    // b ↦ ⌊3b/2⌋ + 2; a gains 2 on even b, loses 1 on odd b.
    expect(values).toEqual(['4:0', '8:2', '14:4', '23:6', '36:5', '56:7']);
  });

  it('halts only on an odd value with the counter at 0', () => {
    expect(antihydraStep({ ...ANTIHYDRA_START, b: BigInt(5), a: 0 }).halted).toBe(true);
    expect(antihydraStep({ ...ANTIHYDRA_START, b: BigInt(5), a: 1 }).halted).toBe(false);
    expect(antihydraStep({ ...ANTIHYDRA_START, b: BigInt(6), a: 0 }).halted).toBe(false);
  });

  it('does not halt in its first 20,000 rule steps, and the counter drifts up', () => {
    const trace: number[] = [];
    const s = antihydraRun(ANTIHYDRA_START, 20_000, trace);
    expect(s.halted).toBe(false);
    expect(s.step).toBe(20_000);
    expect(s.evens + s.odds).toBe(20_000);
    expect(s.a).toBe(2 * s.evens - s.odds);
    expect(trace.length).toBe(20_000);
    expect(s.a).toBeGreaterThan(5000);
  });

  it('the real six-state machine passes through A(0, 4), then the same states as the iteration', () => {
    const run = antihydraMachine();
    const first = runToConfiguration(run, 1000);
    expect(first.config).toEqual({ a: 0, b: 4 });
    expect(run.steps).toBe(11);
    let s = ANTIHYDRA_START;
    for (let i = 0; i < 14; i++) {
      s = antihydraStep(s);
      const next = runToConfiguration(run, 50_000_000);
      expect(next.config).toEqual({ a: s.a, b: Number(s.b) });
    }
  });

  it('the model probability uses the golden ratio', () => {
    expect(RUIN_RATIO).toBeCloseTo(0.618034, 6);
    expect(RUIN_RATIO ** 3 / 2 + 0.5).toBeCloseTo(RUIN_RATIO, 12);
    expect(modelHaltProbability(0)).toBeCloseTo(RUIN_RATIO, 12);
    expect(modelHaltProbability(-1)).toBe(1);
  });
});
