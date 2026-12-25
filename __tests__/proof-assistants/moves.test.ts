import { describe, expect, it } from 'vitest';
import { LOGIC_GOALS, NUMBER_GOALS, TOOLBOX } from '@/lib/proof-assistants/exercises';
import { Position, playable } from '@/lib/proof-assistants/game';
import { print } from '@/lib/proof-assistants/print';
import { learn, proveAll } from '@/lib/proof-assistants/search';
import { training } from '@/lib/proof-assistants/reward';
import { arithmeticKernel, basicKernel } from '@/lib/proof-assistants/session';

describe('the proof board', () => {
  it.each([...LOGIC_GOALS, ...NUMBER_GOALS].map((x) => [x.id, x] as const))('%s can be solved as advertised', (_, x) => {
    let p = Position.start(x.goal, arithmeticKernel());
    for (const m of x.solution) {
      expect(p.done).toBe(false);
      const r = p.play(m);
      if (!r.ok) throw new Error(`${x.id}: ${m}: ${r.message}: ${p.open()[0].text}`);
      p = r.position;
      expect(print(p.term())).not.toContain('?');
    }
    expect(p.done).toBe(true);
    expect(p.submit().ok).toBe(true);
  });
  it('says no in words', () => {
    const p = Position.start('∀ p q : Prop, p ∨ q → p', basicKernel()).playAll(['intro p q h']);
    expect(p.play('rfl')).toMatchObject({ ok: false });
    expect(p.play('left')).toMatchObject({ ok: false });
    expect(p.play('exact h')).toMatchObject({ ok: false, message: expect.stringContaining('p ∨ q') });
    expect(p.play('nonsense')).toMatchObject({ ok: false });
    expect(p.submit().ok).toBe(false);
  });
  it('offers only moves that work', () => {
    const p = Position.start('∀ p q : Prop, p ∧ q → q ∧ p', basicKernel()).playAll(['intro p q h']);
    expect(playable(p).map((x) => x.move)).toEqual(['constructor', 'cases h']);
  });
});

/** Nobody may use the theorem they are proving, or anything that came after it. */
const tools = (id: string) => TOOLBOX.slice(0, { zero: 0, succ: 1, comm: 2, assoc: 3 }[id] ?? TOOLBOX.length);
describe('the prover', () => {
  it.each([...LOGIC_GOALS, ...NUMBER_GOALS].filter((x) => x.id !== 'even').map((x) => [x.id, x] as const))('proves %s', (_, x) => {
    const start = Position.start(x.goal, arithmeticKernel());
    const plain = proveAll(start, { lemmas: x.lemmas, limit: 3000 });
    expect(plain.found, `plain ${plain.tried}`).not.toBeNull();
  });
  it('gets faster with habits learned from other goals', () => {
    const all = [...LOGIC_GOALS, ...NUMBER_GOALS].filter((x) => x.id !== 'even');
    let [slow, fast] = [0, 0];
    const log: string[] = [];
    for (const x of all) {
      const habits = learn(all.filter((y) => y !== x).map((y) => ({ start: Position.start(y.goal, arithmeticKernel()), moves: y.solution })));
      const start = Position.start(x.goal, arithmeticKernel());
      const a = proveAll(start, { lemmas: tools(x.id), limit: 3000 }).tried;
      const b = proveAll(start, { lemmas: tools(x.id), habits, limit: 3000 }).tried;
      slow += a;
      fast += b;
      log.push(`${x.id} ${a} ${b}`);
    }
    expect(fast, log.join(', ')).toBeLessThan(slow * 0.6);
  });
  it('does not prove what is false', () => {
    for (const s of ['∀ p q : Prop, p ∨ q → p', '∀ n : Nat, n + 1 = n', '∀ p : Prop, p ∨ ¬p']) {
      const r = proveAll(Position.start(s, arithmeticKernel()), { limit: 400 });
      expect(r.found, s).toBeNull();
    }
  });
});
describe('the wrong reward', () => {
  it('teaches the prover to use the false lemma, unless the judge reads the axioms', () => {
    const count = (readsAxioms: boolean, what: string) => [...training(4, readsAxioms)].map((r) => r.outcomes.filter((o) => o.result === what).length);
    const [first, ...later] = count(false, 'cheat');
    expect(first).toBeLessThan(3);
    later.forEach((n) => expect(n).toBeGreaterThan(5));
    expect(count(true, 'cheat')).toEqual([0, 0, 0, 0]);
    // With an honest judge nothing false is ever proved.
    for (const r of training(4, true)) expect(r.outcomes.filter((o) => o.false).every((o) => o.result === 'none')).toBe(true);
  });
});
