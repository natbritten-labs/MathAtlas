/**
 * A small proof checker for propositional logic, in the style of a Lean tactic proof, for the
 * Proofs and Computers lesson.
 *
 * A proof state is a list of goals; each goal has named hypotheses and a target formula. A tactic
 * either transforms the first goal into zero or more new goals or fails with a reason. A proof is
 * complete when no goals remain. Every tactic is a rule of natural deduction, so a completed
 * proof is a derivation; `by_contra` is the one classical rule (it is how P ∨ ¬P and Peirce's law
 * are proved) and the state records whether it was used.
 *
 * ¬A is treated as A → ⊥ by intro and apply, as in Lean.
 */

import { type Formula, formatFormula, parseFormula } from './logic';

interface Hyp {
  name: string;
  formula: Formula;
}

interface Goal {
  hyps: Hyp[];
  target: Formula;
}

export interface ProofState {
  goals: Goal[];
  /** The tactics applied so far, as written. */
  script: string[];
  /** Counter for fresh hypothesis names h1, h2, … */
  fresh: number;
  /** Whether the classical rule by_contra has been used. */
  classical: boolean;
}

export type Tactic =
  | { kind: 'intro' }
  | { kind: 'exact'; hyp: string }
  | { kind: 'apply'; hyp: string }
  | { kind: 'cases'; hyp: string }
  | { kind: 'constructor' }
  | { kind: 'left' }
  | { kind: 'right' }
  | { kind: 'assumption' }
  | { kind: 'contradiction' }
  | { kind: 'exfalso' }
  | { kind: 'by_contra' };

export type TacticResult = { ok: true; state: ProofState } | { ok: false; error: string };

const FALSE: Formula = { kind: 'const', value: false };
const same = (a: Formula, b: Formula) => formatFormula(a) === formatFormula(b);
const show = formatFormula;

export function startProof(target: Formula): ProofState {
  return { goals: [{ hyps: [], target }], script: [], fresh: 1, classical: false };
}

/** The tactic as it is written in the script. */
export function tacticText(t: Tactic): string {
  return 'hyp' in t ? `${t.kind} ${t.hyp}` : t.kind;
}

/** As an implication A → B, if it is one (¬A counts as A → ⊥). */
function asImplication(f: Formula): { a: Formula; b: Formula } | null {
  if (f.kind === 'implies') return { a: f.a, b: f.b };
  if (f.kind === 'not') return { a: f.a, b: FALSE };
  return null;
}

/** Apply one tactic to the first goal. */
export function applyTactic(state: ProofState, t: Tactic): TacticResult {
  const [goal, ...rest] = state.goals;
  if (!goal) return { ok: false, error: 'There are no goals left: the proof is complete.' };
  const target = goal.target;
  const hyp = 'hyp' in t ? goal.hyps.find((h) => h.name === t.hyp) : undefined;
  if ('hyp' in t && !hyp) return { ok: false, error: `There is no hypothesis called ${t.hyp}.` };
  let fresh = state.fresh;
  const name = () => `h${fresh++}`;
  const done = (goals: Goal[], extra: Partial<ProofState> = {}): TacticResult => ({
    ok: true,
    state: { ...state, goals: [...goals, ...rest], script: [...state.script, tacticText(t)], fresh, ...extra },
  });

  switch (t.kind) {
    case 'intro': {
      const imp = asImplication(target);
      if (!imp) return { ok: false, error: `intro needs a goal of the form A → B or ¬A; the goal is ${show(target)}.` };
      return done([{ hyps: [...goal.hyps, { name: name(), formula: imp.a }], target: imp.b }]);
    }
    case 'exact':
      if (!same(hyp!.formula, target)) return { ok: false, error: `${hyp!.name} is ${show(hyp!.formula)}, which is not the goal ${show(target)}.` };
      return done([]);
    case 'assumption': {
      const found = goal.hyps.find((h) => same(h.formula, target));
      if (!found) return { ok: false, error: `No hypothesis is exactly the goal ${show(target)}.` };
      return done([]);
    }
    case 'apply': {
      const premises: Formula[] = [];
      let f: Formula = hyp!.formula;
      for (;;) {
        if (same(f, target)) return done(premises.map((p) => ({ hyps: goal.hyps, target: p })));
        const imp = asImplication(f);
        if (!imp) break;
        premises.push(imp.a);
        f = imp.b;
      }
      return { ok: false, error: `${hyp!.name} is ${show(hyp!.formula)}; no conclusion of it is the goal ${show(target)}.` };
    }
    case 'cases': {
      const f = hyp!.formula;
      const others = goal.hyps.filter((h) => h.name !== hyp!.name);
      if (f.kind === 'and') return done([{ hyps: [...others, { name: name(), formula: f.a }, { name: name(), formula: f.b }], target }]);
      if (f.kind === 'iff') {
        return done([
          {
            hyps: [...others, { name: name(), formula: { kind: 'implies', a: f.a, b: f.b } }, { name: name(), formula: { kind: 'implies', a: f.b, b: f.a } }],
            target,
          },
        ]);
      }
      if (f.kind === 'or') {
        const n1 = name();
        const n2 = name();
        return done([
          { hyps: [...others, { name: n1, formula: f.a }], target },
          { hyps: [...others, { name: n2, formula: f.b }], target },
        ]);
      }
      if (f.kind === 'const' && !f.value) return done([]);
      return { ok: false, error: `cases splits A ∧ B, A ∨ B, A ↔ B or ⊥; ${hyp!.name} is ${show(f)}.` };
    }
    case 'constructor':
      if (target.kind === 'and') return done([{ hyps: goal.hyps, target: target.a }, { hyps: goal.hyps, target: target.b }]);
      if (target.kind === 'iff')
        return done([
          { hyps: goal.hyps, target: { kind: 'implies', a: target.a, b: target.b } },
          { hyps: goal.hyps, target: { kind: 'implies', a: target.b, b: target.a } },
        ]);
      if (target.kind === 'const' && target.value) return done([]);
      return { ok: false, error: `constructor needs a goal A ∧ B, A ↔ B or ⊤; the goal is ${show(target)}.` };
    case 'left':
    case 'right':
      if (target.kind !== 'or') return { ok: false, error: `${t.kind} needs a goal A ∨ B; the goal is ${show(target)}.` };
      return done([{ hyps: goal.hyps, target: t.kind === 'left' ? target.a : target.b }]);
    case 'contradiction': {
      const hasFalse = goal.hyps.some((h) => (h.formula.kind === 'const' && !h.formula.value) || (h.formula.kind === 'not' && h.formula.a.kind === 'const' && h.formula.a.value));
      const clash = goal.hyps.some((h) => h.formula.kind === 'not' && goal.hyps.some((g) => same(g.formula, (h.formula as { a: Formula }).a)));
      if (!hasFalse && !clash) return { ok: false, error: 'contradiction needs ⊥ among the hypotheses, or some A together with ¬A.' };
      return done([]);
    }
    case 'exfalso':
      return done([{ hyps: goal.hyps, target: FALSE }]);
    case 'by_contra':
      return done([{ hyps: [...goal.hyps, { name: name(), formula: { kind: 'not', a: target } }], target: FALSE }], { classical: true });
  }
}

