'use client';

import React from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

/**
 * A window onto a Turing machine tape: one square per cell, the head drawn as a yellow frame with
 * the current state written above it. Cells are at least 18px wide (the window shows fewer cells
 * on a narrow screen, keeping the head in view), so symbols stay legible on a phone.
 */
export function TapeView({
  cells,
  from,
  head,
  state,
  blank = '_',
  label,
  colour = INK.symbol,
}: {
  /** The cells to draw, starting at tape position `from`. */
  cells: readonly string[];
  from: number;
  head: number;
  /** The machine's state, shown above the head (omit to hide). */
  state?: string;
  blank?: string;
  label: string;
  colour?: string;
}) {
  return (
    <PixelSvg height={state === undefined ? 44 : 66} label={label}>
      {(w) => {
        const maxCells = Math.max(5, Math.floor((w - 8) / 18));
        // Trim the window symmetrically around the head if the screen is too narrow for all of it.
        let lo = 0;
        let hi = cells.length;
        if (hi - lo > maxCells) {
          const h = Math.min(Math.max(head - from, 0), cells.length - 1);
          lo = Math.max(0, Math.min(cells.length - maxCells, h - Math.floor(maxCells / 2)));
          hi = lo + maxCells;
        }
        const shown = cells.slice(lo, hi);
        const size = Math.min(34, (w - 8) / Math.max(1, shown.length));
        const x0 = (w - size * shown.length) / 2;
        const y0 = state === undefined ? 6 : 28;
        const font = Math.max(12, Math.min(16, size * 0.55));
        const headIndex = head - from - lo;
        return (
          <>
            {shown.map((c, j) => (
              <g key={j}>
                <rect x={x0 + j * size + 1} y={y0} width={size - 2} height={size - 2} rx={3} fill={c === blank ? INK.panel : 'rgba(56, 189, 248, 0.16)'} stroke={INK.grid} />
                <text x={x0 + j * size + size / 2} y={y0 + size / 2 + font * 0.33} textAnchor="middle" fontSize={font} fill={c === blank ? INK.dim : colour} fontFamily="ui-monospace, monospace">
                  {c === blank ? (blank === '_' ? '' : c) : c}
                </text>
              </g>
            ))}
            {headIndex >= 0 && headIndex < shown.length && (
              <>
                <rect x={x0 + headIndex * size} y={y0 - 1} width={size} height={size} rx={4} fill="none" stroke={INK.current} strokeWidth={2.2} />
                {state !== undefined && (
                  <text x={x0 + headIndex * size + size / 2} y={y0 - 8} textAnchor="middle" fontSize={12} fill={INK.current} fontFamily="ui-monospace, monospace">
                    {state}
                  </text>
                )}
              </>
            )}
          </>
        );
      }}
    </PixelSvg>
  );
}
