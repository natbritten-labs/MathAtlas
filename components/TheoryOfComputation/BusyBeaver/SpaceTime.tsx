'use client';

import React, { useMemo } from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { TuringRun } from '@/lib/collatz/turing';
import { INK } from '../shared/palette';

/**
 * A two-symbol Turing machine's run as a space-time diagram: the tape after each step, time running
 * down, 1s in sky blue and the head in yellow (outlined when cells are large enough). At most `maxRows` steps are drawn.
 */

interface Row {
  from: number;
  cells: Uint8Array;
  head: number;
}

function spaceTimeRows(code: string, maxRows: number): { rows: Row[]; halted: boolean } {
  const run = new TuringRun(code, 64);
  const rows: Row[] = [];
  const snap = () => {
    const { from, cells } = run.nonBlank();
    rows.push({ from, cells, head: run.position });
  };
  snap();
  while (!run.halted && rows.length <= maxRows) {
    run.run(1);
    snap();
  }
  return { rows, halted: run.halted };
}

export function SpaceTime({ code, maxRows = 120, label }: { code: string; maxRows?: number; label?: string }) {
  const { rows } = useMemo(() => spaceTimeRows(code, maxRows), [code, maxRows]);
  const lo = Math.min(...rows.map((r) => Math.min(r.from, r.head)));
  const hi = Math.max(...rows.map((r) => Math.max(r.from + r.cells.length - 1, r.head)));
  const cols = hi - lo + 1;
  const at = (r: Row, i: number) => (i >= r.from && i < r.from + r.cells.length ? r.cells[i - r.from] : 0);
  return (
    <PixelSvg
      height={(w) => {
        const cell = Math.max(2, Math.min(12, (w - 8) / cols, 420 / rows.length));
        return rows.length * cell + 8;
      }}
      label={label ?? `Space-time diagram of ${code}: ${rows.length - 1} steps, ones in blue, the head in yellow.`}
    >
      {(w) => {
        const cell = Math.max(2, Math.min(12, (w - 8) / cols, 420 / rows.length));
        const x0 = (w - cols * cell) / 2;
        const gap = cell > 4 ? 1 : 0;
        return (
          <>
            <rect x={x0 - 1} y={3} width={cols * cell + 2} height={rows.length * cell + 2} fill={INK.panel} />
            {rows.map((r, k) => (
              <g key={k}>
                {Array.from({ length: cols }, (_, j) =>
                  at(r, lo + j) ? <rect key={j} x={x0 + j * cell} y={4 + k * cell} width={cell - gap} height={cell - gap} fill={INK.symbol} /> : null,
                )}
                {cell >= 4 ? (
                  <rect x={x0 + (r.head - lo) * cell - 0.5} y={4 + k * cell - 0.5} width={cell} height={cell} fill="none" stroke={INK.current} strokeWidth={1} opacity={0.8} />
                ) : (
                  <rect x={x0 + (r.head - lo) * cell} y={4 + k * cell} width={cell} height={cell} fill={INK.current} />
                )}
              </g>
            ))}
          </>
        );
      }}
    </PixelSvg>
  );
}
