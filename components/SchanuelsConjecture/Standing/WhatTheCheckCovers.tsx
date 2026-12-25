'use client';

import React, { useState } from 'react';
import { COVERED, effect, type Effect, type Fault } from '@/lib/schanuel/status';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const COLUMNS = ['Stated and checked in Lean', 'Same text as another team’s', 'Refereed'];
const EFFECT: Record<Effect, { color: string; text: string }> = {
  stands: { color: INK.good, text: 'not touched' },
  backup: { color: INK.free, text: 'has a second line of defense' },
  doubt: { color: INK.bad, text: 'would be in doubt' },
};
const FAULTS: { value: Fault; label: string }[] = [
  { value: 'none', label: 'Nothing' },
  { value: 'program', label: 'One checking program has a bug' },
  { value: 'statement', label: 'A Lean statement is written wrongly' },
  { value: 'deduction', label: 'A step on paper has a gap' },
  { value: 'prose', label: 'The paper explains the proof badly' },
];
const SAYS: Record<Fault, React.ReactNode> = {
  none: <>Six of these statements are written in Lean, and a computer has checked every step to each of them. Two are argued on paper only. Referees have reported on none. Now choose something that could be wrong.</>,
  program: <>Several programs written by different people went through the Lean proofs, and they agree. A bug in one of them would not be enough. The two paper results use the main statement, so they gain from this too.</>,
  statement: <>Lean proves the sentence in the file, whatever that sentence says. For the first four, the sentence is the same as one that Google DeepMind’s team had published. For the other two somebody has to read it and compare. The paper results are in doubt here only because nobody has written their sentences at all.</>,
  deduction: <>The last two results take the conjecture and add an argument written for people. A gap there would leave them open. The Lean results do not use it.</>,
  prose: <>The Lean files do not depend on the wording of the paper. The results would stand, but people would find it hard to learn why they are true. That is one of the things referees look at.</>,
};

/** Rows of claims, columns of checks, and what each kind of fault would break. */
export function WhatTheCheckCovers() {
  const [fault, setFault] = useState<Fault>('statement');
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-[1fr_repeat(3,3.6rem)] items-center gap-x-1.5 gap-y-1.5 text-sm sm:grid-cols-[1fr_repeat(3,8rem)]">
          <span />
          {COLUMNS.map((c) => <span key={c} className="self-end text-center text-[10px] leading-tight sm:text-xs" style={{ color: INK.dim }}>{c}</span>)}
          {COVERED.map((c) => {
            const e = EFFECT[effect(c, fault)];
            return (
              <React.Fragment key={c.id}>
                <div className="rounded-md border-l-4 px-2 py-1.5 transition-colors" style={{ borderColor: fault === 'none' ? INK.slate : e.color, background: INK.panel, color: INK.text }}>
                  <span className="block">{withMath(c.title)}</span>
                  {fault !== 'none' && <span className="block text-xs" style={{ color: e.color }}>{e.text}</span>}
                </div>
                {[c.lean, c.matched, false].map((yes, k) => <span key={k} className="text-center text-lg font-bold" style={{ color: yes ? INK.good : INK.slate }}><span aria-hidden="true">{yes ? '✓' : '–'}</span><span className="sr-only">{yes ? 'yes' : 'no'}</span></span>)}
              </React.Fragment>
            );
          })}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Suppose that" value={fault} onValueChange={setFault} options={FAULTS} />
        <DemoCallout>{SAYS[fault]}</DemoCallout>
        <DemoNote>The ticks come from Andrew Sutherland’s two pages of checks. These choices are “what if” questions. No report of any such fault was found for this page.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
