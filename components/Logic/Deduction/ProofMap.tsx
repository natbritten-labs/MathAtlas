'use client';

import React from 'react';
import { type Proof, parts } from '@/lib/logic/kernel';
import { PixelSvg, Wide, plural, pressable } from '../shared/kit';
import { INK } from '../shared/palette';

const SIGN: Record<Proof['r'], string> = {
  hole: '?', hyp: '•', topI: '⊤', botE: '⊥', andI: '∧', andE1: '∧', andE2: '∧', orI1: '∨', orI2: '∨', orE: '∨', impI: '→', impE: '→', notI: '¬', notE: '¬', iffI: '↔', iffE1: '↔', iffE2: '↔', raa: '↯', allI: '∀', allE: '∀', exI: '∃', exE: '∃', have: '+',
};
const OPENS = new Set<Proof['r']>(['impI', 'notI', 'raa', 'orE', 'exE', 'allI']);

/** The proof so far as a tree: the goal at the top, one mark for each rule, and a question mark for each gap. */
export function ProofMap({ tree, at, onHole }: { tree: Proof; at: number | null; onHole: (id: number) => void }) {
  const spots: { p: Proof; x: number; y: number; up: number }[] = [];
  let leaves = 0;
  let deep = 0;
  const go = (p: Proof, y: number, up: number): number => {
    const me = spots.push({ p, x: 0, y, up }) - 1;
    deep = Math.max(deep, y);
    const below = parts(p).map((q) => go(q, y + 1, me));
    spots[me].x = below.length ? (Math.min(...below) + Math.max(...below)) / 2 : leaves++;
    return spots[me].x;
  };
  go(tree, 0, -1);
  const gaps = spots.filter((s) => s.p.r === 'hole').length;
  return (
    <Wide label="Map of the proof">
      <div style={{ minWidth: leaves * 30 }}>
        <PixelSvg height={Math.max(120, 34 * deep + 50)} label={`The proof so far: ${plural(spots.length - gaps, 'step')} and ${plural(gaps, 'gap')}`}>
          {(w) => {
            const X = (x: number) => ((x + 0.5) / leaves) * w;
            const Y = (y: number) => 24 + y * 34;
            return (
              <>
                {spots.map((s, i) => s.up >= 0 && <line key={i} x1={X(s.x)} y1={Y(s.y)} x2={X(spots[s.up].x)} y2={Y(spots[s.up].y)} stroke={s.p.r === 'hole' ? INK.picked : INK.good} strokeWidth={2.5} strokeDasharray={s.p.r === 'hole' ? '4 4' : undefined} opacity={0.7} />)}
                {spots.map((s, i) => {
                  const id = s.p.r === 'hole' ? s.p.id : null;
                  const mine = id !== null && id === at;
                  return (
                    <g key={i} {...(id !== null ? pressable(`Go to gap ${spots.slice(0, i + 1).filter((t) => t.p.r === 'hole').length}`, () => onHole(id)) : {})}>
                      {id !== null && <circle cx={X(s.x)} cy={Y(s.y)} r={16} fill="transparent" />}
                      <circle cx={X(s.x)} cy={Y(s.y)} r={s.p.r === 'hyp' ? 5 : 12} fill={id !== null ? (mine ? INK.picked : INK.background) : s.p.r === 'hyp' ? INK.good : OPENS.has(s.p.r) ? '#134e4a' : '#0f2f2c'} stroke={id !== null ? INK.picked : INK.good} strokeWidth={2} />
                      {s.p.r !== 'hyp' && <text x={X(s.x)} y={Y(s.y) + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={mine ? INK.background : INK.text}>{SIGN[s.p.r]}</text>}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}
