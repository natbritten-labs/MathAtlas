import { describe, expect, it } from 'vitest';
import { and, atom, not, read, show, type Formula } from '@/lib/logic/formula';
import { formulasUpTo, proofDepths, tableOf } from '@/lib/logic/catalog';
import { answer, fitsTogether, next, openBook, questions, wordWorld, type Book } from '@/lib/logic/henkin';
import { truth } from '@/lib/logic/model';
import { mulberry32 } from '@/lib/logic/random';
import { clausify, refute, resolvents } from '@/lib/logic/resolution';
import { isTautology } from '@/lib/logic/truth';
import { JEANDEL_RAO, repeating, fits } from '@/lib/logic/wang';
import { converse } from '@/lib/logic/epistemic';
import { deal } from '@/components/Logic/Modal/BuriedChest';
import { wilson } from '@/lib/logic/puzzles';
import { judge, PEANO, resident } from '@/components/Logic/Incompleteness/IncompletenessLandscapeDemo';

describe('the catalogue of small formulas', () => {
  const fs = formulasUpTo(6);
  it('has a table for each formula that agrees with the truth table', () => {
    expect(new Set(fs.map(show)).size).toBe(fs.length);
    for (const f of fs) expect(tableOf(f) === 15, show(f)).toBe(isTautology(f));
  });
  it('is sound and complete with the usual rules, incomplete with one missing and unsound with one wrong', () => {
    const proved = (book: 'usual' | 'missing' | 'wrong') => proofDepths(fs, book).map((d) => Number.isFinite(d) && d <= 30);
    const always = fs.map((f) => tableOf(f) === 15);
    expect(proved('usual')).toEqual(always);
    const missing = proved('missing');
    expect(missing.every((p, i) => !p || always[i])).toBe(true);
    expect(missing.some((p, i) => !p && always[i])).toBe(true);
    expect(proved('wrong').some((p, i) => p && !always[i])).toBe(true);
  });
});

describe('a world made of names', () => {
  const THEORIES = ['∀x∃y L(x, y)', '∃x S(x), ∃x ¬S(x)', '∃x∀y L(x, y), ∀x∃y ¬L(y, x)'];
  it('makes the theory true whenever the book is finished, however the free questions are answered', () => {
    const r = mulberry32(3);
    let finished = 0;
    for (const t of THEORIES) for (let run = 0; run < 12; run++) {
      const cut = t.split(/, (?=[∀∃])/);
      let b: Book = openBook(cut.map((s) => read(s, 'first-order')));
      for (let i = 0; i < 40; i++) {
        const n = next(b);
        if (n.kind === 'done') {
          finished++;
          const w = wordWorld(b);
          for (const f of [...b.theory, ...b.settled.map((s) => s.f)]) expect(truth(f, w), show(f)).toBe(true);
          expect(questions(b).every((q) => b.settled.some((s) => show(s.f) === show(q) || show(s.f) === show(not(q))))).toBe(true);
          break;
        }
        if (n.kind === 'stuck' || b.names.length >= 5) break;
        b = answer(b, n, n.kind === 'ask' && n.yes !== n.no ? n.yes : r() < 0.5);
        expect(fitsTogether([...b.theory, ...b.settled.map((s) => s.f)])).toBe(true);
      }
    }
    expect(finished).toBeGreaterThan(8);
  });
});

describe('resolution by hand', () => {
  it('only ever offers clauses that follow', () => {
    const cs = clausify(['∀x (P(x) → Q(x))', '∃x P(x)', '∀x (Q(x) → R(x) ∨ P(x))'].map((s) => read(s, 'first-order')));
    let tried = 0;
    for (const a of cs) for (const b of cs) for (const r of resolvents(a.lits, b.lits)) {
      tried++;
      // The two clauses together with the denial of the result must lead to a contradiction.
      const back = (l: (typeof r)[number]): Formula => (l.yes ? atom(l.p, ...l.args) : not(atom(l.p, ...l.args)));
      const close = (ls: typeof r): Formula => {
        const vars = [...new Set(JSON.stringify(ls).match(/"var","name":"[^"]+"/g) ?? [])].map((m) => m.split('"')[5]);
        const body = ls.map(back).reduce((x, y) => not(and(not(x), not(y))));
        return vars.reduce<Formula>((f, v) => ({ k: 'all', v, a: f }) as Formula, body);
      };
      if (r.length) expect(refute([close(a.lits), close(b.lits), not(close(r))]).status).toBe('contradiction');
    }
    expect(tried).toBeGreaterThan(0);
    const [p, notP] = [clausify([atom('p')])[0].lits, clausify([not(atom('p'))])[0].lits];
    expect(resolvents(p, notP)).toEqual([[]]);
  });
});

describe('demo helpers', () => {
  it('buries a chest that the talk always gives away', () => {
    const talk = [{ who: 'row', says: 'otherDunno' }, { who: 'col', says: 'know' }, { who: 'row', says: 'know' }] as const;
    for (let seed = 1; seed < 40; seed++) {
      const map = deal(talk, seed);
      if (!map) continue;
      const stages = converse(map.map((c) => ({ row: Math.floor(c / 6), col: c % 6 })), talk);
      expect(stages[stages.length - 1]).toHaveLength(1);
    }
  });
  it('never lets a theory be consistent, listed, strong and complete at once', () => {
    let seen = 0;
    for (const times of [true, false]) for (const con of [0, 1, 3]) for (const doom of [true, false]) for (const truths of [true, false]) for (const absurd of [true, false]) {
      const j = judge({ times, con, doom, truths, absurd });
      expect(j.consistent && j.listed && j.arithmetic && j.complete).toBe(false);
      // Leaving out any one condition leaves room for a complete theory.
      if (j.complete) seen |= (j.consistent ? 0 : 1) | (j.listed ? 0 : 2) | (j.arithmetic ? 0 : 4);
    }
    expect(seen).toBe(7);
    expect(judge(PEANO)).toEqual({ consistent: true, listed: true, arithmetic: true, complete: false });
    expect(judge({ ...PEANO, doom: true }).consistent).toBe(true);
    // Each region holds the theory that is shown there, and only two are empty.
    let empty = 0;
    for (const c of [true, false]) for (const l of [true, false]) for (const a of [true, false]) {
      const t = resident(c, l, a);
      if (t) expect(judge(t)).toMatchObject({ consistent: c, listed: l, arithmetic: a });
      else empty++;
    }
    expect(empty).toBe(2);
    expect(judge({ ...PEANO, doom: true, con: 1 }).consistent).toBe(false);
  });
  it('gives sensible ranges for shares, also at the ends', () => {
    expect(wilson(40, 80).map((x) => x.toFixed(3))).toEqual(['0.393', '0.607']);
    expect(wilson(0, 80)[0]).toBe(0);
    expect(wilson(0, 80)[1]).toBeCloseTo(0.0458, 3);
    expect(wilson(80, 80)[1]).toBeCloseTo(1, 9);
  });
  it('finds no small repeating block among the eleven tiles', () => {
    expect(repeating(JEANDEL_RAO, 4)).toEqual({ block: null, unsettled: 0 });
    const block = repeating([[0, 1, 0, 1]], 2).block!;
    expect(fits([[0, 1, 0, 1]], block.cells, true)).toBe(true);
  });
});
