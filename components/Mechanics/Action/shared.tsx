'use client';

import React, { useCallback, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { INK, type makePlot } from '../shared/canvas';

/** Small pieces shared by the three "Principle of Least Action" demos. */

export const DEG = Math.PI / 180;

export const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

type Plot = ReturnType<typeof makePlot>;

/** Returns a counter that changes when `redraw` is called, for readouts driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** Turns elapsed time into a whole number of fixed physics steps, carrying the remainder. */
export function useStepBudget(h: number): (elapsed: number) => number {
  const carry = useRef(0);
  return (elapsed) => {
    carry.current += elapsed;
    const steps = Math.floor(carry.current / h);
    carry.current -= steps * h;
    return steps;
  };
}

export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

export function Key({ colour, dashed = false, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="inline-block w-5" style={{ borderTop: `${dashed ? '2px dashed' : '3px solid'} ${colour}` }} />
      {children}
    </span>
  );
}

/** Play / Pause, Step and a slow-motion switch, with room for the demo's own buttons in front. */
export function SimButtons({
  running,
  onToggle,
  onStep,
  slow,
  onSlow,
  children,
}: {
  running: boolean;
  onToggle: () => void;
  onStep?: () => void;
  slow?: boolean;
  onSlow?: (slow: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
      <ActionButton onClick={onToggle}>{running ? 'Pause' : 'Play'}</ActionButton>
      {onStep && (
        <ActionButton onClick={onStep} disabled={running}>
          Step
        </ActionButton>
      )}
      {onSlow && (
        <ToggleButton pressed={!!slow} onPressedChange={onSlow}>
          Slow motion ¼×
        </ToggleButton>
      )}
    </div>
  );
}

/** A straight line in pixel coordinates, optionally dashed. */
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

/** Stroke a polyline given in pixel coordinates. */
export function polyline(
  ctx: CanvasRenderingContext2D,
  points: ArrayLike<[number, number]>,
  colour: string,
  width = 2,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    if (i === 0) ctx.moveTo(points[i][0], points[i][1]);
    else ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.stroke();
  ctx.restore();
}

/** A curve in chart coordinates, clipped to the chart and leaving its frame alone. */
export function plotCurve(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  points: [number, number][],
  colour: string,
  width = 2,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  polyline(ctx, points.map(([x, y]): [number, number] => [plot.x(x), plot.y(y)]), colour, width, dash);
  ctx.restore();
}

/** A circle outline in pixel coordinates. */
export function ring(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colour: string,
  width = 1,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A draggable handle: a filled dot with a pale rim. */
export function handle(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string = INK.accent, r = 7): void {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.strokeStyle = INK.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
