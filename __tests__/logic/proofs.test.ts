import { describe, expect, it } from 'vitest';
import { atom, letters, not, read, same, show, size, type Formula } from '@/lib/logic/formula';
import { lines, proves, proofSize, usesClassical, type Line, type Proof } from '@/lib/logic/kernel';
import { checkLines } from '@/lib/logic/line-checker';
import { prove } from '@/lib/logic/prover';
import { decide, forced, LAWS, LOB, validOn, trueAt, modalDepth, type Frame } from '@/lib/logic/kripke';
import { closed, ends, finish, openEnds, readBranch, refutationDepth, startArgument, startTree } from '@/lib/logic/tableau';
import { isTautology, kind, smallFormulas, value } from '@/lib/logic/truth';
import { findModel } from '@/lib/logic/model';
import { mulberry32 } from '@/lib/logic/random';

const p = (s: string) => read(s, 'propositional');
const random = (rand: () => number, d: number): Formula => {
  if (d === 0 || rand() < 0.15) return atom('pqr'[Math.floor(rand() * 3)]);
  const k = (['not', 'and', 'or', 'imp', 'iff'] as const)[Math.floor(rand() * 5)];
  const a = random(rand, d - 1);
  return k === 'not' ? { k, a } : { k, a, b: random(rand, d - 1) };
};
const good = (proof: Proof, goal: Formula, classical: boolean, hyps: [string, Formula][] = []) => {
  expect(proves(proof, hyps, goal, classical), show(goal)).toEqual({ ok: true });
  const ls = lines(proof, hyps, classical);
  expect(checkLines(ls, { facts: hyps.map(([, f]) => f), goal, classical }), show(goal)).toBeNull();
  expect(same(ls.at(-1)!.f, goal)).toBe(true);
  expect(ls.at(-1)!.depth).toBe(0);
  return ls;
};

