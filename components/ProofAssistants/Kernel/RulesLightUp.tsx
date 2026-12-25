'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { RuleName, Step } from '@/lib/proof-assistants/kernel';
import { RULE_CARDS, RULE_ORDER } from '@/lib/proof-assistants/kernel-source';
import { show } from '@/lib/proof-assistants/print';
import { arithmeticKernel, checkFile, messageOf } from '@/lib/proof-assistants/session';
import { type Term, cnst } from '@/lib/proof-assistants/term';
import { Board, Box, Code, plural } from '../shared/Kit';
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

/** The same proof with “left” and “right” mixed up, as a careless program might write it. */
const mixUp = (t: Term): Term => {
  if (t.k === 'app') return { ...t, f: mixUp(t.f), a: mixUp(t.a) };
  if (t.k === 'lam' || t.k === 'pi') return { ...t, a: mixUp(t.a), b: mixUp(t.b) };
  return t.k === 'const' && t.name === 'And.left' ? cnst('And.right') : t.k === 'const' && t.name === 'And.right' ? cnst('And.left') : t;
};
function record(id: string, text: string) {
  const frames: { rule: RuleName; about: string; type?: string }[] = [];
  let seen = 0;
  const watch = (s: Step) => {
    seen++;
    if (frames.length < LIMIT) frames.push({ rule: s.rule, about: show(s.term, 110), type: s.type && show(s.type, 110) });
  };
  if (id !== 'bad') {
    const { name, ok, message } = checkFile(text, arithmeticKernel(), {}, watch).lines[0];
    return { frames: [...frames, null], seen, name, ok, message };
  }
  // A person who typed this would be stopped by the elaborator. Here the finished term goes straight to the kernel.
  const good = checkFile(PROOFS[0].text, arithmeticKernel()).lines[0].decl!;
  let message: string | undefined;
  try {
    arithmeticKernel().fork({}, watch).add(good.k === 'def' ? { ...good, value: mixUp(good.value) } : good);
  } catch (e) {
    message = messageOf(e);
  }
  return { frames: [...frames, null], seen, name: good.name, ok: !message, message };
}

export function RulesLightUp() {
  const [id, setId] = useState('swap');
  const [picked, setPicked] = useState<RuleName | null>(null);
  const proof = PROOFS.find((p) => p.id === id)!;
  const run = useMemo(() => record(proof.id, proof.text), [proof]);
  const steps = useSteps(run, id, 9);
  const now = run.frames[steps.at];
  const shown = picked ?? now?.rule ?? run.frames[run.frames.length - 2]?.rule ?? 'constant';
  const uses = (r: RuleName) => run.frames.slice(0, steps.at + 1).filter((f) => f?.rule === r).length;
  const card = RULE_CARDS[shown];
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
            <p className="text-sm" style={{ color: run.ok ? INK.good : INK.bad }}>{run.ok ? `✓ ${run.name} is accepted.` : `✕ ${run.name} was refused by the kernel: ${run.message}.`}</p>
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
        <DemoCallout tone={now ? undefined : run.ok ? 'emerald' : 'rose'}>
          {now
            ? 'Every step is one of these eleven rules. Press a rule to read its line of code.'
            : run.ok
              ? `${plural(run.seen, 'step')}${run.seen > LIMIT ? `, of which the first ${LIMIT} are shown` : ''}. None of them needed to know what the proof was about.`
              : 'One rule did not fit, so the whole proof is refused. The kernel does not try to repair it.'}
        </DemoCallout>
        <DemoNote>This is a teaching kernel of about 330 lines, and it is not Lean’s. The code shown is the code that runs here.{id === 'bad' && ' If you typed this proof, the elaborator would stop it first. Here the finished term goes straight to the kernel, as it might from a careless program.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
