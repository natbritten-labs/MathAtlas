'use client';

import React from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

export interface Cell {
  text: string;
  fill: string;
  /** Text colour; dark on light fills by default. */
  ink?: string;
}

/**
 * A row of memory cells (wrapping onto more rows on a narrow screen), with an index under each and
 * optional markers above (head, tail, i). Tapping a cell calls `onCellClick`.
 */
export function Cells({
  cells,
  label,
  marks,
  indexLabel = (i) => String(i),
  onCellClick,
  minCell = 26,
  maxCell = 46,
}: {
  cells: readonly Cell[];
  label: string;
  marks?: { index: number; text: string; colour: string }[];
  indexLabel?: ((i: number) => string) | null;
  onCellClick?: (i: number) => void;
  minCell?: number;
  maxCell?: number;
}) {
  const markRow = marks?.length ? 16 : 0;
  const indexRow = indexLabel ? 14 : 0;
  return (
    <PixelSvg
      label={label}
      height={(w) => {
        const perRow = Math.max(1, Math.min(cells.length, Math.floor((w - 12) / minCell)));
        const cell = Math.min(maxCell, (w - 12) / Math.max(1, Math.min(cells.length, perRow)));
        const rows = Math.max(1, Math.ceil(cells.length / perRow));
        return 12 + rows * (cell + markRow + indexRow + 6);
      }}
    >
      {(w, h) => {
        const perRow = Math.max(1, Math.min(cells.length, Math.floor((w - 12) / minCell)));
        const cell = Math.min(maxCell, (w - 12) / Math.max(1, Math.min(cells.length, perRow)));
        const rowH = cell + markRow + indexRow + 6;
        const left = (w - Math.min(cells.length, perRow) * cell) / 2;
        const pos = (i: number) => ({ x: left + (i % perRow) * cell, y: 6 + Math.floor(i / perRow) * rowH + markRow });
        const font = Math.max(10, Math.min(13, cell * 0.36));
        return (
          <g>
            <rect x={0} y={0} width={w} height={h} fill={INK.background} />
            {cells.map((c, i) => {
              const { x, y } = pos(i);
              return (
                <g key={i} onClick={onCellClick ? () => onCellClick(i) : undefined} style={{ cursor: onCellClick ? 'pointer' : undefined }}>
                  <rect x={x + 1} y={y} width={cell - 2} height={cell - 2} rx={3} fill={c.fill} stroke={INK.grid} />
                  <text x={x + cell / 2} y={y + cell / 2 + font / 3} textAnchor="middle" fontSize={font} fontWeight={600} fill={c.ink ?? INK.background} pointerEvents="none">
                    {c.text}
                  </text>
                  {indexLabel && (
                    <text x={x + cell / 2} y={y + cell + 10} textAnchor="middle" fontSize={10} fill={INK.faint} pointerEvents="none">
                      {indexLabel(i)}
                    </text>
                  )}
                </g>
              );
            })}
            {marks?.map((m, k) => {
              const { x, y } = pos(Math.max(0, Math.min(cells.length - 1, m.index)));
              return (
                <text key={k} x={x + cell / 2} y={y - 4} textAnchor="middle" fontSize={10} fontWeight={700} fill={m.colour}>
                  {m.text}
                </text>
              );
            })}
          </g>
        );
      }}
    </PixelSvg>
  );
}
