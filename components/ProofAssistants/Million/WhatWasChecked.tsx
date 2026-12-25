'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, type CheckRow, type CheckState, LARGE_PROOFS, MATHVET } from '@/lib/proof-assistants/facts';
import { Board, Box, Caption, Key, Stat, Stats, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const COLUMNS: { id: CheckRow['answers']; short: string; question: string }[] = [
  { id: 'compiles', short: 'Builds', question: 'Does the source build on somebody else’s machine?' },
  { id: 'axioms', short: 'Axioms', question: 'Does it assume only the three standard axioms?' },
  { id: 'kernel', short: 'Kernel', question: 'Does Lean’s kernel accept the finished proof a second time?' },
  { id: 'others', short: 'Others', question: 'Do kernels written by other people agree?' },
  { id: 'statement', short: 'Wording', question: 'Is it the statement that was announced, symbol for symbol?' },
  { id: 'meaning', short: 'Sense', question: 'Does the statement say what people think it says?' },
];
const MARK: Record<CheckState | 'both', { sign: string; tone: string; word: string }> = {
  pass: { sign: '✓', tone: INK.good, word: 'passed' },
  both: { sign: '✓…', tone: INK.good, word: 'passed, after or beside a run without a verdict' },
  unfinished: { sign: '…', tone: INK.axiom, word: 'no verdict' },
  none: { sign: '–', tone: INK.slate, word: 'not reported' },
  info: { sign: '?', tone: INK.goal, word: 'not a question for a machine' },
};
const GROUP_TONES = [INK.good, INK.known, INK.axiom, INK.type, INK.slate];

export function WhatWasChecked() {
  const [view, setView] = useState<'proofs' | 'claims'>('proofs');
  const [id, setId] = useState('schanuel');
  const [column, setColumn] = useState<CheckRow['answers']>('kernel');
  const [group, setGroup] = useState(0);
  const proof = LARGE_PROOFS.find((p) => p.id === id)!;
  const state = (p: (typeof LARGE_PROOFS)[number], c: CheckRow['answers']): keyof typeof MARK => {
    const rows = p.rows.filter((r) => r.answers === c);
    const odd = rows.find((r) => r.state !== 'pass')?.state;
    return !rows.length ? 'none' : !odd ? 'pass' : rows.some((r) => r.state === 'pass') ? 'both' : odd;
  };
  const chosen = COLUMNS.find((c) => c.id === column)!;
  const rows = proof.rows.filter((r) => r.answers === column);
  const most = Math.max(...LARGE_PROOFS.map((p) => p.lines));
  const now = MATHVET.groups[group];
  return (
    <DemoFrame>
      <Board>
        {view === 'proofs' ? (
          <>
            <div role="group" aria-label="Four large proofs and six questions" className="grid grid-cols-[minmax(5rem,1.2fr)_repeat(6,minmax(0,1fr))] gap-1 text-xs">
              <span />
              {COLUMNS.map((c) => <span key={c.id} className="self-end overflow-hidden text-center text-[10px] leading-tight sm:text-xs" style={{ color: c.id === column ? INK.picked : INK.dim }}>{c.short}</span>)}
              {LARGE_PROOFS.map((p) => (
                <React.Fragment key={p.id}>
                  <span className="self-center leading-tight" style={{ color: p.id === id ? INK.picked : INK.text }}>{p.title}</span>
                  {COLUMNS.map((c) => {
                    const m = MARK[state(p, c.id)];
                    const on = p.id === id && c.id === column;
                    return (
                      <button key={c.id} type="button" aria-pressed={on} aria-label={`${p.title}, ${c.short}: ${m.word}`} onClick={() => { setId(p.id); setColumn(c.id); }} className="min-h-10 rounded text-base font-bold focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ color: m.tone, background: INK.panel, border: `1.5px solid ${on ? INK.picked : 'transparent'}` }}>{m.sign[0]}{m.sign[1] && <span style={{ color: INK.axiom }}>{m.sign[1]}</span>}</button>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
            <Key items={[[INK.good, '✓ passed'], [INK.axiom, '… some run gave no verdict'], [INK.goal, '? not for a machine']]} />
            <Box tone={INK.picked} title={`${proof.title}. ${chosen.question}`} className="min-h-28">
              {rows.length ? rows.map((r) => <p key={r.what} className="mb-1 text-sm"><strong style={{ color: MARK[r.state].tone }}>{r.what}: {MARK[r.state].word}.</strong> {r.detail}</p>) : <p className="text-sm">The page we read does not report such a check.</p>}
            </Box>
            <Caption>{proof.by}. {proof.lines.toLocaleString('en-US')} lines in {proof.modules.toLocaleString('en-US')} files.</Caption>
            <ul className="space-y-1" aria-label="Lines of Lean">
              {LARGE_PROOFS.map((p) => (
                <li key={p.id} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 text-xs">
                  <span className="leading-tight">{p.title}</span>
                  <span className="flex items-center gap-2"><span className="h-2.5 rounded-sm" style={{ width: `calc((100% - 5.5rem) * ${p.lines / most})`, background: p.id === id ? INK.picked : INK.type }} /><span className="font-mono text-[11px] tabular-nums">{p.lines.toLocaleString('en-US')}</span></span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <Caption>{MATHVET.families} families of results in OpenAI’s repository, sorted by what the reviewer MathVet found. Press a part.</Caption>
            <div className="flex h-12 gap-0.5" role="group" aria-label="What the Lean statements cover">
              {MATHVET.groups.map((g, i) => <button key={g.name} type="button" aria-pressed={i === group} aria-label={`${g.name}: ${g.count}`} onClick={() => setGroup(i)} className="rounded-sm focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ width: `${(100 * g.count) / MATHVET.families}%`, background: GROUP_TONES[i], opacity: i === group ? 1 : 0.55 }} />)}
            </div>
            <ul className="space-y-1 text-sm">
              {MATHVET.groups.map((g, i) => (
                <li key={g.name}><button type="button" aria-pressed={i === group} onClick={() => setGroup(i)} className="flex min-h-9 w-full items-center gap-2 rounded px-2 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === group ? INK.panel : undefined }}><span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: GROUP_TONES[i] }} />{g.name}<span className="ml-auto font-mono tabular-nums">{g.count}</span></button></li>
              ))}
            </ul>
            <Stats>
              <Stat value={now.count} label="families" tone={GROUP_TONES[group]} />
              <Stat value={percent(now.count / MATHVET.families)} label="of the whole" />
            </Stats>
          </>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="View" options={[{ value: 'proofs', label: 'Four large proofs' }, { value: 'claims', label: `${MATHVET.families} claims reviewed` }]} value={view} onValueChange={setView} />
        <DemoCallout tone={view === 'proofs' && column === 'meaning' ? 'amber' : undefined}>
          {view === 'claims' ? 'A repository full of Lean files is not one claim. In fewer than half of the families does the Lean statement match the whole claim. The others need the paper, and somebody to read it.'
            : column === 'meaning' ? 'No program can tick this box. For Fermat’s Last Theorem anybody can judge the statement. For a statement that rests on a dozen new definitions, a specialist has to read each of them.'
              : 'Every mark in the first five columns answers a question about files. None of them is a report by a referee, and none explains the proof.'}
        </DemoCallout>
        <DemoNote>
          Source: <a className="text-module hover:underline" href={(view === 'proofs' ? proof.source : MATHVET.source).url} target="_blank" rel="noopener noreferrer">{(view === 'proofs' ? proof.source : MATHVET.source).label}</a>{view === 'proofs' ? `, updated ${proof.updated}. The checks were run by Andrew Sutherland of MIT with the help of Claude Code.` : '. MathVet is one reviewer, Tejpal Virk, who takes no money from the companies reviewed. Most of the reading was done by Claude agents, and no second person has gone over it yet.'} Read {AS_OF}. Reports like these change from week to week.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
