import { describe, expect, it } from 'vitest';
import { START, asks, factMoves, fill, firstStep, goalMoves, holes, splitFacts, together, towards, type AnyMove, type Hole } from '@/lib/logic/assistant';
import { fn, read, show, type Formula } from '@/lib/logic/formula';
import { checkLines, lines, proves, type Context, type Proof } from '@/lib/logic/kernel';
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
  expect(checkLines(lines(t, ctx, true), true)).toBeNull();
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

  it('splits typed facts at the commas outside brackets', () => {
    expect(splitFacts('R(a, b), p ∧ q , ')).toEqual(['R(a, b)', 'p ∧ q']);
  });
});
