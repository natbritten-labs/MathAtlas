'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { spine } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Panels, Verdicts } from '../shared/Kit';
import { INK } from '../shared/palette';

const QUESTIONS = [
  {
    id: 'zero', label: 'Is n zero?', yes: 'n is zero', no: 'n is not zero',
    built: 'theorem built (n : Nat) : n = 0 ∨ n ≠ 0 := match n with\n  | zero => Or.inl Eq.refl\n  | succ k ih => Or.inr (fun h => zero_ne_succ k (symm h))',
    assumed: 'axiom excluded_middle (p : Prop) : p ∨ ¬p\ntheorem assumed (n : Nat) : n = 0 ∨ n ≠ 0 := excluded_middle (n = 0)',
  },
  {
    id: 'even', label: 'Is n even?', yes: 'n is even', no: 'n is odd',
    built: 'def Even (n : Nat) : Prop := match n with\n  | zero => True\n  | succ k ih => ¬ih\ntheorem built (n : Nat) : Even n ∨ ¬Even n := match n with\n  | zero => Or.inl True.intro\n  | succ k ih => match ih with\n    | inl e => Or.inr (fun f => f e)\n    | inr o => Or.inl o',
    assumed: 'def Even (n : Nat) : Prop := match n with\n  | zero => True\n  | succ k ih => ¬ih\naxiom excluded_middle (p : Prop) : p ∨ ¬p\ntheorem assumed (n : Nat) : Even n ∨ ¬Even n := excluded_middle (Even n)',
  },
] as const;

export function AskAnAxiom() {
  const [id, setId] = useState('zero');
  const [n, setN] = useState(3);
  const q = QUESTIONS.find((x) => x.id === id)!;
  const sides = useMemo(() => [q.built, q.assumed].map((source, i) => {
    const report = checkFile(source, arithmeticKernel());
    const trace = run(readTerm(`${i ? 'assumed' : 'built'} ${n}`, report.kernel).term, report.kernel, 400, true);
    const [h] = spine(trace.result);
    const answer = h.k === 'const' ? { 'Or.inl': q.yes, 'Or.inr': q.no }[h.name] : undefined;
    return { source, report, trace, answer, text: print(trace.result) };
  }), [q, n]);
  return (
    <DemoFrame>
      <Board>
        <Panels>
          {sides.map((s, i) => (
            <div key={i} className="min-w-0 space-y-2">
              <Box tone={i ? INK.axiom : INK.known} title={i ? 'With the axiom of excluded middle' : 'Built by cases'}><Code text={s.source} small /></Box>
              <Verdicts report={s.report} />
              <Box tone={s.answer ? INK.good : INK.axiom} title={`Run on ${n}, after ${s.trace.steps} ${s.trace.steps === 1 ? 'step' : 'steps'}`}>
                <Code text={s.text.length > 220 ? `${s.text.slice(0, 220)}…` : s.text} small />
                <p className="mt-1 text-sm font-semibold" style={{ color: s.answer ? INK.good : INK.axiom }}>{s.answer ? `The answer is: ${s.answer}.` : 'Stuck. There is no answer in it.'}</p>
              </Box>
            </div>
          ))}
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Question" options={QUESTIONS.map((x) => ({ value: x.id, label: x.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="n" value={n} min={0} max={9} onValueChange={setN} />
        <DemoCallout>Both proofs are accepted, and both prove the same statement. The first is a procedure: run it on {n}, and it tells you that {sides[0].answer?.replace(/^n/, String(n))}. The second says only that one of the two must hold. The word excluded_middle has no definition, so there is nothing to run.</DemoCallout>
        <DemoNote>The axiom is not wrong. Lean has it, as a consequence of its axiom of choice, and most mathematicians use it without a thought. A proof that avoids it simply tells you more.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
