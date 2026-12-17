'use client';

import React, { useId } from 'react';
import { gray, kmapLayout, type Cell, type Implicant } from '@/lib/computers/boolean';
import { kmapGroups } from '@/lib/computers/kmap';
import { INK, seriesColour } from '../shared/palette';

/**
 * A Karnaugh map of 2–4 variables as a grid of buttons (tap or press Enter to cycle a cell
 * 0 → 1 → don't care → 0), with the groups of a sum of products drawn over it. Rows and columns
 * are in Gray-code order, so neighbours differ in one variable, and groups that wrap round an
 * edge are drawn open at that edge.
 */

export const nextCell = (c: Cell): Cell => (c === 0 ? 1 : c === 1 ? 'x' : 0);

export function KMapGrid({
  n,
  table,
  names,
  terms,
  onCycle,
  current,
  cell = 50,
  label,
}: {
  n: number;
  table: readonly Cell[];
  names: readonly string[];
  terms: readonly Implicant[];
  onCycle?: (row: number) => void;
  /** A row (truth-table index) to outline, e.g. the inputs currently applied. */
  current?: number;
  cell?: number;
  label: string;
}) {
  const clip = `kmap-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { rowVars, colVars, cells } = kmapLayout(n);
  const R = cells.length;
  const C = cells[0].length;
  const head = 34;
  const left = 40;
  const W = left + C * cell;
  const H = head + R * cell;
  const rowName = names.slice(0, rowVars).join('');
  const colName = names.slice(rowVars).join('');
  const code = (k: number, bits: number) => (bits === 0 ? '' : gray(k).toString(2).padStart(bits, '0'));
  return (
    <div className="relative" style={{ width: W, height: H }} role="group" aria-label={label}>
      <svg width={W} height={H} className="absolute left-0 top-0" style={{ pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <rect x={left} y={head} width={C * cell} height={R * cell} />
          </clipPath>
        </defs>
        <text x={left - 6} y={14} textAnchor="end" fontSize={11} fill={INK.dim} fontFamily="ui-monospace, monospace">
          {rowName}\{colName}
        </text>
        {Array.from({ length: C }, (_, c) => (
          <text key={c} x={left + (c + 0.5) * cell} y={head - 8} textAnchor="middle" fontSize={12} fill={INK.text} fontFamily="ui-monospace, monospace">
            {code(c, colVars)}
          </text>
        ))}
        {Array.from({ length: R }, (_, r) => (
          <text key={r} x={left - 6} y={head + (r + 0.5) * cell + 4} textAnchor="end" fontSize={12} fill={INK.text} fontFamily="ui-monospace, monospace">
            {code(r, rowVars) || '–'}
          </text>
        ))}
        <g clipPath={`url(#${clip})`}>
          {terms.map((t, k) =>
            kmapGroups(t, n).map((p, j) => {
              const inset = 4 + (k % 4) * 3;
              const x0 = left + p.c0 * cell + (p.open.left ? -cell : inset);
              const x1 = left + (p.c1 + 1) * cell + (p.open.right ? cell : -inset);
              const y0 = head + p.r0 * cell + (p.open.top ? -cell : inset);
              const y1 = head + (p.r1 + 1) * cell + (p.open.bottom ? cell : -inset);
              return (
                <rect
                  key={`${k}.${j}`}
                  x={x0}
                  y={y0}
                  width={x1 - x0}
                  height={y1 - y0}
                  rx={12}
                  fill={`${seriesColour(k)}22`}
                  stroke={seriesColour(k)}
                  strokeWidth={2.2}
                />
              );
            }),
          )}
        </g>
      </svg>
      {cells.map((row, r) =>
        row.map((m, c) => {
          const v = table[m];
          return (
            <button
              key={m}
              type="button"
              disabled={!onCycle}
              onClick={() => onCycle?.(m)}
              aria-label={`row ${m}: ${v === 'x' ? "don't care" : v}`}
              className="absolute flex items-center justify-center font-mono text-base font-bold disabled:cursor-default"
              style={{
                left: left + c * cell,
                top: head + r * cell,
                width: cell,
                height: cell,
                border: `1px solid ${current === m ? INK.selected : INK.grid}`,
                boxShadow: current === m ? `inset 0 0 0 2px ${INK.selected}` : undefined,
                color: v === 1 ? INK.one : v === 'x' ? INK.unknown : INK.dim,
                background: 'transparent',
              }}
            >
              {v === 'x' ? '×' : v}
              <span className="absolute bottom-0.5 right-1 text-[10px] font-normal" style={{ color: INK.dim }}>
                {m}
              </span>
            </button>
          );
        }),
      )}
    </div>
  );
}
