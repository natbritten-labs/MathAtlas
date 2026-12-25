'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { ANSWERS, CHALLENGE, compareFiles } from '@/lib/proof-assistants/compare';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { Board, Box, Code, Editor, Panels, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

export function QuestionAndAnswer() {
  const [id, setId] = useState('redefine');
  const answer = ANSWERS.find((a) => a.id === id)!;
  const [text, setText] = useState(answer.source);
  const late = useDeferredValue(text);
  const { checks, ok } = useMemo(() => compareFiles(CHALLENGE, late, 'main', arithmeticKernel()), [late]);
  const kernelHappy = checks.find((c) => c.id === 'accepted')!.ok;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Box tone={INK.goal} title="The question: short, and people read it"><Code text={CHALLENGE} small /></Box>
          <Box tone={INK.type} title="The answer: any length, and nobody has to read it"><Code text={text || ' '} small /></Box>
        </Panels>
        <ul className="space-y-1.5" aria-label="Checks">
          {checks.map((c) => {
            const tone = c.ok === null ? INK.slate : c.ok ? INK.good : INK.bad;
            return (
              <li key={c.id} className="rounded-md px-3 py-1.5" style={{ background: INK.panel, borderLeft: `3px solid ${tone}` }}>
                <p className="text-sm"><strong style={{ color: tone }}>{c.ok === null ? '–' : c.ok ? '✓' : '✕'}</strong> {c.label}</p>
                <p className="text-xs" style={{ color: INK.dim, overflowWrap: 'anywhere' }}>{sentence(c.note)}</p>
              </li>
            );
          })}
        </ul>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Answer" options={ANSWERS.map((a) => ({ value: a.id, label: a.title }))} value={id} onValueChange={(v) => { setId(v); setText(ANSWERS.find((a) => a.id === v)!.source); }} />
        <Editor label="The answer. Try to get a wrong one through" value={text} onChange={setText} rows={7} error={!ok} />
        <DemoCallout tone={ok ? 'emerald' : kernelHappy ? 'amber' : 'rose'}>
          {text === answer.source ? answer.lesson
            : ok ? 'Everything passes. Whatever is in the answer, the question has been answered.'
              : kernelHappy ? 'The kernel is content, and the answer is still refused. The two files do not talk about the same thing, or something was assumed.'
                : 'Refused. One of the lines above says why.'}
        </DemoCallout>
        <DemoNote>For Lean there is a tool called comparator that works on this plan, and real kernels do the checking. This is our own small version. It leaves the reader with one job: is the question the right question?</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
