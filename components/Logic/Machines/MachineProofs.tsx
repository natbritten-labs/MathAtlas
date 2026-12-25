'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, MILESTONES, type Role } from '@/lib/logic/history';
import { Board, Caption, INK, PixelSvg, plural, pressable } from '../shared/kit';

const LANES: readonly { role: Role; name: string; ink: string; says: string }[] = [
  { role: 'found', name: 'Found by a machine', ink: INK.picked, says: 'The machine searched and came back with a proof. How it searched does not matter, as long as the proof can be checked.' },
  { role: 'calculated', name: 'Cases calculated', ink: INK.no, says: 'People reduced the question to a huge but finite calculation. You have to trust the program, unless it leaves a record that another program can check.' },
  { role: 'checked', name: 'Checked line by line', ink: INK.yes, says: 'The proof is written out in full for a proof assistant. You need to trust only its small checker, and to read the statement and see that it says what was meant.' },
];
const FROM = 1954;
const TO = 2028;

export function MachineProofs() {
  const [at, setAt] = useState(3);
  const [lane, setLane] = useState<'all' | Role>('all');
  const list = MILESTONES.flatMap((m, i) => (lane === 'all' || m.role === lane ? [i] : []));
  const m = MILESTONES[at];
  const mine = LANES.find((l) => l.role === m.role)!;
  const go = (d: number) => {
    const k = list.indexOf(at);
    setAt(list[(k + d + list.length) % list.length]);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>What did the machine do? Press a mark.</Caption>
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
                  <g key={l.role} opacity={lane === 'all' || lane === l.role ? 1 : 0.3}>
                    <rect x={0} y={i * lh + 2} width={w} height={lh - 4} rx={8} fill={INK.panel} />
                    <text x={10} y={i * lh + 20} fontSize={13} fontWeight={700} fill={l.ink}>{l.name}</text>
                  </g>
                ))}
                {[1960, 1980, 2000, 2020].map((y) => <g key={y}><line x1={X(y)} x2={X(y)} y1={0} y2={h - 26} stroke={INK.faint} strokeDasharray="3 5" /><text x={X(y)} y={h - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>{y}</text></g>)}
                {MILESTONES.map((s, i) => {
                  const l = LANES.find((q) => q.role === s.role)!;
                  const on = i === at;
                  return (
                    <g key={s.id} opacity={list.includes(i) ? 1 : 0.25} transform={`translate(${spots[i].x},${spots[i].y})`} {...pressable(`${s.when}: ${s.title}`, () => setAt(i))}>
                      <circle r={14} fill="transparent" />
                      {s.role === 'found' ? <path d="M0,-10L10,0L0,10L-10,0Z" fill={l.ink} stroke={on ? '#fff' : INK.background} strokeWidth={on ? 4 : 1.5} /> : s.role === 'calculated' ? <rect x={-8} y={-8} width={16} height={16} fill={l.ink} stroke={on ? '#fff' : INK.background} strokeWidth={on ? 4 : 1.5} /> : <circle r={9} fill={l.ink} stroke={on ? '#fff' : INK.background} strokeWidth={on ? 4 : 1.5} />}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <div className="min-h-48 space-y-2 rounded-lg p-4" style={{ background: INK.panel, borderLeft: `5px solid ${mine.ink}` }}>
          <p className="text-xs" style={{ color: INK.dim }}>{m.when} · {mine.name}</p>
          <p className="text-xl font-bold">{m.title}</p>
          <p className="text-sm leading-relaxed">{m.story}</p>
          <p className="text-sm">Status of the theorem: <strong>{m.status}</strong></p>
          <p className="text-xs"><a className="underline" href={m.source.url} target="_blank" rel="noopener noreferrer">{m.source.label}</a></p>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(-1)}>Earlier</ActionButton>
          <ActionButton primary onClick={() => go(1)}>Later</ActionButton>
        </div>
        <OptionGroup aria-label="Show" value={lane} onValueChange={(v) => { setLane(v as 'all' | Role); const first = MILESTONES.findIndex((x) => v === 'all' || x.role === v); if (v !== 'all' && m.role !== v) setAt(first); }} options={[{ value: 'all', label: 'All' }, ...LANES.map((l) => ({ value: l.role, label: l.name }))]} />
        <DemoCallout>{mine.says}</DemoCallout>
        <DemoNote>A selection, read on {AS_OF}. “Lean proof, not yet refereed” means that a named outsider has run the check again and compared the statement with the claim.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
