'use client';

import { useCallback, useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import type { Gas } from '@/lib/thermo/gas';
import { INK, disc, heatColour, label } from '../shared/canvas';

/** Small pieces shared by the three "Heat and Work" demos. */

/** A counter that changes when `redraw` is called, for pictures driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** Do `step(h)` in short slices until dt is used up or this frame's share of time is, so a hot gas slows the picture rather than freezing it. */
export function inSlices(dt: number, step: (h: number) => void, slice = 0.004, budgetMs = 9): void {
  const stop = performance.now() + budgetMs;
  let left = dt;
  while (left > 1e-9 && performance.now() < stop) {
    const h = Math.min(slice, left);
    step(h);
    left -= h;
  }
}

/** The speed drawn as full red: a gas at T = 1 is pale blue, at T = 4 orange. */
const FULL_RED = 3.1;
export const speedColour = (vx: number, vy: number) => heatColour(Math.hypot(vx, vy) / FULL_RED);

/** A gas in a box whose lower left corner is at (left, bottom) on the canvas. */
export function drawGas(ctx: CanvasRenderingContext2D, gas: Gas, left: number, bottom: number, scale: number): void {
  for (let i = 0; i < gas.n; i++) {
    disc(ctx, left + gas.x[i] * scale, bottom - gas.y[i] * scale, Math.max(1.6, gas.r[i] * scale), speedColour(gas.vx[i], gas.vy[i]));
  }
}

export function line(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export interface SignedBar {
  name: string;
  value: number;
  colour: string;
}

/** Horizontal bars from a zero line in the middle, one per row of 24 px, all to the scale `max`. */
export function drawSignedBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  bars: SignedBar[],
  max: number,
  format: (v: number) => string,
): void {
  const names = 104;
  const values = 64;
  const span = Math.max(20, width - names - values);
  const zero = x + names + span / 2;
  bars.forEach((bar, i) => {
    const top = y + i * 24;
    label(ctx, bar.name, x, top + 8, bar.colour, 'left');
    ctx.fillStyle = INK.grid;
    ctx.fillRect(x + names, top + 1, span, 14);
    const length = max > 0 ? (Math.max(-1, Math.min(1, bar.value / max)) * span) / 2 : 0;
    ctx.fillStyle = bar.colour;
    ctx.fillRect(Math.min(zero, zero + length), top + 1, Math.abs(length), 14);
    label(ctx, format(bar.value), x + width, top + 8, bar.colour, 'right');
  });
  line(ctx, zero, y - 3, zero, y + bars.length * 24 - 6, INK.axis, 1);
}

/** A number with an explicit sign, for accounts. */
export const signed = (v: number, decimals: number) =>
  `${v > 0 && Number(v.toFixed(decimals)) !== 0 ? '+' : ''}${fixed(v, decimals)}`;
