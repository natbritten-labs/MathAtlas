import { describe, expect, it } from 'vitest';
import { QUESTIONS, collatzCheck, goldbachCheck, lagariasCheck, levelName, levelOf, negatePrefix, oddPerfectCheck, oracleFor, sieve, sigmaTable, twinCheck } from '@/lib/computation/hierarchy';
import { FUNCTIONALS, FriedbergMuchnik } from '@/lib/computation/priority';
import { PLANCK_STEP, PLANCK_TIME, minEnergy, stepDuration, stepsBy, timeAfter } from '@/lib/computation/zeno';
import { BUSY_BEAVER_STEPS, randomMachine, statesOf } from '@/lib/computation/bb-decide';
import { CHAMPIONS, TuringRun, parseMachine } from '@/lib/collatz/turing';

describe('the arithmetical hierarchy', () => {
  it('classifies prefixes, merging blocks and ignoring bounded quantifiers', () => {
    const level = (id: string) => levelName(levelOf(QUESTIONS.find((q) => q.id === id)!.prefix));
    expect(level('halts')).toBe('Σ₁');
    expect(level('goldbach')).toBe('Π₁');
    expect(level('rh')).toBe('Π₁');
    expect(level('con-zfc')).toBe('Π₁');
    expect(level('twin')).toBe('Π₂');
    expect(level('collatz')).toBe('Π₂');
    expect(level('total')).toBe('Π₂');
    expect(level('p-np')).toBe('Π₂');
    expect(level('finite')).toBe('Σ₂');
    expect(level('cofinite')).toBe('Σ₃');
    expect(levelName(levelOf([]))).toMatch(/Δ₀/);
    expect(levelName(levelOf(negatePrefix(QUESTIONS.find((q) => q.id === 'twin')!.prefix)))).toBe('Σ₂');
    expect(oracleFor(levelOf([{ q: '∃', v: 'x' }]))).toMatch(/0′, the halting problem/);
  });

  it('bounded checks agree with known facts', () => {
    expect(sieve(30).reduce((s, c, i) => s + (c ? 0 : i), 0)).toBe(2 + 3 + 5 + 7 + 11 + 13 + 17 + 19 + 23 + 29);
    expect(Array.from(sigmaTable(6)).slice(1)).toEqual([1, 3, 4, 7, 6, 12]);
    expect(goldbachCheck(100_000)).toBeNull();
    expect(lagariasCheck(100_000).failure).toBeNull();
    expect(oddPerfectCheck(10_000).perfect).toEqual([6, 28, 496, 8128]);
    expect(collatzCheck(10_000)).toEqual({ longest: 261, at: 6171, failure: null });
    expect(twinCheck(100).pairs).toBe(8);
    for (const q of QUESTIONS) if (q.check) expect(q.check(1000).holds, q.id).toBe(true);
  });
});

describe('the Friedberg–Muchnik construction on toy procedures', () => {
  it('settles with every requirement met, after some injuries', () => {
    const f = new FriedbergMuchnik();
    for (let i = 0; i < 100 && !f.settled(); i++) f.step();
    expect(f.settled()).toBe(true);
    for (const r of f.requirements) expect(f.satisfied(r), `R${r.index}`).toBe(true);
    expect(f.requirements.reduce((s, r) => s + r.injuries, 0)).toBeGreaterThan(0);
    // A and B never share a number: each witness is fresh.
    for (const a of f.A) expect(f.B.has(a)).toBe(false);
    expect(f.requirements.length).toBe(2 * FUNCTIONALS.length);
  });

  it('respects restraints: once a requirement acts and holds, its computation keeps its value', () => {
    const f = new FriedbergMuchnik();
    for (let i = 0; i < 60; i++) {
      f.step();
      for (const r of f.requirements) {
        if (r.state !== 'acted') continue;
        const oracle = r.target === 'A' ? f.B : f.A;
        expect(f.compute(r.functional, r.witness, oracle)?.value, `R${r.index} at stage ${f.stage}`).toBe(0);
      }
    }
  });
});

describe('Zeno machines', () => {
  it('step timing and the Planck step', () => {
    expect(stepDuration(1)).toBe(0.5);
    expect(timeAfter(3)).toBe(0.875);
    expect(stepsBy(0.875)).toBe(3);
    expect(stepsBy(0.9)).toBe(3);
    expect(stepsBy(0)).toBe(0);
    expect(PLANCK_STEP).toBe(144);
    expect(stepDuration(PLANCK_STEP)).toBeLessThan(PLANCK_TIME);
    expect(stepDuration(PLANCK_STEP - 1)).toBeGreaterThan(PLANCK_TIME);
    expect(minEnergy(1)).toBeCloseTo(1.6565e-34, 37);
  });
});

describe('busy beaver values as halting deciders', () => {
  it('the champions halt exactly at S(n)', () => {
    for (const c of CHAMPIONS.filter((c) => c.id !== 'bb3-ones' && c.id !== 'bb5')) {
      const r = new TuringRun(c.code);
      r.run(10_000);
      expect(r.steps).toBe(BUSY_BEAVER_STEPS[statesOf(c.code)!]);
    }
  });

  it('random machines are seeded, well formed and have one halting transition', () => {
    for (let n = 1; n <= 6; n++)
      for (let seed = 0; seed < 50; seed++) {
        const code = randomMachine(n, seed);
        expect(code).toBe(randomMachine(n, seed));
        expect(statesOf(code)).toBe(n);
        expect(code.match(/Z/g)!.length).toBe(1);
        expect(() => parseMachine(code)).not.toThrow();
      }
    expect(statesOf('1RB1LB_1LA1RZ')).toBe(2);
    expect(statesOf('1RB1L')).toBeNull();
    expect(() => randomMachine(7, 1)).toThrow();
  });

  it('every random 3-state machine that runs past S(3) = 21 steps is still running at 10,000', () => {
    for (let seed = 0; seed < 300; seed++) {
      const r = new TuringRun(randomMachine(3, seed));
      r.run(BUSY_BEAVER_STEPS[3]);
      if (r.halted) continue;
      r.run(10_000);
      expect(r.halted).toBe(false);
    }
  });
});
