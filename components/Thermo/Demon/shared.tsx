'use client';

import { INK, label } from '../shared/canvas';
import { line } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';

/** Small pieces shared by the three "Maxwell’s Demon" demos. */

/** What has been written in a notebook, and erasing it. */
export const NOTE = INK.other;

/** A vertical thermometer whose bulb is at (x, bottom), reading `value` out of `most`. */
export function thermometer(ctx: CanvasRenderingContext2D, x: number, bottom: number, height: number, value: number, most: number, colour: string): void {
  const level = Math.max(0, Math.min(1, value / most)) * (height - 12);
  ctx.fillStyle = INK.grid;
  ctx.fillRect(x - 3, bottom - height, 6, height);
  ctx.fillStyle = colour;
  ctx.fillRect(x - 3, bottom - 8 - level, 6, level + 4);
  ctx.beginPath();
  ctx.arc(x, bottom - 4, 6, 0, 2 * Math.PI);
  ctx.fill();
}

/** A row of recorded bits, the latest at the right-hand end. */
export function drawTape(ctx: CanvasRenderingContext2D, bits: number[], x: number, y: number, width: number, size: number): void {
  const room = Math.max(1, Math.floor(width / size));
  const shown = bits.slice(-room);
  ctx.strokeStyle = INK.grid;
  ctx.strokeRect(x, y, room * size, size);
  shown.forEach((bit, i) => {
    ctx.fillStyle = NOTE;
    ctx.globalAlpha = bit ? 0.95 : 0.18;
    ctx.fillRect(x + i * size + 1, y + 1, size - 2, size - 2);
  });
  ctx.globalAlpha = 1;
}

/** A wall seen edge on, with a doorway in it, and the door shut or open. */
export function drawDoorway(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  bottom: number,
  doorTop: number,
  doorBottom: number,
  open: boolean,
): void {
  line(ctx, x, top, x, doorTop, INK.measured, 3);
  line(ctx, x, doorBottom, x, bottom, INK.measured, 3);
  if (open) {
    line(ctx, x, doorTop, x + 9, doorTop + 4, INK.accent, 3);
    line(ctx, x, doorBottom, x + 9, doorBottom - 4, INK.accent, 3);
  } else {
    line(ctx, x, doorTop, x, doorBottom, INK.accent, 4);
  }
}

/** Horizontal bars from a zero line, one per row, sharing a scale. */
export function drawLedger(
  ctx: CanvasRenderingContext2D,
  rows: { name: string; value: number; colour: string }[],
  x: number,
  y: number,
  width: number,
  rowHeight: number,
  lo: number,
  hi: number,
  format: (v: number) => string,
): void {
  const at = (v: number) => x + ((v - lo) / (hi - lo)) * width;
  rows.forEach((row, i) => {
    const top = y + i * rowHeight;
    label(ctx, row.name, x, top + 7, INK.dim, 'left', SMALL);
    label(ctx, format(row.value), x + width, top + 7, row.colour, 'right', SMALL);
    ctx.fillStyle = INK.panel;
    ctx.fillRect(x, top + 15, width, rowHeight - 24);
    ctx.fillStyle = row.colour;
    ctx.fillRect(Math.min(at(0), at(row.value)), top + 15, Math.abs(at(row.value) - at(0)), rowHeight - 24);
    line(ctx, at(0), top + 13, at(0), top + rowHeight - 7, INK.axis, 1.25);
  });
}
