import { describe, expect, it } from 'vitest';
import { ANSWERS, CHALLENGE, compareFiles } from '@/lib/proof-assistants/compare';
import { ATTACKS, allFooled, runA, runB } from '@/lib/proof-assistants/duel';
import { AUDITS, DISGUISES, PREDICATES, RULES, test, value } from '@/lib/proof-assistants/evaluate';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { readTokens, writeTerm } from '@/lib/proof-assistants/raw';
import { RECURSIONS, tryMeasure } from '@/lib/proof-assistants/recursion';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { declTerms, same } from '@/lib/proof-assistants/term';

const world = { bound: 30, reach: 80, predicates: PREDICATES };

describe('statements', () => {
  const verdict = (a: number, v: number) => test(parseExpr(AUDITS[a].versions[v].text), world);
  it('finds the false ones', () => {
    expect(AUDITS.map((a, i) => a.versions.map((_, j) => verdict(i, j).ok))).toEqual([[true, true, true, false], [true, true, true, false], [true, true, false, true]]);
    expect(verdict(1, 3).breaks).toEqual({ n: 0 });
  });
  it('notices conditions that never hold', () => {
    expect(verdict(1, 2).applied).toBe(0);
    expect(verdict(2, 3).applied).toBe(0);
    expect(verdict(1, 0).applied).toBeGreaterThan(10);
  });
  it('only the right version of a statement about primes notices every wrong reading that has too few', () => {
    const under = (text: string, is: (n: number) => boolean) => test(parseExpr(text), { ...world, predicates: { ...PREDICATES, prime: is } }).ok;
    const [right, empty, some] = AUDITS[0].versions.map((v) => DISGUISES.map((d) => under(v.text, d.is)));
    expect(right).toEqual([false, false, true, true, true]);
    expect(empty).toEqual([true, true, true, true, true]);
    expect(some).toEqual([false, true, true, true, true]);
  });
  it('has the rules of cut-off arithmetic right', () => {
    expect(RULES.map((r) => test(parseExpr(r.text), { ...world, bound: 14 }).ok)).toEqual([false, false, true, false, true, true, true]);
    expect(value(parseExpr('2 - 5 + 7 / 2 * 10 ^ 2'), {})).toBe(300);
  });
});

describe('measures', () => {
  it.each(RECURSIONS.map((r) => [r.id, r] as const))('%s', (_, r) => {
    expect(tryMeasure(r, parseExpr(r.first), 40).bad).toBeDefined();
    if (r.works) expect(tryMeasure(r, parseExpr(r.works), 40).bad).toBeUndefined();
  });
});

describe('two checkers', () => {
  const run = (id: string, s: { aSkips?: boolean; bShort?: boolean; sharedRule?: boolean }) => {
    const settings = { aSkips: false, bShort: false, sharedRule: false, ...s };
    const ds = ATTACKS.find((a) => a.id === id)!.files();
    return [runA(ds, settings).ok, runB(ds, settings)];
  };
  it('behave as described', () => {
    for (const a of ATTACKS) expect(run(a.id, {}), a.id).toEqual([a.id === 'honest', a.id === 'honest']);
    const flawed = { aSkips: true, bShort: true };
    expect(run('honest', { ...flawed, sharedRule: true })).toEqual([true, true]);
    expect(run('skip', flawed)).toEqual([true, false]);
    expect(run('name', flawed)).toEqual([false, true]);
    expect(run('both', flawed)).toEqual([true, true]);
    expect(run('both', { aSkips: true })).toEqual([true, false]);
    expect(run('both', { bShort: true })).toEqual([false, true]);
    expect(run('shared', flawed)).toEqual([false, false]);
    expect(run('shared', { sharedRule: true })).toEqual([true, true]);
  });
  it('multiplies only the chances that are independent', () => {
    expect(allFooled(1, 0.1, 0)).toBeCloseTo(0.1);
    expect(allFooled(3, 0.1, 0)).toBeCloseTo(0.001);
    expect(allFooled(50, 0.1, 0.02)).toBeCloseTo(0.02);
  });
});

describe('question and answer', () => {
  it('passes the honest answer only, and says which check fails', () => {
    const failing = ANSWERS.map((a) => [a.id, compareFiles(CHALLENGE, a.source, 'main', arithmeticKernel()).checks.filter((c) => !c.ok).map((c) => c.id)]);
    expect(Object.fromEntries(failing)).toEqual({ honest: [], redefine: ['meanings'], weaker: ['statement'], assume: ['assumptions'], wrong: ['accepted', 'present', 'statement', 'meanings', 'assumptions', 'second'] });
  });
});

it('writes terms out and reads them back', () => {
  for (const d of arithmeticKernel().decls)
    for (const t of declTerms(d)) expect(same(readTokens(writeTerm(t))!, t), d.name).toBe(true);
  for (const bad of ['', '(', '( P', '( P P', 'P P', 'λ P', 'x']) expect(readTokens(bad.split(' '))).toBeNull();
});
