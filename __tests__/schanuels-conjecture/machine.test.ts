import { describe, expect, it } from 'vitest';
import { readNumber } from '@/lib/schanuel/evaluate';
import { askAbout, factFrom, freeAtMost, learn, rationalRank, runMachine, type Fact } from '@/lib/schanuel/machine';
import { atomText, normalise } from '@/lib/schanuel/tower';

const n = (s: string) => normalise(readNumber(s));
const run = (list: string[], known: Fact[] = []) => runMachine(list.map(n), known);
const atoms = (r: ReturnType<typeof run>) => r.atoms.map((a) => atomText(a)).sort();

describe('the Schanuel machine', () => {
  it('gives e and π from 1 and iπ', () => {
    const r = run(['1', 'i*pi']);
    expect([r.rank.rank, r.most, r.settled, r.classical]).toEqual([2, 2, true, null]);
    expect(atoms(r)).toEqual(['e', 'π']);
  });
  it('follows the derivation of the five constants', () => {
    let known: Fact[] = [];
    const first = run(['1', 'i*pi'], known);
    // without e and π it cannot know that log π is irrational
    const early = run(['1', 'i*pi', 'log(pi)']);
    expect(early.rank.rank).toBeLessThan(3);
    expect(early.settled).toBe(false);
    known = learn(known, factFrom(first));
    const second = run(['1', 'i*pi', 'log(pi)'], known);
    expect([second.rank.rank, second.settled, second.rankGround]).toEqual([3, true, 'schanuel']);
    known = learn(known, factFrom(second));
    expect(known).toHaveLength(1);
    const third = run(['1', 'i*pi', 'pi', 'log(pi)', 'e*log(pi)'], known);
    expect([third.rank.rank, third.most, third.settled]).toEqual([5, 5, true]);
    expect(atoms(third)).toEqual(['e', 'e^(π)', 'log π', 'π', 'π^(e)'].sort());
  });
  it('keeps the old theorems apart from the conjecture', () => {
    expect(run(['1', 'sqrt(2)']).classical).toMatch(/Weierstrass/);
    expect(run(['i*pi', 'pi']).classical).toMatch(/Nesterenko/);
    expect(run(['log(2)']).classical).toMatch(/Lindemann/);
    expect(run(['1', 'e']).classical).toBeNull();
    expect(run(['i*pi', 'log(2)', 'pi*log(2)'])).toMatchObject({ settled: true, classical: null, rankGround: 'classical' });
    expect(run(['log(2)', 'sqrt(2)*log(2)'])).toMatchObject({ settled: true, classical: null });
  });
  it('says when it cannot tell', () => {
    const r = run(['pi']);
    expect([r.rank.rank, r.most, r.settled]).toEqual([1, 2, false]);
    // e + π is rational or not: nothing classical says so
    expect(rationalRank([n('1'), n('e+pi')]).rank).toBe(1);
    expect(rationalRank([n('1'), n('e+pi')]).most).toBe(2);
  });
  it('is not fooled by dependent lists', () => {
    const r = run(['log(2)', 'log(3)', 'log(6)', 'log(8)']);
    expect([r.rank.rank, r.rank.most]).toEqual([2, 2]);
    expect(r.rank.relations).toHaveLength(2);
    expect(r.settled).toBe(true);
    expect(run(['1', '2', '1/3']).rank).toMatchObject({ rank: 1, most: 1 });
    expect(run([]).rank.rank).toBe(0);
    expect(run(['0']).rank).toMatchObject({ rank: 0, most: 0 });
  });
  it('proves ranks classically when it can', () => {
    for (const list of [['1', 'log(2)', 'log(3)', 'pi'], ['1', 'pi', 'pi^2'], ['1', 'sqrt(2)', 'sqrt(3)', 'sqrt(6)'], ['pi', 'e^pi', 'pi*e^pi'], ['1', 'i', 'log(2)', 'i*log(2)']]) {
      const r = rationalRank(list.map(n));
      expect(r.rank, list.join()).toBe(list.length);
      expect(r.cuts.every((c) => c.ground === 'classical')).toBe(true);
    }
  });
  it('counts what can be free at most', () => {
    expect(freeAtMost(['e+pi', 'e*pi'].map(n))).toBe(2);
    expect(freeAtMost(['e+pi', 'e^2+2*e*pi+pi^2'].map(n))).toBe(1);
    expect(freeAtMost(['pi', 'sqrt(pi)', 'sqrt(2)*pi+i'].map(n))).toBe(1);
    expect(freeAtMost(['e+pi', 'e*pi', 'e-pi'].map(n))).toBe(2);
  });
  it('answers questions about single numbers', () => {
    const kinds = Object.fromEntries(['e+pi', 'e*pi', 'pi^e', 'e^e', 'log(pi)', 'e^pi', '2^sqrt(2)', 'pi+log(2)', 'e^(e^e)', 'pi^pi', 'log(log(2))', 'sqrt(2)+1', 'e^pi+pi', 'e^(pi^2)', 'i^i', 'pi^sqrt(2)', '2^e', 'log(2)*log(3)', 'e^(i*e)', 'log(log(pi))'].map((s) => [s, askAbout(n(s)).kind]));
    expect(kinds).toEqual({
      'e+pi': 'schanuel', 'e*pi': 'schanuel', 'pi^e': 'schanuel', 'e^e': 'schanuel', 'log(pi)': 'schanuel', 'e^pi': 'classical', '2^sqrt(2)': 'classical', 'pi+log(2)': 'classical',
      'e^(e^e)': 'schanuel', 'pi^pi': 'schanuel', 'log(log(2))': 'schanuel', 'sqrt(2)+1': 'algebraic', 'e^pi+pi': 'classical', 'e^(pi^2)': 'schanuel', 'i^i': 'classical', 'pi^sqrt(2)': 'schanuel', '2^e': 'schanuel',
      'log(2)*log(3)': 'schanuel', 'e^(i*e)': 'schanuel', 'log(log(pi))': 'schanuel',
    });
  });
});
