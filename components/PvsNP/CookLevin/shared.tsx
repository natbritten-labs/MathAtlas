'use client';

import React from 'react';
import { BLANK } from '@/lib/pnp/turing';
import { cellState, cellSymbol, type Cell } from '@/lib/pnp/cook-levin';
import { INK } from '../shared/canvas';

/** Helpers shared by the Cook–Levin demos: how a tableau cell is drawn, on a canvas and in the page. */

export const CELL_FONT = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function showSymbol(symbol: string): string {
  return symbol === BLANK ? '□' : symbol;
}

/** A cell in words, for clause listings: "0", "□", or "scan▸0" for the head in state scan over a 0. */
export function showCell(cell: Cell): string {
  const state = cellState(cell);
  return state === null ? showSymbol(cell) : `${state}▸${showSymbol(cellSymbol(cell))}`;
}

export type StateColour = (state: string) => string;

/** `colour` at the given opacity, for the tint behind a head cell. */
function fillTint(ctx: CanvasRenderingContext2D, colour: string, alpha: number, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/**
 * Draw one tableau cell. A plain symbol is text on the panel colour; the
 * head's cell is tinted with its state's colour and, if there is room, names
 * the state. `null` is a cell not yet known.
 */
export function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cell: Cell | null,
  colourOf: StateColour,
) {
  ctx.fillStyle = INK.panel;
  ctx.fillRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.textBaseline = 'middle';
  if (cell === null) {
    ctx.fillStyle = INK.grid;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 1.5, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }
  const state = cellState(cell);
  const symbol = cellSymbol(cell);
  const size = Math.max(9, Math.min(13, h - 8));
  if (state === null) {
    ctx.font = `${size}px ${CELL_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = symbol === BLANK ? INK.muted : INK.text;
    ctx.globalAlpha = symbol === BLANK ? 0.45 : 1;
    ctx.fillText(showSymbol(symbol), x + w / 2, y + h / 2 + 0.5);
    ctx.globalAlpha = 1;
    return;
  }
  const colour = colourOf(state);
  fillTint(ctx, colour, 0.3, x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 1.25, y + 1.25, w - 2.5, h - 2.5);
  ctx.fillStyle = INK.text;
  const small = Math.max(8, size - 3);
  ctx.font = `${small}px ${CELL_FONT}`;
  const nameWidth = ctx.measureText(state).width;
  if (nameWidth + size + 10 <= w) {
    ctx.textAlign = 'left';
    ctx.fillStyle = colour;
    ctx.fillText(state, x + 4, y + h / 2 + 0.5);
    ctx.font = `bold ${size}px ${CELL_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = INK.text;
    ctx.fillText(showSymbol(symbol), x + w - 5, y + h / 2 + 0.5);
  } else {
    ctx.font = `bold ${size}px ${CELL_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(showSymbol(symbol), x + w / 2, y + h / 2 + 0.5);
  }
}

/** A 2 × 3 window as a small block of cells in the page. */
export const WindowChip = React.memo(function WindowChip({
  cells,
  colourOf,
  tone = 'plain',
}: {
  cells: readonly Cell[];
  colourOf: StateColour;
  tone?: 'plain' | 'used' | 'bad';
}) {
  const border = tone === 'used' ? INK.easy : tone === 'bad' ? INK.hard : 'rgba(148, 163, 184, 0.3)';
  return (
    <span
      className="inline-grid shrink-0 grid-cols-3 gap-px rounded p-0.5 font-mono text-[10px] leading-none"
      style={{ border: `1.5px solid ${border}`, background: INK.background }}
    >
      {cells.map((cell, i) => {
        const state = cellState(cell);
        const colour = state === null ? undefined : colourOf(state);
        return (
          <span
            key={i}
            className="flex h-6 min-w-6 flex-col items-center justify-center rounded-sm px-0.5"
            style={{
              background: colour ? `color-mix(in srgb, ${colour} 30%, transparent)` : INK.panel,
              color: INK.text,
              opacity: state === null && cell === BLANK ? 0.6 : 1,
            }}
          >
            {state !== null && (
              <span className="text-[7px]" style={{ color: colour }}>
                {state}
              </span>
            )}
            <span>{showSymbol(cellSymbol(cell))}</span>
          </span>
        );
      })}
    </span>
  );
});
