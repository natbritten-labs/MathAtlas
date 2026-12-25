'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { Board, Box, Code, Editor, Verdicts, plural, refusal, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

const SAMPLES = [
  { id: 'sum', label: 'Two and two', text: '-- both sides compute to the same number\ntheorem four : 2 + 2 = 4 := Eq.refl' },
  { id: 'swap', label: 'Swap an “and”', text: '-- from “p and q”, get “q and p”\ntheorem swap (p q : Prop) (h : p ∧ q) : q ∧ p :=\n  And.intro (And.right h) (And.left h)' },
  { id: 'wrong', label: 'A wrong proof', text: '-- the same, with one mistake in it\ntheorem swap (p q : Prop) (h : p ∧ q) : q ∧ p :=\n  And.intro (And.left h) (And.right h)' },
  { id: 'false', label: 'A false claim', text: 'theorem five : 2 + 2 = 5 := Eq.refl' },
  { id: 'moves', label: 'A proof by moves', text: '-- n + 0 is n by definition. This way round needs induction\ntheorem front (n : Nat) : 0 + n = n := by\n  induction n\n  rfl\n  compute\n  rw [ih]' },
  { id: 'chain', label: 'Two theorems', text: 'theorem helper (a b : Nat) : a + b + 1 = b + a + 1 :=\n  congr Nat.succ (add_comm a b)\n\ntheorem useIt : 3 + 4 + 1 = 4 + 3 + 1 := helper 3 4' },
];

export function CheckAProof() {
  const [sample, setSample] = useState('wrong');
  const [text, setText] = useState(SAMPLES[2].text);
  const report = useCheck(text);
  const good = report.lines.filter((l) => l.ok);
  const bad = report.lines.find((l) => !l.ok);
  const steps = Object.values(report.steps).reduce((a, b) => a + b, 0);
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-3 sm:grid-cols-2">
          <Box title="What you wrote"><Code text={text || ' '} /></Box>
          <div className="space-y-2">
            <Verdicts report={report} />
            {good.slice(-1).map((l) => l.decl && l.decl.k !== 'inductive' && (
              <Box key={l.name} tone={INK.type} title={`What ${l.name} says, in full`}><Code text={print(l.decl.type)} small /></Box>
            ))}
          </div>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Example" options={SAMPLES.map((s) => ({ value: s.id, label: s.label }))} value={sample} onValueChange={(id) => { setSample(id); setText(SAMPLES.find((s) => s.id === id)!.text); }} />
        <Editor label="Proof text. Change anything; it is checked again as you type" value={text} onChange={setText} rows={6} error={!!report.syntax || !!bad} />
        <DemoCallout tone={report.syntax || bad ? 'rose' : 'emerald'}>
          {report.syntax ? `The text breaks the grammar, so there is nothing to check yet. ${sentence(report.syntax.message)}`
            : bad ? `${sentence(refusal(bad))} The checker does not know what you meant, and it does not guess. It only knows that this does not fit.`
              : !report.lines.length ? 'Write a theorem, or pick an example.'
                : good.some((l) => l.assumes.length) ? 'Everything fits, but something was assumed and not proved. The checker says so beside the name.'
                  : `Accepted: ${plural(good.length, 'declaration')}, in ${plural(steps, 'small step')}. Nobody’s judgment was needed for any of them.`}
        </DemoCallout>
        <DemoNote>This is a small checker of our own, running in your browser. It is not Lean, though the notation is close. It knows the numbers 0, 1, 2 and so on, +, *, ≤, =, ∧, ∨, ¬, ↔, ∀, ∃ and →. It does not know any mathematics you have not proved in it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
