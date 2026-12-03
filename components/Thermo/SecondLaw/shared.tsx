'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { sig } from '@/components/QFT/Vacuum/plot';
import { INK, label, type makePlot, pointerPos } from '../shared/canvas';

/** Small pieces shared by the three "Temperature and the Second Law" demos. */

type Plot = ReturnType<typeof makePlot>;

/** A counter that changes when `redraw` is called, for pictures driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** Pointer handlers that report every position of a drag, in CSS pixels. */
export function useDrag(onDrag: (x: number, y: number) => void, onStart?: (x: number, y: number) => void) {
  const held = useRef(false);
  const at = (e: React.PointerEvent<HTMLCanvasElement>) => pointerPos(e);
  return {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      held.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      const [x, y] = at(e);
      onStart?.(x, y);
      onDrag(x, y);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (held.current) onDrag(...at(e));
    },
    onPointerUp: () => {
      held.current = false;
    },
    onPointerCancel: () => {
      held.current = false;
    },
  };
}

/** A temperature in quanta per k, which may be infinite or negative. */
export function temperatureText(T: number): string {
  return Number.isFinite(T) ? sig(T, 3) : '±∞';
}

/** A number with an explicit plus or a true minus sign. */
export function signedSig(v: number, digits = 3): string {
  return `${v > 0 ? '+' : ''}${sig(v, digits)}`;
}

/** The tangent to a curve at (x, y), clipped to the plot, with the point on top. */
export function drawTangent(ctx: CanvasRenderingContext2D, plot: Plot, x: number, y: number, slope: number, reach: number, colour: string): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.moveTo(plot.x(x - reach), plot.y(y - slope * reach));
  ctx.lineTo(plot.x(x + reach), plot.y(y + slope * reach));
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = INK.measured;
  ctx.beginPath();
  ctx.arc(plot.x(x), plot.y(y), 5, 0, 2 * Math.PI);
  ctx.fill();
}

/** Quanta stacked on the oscillators of a solid, as many columns as there are units, with the tallest at `tallest`. */
export function drawQuanta(
  ctx: CanvasRenderingContext2D,
  quanta: ArrayLike<number>,
  from: number,
  n: number,
  x: number,
  y: number,
  width: number,
  height: number,
  tallest: number,
  colour: string,
): void {
  const pitch = width / n;
  const unit = height / tallest;
  ctx.fillStyle = INK.grid;
  ctx.fillRect(x, y + height, width, 1.5);
  ctx.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < quanta[from + i]; k++) {
      ctx.fillRect(x + i * pitch + pitch * 0.12, y + height - (k + 1) * unit + unit * 0.12, Math.max(1, pitch * 0.76), Math.max(1, unit * 0.76));
    }
  }
}

/** Text set small enough for phones. */
export const SMALL = '11px ui-sans-serif, system-ui, sans-serif';

/** A heading inside a chart, at its top edge. */
export function title(ctx: CanvasRenderingContext2D, plot: Plot, text: string, colour: string = INK.text): void {
  label(ctx, text, plot.left + 8, plot.top + 11, colour, 'left');
}

/** The two gases of the mixing demos. These colours say only which is which. */
export const GAS_A = INK.other;
export const GAS_B = INK.energy;