describe('the prover, the kernel and the second checker', () => {
  it('proves exactly the tautologies classically', () => {
    const rand = mulberry32(11);
    let yes = 0;
    for (let i = 0; i < 250; i++) {
      const f = random(rand, 3);
      const r = prove([], f, { classical: true, budget: 400_000 });
      if (r.status === 'gave-up') continue;
      expect(r.status === 'proved', show(f)).toBe(isTautology(f));
      if (r.status === 'proved') {
        yes++;
        good(r.proof, f, true);
      }
    }
    expect(yes).toBeGreaterThan(25);
  }, 60_000);
  it('agrees with the stages of knowledge about what can be proved constructively', () => {
    const rand = mulberry32(12);
    let [yes, no, classicalOnly, open] = [0, 0, 0, 0];
    const fs = [...smallFormulas(['p', 'q'], 5).filter(isTautology), ...Array.from({ length: 250 }, () => random(rand, 3))];
    for (const f of fs) {
      const d = decide(f);
      if (d.status === 'too-large') continue;
      const r = prove([], f, { classical: false, budget: 200_000 });
      if (r.status === 'gave-up') {
        open++;
        continue;
      }
      expect(r.status === 'proved', show(f)).toBe(d.status === 'provable');
      if (r.status === 'proved') {
        yes++;
        expect(usesClassical(r.proof)).toBe(false);
        good(r.proof, f, false);
      }
      if (d.status === 'refuted') {
        no++;
        if (isTautology(f)) classicalOnly++;
        expect(forced(f, d.model, 0)).toBe(false);
        d.model.next.forEach((js, i) => js.forEach((j) => d.model.known[i].forEach((x) => expect(d.model.known[j]).toContain(x))));
      }
    }
    expect(yes).toBeGreaterThan(50);
    expect(no).toBeGreaterThan(50);
    expect(classicalOnly).toBeGreaterThan(5);
    expect(open).toBeLessThan(10);
  }, 60_000);
  it('knows the famous cases', () => {
    const status = (s: string, classical: boolean) => prove([], p(s), { classical }).status;
    for (const s of ['p | ~p', '~~p -> p', '((p -> q) -> p) -> p', '(~q -> ~p) -> (p -> q)', '~(p & q) -> ~p | ~q', '(p -> q) | (q -> p)', '~p | ~~p']) {
      expect(status(s, false), s).toBe('unprovable');
      expect(status(s, true), s).toBe('proved');
    }
    for (const s of ['~~(p | ~p)', '~(p | q) <-> ~p & ~q', '(p -> q) -> (~q -> ~p)', '~~~p -> ~p', '(p -> q -> r) <-> (p & q -> r)']) expect(status(s, false), s).toBe('proved');
    const lem = decide(p('p | ~p'));
    expect(lem.status === 'refuted' && lem.model.next.length).toBe(2);
    const weak = decide(p('~p | ~~p'));
    expect(weak.status === 'refuted' && weak.model.next.length).toBe(3);
  });
  it('handles quantifiers', () => {
    const go = (s: string, classical: boolean) => {
      const f = read(s);
      const r = prove([], f, { classical, budget: 200_000 });
      if (r.status === 'proved') good(r.proof, f, classical);
      return r.status;
    };
    for (const s of ['∃y∀x R(x,y) → ∀x∃y R(x,y)', '∀x (P(x) → Q(x)) → ∀x P(x) → ∀x Q(x)', '¬∃x P(x) → ∀x ¬P(x)', '∀x ¬P(x) → ¬∃x P(x)', '∃x (P(x) ∧ Q(x)) → ∃x P(x) ∧ ∃x Q(x)', '¬∃x∀y (R(x,y) ↔ ¬R(y,y))', '∀x P(x) → P(f(c))', '∀x∀y∀z (R(x,y) ∧ R(y,z) → R(x,z)) ∧ ∀x ¬R(x,x) → ∀x∀y (R(x,y) → ¬R(y,x))']) expect(go(s, false), s).toBe('proved');
    for (const s of ['¬∀x P(x) → ∃x ¬P(x)', '∃x (P(x) → ∀y P(y))', '∀x (P ∨ Q(x)) → P ∨ ∀x Q(x)']) {
      expect(go(s, true), s).toBe('proved');
      expect(go(s, false), s).toBe('gave-up');
    }
    expect(go('∀x∃y R(x,y) → ∃y∀x R(x,y)', true)).toBe('gave-up');
  }, 60_000);
  it('never claims to prove what has a finite countermodel', () => {
    for (const s of ['∃x P(x) ∧ ∃x Q(x) → ∃x (P(x) ∧ Q(x))', '∀x (P(x) ∨ Q(x)) → ∀x P(x) ∨ ∀x Q(x)', '∃x P(x) → ∀x P(x)']) {
      expect(findModel([not(read(s))], 3).status).toBe('found');
      expect(prove([], read(s), { classical: true, budget: 20_000 }).status).toBe('gave-up');
    }
  });
  it('rejects broken trees', () => {
    const P = atom('P', { t: 'var', name: 'x' });
    const hyp: [string, Formula] = ['h', P];
    // Generalizing over something assumed.
    expect(proves({ r: 'allI', x: 'x', v: 'x', f: P, p: { r: 'hyp', h: 'h' } }, [hyp], read('∀x P(x)'), true).ok).toBe(false);
    expect(proves({ r: 'exE', p: { r: 'hyp', h: 'e' }, x: 'x', h: 'k', q: { r: 'hyp', h: 'k' } }, [['e', read('∃x P(x)')]], P, true).ok).toBe(false);
    expect(proves({ r: 'hole', id: 0 }, [], P, true).ok).toBe(false);
    expect(proves({ r: 'raa', h: 'n', f: p('p'), p: { r: 'notE', p: { r: 'hyp', h: 'n' }, q: { r: 'hyp', h: 'h' } } }, [['h', p('p')]], p('p'), false).ok).toBe(false);
    expect(proves({ r: 'andE1', p: { r: 'hyp', h: 'h' } }, [['h', p('p')]], p('p'), false).ok).toBe(false);
  });
  it('catches nearly every tampered line, and lets no false last line through', () => {
    const rand = mulberry32(13);
    for (const s of ['(p -> q) -> (q -> r) -> p -> r', '~(p | q) -> ~p & ~q', 'p | q -> q | p', '((p -> q) -> p) -> p']) {
      const f = p(s);
      const r = prove([], f, { classical: true });
      if (r.status !== 'proved') throw new Error(s);
      const ls = lines(r.proof, [], true);
      for (let i = 0; i < 200; i++) {
        const at = Math.floor(rand() * ls.length);
        const bad: Line[] = ls.map((l, j) => (j === at ? { ...l, f: random(rand, 2) } : l));
        if (checkLines(bad, { facts: [], classical: true }) === null) expect(isTautology(bad.at(-1)!.f)).toBe(true);
      }
      expect(proofSize(r.proof)).toBeGreaterThan(3);
    }
  });
});

