'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { AS_OF, LANDMARKS, SYSTEMS } from '@/lib/proof-assistants/facts';
import { Board, Box, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

const END = 2027;
const FOUNDATIONS = [...new Set(SYSTEMS.map((s) => s.foundation))];
const TONES = [INK.type, INK.goal, INK.good, INK.known];
const toneOf = (foundation: string) => TONES[FOUNDATIONS.indexOf(foundation) % TONES.length];

export function SixtyYears() {
  const [id, setId] = useState('lcf');
  const s = SYSTEMS.find((x) => x.id === id)!;
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={SYSTEMS.length * 30 + 92} label={`Timeline of proof assistants. ${SYSTEMS.map((x) => `${x.name} from ${x.from}`).join(', ')}`}>
          {(w, h) => {
            const x = linear(1965, END, 8, w - 10);
            return (
              <>
                {[1970, 1980, 1990, 2000, 2010, 2020].map((y) => (
                  <g key={y}>
                    <line x1={x(y)} x2={x(y)} y1={18} y2={h - 70} stroke={INK.faint} strokeDasharray="2 4" />
                    <text x={x(y)} y={12} fontSize={11} textAnchor="middle" fill={INK.dim}>{y}</text>
                  </g>
                ))}
                {SYSTEMS.map((r, i) => {
                  const y = 24 + i * 30;
                  const on = r.id === id;
                  const late = x(r.from) > w * 0.62;
                  return (
                    <g key={r.id} onClick={() => setId(r.id)} style={{ cursor: 'pointer' }}>
                      <rect x={0} y={y - 3} width={w} height={28} fill="transparent" />
                      <rect x={x(r.from)} y={y + 4} width={x(END) - x(r.from)} height={14} rx={3} fill={toneOf(r.foundation)} opacity={on ? 0.95 : 0.35} />
                      <text x={late ? x(r.from) - 6 : x(r.from) + 6} y={y + 15} textAnchor={late ? 'end' : 'start'} fontSize={12} fontWeight={600} fill={on && !late ? INK.background : INK.text}>{r.name}</text>
                    </g>
                  );
                })}
                {LANDMARKS.map((m, i) => (
                  <g key={m.at}>
                    <line x1={x(m.at)} x2={x(m.at)} y1={20} y2={h - 60 + (i % 3) * 18} stroke={INK.picked} opacity={0.6} />
                    <text x={x(m.at) - 4} y={h - 50 + (i % 3) * 18} textAnchor="end" fontSize={11} fill={INK.picked}>{m.label}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={FOUNDATIONS.map((f) => [toneOf(f), `built on ${f}`])} />
        <Box tone={toneOf(s.foundation)} title={`${s.name}, from ${s.from}`}>
          <p className="text-xs" style={{ color: INK.dim }}>{s.who}</p>
          <p className="mt-1 text-sm">{s.story}</p>
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="System" options={SYSTEMS.map((r) => ({ value: r.id, label: r.name }))} value={id} onValueChange={setId} />
        <DemoCallout>The idea to take from {s.name}: {s.idea[0].toLowerCase() + s.idea.slice(1)}</DemoCallout>
        <DemoNote>Bars start when work began and run to today, though Automath and LCF themselves are history. The yellow lines are large proofs: {LANDMARKS.map((m) => `${m.text.replace(/^The /, 'the ')} (${Math.floor(m.at)})`).join('; ')}. Source for {s.name}: <a className="underline" href={s.source.url}>{s.source.label}</a>. Read {AS_OF}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
