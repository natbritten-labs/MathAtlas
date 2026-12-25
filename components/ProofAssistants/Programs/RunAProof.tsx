'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { Board, Box, Code } from '../shared/Kit';
import { INK } from '../shared/palette';
import { StepButtons, TraceView, useSteps } from '../shared/TraceView';

const WEATHER = 'inductive Sunny : Prop\n  | seen : Sunny\ninductive Warm : Prop\n  | felt : Warm\n';
const PROOFS = [
  { id: 'swap', label: 'Swap an “and”', source: 'theorem swap {p q : Prop} (h : p ∧ q) : q ∧ p :=\n  And.intro (And.right h) (And.left h)', call: () => 'swap (And.intro Sunny.seen Warm.felt)', numbers: false, end: 'The proof took a pair and handed back the pair the other way round. That is all this theorem does, and it is a complete account of why it is true.' },
  { id: 'chain', label: 'Two implications', source: 'theorem chain {p q r : Prop} (f : p → q) (g : q → r) : p → r :=\n  fun x => g (f x)', call: () => 'chain (fun (s : Sunny) => Warm.felt) (fun (w : Warm) => And.intro w w) Sunny.seen', numbers: false, end: 'Feed the evidence through the first function and then the second. Chaining two implications is running one program after another.' },
  { id: 'front', label: '0 + n = n, by induction', source: 'theorem front (n : Nat) : 0 + n = n := match n with\n  | zero => Eq.refl\n  | succ k ih => congr Nat.succ ih', call: (n: number) => `front ${n}`, numbers: true, end: 'The proof by induction was a loop. For this number it went round that many times, and it ended in Eq.refl: both sides are the same thing.' },
] as const;

export function RunAProof() {
  const [id, setId] = useState('swap');
  const [n, setN] = useState(2);
  const proof = PROOFS.find((p) => p.id === id)!;
  const call = proof.call(n);
  const { trace, type } = useMemo(() => {
    const { kernel } = checkFile(WEATHER + proof.source, arithmeticKernel());
    const t = readTerm(call, kernel);
    return { trace: run(t.term, kernel, 300), type: print(t.type) };
  }, [proof, call]);
  const steps = useSteps(trace, call, 1);
  const ended = steps.at === steps.last;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title="The theorem and its proof"><Code text={proof.source} /></Box>
        <TraceView trace={trace} steps={steps} title={`Running ${call}`} />
        <Box tone={INK.goal} title="What this proves, at every step"><Code text={type} small /></Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Proof" options={PROOFS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={setId} />
        {proof.numbers && <LabeledSlider label="Run it on n" value={n} min={0} max={6} onValueChange={setN} />}
        <StepButtons steps={steps} />
        <DemoCallout tone={ended ? 'emerald' : undefined}>{ended ? proof.end : 'The highlighted part is what moves next. The rest of the proof waits.'}</DemoCallout>
        {!proof.numbers && <DemoNote>Sunny and Warm are two made-up statements, each with one piece of evidence: Sunny.seen and Warm.felt.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