describe('truth trees', () => {
  it('close exactly for tautologies, and open ends are counterexamples', () => {
    const rand = mulberry32(14);
    for (let i = 0; i < 200; i++) {
      const f = random(rand, 3);
      const t = finish(startTree([not(f)]), 3000);
      expect(closed(t)).toBe(isTautology(f));
      for (const e of openEnds(t)) expect(value(f, Object.fromEntries(readBranch(t, e)))).toBe(false);
      expect(refutationDepth([not(f)]) < Infinity).toBe(isTautology(f));
    }
  }, 60_000);
  it('prove first-order arguments and run on for others', () => {
    const t = finish(startArgument([read('∀x (P(x) → Q(x))'), read('∃x P(x)')], read('∃x Q(x)')));
    expect(closed(t)).toBe(true);
    const endless = finish(startArgument([], read('¬∀x∃y R(x,y)')), 60);
    expect(closed(endless)).toBe(false);
    expect(endless.nodes.length).toBeGreaterThanOrEqual(60);
    expect(ends(endless).length).toBe(1);
  });
  it('sizes stay small enough for a page', () => {
    for (const f of smallFormulas(['p', 'q'], 5)) expect(size(f)).toBeLessThanOrEqual(5);
    expect(letters(p('q & p10 & p2'))).toEqual(['p2', 'p10', 'q']);
    expect(kind(p('p'))).toBe('contingent');
  });
});

describe('possible worlds', () => {
  const frames = (n: number): Frame[] => Array.from({ length: 1 << (n * n) }, (_, m) => ({ size: n, sees: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => ((m >> (i * n + j)) & 1) === 1)) }));
  it('match each law to its shape on every frame of up to three worlds', () => {
    for (const n of [1, 2, 3])
      for (const f of frames(n)) for (const law of LAWS) expect(validOn(read(law.formula, 'modal'), f).valid, `${law.id} ${JSON.stringify(f.sees)}`).toBe(law.test(f));
  });
  it('match Löb’s law to arrows that never return and leave no gaps', () => {
    for (const f of frames(3)) {
      const noLoop = f.sees.every((r, i) => !r[i]);
      const four = LAWS.find((l) => l.id === '4')!.test(f);
      expect(validOn(read(LOB, 'modal'), f).valid).toBe(noLoop && four);
    }
  });
  it('treat ◇ as ¬□¬', () => {
    const f = read('◇p ↔ ¬□¬p', 'modal');
    for (const fr of frames(2)) expect(validOn(f, fr).valid).toBe(true);
    expect(trueAt(read('□⊥', 'modal'), { size: 1, sees: [[false]], true: [new Set()] }, 0)).toBe(true);
    expect(modalDepth(read('□(p → ◇□q) ∧ □p', 'modal'))).toBe(3);
  });
});
