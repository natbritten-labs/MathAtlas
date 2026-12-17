'use client';

import React from 'react';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import type { Program } from '@/lib/computers/assembler';
import { INK } from '../shared/palette';

/**
 * A program drawn as a column of instructions, with the next instruction marked, the line ra
 * points to flagged, and the last jump drawn as an arc in the left margin: purple for a call,
 * yellow for a return, rose for a return that went somewhere unexpected.
 */

export interface Jump {
  from: number;
  to: number;
  kind: 'call' | 'return' | 'bad';
}

const ROW = 19;
const GUTTER = 46;

export function CodeArcs({ program, pc, ra, jump, label }: { program: Program; pc: number | null; ra: number | null; jump: Jump | null; label: string }) {
  const labelAt = new Map([...program.labels.entries()].map(([n, a]) => [a, n]));
  type Row = { kind: 'label'; text: string } | { kind: 'code'; address: number; text: string };
  const rows: Row[] = [];
  for (const e of program.listing) {
    const l = labelAt.get(e.address);
    if (l && !(rows.length && rows[rows.length - 1].kind === 'label' && (rows[rows.length - 1] as { text: string }).text === `${l}:`)) rows.push({ kind: 'label', text: `${l}:` });
    rows.push({
      kind: 'code',
      address: e.address,
      text: e.source.replace(/#.*$/, '').trim().replace(/\s+/g, ' '),
    });
  }
  const yOf = (address: number) => {
    const i = rows.findIndex((r) => r.kind === 'code' && r.address === address);
    return i < 0 ? null : 10 + i * ROW + ROW / 2;
  };
  const h = 20 + rows.length * ROW;
  const arc = (j: Jump) => {
    const y1 = yOf(j.from);
    const y2 = yOf(j.to);
    if (y1 === null || y2 === null) return null;
    const bulge = Math.min(GUTTER - 8, 10 + Math.abs(y2 - y1) / 8);
    const x = GUTTER - 4;
    const colour = j.kind === 'call' ? INK.machine : j.kind === 'return' ? INK.one : INK.fault;
    return (
      <g>
        <path d={`M${x},${y1} C${x - bulge},${y1} ${x - bulge},${y2} ${x},${y2}`} fill="none" stroke={colour} strokeWidth={2} />
        <path d={`M${x + 2},${y2} l-8,-4 l0,8 z`} fill={colour} />
      </g>
    );
  };
  return (
    <PixelSvg height={h} label={label}>
      {(w) => (
        <g fontFamily="ui-monospace, monospace" fontSize={FONT.label}>
          {rows.map((r, i) => {
            const y = 10 + i * ROW;
            if (r.kind === 'label')
              return (
                <text key={i} x={GUTTER} y={y + 14} fill={INK.machine}>
                  {r.text}
                </text>
              );
            const here = r.address === pc;
            return (
              <g key={i}>
                {here && <rect x={GUTTER - 2} y={y + 1} width={w - GUTTER} height={ROW - 2} rx={3} fill="rgba(192, 132, 252, 0.22)" />}
                <text x={GUTTER + 4} y={y + 14} fill={INK.dim} fontSize={FONT.tick}>
                  {r.address.toString(16).padStart(4, '0')}
                </text>
                <text x={GUTTER + 46} y={y + 14} fill={here ? INK.text : INK.dim}>
                  {r.text}
                </text>
                {ra === r.address && (
                  <text x={w - 4} y={y + 14} fill={INK.one} textAnchor="end" fontWeight={600}>
                    ← ra
                  </text>
                )}
              </g>
            );
          })}
          {jump && arc(jump)}
        </g>
      )}
    </PixelSvg>
  );
}