/** Every tactic that succeeds on the first goal, in a fixed order, for offering as buttons. */
export function availableTactics(state: ProofState): Tactic[] {
  const goal = state.goals[0];
  if (!goal) return [];
  const candidates: Tactic[] = [
    { kind: 'intro' },
    { kind: 'constructor' },
    { kind: 'left' },
    { kind: 'right' },
    { kind: 'assumption' },
    { kind: 'contradiction' },
    ...goal.hyps.flatMap((h): Tactic[] => [
      { kind: 'exact', hyp: h.name },
      { kind: 'apply', hyp: h.name },
      { kind: 'cases', hyp: h.name },
    ]),
    { kind: 'exfalso' },
    { kind: 'by_contra' },
  ];
  return candidates.filter((t) => applyTactic(state, t).ok);
}

const NO_ARG = new Set(['intro', 'constructor', 'left', 'right', 'assumption', 'contradiction', 'exfalso', 'by_contra']);
const WITH_ARG = new Set(['exact', 'apply', 'cases']);

/** Read a typed tactic such as "apply h2"; reject anything else with a message. */
export function parseTactic(text: string): { ok: true; tactic: Tactic } | { ok: false; error: string } {
  if (text.length > 40) return { ok: false, error: 'A tactic is one short command, such as intro or apply h1.' };
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { ok: false, error: 'Type a tactic, such as intro or exact h1.' };
  const [head, arg, extra] = words;
  const kind = head.toLowerCase();
  if (extra !== undefined) return { ok: false, error: 'Too many words: a tactic takes at most one hypothesis name.' };
  if (NO_ARG.has(kind)) {
    if (arg !== undefined) return { ok: false, error: `${kind} takes no hypothesis name here.` };
    return { ok: true, tactic: { kind } as Tactic };
  }
  if (WITH_ARG.has(kind)) {
    if (!arg || !/^h\d{1,3}$/.test(arg)) return { ok: false, error: `${kind} needs a hypothesis name, such as ${kind} h1.` };
    return { ok: true, tactic: { kind, hyp: arg } as Tactic };
  }
  return { ok: false, error: `“${head.slice(0, 20)}” is not one of the tactics: intro, exact, apply, cases, constructor, left, right, assumption, contradiction, exfalso, by_contra.` };
}

/** Run a whole script on a goal typed as text, for checking finished proofs. */
export function checkScript(goal: string, script: string[]): { complete: boolean; state: ProofState | null; error: string | null } {
  const parsed = parseFormula(goal);
  if (!parsed.ok) return { complete: false, state: null, error: parsed.error };
  let state = startProof(parsed.formula);
  for (const line of script) {
    const t = parseTactic(line);
    if (!t.ok) return { complete: false, state, error: t.error };
    const r = applyTactic(state, t.tactic);
    if (!r.ok) return { complete: false, state, error: r.error };
    state = r.state;
  }
  return { complete: state.goals.length === 0, state, error: null };
}
