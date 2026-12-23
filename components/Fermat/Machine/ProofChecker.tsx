'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CHECKER_EXAMPLES, FERMAT_LIBRARY, checkProof, format, parseFormula, type Formula } from '@/lib/fermat/kernel';
import { Board, Key, NumberField } from '../shared/Kit';
import { INK } from '../shared/palette';

const readGoal = (text: string): { goal: Formula | null; error: string | null } => {
  try {
    return { goal: parseFormula(text), error: null };
  } catch (e) {
    return { goal: null, error: (e as Error).message };
  }
};

/** A small, complete proof checker. Edit the proof and it re-checks every line. */
export function ProofChecker() {
  const [example, setExample] = useState(CHECKER_EXAMPLES[0].id);
  const [goalText, setGoalText] = useState(CHECKER_EXAMPLES[0].goal);
  const [proof, setProof] = useState(CHECKER_EXAMPLES[0].proof);
  const { goal, error } = useMemo(() => readGoal(goalText), [goalText]);
  const result = useMemo(() => (goal ? checkProof(proof, goal, FERMAT_LIBRARY) : null), [proof, goal]);
  const load = (id: string) => {
    const e = CHECKER_EXAMPLES.find((x) => x.id === id);
    if (!e) return;
    setExample(id);
    setGoalText(e.goal);
    setProof(e.proof);
  };

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-mono text-base">to prove: {goal ? format(goal) : '…'}</p>
        <ol className="space-y-0.5 font-mono text-[0.8125rem] leading-snug" aria-label="Checked lines">
          {result?.lines.map((l) => (
            <li key={l.number} className="grid grid-cols-[1.4rem_1fr] gap-x-2 rounded px-1 py-0.5" style={{ background: l.ok ? undefined : 'rgba(251, 113, 133, 0.12)' }}>
              <span className="text-right" style={{ color: INK.dim }}>{l.number}</span>
              <span>
                <span style={{ color: l.ok ? INK.z : INK.fails }}>{l.ok ? format(l.formula!) : `✗ ${l.message}`}</span>
                <span className="ml-2" style={{ color: /^sorry/i.test(l.text) ? INK.data : INK.dim }}>{l.text}{l.message && l.ok ? `; ${l.message}` : ''}</span>
              </span>
            </li>
          ))}
        </ol>
        <Key items={[[INK.z, 'what the line establishes'], [INK.fails, 'rejected'], [INK.data, 'claimed without proof']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Example" options={CHECKER_EXAMPLES.map((e) => ({ value: e.id, label: e.label }))} value={example} onValueChange={load} />
        <NumberField label="Goal" value={goalText} error={error} onChange={(v) => setGoalText(v.slice(0, 200))} />
        <label className="block text-xs text-muted-foreground">
          Proof, one step a line
          <textarea
            className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
            rows={Math.min(10, Math.max(4, proof.split('\n').length))}
            value={proof}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            onChange={(e) => setProof(e.target.value.slice(0, 4000))}
          />
        </label>
        <DemoCallout tone={result?.accepted ? 'emerald' : 'rose'}>
          {result
            ? `${result.verdict}${result.accepted ? (result.cited.length ? ` It relies on ${result.cited.length} cited theorem${result.cited.length === 1 ? '' : 's'}: ${result.cited.join(', ')}.` : ' It cites nothing.') : ''}`
            : 'The goal is not a formula yet.'}
        </DemoCallout>
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer py-1 font-medium text-foreground">The steps you can use</summary>
          <ul className="mt-1 grid gap-x-4 gap-y-1 sm:grid-cols-2">
            {[
              ['assume F', 'suppose F'],
              ['mp i j', 'from “A → B” on line i and “A” on line j, get B'],
              ['discharge a i', 'line i followed from assumption a: get “a → i”'],
              ['pair i j', 'get “i ∧ j”'],
              ['left i, right i', 'one half of an “and”'],
              ['absurd i F', 'from False, get any F'],
              ['cite name', `use a theorem: ${[...FERMAT_LIBRARY.keys()].join(', ')}`],
              ['sorry F', 'claim F without proof'],
            ].map(([c, d]) => (
              <li key={c}>
                <code className="text-foreground">{c}</code>: {d}
              </li>
            ))}
          </ul>
        </details>
        <DemoNote>This checker handles the logic of “and”, “if” and “false”. Here the four theorems are cited and taken on trust, and the conditions they need, such as p ≥ 5, are left out. A Lean proof has to include all of that, down to the axioms.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
