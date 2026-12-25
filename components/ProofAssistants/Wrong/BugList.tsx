'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, LEAN_BUGS, LEAN_DAYS, ROCQ_BUGS, type Source } from '@/lib/proof-assistants/facts';
import { Board, Box, Caption, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const Sources = ({ of }: { of: readonly Source[] }) => (
  <p className="text-xs text-muted-foreground">
    Sources: {of.map((s, i) => <React.Fragment key={s.url}>{i > 0 && '; '}<a className="text-module hover:underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></React.Fragment>)}. Read {AS_OF}.
  </p>
);

const dayOf = ([m, d]: readonly [number, number]) => (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 6, 15)) / 86_400_000;
const DAYS = dayOf([11, 8]);
const MONTHS = [['Aug', 8], ['Sept', 9], ['Oct', 10], ['Nov', 11]] as const;
/** The same weeks as a picture, one line for each thing that happened. */
function TimeLine({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  return (
    <PixelSvg height={LEAN_DAYS.length * 26 + 26} label={`Time line, July to November 2026: ${LEAN_DAYS.map((d) => d.text).join(', ')}`}>
      {(w, h) => {
        const x = (day: number) => 4 + ((w - 8) * day) / DAYS;
        return (
          <>
            {MONTHS.map(([name, m]) => <g key={name}><line x1={x(dayOf([m, 1]))} x2={x(dayOf([m, 1]))} y1={4} y2={h - 18} stroke={INK.faint} /><text x={x(dayOf([m, 1]))} y={h - 5} textAnchor="middle" fontSize={11} fill={INK.dim}>1 {name}</text></g>)}
            {LEAN_DAYS.map((d, i) => {
              const on = d.story === id;
              const y = 14 + i * 26;
              const [a, b] = [x(dayOf(d.from)), x(dayOf(d.to ?? d.from))];
              const before = b + 12 + d.text.length * 6.6 > w;
              return (
                <g key={d.text} className="cursor-pointer" onClick={() => onPick(d.story)}>
                  <rect x={0} y={y - 13} width={w} height={26} fill="transparent" />
                  <line x1={a} x2={b} y1={y} y2={y} stroke={on ? INK.picked : INK.slate} strokeWidth={10} strokeLinecap="round" />
                  <text x={before ? a - 10 : b + 10} y={y + 4} textAnchor={before ? 'end' : 'start'} fontSize={12} fill={on ? INK.picked : INK.dim}>{d.text}</text>
                </g>
              );
            })}
          </>
        );
      }}
    </PixelSvg>
  );
}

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
            <TimeLine id={id} onPick={setId} />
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
            : `${total} repaired bugs, and ${ROCQ_BUGS.open} entries still open on the day we read it, on a list the makers keep themselves. The list is meant for mistakes that could, at least in principle, let a false proof through. A long public list is a sign of care. Worry about a system that has none.`}
        </DemoCallout>
        <Sources of={view === 'lean' ? bug.sources : [ROCQ_BUGS.source]} />
        <DemoNote>{view === 'lean' ? 'We describe these bugs in words only, and give no file that uses one.' : 'The sorting into groups follows the list’s own headings, put into plainer words by us.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
