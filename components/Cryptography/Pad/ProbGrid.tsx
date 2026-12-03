'use client';

import React from 'react';
import { TOY_SIZE } from '@/lib/crypto/pad';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';

/**
 * All 676 two-letter messages (or ciphertexts) as a 26 × 26 grid: the row is the first letter, the
 * column the second. Each cell's brightness shows its probability on a log scale from 10⁻⁴ (dark) to 1
 * (full colour); a probability of exactly zero leaves the cell empty.
 */

const LOG_FLOOR = -4;
const MARGIN = 14;

function layout(width: number, height: number) {
  const size = Math.min(width - MARGIN - 4, height - MARGIN - 4);
  const cell = Math.max(4, Math.floor(size / 26));
  const grid = cell * 26;
  const left = Math.floor((width - grid - MARGIN) / 2) + MARGIN;
  const top = MARGIN + Math.floor((height - MARGIN - grid) / 2);
  return { cell, grid, left, top };
}

/** Parse #rrggbb to [r, g, b]. */
function rgb(colour: string): [number, number, number] {
  const n = parseInt(colour.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function ProbGrid({
  probs,
  colour,
  marked,
  selected,
  onPick,
  ariaLabel,
}: {
  /** One probability per message, length 676; null draws an empty grid. */
  probs: Float64Array | null;
  colour: string;
  /** Messages to outline (the named words). */
  marked: number[];
  /** A cell to ring in yellow. */
  selected?: number | null;
  onPick?: (m: number) => void;
  ariaLabel: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const { cell, grid, left, top } = layout(width, height);
      const [r, g, b] = rgb(colour);
      const font = `${Math.min(10, cell)}px ui-monospace, monospace`;
      for (let i = 0; i < 26; i++) {
        const ch = String.fromCharCode(65 + i);
        if (cell >= 9 || i % 2 === 0) {
          label(ctx, ch, left + i * cell + cell / 2, top - 6, INK.dim, 'center', font);
          label(ctx, ch, left - 7, top + i * cell + cell / 2, INK.dim, 'center', font);
        }
      }
      for (let m = 0; m < TOY_SIZE; m++) {
        const x = left + (m % 26) * cell;
        const y = top + Math.floor(m / 26) * cell;
        const p = probs ? probs[m] : 0;
        if (p > 0) {
          const t = Math.max(0, Math.min(1, (Math.log10(p) - LOG_FLOOR) / -LOG_FLOOR));
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.12 + 0.88 * t})`;
          ctx.fillRect(x, y, cell - 1, cell - 1);
        } else {
          ctx.fillStyle = INK.panel;
          ctx.fillRect(x, y, cell - 1, cell - 1);
        }
      }
      ctx.lineWidth = 1.5;
      for (const m of marked) {
        ctx.strokeStyle = INK.measured;
        ctx.strokeRect(left + (m % 26) * cell - 0.5, top + Math.floor(m / 26) * cell - 0.5, cell, cell);
      }
      if (selected !== null && selected !== undefined) {
        ctx.strokeStyle = INK.changed;
        ctx.lineWidth = 2;
        const x = left + (selected % 26) * cell;
        const y = top + Math.floor(selected / 26) * cell;
        ctx.strokeRect(x - 2, y - 2, cell + 3, cell + 3);
      }
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(left - 1, top - 1, grid + 1, grid + 1);
    },
    [probs, colour, marked, selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onPick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { cell, left, top } = layout(rect.width, rect.height);
    const [px, py] = pointerPos(e);
    const col = Math.floor((px - left) / cell);
    const row = Math.floor((py - top) / cell);
    if (col >= 0 && col < 26 && row >= 0 && row < 26) onPick(row * 26 + col);
  };

  return (
    <canvas
      ref={ref}
      className={`h-[290px] w-full bg-background ${onPick ? 'cursor-pointer' : ''}`}
      onPointerDown={onPick ? pick : undefined}
      role="img"
      aria-label={ariaLabel}
    />
  );
}

