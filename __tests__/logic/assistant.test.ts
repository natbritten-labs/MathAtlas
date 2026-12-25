import { describe, expect, it } from 'vitest';
import { START, asks, dropped, factMoves, fill, firstStep, goalMoves, holes, nudge, readClaim, splitFacts, tied, together, towards, type AnyMove, type Hole } from '@/lib/logic/assistant';
import { fn, freeVars, read, show, v, type Formula } from '@/lib/logic/formula';
import { lines, proves, type Context, type Proof } from '@/lib/logic/kernel';
import { checkLines } from '@/lib/logic/line-checker';
import { prove } from '@/lib/logic/prover';

const THEOREMS: [string[], string][] = [
  [[], 'p ∧ q → q ∧ p'],
  [[], '(p → q) → (¬q → ¬p)'],
  [['p ∨ q', '¬p'], 'q'],
  [[], '¬(p ∨ q) ↔ ¬p ∧ ¬q'],
  [[], 'p ∨ ¬p'],
  [[], '((p → q) → p) → p'],
  [[], '∃y∀x R(x, y) → ∀x∃y R(x, y)'],
  [['∀x (P(x) → Q(x))', '∃x P(x)'], '∃x Q(x)'],
  [['∀x∀y (R(x, y) → R(y, x))', 'R(a, b)'], 'R(b, a)'],
];
const context = (fs: string[]): Context => fs.map((f, i) => [`h${i + 1}`, read(f)] as const);
const run = (m: AnyMove): Proof => (asks(m) ? m.use({ term: fn('a'), claim: read('p ∧ q') }) : m.proof);

/** Fill every gap with the prover; the result must satisfy both checkers. */
function finishes(tree: Proof, ctx: Context, goal: Formula): boolean {
  let t = tree;
  for (let i = 0; i < 40; i++) {
    const [h] = holes(t, ctx, goal);
    if (!h) break;
    const r = prove(h.ctx, h.goal, { classical: true, budget: 8000 });
    if (r.status !== 'proved') return false;
    t = fill(t, h.id, r.proof);
  }
  expect(proves(t, ctx, goal, true)).toEqual({ ok: true });
  expect(checkLines(lines(t, ctx, true), { facts: ctx.map(([, f]) => f), goal, classical: true })).toBeNull();
  return true;
}

