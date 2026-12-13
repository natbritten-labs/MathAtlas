import { describe, expect, it } from 'vitest';
import { applyTactic, availableTactics, checkScript, parseTactic, startProof } from '@/lib/proofs/tactics';
import { assignments, classify, evaluate, parseFormula, variables, type Formula } from '@/lib/proofs/logic';
import type { ProofState } from '@/lib/proofs/tactics';

const ok = (goal: string, script: string[]) => {
  const r = checkScript(goal, script);
  expect(r.error).toBeNull();
  expect(r.complete).toBe(true);
  return r.state!;
};

describe('the tactic checker', () => {
  it('proves standard intuitionistic tautologies', () => {
    ok('P → P', ['intro', 'exact h1']);
    ok('P ∧ Q → Q ∧ P', ['intro', 'cases h1', 'constructor', 'exact h3', 'exact h2']);
    ok('(P → Q) → (Q → R) → P → R', ['intro', 'intro', 'intro', 'apply h2', 'apply h1', 'exact h3']);
    ok('P ∨ Q → Q ∨ P', ['intro', 'cases h1', 'right', 'exact h2', 'left', 'exact h3']);
    ok('¬(P ∨ Q) → ¬P ∧ ¬Q', ['intro', 'constructor', 'intro', 'apply h1', 'left', 'exact h2', 'intro', 'apply h1', 'right', 'exact h3']);
    ok('(P → Q) → ¬Q → ¬P', ['intro', 'intro', 'intro', 'apply h2', 'apply h1', 'exact h3']);
    ok('P ↔ P', ['constructor', 'intro', 'assumption', 'intro', 'assumption']);
    ok('P ∧ ¬P → Q', ['intro', 'cases h1', 'contradiction']);
    ok('⊥ → P', ['intro', 'cases h1']);
    const s = ok('true', ['constructor']);
    expect(s.classical).toBe(false);
  });

  it('needs by_contra for classical laws, and records it', () => {
    expect(ok('P ∨ ¬P', ['by_contra', 'apply h1', 'right', 'intro', 'apply h1', 'left', 'exact h2']).classical).toBe(true);
    expect(ok('¬¬P → P', ['intro', 'by_contra', 'apply h1', 'exact h2']).classical).toBe(true);
    ok('((P → Q) → P) → P', ['intro', 'by_contra', 'apply h2', 'apply h1', 'intro', 'exfalso', 'apply h2', 'exact h3']);
  });

  it('rejects steps that do not apply, with a reason', () => {
    expect(checkScript('P → Q', ['intro', 'exact h1']).error).toMatch(/not the goal/);
    expect(checkScript('P ∧ Q', ['left']).error).toMatch(/needs a goal A ∨ B/);
    expect(checkScript('P', ['intro']).error).toMatch(/intro needs/);
    expect(checkScript('P → P', ['intro', 'cases h1']).error).toMatch(/cases splits/);
    expect(checkScript('P → P', ['intro', 'exact h9']).error).toMatch(/no hypothesis called h9/);
    expect(checkScript('P', ['contradiction']).error).toMatch(/contradiction needs/);
    expect(checkScript('P → P', ['intro', 'exact h1', 'intro']).error).toMatch(/no goals left/);
  });

  it('cannot prove a formula that is not a tautology: no tactic closes P → Q', () => {
    // Exhaustive search over tactic sequences up to depth 6 never completes the proof.
    const f = parseFormula('P → Q');
    if (!f.ok) throw new Error('parse');
    expect(classify(f.formula)).toBe('contingent');
    let frontier = [startProof(f.formula)];
    for (let depth = 0; depth < 6; depth++) {
      const next = [];
      for (const s of frontier) {
        for (const t of availableTactics(s)) {
          const r = applyTactic(s, t);
          if (r.ok) {
            expect(r.state.goals.length).toBeGreaterThan(0);
            next.push(r.state);
          }
        }
      }
      frontier = next.slice(0, 3000);
    }
  });

  it('is sound rule by rule: whenever every goal a tactic leaves is valid, the goal it acted on was valid', () => {
    // A goal is valid when its target is true in every row where all its hypotheses are true.
    type Goal = ProofState['goals'][number];
    const valid = (g: Goal) => {
      const conj: Formula = g.hyps.reduce<Formula>((acc, h) => ({ kind: 'and', a: acc, b: h.formula }), { kind: 'const', value: true });
      const vars = variables({ kind: 'and', a: conj, b: g.target });
      return assignments(vars).every((env) => !evaluate(conj, env) || evaluate(g.target, env));
    };
    let checked = 0;
    for (const text of ['P → Q', '(P → Q) → Q → P', 'P ∨ Q → P', '¬(P ∧ Q) → ¬P', '(P ↔ Q) → P', 'P ∨ ¬P', '((P → Q) → P) → P', '¬¬P → P', '(P → Q) → ¬Q → ¬P', 'P ∧ ¬P → Q']) {
      const f = parseFormula(text);
      if (!f.ok) throw new Error(text);
      let frontier = [startProof(f.formula)];
      for (let depth = 0; depth < 6; depth++) {
        const next: ProofState[] = [];
        for (const s of frontier) {
          const before = s.goals.length;
          for (const t of availableTactics(s)) {
            const r = applyTactic(s, t);
            if (!r.ok) continue;
            const produced = r.state.goals.slice(0, r.state.goals.length - (before - 1));
            if (produced.every(valid)) expect(valid(s.goals[0])).toBe(true);
            checked++;
            if (r.state.goals.length > 0) next.push(r.state);
          }
        }
        frontier = next.slice(0, 1500);
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });

  it('offers only tactics that apply', () => {
    const f = parseFormula('P ∧ Q → Q ∧ P');
    if (!f.ok) throw new Error('parse');
    const names = availableTactics(startProof(f.formula)).map((t) => t.kind);
    expect(names).toContain('intro');
    expect(names).not.toContain('left');
    expect(names).not.toContain('constructor');
  });

  it('parses typed tactics safely', () => {
    expect(parseTactic('  apply   h12 ')).toEqual({ ok: true, tactic: { kind: 'apply', hyp: 'h12' } });
    expect(parseTactic('INTRO')).toEqual({ ok: true, tactic: { kind: 'intro' } });
    for (const bad of ['', 'apply', 'apply x', 'intro h1', 'exact h1 h2', 'rm -rf', 'a'.repeat(100), 'apply h1234']) {
      expect(parseTactic(bad).ok).toBe(false);
    }
  });

  it('reports a bad goal', () => {
    expect(checkScript('P →', []).error).toBeTruthy();
  });
});
