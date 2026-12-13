'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { assignments, evaluate, formatFormula, parseFormula, variables, type Formula } from '@/lib/proofs/logic';
import { type ProofState, applyTactic, availableTactics, parseTactic, startProof, tacticText } from '@/lib/proofs/tactics';
import { INK } from '../shared/palette';

/**
 * A proof checker in the style of a Lean tactic proof, for propositional logic. The reader picks
 * or types a goal and applies tactics; each one is checked and the goals update. Beside it the
 * truth table is computed, to compare what each method establishes.
 */

const PRESETS: { label: string; goal: string }[] = [
  { label: 'P → P', goal: 'P → P' },
  { label: 'P ∧ Q → Q ∧ P', goal: 'P ∧ Q → Q ∧ P' },
  { label: 'Chain of implications', goal: '(P → Q) → (Q → R) → P → R' },
  { label: 'P ∨ Q → Q ∨ P', goal: 'P ∨ Q → Q ∨ P' },
  { label: 'De Morgan', goal: '¬(P ∨ Q) → ¬P ∧ ¬Q' },
  { label: 'Contrapositive', goal: '(P → Q) → ¬Q → ¬P' },
  { label: 'Excluded middle', goal: 'P ∨ ¬P' },
  { label: 'Double negation', goal: '¬¬P → P' },
  { label: 'Peirce’s law', goal: '((P → Q) → P) → P' },
  { label: 'P → Q', goal: 'P → Q' },
];

const tv = (b: boolean) => (b ? 'T' : 'F');

function truthTable(f: Formula) {
  const vars = variables(f);
  const rows = assignments(vars);
  const values = rows.map((env) => evaluate(f, env));
  const falsifying = rows.findIndex((_, i) => !values[i]);
  return { vars, rows, values, falsifying };
}

