'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { AS_OF, MILESTONES, accepts, type Role, type Trust } from '@/lib/logic/history';
import { Board, Caption, INK, Key, PixelSvg, listed, plural, pressable } from '../shared/kit';

const LANES: readonly { role: Role; name: string; ink: string; says: string }[] = [
  { role: 'found', name: 'Found by a machine', ink: INK.picked, says: 'The machine searched and came back with a proof. How it searched does not matter, as long as the proof can be checked.' },
  { role: 'calculated', name: 'Cases calculated', ink: INK.no, says: 'People reduced the question to a huge but finite calculation. You have to trust the program, unless it leaves a record that another program can check.' },
  { role: 'checked', name: 'Checked line by line', ink: INK.yes, says: 'The proof is written out in full for a proof assistant. You need to trust only its small checker, and to read the statement and see that it says what was meant.' },
];
const TRUSTS: readonly { id: Trust; name: string; short: string }[] = [
  { id: 'people', name: 'People who read the whole proof', short: 'people who read the whole proof' },
  { id: 'program', name: 'A big program that ran through the cases', short: 'a big program that ran through the cases' },
  { id: 'checker', name: 'A small proof checker', short: 'a small proof checker' },
  { id: 'statement', name: 'Whoever compared the formal statement with the claim', short: 'whoever compared the formal statement with the claim' },
];
const named = (ts: readonly Trust[]) => listed(ts.map((t) => TRUSTS.find((x) => x.id === t)!.short));
const FROM = 1954;
const TO = 2028;

export function MachineProofs() {
  const [at, setAt] = useState(3);
  const [trusted, setTrusted] = useState<ReadonlySet<Trust>>(new Set(['people']));
  const lit = MILESTONES.map((x) => accepts(x, trusted));
  const count = lit.filter(Boolean).length;
  const m = MILESTONES[at];
  const mine = LANES.find((l) => l.role === m.role)!;
  const go = (d: number) => setAt((at + d + MILESTONES.length) % MILESTONES.length);
  const toggle = (t: Trust) => {
    const next = new Set(trusted);
    if (!next.delete(t)) next.add(t);
    setTrusted(next);
  };
  const missing = m.rests.map((way) => way.filter((t) => !trusted.has(t))).sort((a, b) => a.length - b.length)[0];
  return (
    <DemoFrame>
      <Board>
        <Caption>Whom are you willing to trust? Switch it on or off, and see which results you may still believe.</Caption>
        <div className="grid gap-2 sm:grid-cols-2">
          {TRUSTS.map((t) => <ToggleButton key={t.id} pressed={trusted.has(t.id)} onPressedChange={() => toggle(t.id)} className="h-auto min-h-11 justify-start whitespace-normal text-left">{t.name}</ToggleButton>)}
        </div>
        <PixelSvg height={300} label={`${plural(MILESTONES.length, 'milestone')} from 1956 to 2026 in three lanes`}>
          {(w, h) => {
            const X = (y: number) => 14 + ((y - FROM) / (TO - FROM)) * (w - 28);
            const lh = (h - 30) / 3;
            const placed: { x: number; lane: number; row: number }[] = [];
            const spots = MILESTONES.map((s) => {
              const l = LANES.findIndex((q) => q.role === s.role);
              const x = X(s.at);
              let row = 0;
              while (placed.some((p) => p.lane === l && p.row === row && Math.abs(p.x - x) < 26)) row++;
              placed.push({ x, lane: l, row });
              return { x, y: l * lh + lh - 18 - row * 24 };
            });
            return (
              <>
                {LANES.map((l, i) => (
                  <g key={l.role}>
                    <rect x={0} y={i * lh + 2} width={w} height={lh - 4} rx={8} fill={INK.panel} />
                    <text x={10} y={i * lh + 20} fontSize={13} fontWeight={700} fill={l.ink}>{l.name}</text>
                  </g>
                ))}
                {[1960, 1980, 2000, 2020].map((y) => <g key={y}><line x1={X(y)} x2={X(y)} y1={0} y2={h - 26} stroke={INK.faint} strokeDasharray="3 5" /><text x={X(y)} y={h - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>{y}</text></g>)}
                {MILESTONES.map((s, i) => {
                  const l = LANES.find((q) => q.role === s.role)!;
                  const on = i === at;
                  const paint = { fill: lit[i] ? l.ink : INK.background, stroke: on ? '#fff' : l.ink, strokeWidth: on ? 4 : 2, strokeDasharray: lit[i] || on ? undefined : '3 2.5' };
                  return (
                    <g key={s.id} transform={`translate(${spots[i].x},${spots[i].y})`} {...pressable(`${s.when}: ${s.title}, ${lit[i] ? 'accepted' : 'not accepted'}`, () => setAt(i))}>
                      <circle r={14} fill="transparent" />
                      {s.role === 'found' ? <path d="M0,-10L10,0L0,10L-10,0Z" {...paint} /> : s.role === 'calculated' ? <rect x={-8} y={-8} width={16} height={16} {...paint} /> : <circle r={9} {...paint} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.text, 'filled: you may believe it'], [INK.slate, 'hollow: you would have to trust more']]} />
        <div className="min-h-48 space-y-2 rounded-lg p-4" style={{ background: INK.panel, borderLeft: `5px solid ${mine.ink}` }}>
          <p className="text-xs" style={{ color: INK.dim }}>{m.when} · {mine.name}</p>
          <p className="text-xl font-bold">{m.title}</p>
          <p className="text-sm leading-relaxed">{m.story}</p>
          <ul className="space-y-1 text-sm">
            {m.rests.map((way, i) => <li key={i}>{i ? 'Or on ' : 'It rests on '}{way.map((t, k) => <React.Fragment key={t}>{k > 0 && ' and '}<strong style={{ color: trusted.has(t) ? INK.good : INK.no }}>{trusted.has(t) ? '✓' : '✕'} {named([t])}</strong></React.Fragment>)}.</li>)}
          </ul>
          <p className="text-sm">Status of the theorem: <strong>{m.status}</strong></p>
          <p className="text-xs"><a className="underline" href={m.source.url} target="_blank" rel="noopener noreferrer">{m.source.label}</a></p>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(-1)}>Earlier</ActionButton>
          <ActionButton primary onClick={() => go(1)}>Later</ActionButton>
        </div>
        <DemoStat value={`${count} of ${MILESTONES.length}`} label="results you may believe" />
        <DemoCallout tone={lit[at] ? 'emerald' : undefined}>
          {!trusted.size ? <>If you trust nobody and nothing, no result is left. </> : count === MILESTONES.length ? <>You accept everything here. Try to do it with less trust. </> : null}
          {lit[at] ? <>“{m.title}” is safe with you.</> : <>For “{m.title}” you would also have to trust {named(missing)}.</>} {mine.says}
        </DemoCallout>
        <DemoNote>What each result rests on is our summary. Checkers have been re-run by others, and the older proofs have been read by many. The selection was read on {AS_OF}. “Lean proof, not yet refereed” means that a named outsider has run the check again and compared the statement with the claim.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
