'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { RuleName } from '@/lib/proof-assistants/kernel';
import { RULE_CARDS, RULE_ORDER } from '@/lib/proof-assistants/kernel-source';
import { show } from '@/lib/proof-assistants/print';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { Board, Box, Code, plural, refusal, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';
import { StepButtons, useSteps } from '../shared/TraceView';

const PROOFS = [
  { id: 'swap', label: 'Swap an “and”', text: 'theorem swap (p q : Prop) (h : p ∧ q) : q ∧ p :=\n  And.intro (And.right h) (And.left h)' },
  { id: 'sum', label: '2 + 2 = 4', text: 'theorem four : 2 + 2 = 4 := Eq.refl' },
  { id: 'type', label: 'A new type', text: 'inductive Tree : Type\n  | leaf : Tree\n  | fork : Tree → Tree → Tree' },
  { id: 'bad', label: 'A wrong proof', text: 'theorem swap (p q : Prop) (h : p ∧ q) : q ∧ p :=\n  And.intro (And.left h) (And.right h)' },
  { id: 'circle', label: 'A proof that cites itself', text: 'theorem oops : 0 = 1 := oops' },
];
/** More steps than this are counted and not shown. */
const LIMIT = 400;

function record(text: string) {
  const frames: { rule: RuleName; about: string; type?: string; depth: number }[] = [];
  let seen = 0;
  const report = checkFile(text, arithmeticKernel(), {}, (s) => {
    seen++;
    if (frames.length < LIMIT) frames.push({ rule: s.rule, about: show(s.term, 110), type: s.type && show(s.type, 110), depth: s.depth });
  });
  return { frames: [...frames, null], seen, line: report.lines[0] };
}

export function RulesLightUp() {
  const [id, setId] = useState('swap');
  const [picked, setPicked] = useState<RuleName | null>(null);
  const proof = PROOFS.find((p) => p.id === id)!;
  const run = useMemo(() => record(proof.text), [proof]);
  const steps = useSteps(run, id, 9);
  const now = run.frames[steps.at];
  const shown = picked ?? now?.rule ?? run.frames[run.frames.length - 2]?.rule ?? 'constant';
  const uses = (r: RuleName) => run.frames.slice(0, steps.at + 1).filter((f) => f?.rule === r).length;
  const card = RULE_CARDS[shown];
  const { line } = run;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title="Handed to the kernel"><Code text={proof.text} /></Box>
        <div role="group" aria-label="The eleven rules, with the number of times each was used so far" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {RULE_ORDER.map((r) => {
            const lit = now?.rule === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={picked === r}
                onClick={() => setPicked(picked === r ? null : r)}
                className="flex min-h-9 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ background: lit ? INK.picked : INK.panel, color: lit ? INK.background : uses(r) ? INK.text : INK.dim, border: `1px solid ${picked === r ? INK.picked : INK.faint}`, fontWeight: lit ? 700 : 400 }}
              >
                {RULE_CARDS[r].title}<span className="font-mono tabular-nums">{uses(r)}</span>
              </button>
            );
          })}
        </div>
        <Box tone={INK.picked} title={now ? `Step ${steps.at + 1}: ${RULE_CARDS[now.rule].title}` : 'The verdict'} className="min-h-24">
          {now ? (
            <div className="font-mono text-[13px]" style={{ overflowWrap: 'anywhere' }}>
              <p>{now.about}</p>
              {now.type && <p style={{ color: INK.type }}>{now.rule === 'compare' ? 'against' : ':'} {now.type}</p>}
            </div>
          ) : (
            <p className="text-sm" style={{ color: line.ok ? INK.good : INK.bad }}>{line.ok ? `✓ ${line.name} is accepted.` : `✕ ${sentence(refusal(line))}`}</p>
          )}
        </Box>
        <Box tone={INK.slate} title={`${card.title}: the line of our kernel that does it`}>
          <Code text={card.code} small plain colour={INK.known} />
          <p className="mt-1 text-xs" style={{ color: INK.dim }}>{card.says}</p>
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Proof" options={PROOFS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={(v) => { setId(v); setPicked(null); }} />
        <StepButtons steps={steps} />
        <DemoCallout tone={now ? undefined : line.ok ? 'emerald' : 'rose'}>
          {now
            ? 'Every step is one of these eleven rules. Press a rule to read its line of code.'
            : line.ok
              ? `${plural(run.seen, 'step')}${run.seen > LIMIT ? `, of which the first ${LIMIT} are shown` : ''}. None of them needed to know what the proof was about.`
              : line.stage === 'kernel'
                ? 'One rule did not fit, so the whole proof is refused. The kernel does not try to repair it.'
                : 'This one was stopped before it reached the kernel, by the part that reads names. The kernel has the same rule and would refuse it too.'}
        </DemoCallout>
        <DemoNote>This is a teaching kernel of about 330 lines, and it is not Lean’s. The code shown is the code that runs here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
