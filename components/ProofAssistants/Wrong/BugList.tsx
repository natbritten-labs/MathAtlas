'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, LEAN_BUGS, ROCQ_BUGS, type Source } from '@/lib/proof-assistants/facts';
import { Board, Box, Caption } from '../shared/Kit';
import { INK } from '../shared/palette';

const Sources = ({ of }: { of: readonly Source[] }) => (
  <p className="text-xs text-muted-foreground">
    Sources: {of.map((s, i) => <React.Fragment key={s.url}>{i > 0 && '; '}<a className="text-module hover:underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></React.Fragment>)}. Read {AS_OF}.
  </p>
);

export function BugList() {
  const [view, setView] = useState<'lean' | 'rocq'>('lean');
  const [id, setId] = useState('nested');
  const [group, setGroup] = useState(1);
  const bug = LEAN_BUGS.find((b) => b.id === id)!;
  const total = ROCQ_BUGS.groups.reduce((s, g) => s + g.count, 0);
  const most = Math.max(...ROCQ_BUGS.groups.map((g) => g.count));
  return (
    <DemoFrame>
      <Board>
        {view === 'lean' ? (
          <div className="space-y-3">
            <p className="text-base font-semibold">{bug.title} <span className="text-xs font-normal" style={{ color: INK.dim }}>{bug.when}</span></p>
            <Box tone={INK.bad} title="What happened"><p className="text-sm">{bug.what}</p></Box>
            <Box tone={INK.axiom} title="What was affected"><p className="text-sm">{bug.hit}</p></Box>
            <Box tone={INK.good} title="What came of it"><p className="text-sm">{bug.lesson}</p></Box>
          </div>
        ) : (
          <>
            <Caption>Rocq’s public list of critical bugs: {total} repaired, sorted by part. Press a bar.</Caption>
            <ul className="space-y-1">
              {ROCQ_BUGS.groups.map((g, i) => (
                <li key={g.name}>
                  <button type="button" aria-pressed={i === group} onClick={() => setGroup(i)} className="grid min-h-9 w-full grid-cols-[7.5rem_1fr_2rem] items-center gap-2 rounded px-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === group ? INK.panel : undefined }}>
                    <span style={{ color: i === group ? INK.picked : INK.text }}>{g.name}</span>
                    <span className="h-3 rounded-sm" style={{ width: `${(100 * g.count) / most}%`, background: i === group ? INK.picked : INK.type }} />
                    <span className="text-right font-mono tabular-nums">{g.count}</span>
                  </button>
                </li>
              ))}
            </ul>
            <Box tone={INK.picked} title={ROCQ_BUGS.groups[group].name}><p className="text-sm">{ROCQ_BUGS.groups[group].what}</p></Box>
          </>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="System" options={[{ value: 'lean', label: 'Lean in 2026' }, { value: 'rocq', label: 'Rocq’s whole list' }]} value={view} onValueChange={setView} />
        {view === 'lean' && <OptionGroup aria-label="Episode" options={LEAN_BUGS.map((b) => ({ value: b.id, label: b.title }))} value={id} onValueChange={setId} />}
        <DemoCallout>
          {view === 'lean'
            ? 'None of these showed that a well-known theorem was wrong. They showed that files made to deceive could get through, and that people were looking.'
            : `${total} repaired bugs, and ${ROCQ_BUGS.open} entries still open on the day we read it, on a list the makers keep themselves. Each could in principle lead to a proof of False. A long public list is a sign of care. Worry about a system that has none.`}
        </DemoCallout>
        <Sources of={view === 'lean' ? bug.sources : [ROCQ_BUGS.source]} />
        <DemoNote>{view === 'lean' ? 'We describe these bugs in words only, and give no file that uses one.' : 'The sorting into groups follows the list’s own headings, put into plainer words by us.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
