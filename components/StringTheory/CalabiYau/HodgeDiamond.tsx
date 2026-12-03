'use client';

import React from 'react';

/**
 * Hodge diamond of a Calabi–Yau threefold, parameterized by h11 and h21.
 * For the quintic: h11 = 1, h21 = 101, χ = 2(h11 − h21) = −200.
 */

export type HodgeRole = 'corner' | 'holo' | 'h11' | 'h21' | 'zero';

export interface HodgeCellInfo {
  p: number;
  q: number;
  value: number;
  role: HodgeRole;
}

function role(p: number, q: number): HodgeRole {
  if ((p === 0 && q === 0) || (p === 3 && q === 3)) return 'corner';
  if ((p === 3 && q === 0) || (p === 0 && q === 3)) return 'holo';
  if ((p === 1 && q === 1) || (p === 2 && q === 2)) return 'h11';
  if ((p === 2 && q === 1) || (p === 1 && q === 2)) return 'h21';
  return 'zero';
}

/** Rows of the diamond, top (p+q = 0) to bottom (p+q = 6) */
function hodgeRows(h11: number, h21: number): HodgeCellInfo[][] {
  const value = (p: number, q: number): number => {
    switch (role(p, q)) {
      case 'corner':
      case 'holo':
        return 1;
      case 'h11':
        return h11;
      case 'h21':
        return h21;
      default:
        return 0;
    }
  };

  const rows: HodgeCellInfo[][] = [];
  for (let s = 0; s <= 6; s++) {
    const row: HodgeCellInfo[] = [];
    for (let p = Math.min(3, s); p >= Math.max(0, s - 3); p--) {
      const q = s - p;
      row.push({ p, q, value: value(p, q), role: role(p, q) });
    }
    rows.push(row);
  }
  return rows;
}

const roleClasses: Record<HodgeRole, string> = {
  corner: 'bg-gray-800 text-gray-300 border-gray-700',
  holo: 'bg-indigo-950 text-indigo-300 border-indigo-800',
  h11: 'bg-violet-900/60 text-violet-200 border-violet-600',
  h21: 'bg-cyan-900/60 text-cyan-200 border-cyan-600',
  zero: 'bg-gray-900 text-gray-600 border-gray-800',
};

interface HodgeDiamondProps {
  h11: number;
  h21: number;
  /** Smaller cells for side-by-side layouts */
  compact?: boolean;
  /** Pulse-highlight the h11/h21 cells (used during the mirror swap) */
  highlightHodge?: boolean;
  /** Currently hovered cell key "p,q" (controlled, for interactive mode) */
  hoveredKey?: string | null;
  /** Enables hover interaction */
  onCellHover?: (cell: HodgeCellInfo | null) => void;
}

export function HodgeDiamond({
  h11,
  h21,
  compact = false,
  highlightHodge = false,
  hoveredKey = null,
  onCellHover,
}: HodgeDiamondProps) {
  const rows = hodgeRows(h11, h21);
  const cellSize = compact ? 'w-8 h-8 text-[11px]' : 'w-11 h-11 text-sm';
  const gap = compact ? 'gap-1' : 'gap-1.5';

  return (
    <div className={`flex flex-col items-center ${gap}`}>
      {rows.map((row, i) => (
        <div key={i} className={`flex ${gap}`}>
          {row.map((cell) => {
            const key = `${cell.p},${cell.q}`;
            const isHodge = cell.role === 'h11' || cell.role === 'h21';
            const hovered = hoveredKey === key;
            return (
              <div
                key={key}
                onMouseEnter={onCellHover ? () => onCellHover(cell) : undefined}
                onMouseLeave={onCellHover ? () => onCellHover(null) : undefined}
                className={`${cellSize} flex items-center justify-center rounded font-mono border transition-all duration-300 ${
                  roleClasses[cell.role]
                } ${highlightHodge && isHodge ? 'ring-2 ring-indigo-400 scale-110' : ''} ${
                  hovered ? 'ring-2 ring-white/70 scale-110 z-10' : ''
                } ${onCellHover ? 'cursor-pointer' : ''}`}
              >
                {cell.value}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