describe('moves of the proof assistant', () => {
  it.each(THEOREMS)('%j ⊢ %s: every move leaves a sound tree with distinct gaps', (facts, goalText) => {
    const [ctx, goal] = [context(facts), read(goalText)];
    let finished = 0;
    const visit = (tree: Proof, depth: number) => {
      for (const at of holes(tree, ctx, goal)) {
        const all: AnyMove[] = [...goalMoves(tree, at, true), ...at.ctx.flatMap(([h]) => [...factMoves(tree, at, h), ...at.ctx.flatMap(([k]) => together(tree, at, h, k))])];
        for (const m of all) {
          const next = fill(tree, at.id, run(m));
          const open = holes(next, ctx, goal);
          expect(new Set(open.map((h) => h.id)).size, m.label).toBe(open.length);
          for (const h of open) expect(new Set(h.ctx.map(([n]) => n)).size).toBe(h.ctx.length);
          if (finishes(next, ctx, goal)) finished++;
          if (depth > 0) visit(next, depth - 1);
        }
      }
    };
    visit(START, facts.length + goalText.length < 24 ? 1 : 0);
    expect(finished).toBeGreaterThan(0);
  });

  it('following hints one at a time finishes the proof', () => {
    for (const [facts, goalText] of THEOREMS) {
      const [ctx, goal] = [context(facts), read(goalText)];
      let tree: Proof = START;
      const plan = new Map<number, Proof>();
      for (let i = 0; i < 60; i++) {
        const [h] = holes(tree, ctx, goal);
        if (!h) break;
        let next = plan.get(h.id);
        if (!next) {
          const r = prove(h.ctx, h.goal, { classical: true });
          if (r.status !== 'proved') throw new Error(`stuck at ${show(h.goal)}`);
          next = r.proof;
        }
        const { step, rest } = firstStep(next, tree, h.ctx);
        for (const [id, q] of rest) plan.set(id, q);
        tree = fill(tree, h.id, step);
      }
      expect(proves(tree, ctx, goal, true), goalText).toEqual({ ok: true });
    }
  });

  it('uses a general fact for a particular goal, and refuses when it does not fit', () => {
    const at: Hole = { id: 0, ctx: context(['∀x (P(x) → Q(x))', '∀x∃y R(x, y)']), goal: read('Q(b)') };
    expect(towards(START, at, 'h1').map((m) => m.label)).toEqual(['It is enough to prove P(b)']);
    expect(towards(START, at, 'h2')).toEqual([]);
    expect(towards(START, { ...at, goal: read('∃y R(a, y)') }, 'h2')).toHaveLength(1);
    // The y inside must not escape its quantifier.
    expect(towards(START, { ...at, ctx: context(['∀x∃y R(x, y)']), goal: read('∃y R(y, y)') }, 'h1')).toEqual([]);
  });

  it.each([
    [['p', 'p → q', 'q → k'], 'k', false], [['p ∧ q'], 'q ∧ p', false], [['p ∨ q', '¬p'], 'q', false], [['p → q'], '¬q → ¬p', false], [[], '¬(p ∨ q) ↔ ¬p ∧ ¬q', false],
    [['∃y∀x R(x, y)'], '∀x∃y R(x, y)', false], [[], 'p ∨ ¬p', true], [['(p ∧ q) ∨ (p ∧ k)'], 'p ∧ (q ∨ k)', false],
  ] as [string[], string, boolean][])('suggestions alone lead from %j to %s', (facts, goalText, classical) => {
    const [ctx, goal] = [context(facts), read(goalText)];
    let tree: Proof = START;
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      const [at] = holes(tree, ctx, goal);
      if (!at) break;
      const n = nudge(tree, at, classical);
      seen.push(JSON.stringify(n));
      if (n.do === 'ask') break;
      const m = n.do === 'fact to fact' ? together(tree, at, n.onto, n.h)[0] : n.do === 'rule' ? goalMoves(tree, at, classical).find((x) => x.label === n.label) : dropped(tree, at, n.h);
      if (!m) throw new Error(`no move for ${seen.at(-1)}`);
      tree = fill(tree, at.id, asks(m) ? m.use({ term: v(at.ctx.flatMap(([, f]) => [...freeVars(f)])[0] ?? 'y') }) : m.proof);
    }
    expect(proves(tree, ctx, goal, classical), seen.join('\n')).toEqual({ ok: true });
  });

  it('opens a fact that is dropped on a goal it cannot reach', () => {
    const at = (f: string, g: string): Hole => ({ id: 0, ctx: context([f]), goal: read(g) });
    expect(dropped(START, at('p ∧ q', 'q ∧ p'), 'h1')?.label).toBe('Take it apart');
    expect(dropped(START, at('p ∧ (q ∧ k)', 'q'), 'h1')?.label).toBe('The goal is a part of this');
    expect(dropped(START, at('p ∨ q', 'q ∨ p'), 'h1')?.label).toBe('Treat the two cases one by one');
    expect(dropped(START, at('∃x P(x)', 'q'), 'h1')?.label).toContain('Call one such thing');
    expect(dropped(START, at('p', 'q'), 'h1')).toBeNull();
  });

  it('reads letters from r to z as claims, and a name in use as that variable', () => {
    expect(readClaim('p → (q → r)')).toMatchObject({ ok: true });
    expect(readClaim('x → P(x)')).toMatchObject({ ok: false });
    const at: Hole = { id: 0, ctx: [], goal: { k: 'atom', p: 'P', args: [v('a')] } };
    expect(tied(read('Q(a, b)'), at)).toEqual({ k: 'atom', p: 'Q', args: [v('a'), fn('b')] });
    expect(show(tied(read('∀a Q(a, b)'), at))).toBe('∀a Q(a, b)');
  });

  it('splits typed facts at the commas outside brackets', () => {
    expect(splitFacts('R(a, b), p ∧ q , ')).toEqual(['R(a, b)', 'p ∧ q']);
  });
});