export function TacticProver() {
  const [goalText, setGoalText] = useState(PRESETS[1].goal);
  const [goal, setGoal] = useState<Formula>(() => {
    const p = parseFormula(PRESETS[1].goal);
    return p.ok ? p.formula : { kind: 'var', name: 'P' };
  });
  const [history, setHistory] = useState<ProofState[]>(() => [startProof(goal)]);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [tacticInput, setTacticInput] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const state = history[history.length - 1];
  const table = truthTable(goal);
  const tautology = table.falsifying < 0;
  const complete = state.goals.length === 0;
  const offered = availableTactics(state);

  const begin = (text: string) => {
    const p = parseFormula(text);
    if (!p.ok) {
      setGoalError(p.error);
      return;
    }
    setGoalError(null);
    setGoal(p.formula);
    setHistory([startProof(p.formula)]);
    setMessage(null);
  };
  const run = (t: Parameters<typeof applyTactic>[1]) => {
    const r = applyTactic(state, t);
    if (r.ok) {
      setHistory([...history, r.state]);
      setMessage({ ok: true, text: `${tacticText(t)}: checked.` });
    } else setMessage({ ok: false, text: `${tacticText(t)} fails: ${r.error}` });
  };
  const runTyped = () => {
    const p = parseTactic(tacticInput);
    if (!p.ok) {
      setMessage({ ok: false, text: p.error });
      return;
    }
    run(p.tactic);
    setTacticInput('');
  };

  const cell = Math.min(22, 360 / Math.max(1, table.rows.length));

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 text-sm md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div className="min-w-0 space-y-2">
          <div className="text-[11px] uppercase tracking-wide" style={{ color: INK.dim }}>
            Goals {complete ? '' : `(${state.goals.length})`}
          </div>
          {complete ? (
            <div className="font-mono" style={{ color: INK.holds }}>
              No goals. Proof complete.
            </div>
          ) : (
            state.goals.map((g, i) => (
              <div key={i} className="rounded border px-2 py-1 font-mono text-xs" style={{ borderColor: i === 0 ? INK.highlight : INK.grid, opacity: i === 0 ? 1 : 0.6 }}>
                {g.hyps.map((h) => (
                  <div key={h.name} className="break-words">
                    <span style={{ color: INK.object }}>{h.name}</span> : {formatFormula(h.formula)}
                  </div>
                ))}
                <div className="break-words" style={{ color: INK.second }}>
                  ⊢ {formatFormula(g.target)}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="min-w-0 space-y-2">
          <div className="text-[11px] uppercase tracking-wide" style={{ color: INK.dim }}>
            Proof script
          </div>
          <pre className="whitespace-pre-wrap break-words rounded px-2 py-1 font-mono text-xs" style={{ background: INK.panel }}>
            {`theorem : ${formatFormula(goal)} := by\n${state.script.map((l) => `  ${l}`).join('\n') || '  …'}`}
          </pre>
          <div className="text-[11px] uppercase tracking-wide" style={{ color: INK.dim }}>
            Truth table: {table.rows.length} rows
          </div>
          <svg viewBox={`0 0 ${table.rows.length * cell + 2} ${cell + 2}`} width={Math.min(100, ((table.rows.length * cell + 2) / 362) * 100) + '%'} role="img" aria-label={`Truth table: ${table.values.filter(Boolean).length} of ${table.rows.length} rows true.`}>
            {table.values.map((v, i) => (
              <rect key={i} x={1 + i * cell} y={1} width={cell - 2} height={cell - 2} rx={2} fill={v ? INK.holds : INK.fails} opacity={0.85} />
            ))}
          </svg>
          {!tautology && (
            <div className="text-xs" style={{ color: INK.fails }}>
              False when {table.vars.map((v) => `${v} = ${tv(table.rows[table.falsifying][v])}`).join(', ')}
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.goal}
              onClick={() => {
                setGoalText(p.goal);
                begin(p.goal);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 text-xs text-muted-foreground">
            Your own goal (letters P, Q, R…; connectives ¬ ∧ ∨ → ↔ or ~ &amp; | -&gt; &lt;-&gt;)
            <input
              type="text"
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && begin(goalText)}
              className="mt-1 block h-9 w-full rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label="Goal formula"
            />
          </label>
          <ActionButton onClick={() => begin(goalText)}>Prove this</ActionButton>
        </div>
        {goalError && <p className="text-xs text-rose-400">{goalError}</p>}
        {!complete && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Tactics that apply to the highlighted goal:</div>
            <div className="flex flex-wrap gap-2">
              {offered.map((t) => (
                <ActionButton key={tacticText(t)} primary={t.kind !== 'by_contra' && t.kind !== 'exfalso'} tone={t.kind === 'by_contra' ? 'amber' : undefined} onClick={() => run(t)}>
                  <span className="font-mono">{tacticText(t)}</span>
                </ActionButton>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-xs text-muted-foreground">
                Or type a tactic
                <input
                  type="text"
                  value={tacticInput}
                  onChange={(e) => setTacticInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && runTyped()}
                  className="mt-1 block h-9 w-44 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
                  aria-label="Tactic"
                  placeholder="apply h1"
                />
              </label>
              <ActionButton onClick={runTyped}>Run</ActionButton>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => history.length > 1 && setHistory(history.slice(0, -1))} disabled={history.length <= 1}>
            Undo
          </ActionButton>
          <ActionButton onClick={() => setHistory([startProof(goal)])}>Restart proof</ActionButton>
        </div>
        {message && <p className={`text-xs ${message.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{message.text}</p>}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={state.script.length} label="Tactics checked" />
          <DemoStat value={state.goals.length} label="Goals open" tone={complete ? 'emerald' : undefined} />
          <DemoStat value={`${table.values.filter(Boolean).length}/${table.rows.length}`} label="Truth-table rows true" alarming={!tautology} />
        </div>
        <DemoCallout tone={complete ? 'emerald' : !tautology ? 'rose' : undefined}>
          {complete ? (
            <>
              Proved, and every step was checked: each tactic is a rule of natural deduction, and the checker accepted the proof only when no goal was left.{' '}
              {state.classical
                ? 'This proof used by_contra, the classical rule. Some tautologies, such as excluded middle, ¬¬P → P and Peirce’s law, cannot be proved without it; intuitionistic logic, the logic of homotopy type theory, does without it.'
                : 'No classical rule was used, so the proof is valid intuitionistically too.'}{' '}
              The truth table agrees: true in all {table.rows.length} rows.
            </>
          ) : !tautology ? (
            <>
              No proof exists: the truth table has a false row ({table.vars.map((v) => `${v} = ${tv(table.rows[table.falsifying][v])}`).join(', ')}), and every rule here preserves truth, so
              nothing provable can be false anywhere. That fact is soundness. Try any tactics you like; the goals will never all close.
            </>
          ) : (
            <>
              The truth table already says this formula is true in every row; it does that by checking all {table.rows.length} cases, which doubles with each new letter. A proof says why,
              in a few steps that do not depend on the number of letters. Apply tactics until no goals remain.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          intro moves a hypothesis across →; exact and assumption close a goal with a hypothesis; apply works backwards from an implication; cases splits a hypothesis ∧, ∨, ↔ or ⊥;
          constructor splits a goal ∧ or ↔; left and right pick a side of ∨; contradiction uses A and ¬A; exfalso turns the goal into ⊥; <code>by_contra</code> assumes the negation of the goal
          (classical). ¬A is treated as A → ⊥.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
