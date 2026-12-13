'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { horseStep, type HorseLine } from '@/lib/proofs/induction';
import { INK } from '../shared/palette';

/**
 * The false proof that all horses are the same colour, stepped through line by line on a herd of
 * k + 1 horses whose colours the reader sets. Each line is checked on the herd; at k = 1 the line
 * that links the two groups through their overlap has nothing to link with.
 */

const HORSE_COLOURS = ['#fbbf24', '#a78bfa', '#e2e8f0'];
const HORSE_NAMES = ['amber', 'violet', 'white'];
const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUBSCRIPTS[Number(d)]).join('');

const STATUS: Record<HorseLine['status'], { colour: string; mark: string }> = {
  holds: { colour: INK.holds, mark: '✓' },
  'hypothesis-fails': { colour: INK.second, mark: '–' },
  broken: { colour: INK.fails, mark: '✗' },
  false: { colour: INK.fails, mark: '✗' },
};

export function HorsesProof() {
  const [k, setK] = useState(1);
  const [colours, setColours] = useState<number[]>([0, 1]);
  const [line, setLine] = useState(0);

  const herd = Array.from({ length: k + 1 }, (_, i) => colours[i] ?? 0);
  const lines = horseStep(herd);
  const current = lines[line];
  const broken = lines.findIndex((l) => l.status === 'broken');

  const setSize = (v: number) => {
    setK(v);
    setLine(0);
  };
  const recolour = (i: number) => {
    setColours(herd.map((c, j) => (j === i ? (c + 1) % HORSE_COLOURS.length : c)));
  };

  const width = 400;
  const spacing = Math.min(70, (width - 60) / Math.max(1, k));
  const x0 = (width - spacing * k) / 2;
  const hx = (i: number) => x0 + i * spacing;
  const bracket = (group: number[], y: number, colour: string, up: boolean) => {
    if (!group.length) return null;
    const a = hx(group[0]) - 18;
    const b = hx(group[group.length - 1]) + 18;
    const d = up ? 8 : -8;
    return <path d={`M${a} ${y + d} V${y} H${b} V${y + d}`} fill="none" stroke={colour} strokeWidth={2.5} />;
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${width} 170`} width="100%" role="img" aria-label={`${k + 1} horses with ${new Set(herd).size} colours. Line ${line + 1} of the proof is highlighted.`}>
          {bracket(current.groupA, 40, INK.object, true)}
          {bracket(current.groupB, 132, INK.second, false)}
          {herd.map((c, i) => (
            <g key={i} role="button" aria-label={`Horse ${i + 1}, ${HORSE_NAMES[c]}. Click to change its colour.`} tabIndex={0} onClick={() => recolour(i)} onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  recolour(i);
                }
              }} style={{ cursor: 'pointer' }}>
              <circle cx={hx(i)} cy={86} r={20} fill={HORSE_COLOURS[c]} stroke={current.groupA.includes(i) || current.groupB.includes(i) ? INK.highlight : INK.muted} strokeWidth={current.groupA.includes(i) && current.groupB.includes(i) ? 4 : 2} />
              <text x={hx(i)} y={91} fontSize={13} textAnchor="middle" fill={INK.background} fontWeight={600}>
                h{sub(i + 1)}
              </text>
            </g>
          ))}
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            teal bracket: first group · amber bracket: second group
          </text>
          <text x={8} y={27} fontSize={10} fill={INK.dim}>
            click a horse to change its colour
          </text>
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="k (the step goes from k horses to k + 1)" value={k} min={1} max={7} onValueChange={setSize} />
        <ol className="space-y-1 text-sm">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-2" style={{ opacity: i <= line ? 1 : 0.4 }}>
              <span className="w-4 font-mono" style={{ color: i <= line ? STATUS[l.status].colour : INK.muted }}>
                {i <= line ? STATUS[l.status].mark : ''}
              </span>
              <span className={i === line ? 'font-semibold' : undefined}>
                {i + 1}. {l.text}
              </span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLine(Math.max(0, line - 1))} disabled={line === 0}>
            Previous line
          </ActionButton>
          <ActionButton primary onClick={() => setLine(Math.min(lines.length - 1, line + 1))} disabled={line === lines.length - 1}>
            Next line
          </ActionButton>
          <ActionButton onClick={() => setColours(herd.map(() => herd[0]))}>One colour for all</ActionButton>
        </div>
        <DemoCallout tone={current.status === 'holds' ? undefined : current.status === 'hypothesis-fails' ? 'amber' : 'rose'}>
          {current.detail}
          {line === lines.length - 1 && broken >= 0 ? ` The proof went wrong at line ${broken + 1}; every other line is sound.` : ''}
          {line === lines.length - 1 && k >= 2 && broken < 0
            ? ' For k ≥ 2 every line of the step is sound. The induction still proves nothing, because the step from 1 horse to 2 is the one that fails, and the chain starting at P(1) breaks there.'
            : ''}
        </DemoCallout>
        <DemoNote>
          The claim P(n) is “in every group of n horses, all have the same colour”. P(1) is true, and the step P(k) ⇒ P(k + 1) is valid for every k ≥ 2. The single
          missing link, from P(1) to P(2), is enough to sink the whole argument.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
