'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { excludedResidues, mod, powerResidues, powerTable } from '@/lib/proofs/residues';
import { INK } from '../shared/palette';

/**
 * Squares (or cubes, or fourth powers) modulo m, one case per remainder. The clock face has the m
 * remainders; an arrow runs from each r to r^k mod m. The remainders no arrow reaches are values a
 * k-th power can never leave, proved by checking every case.
 */

const CX = 200;
const CY = 128;
const R = 100;
const POWERS = [
  { value: 2, label: 'squares' },
  { value: 3, label: 'cubes' },
  { value: 4, label: 'fourth powers' },
];
const WORD: Record<number, string> = { 2: 'square', 3: 'cube', 4: 'fourth power' };
const SUP: Record<number, string> = { 2: '²', 3: '³', 4: '⁴' };

export function PowerResidueClock() {
  const [m, setM] = useState(4);
  const [k, setK] = useState(2);
  const [n, setN] = useState(27);
  const table = powerTable(m, k);
  const hit = powerResidues(m, k);
  const missed = excludedResidues(m, k);
  const r = mod(n, m);
  const pos = (i: number) => {
    const t = (2 * Math.PI * i) / m - Math.PI / 2;
    return [CX + R * Math.cos(t), CY + R * Math.sin(t)] as const;
  };
  const labelSize = m > 28 ? 8 : 10;
  const reducedCases = k % 2 === 0 ? Math.floor(m / 2) + 1 : m;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 286" width="100%" role="img" aria-label={`Remainders modulo ${m}. ${WORD[k]}s leave only the remainders ${hit.join(', ')}.`}>
          <defs>
            <marker id="residue-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={5} markerHeight={5} orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill={INK.step} />
            </marker>
          </defs>
          <circle cx={CX} cy={CY} r={R} fill="none" stroke={INK.grid} />
          {table.map((target, i) => {
            if (target === i) return null;
            const [x1, y1] = pos(i);
            const [x2, y2] = pos(target);
            const mine = i === r;
            // Pull the arrow ends in from the dots.
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            return (
              <line
                key={i}
                x1={x1 + (dx / len) * 8}
                y1={y1 + (dy / len) * 8}
                x2={x2 - (dx / len) * 9}
                y2={y2 - (dy / len) * 9}
                stroke={mine ? INK.highlight : INK.step}
                strokeWidth={mine ? 2 : 1}
                opacity={mine ? 1 : 0.45}
                markerEnd="url(#residue-arrow)"
              />
            );
          })}
          {table.map((target, i) => {
            const [x, y] = pos(i);
            const reached = hit.includes(i);
            const [lx, ly] = [CX + (R + 16) * Math.cos((2 * Math.PI * i) / m - Math.PI / 2), CY + (R + 16) * Math.sin((2 * Math.PI * i) / m - Math.PI / 2)];
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={6} fill={reached ? INK.object : INK.background} stroke={i === r ? INK.highlight : reached ? INK.object : INK.fails} strokeWidth={i === r ? 3 : 1.5} />
                {target === i && <circle cx={x} cy={y} r={9.5} fill="none" stroke={INK.step} strokeWidth={1} opacity={0.7} />}
                <text x={lx} y={ly + 3} fontSize={labelSize} fill={reached ? INK.text : INK.fails} textAnchor="middle" fontFamily="monospace">
                  {i}
                </text>
              </g>
            );
          })}
          <text x={8} y={266} fontSize={9} fill={INK.dim}>
            teal: a {WORD[k]} can leave this remainder · rose ring: it never can
          </text>
          <text x={8} y={279} fontSize={9} fill={INK.dim}>
            sky arrow: r ↦ r{SUP[k]} mod {m} · circled dot: r{SUP[k]} ≡ r
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Power" options={POWERS} value={k} onValueChange={setK} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Modulus m" value={m} min={2} max={40} onValueChange={setM} />
          <LabeledSlider label="Your number n (yellow)" value={n} min={0} max={999} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m} label="Cases: one per remainder" />
          <DemoStat value={reducedCases} label={k % 2 === 0 ? 'Cases needed, using r and m − r together' : 'Cases needed (odd power: no pairing)'} />
          <DemoStat value={`{${hit.join(', ')}}`} label={`Remainders a ${WORD[k]} can leave`} />
          <DemoStat value={`${n}${SUP[k]} ≡ ${table[r]}`} label={`Your n leaves ${r}; its ${WORD[k]} leaves`} />
        </div>
        <DemoCallout tone={missed.length ? 'emerald' : undefined}>
          {k === 2 && m === 3 ? (
            <>
              Three cases: n leaves remainder 0, 1 or 2, and n² leaves 0, 1 or 1. So a square is never 2 more than a multiple of 3: numbers like 2, 5, 8, 11, … are not squares, and no
              square is ever checked one by one to know it.
            </>
          ) : k === 2 && m === 4 ? (
            <>
              Even squares leave 0 and odd squares leave 1, so a square is never 2 or 3 more than a multiple of 4. Adding two squares gives 0, 1 or 2, never 3: no number of the form 4j + 3
              is a sum of two squares. Your n = {n} gives n² ≡ {table[r]}.
            </>
          ) : k === 2 && m === 8 ? (
            <>
              Every odd square leaves remainder 1 on division by 8 (look where 1, 3, 5 and 7 point). Sums of three squares then never reach 7 mod 8, the start of Legendre’s three-square
              theorem.
            </>
          ) : missed.length ? (
            <>
              Checking all {m} cases shows that a {WORD[k]} never leaves {missed.length === 1 ? 'the remainder' : 'any of the remainders'} {missed.slice(0, 10).join(', ')}
              {missed.length > 10 ? ', …' : ''} on division by {m}. That proves something about infinitely many integers from {k % 2 === 0 ? reducedCases : m} small computations.
            </>
          ) : (
            <>
              Every remainder is reached, so modulo {m} the cases rule nothing out: {k === 3 ? 'cubes' : 'these powers'} can leave any remainder here. A proof by cases is only as strong as the
              split; try m = 7 or m = 9 for cubes.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The remainder of n{SUP[k]} depends only on the remainder of n, because (qm + r){SUP[k]} expands to a multiple of m plus r{SUP[k]}. So these {m} cases cover every integer, negative ones
          included.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
