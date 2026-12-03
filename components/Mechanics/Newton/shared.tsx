'use client';

import React, { useCallback, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { INK, arrow, label } from '../shared/canvas';

/** Small pieces shared by the three "Force and Newton's Laws" demos. */

/** Physics time step for every simulation in this lesson, s. */
export const STEP = 1 / 240;

export const DEG = Math.PI / 180;

/** Returns a function that forces a re-render, for readouts driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** A row of colour keys under a canvas. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

export function Key({ colour, dashed = false, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className="inline-block w-5"
        style={{ borderTop: `${dashed ? '2px dashed' : '3px solid'} ${colour}` }}
      />
      {children}
    </span>
  );
}

/** Play / Pause, Step, Reset and an optional slow-motion switch. */
export function SimButtons({
  running,
  onToggle,
  onStep,
  onReset,
  slow,
  onSlow,
  resetLabel = 'Reset',
}: {
  running: boolean;
  onToggle: () => void;
  onStep: () => void;
  onReset: () => void;
  slow?: boolean;
  onSlow?: (slow: boolean) => void;
  resetLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton onClick={onToggle} primary={!running}>
        {running ? 'Pause' : 'Play'}
      </ActionButton>
      <ActionButton onClick={onStep} disabled={running}>
        Step
      </ActionButton>
      <ActionButton onClick={onReset}>{resetLabel}</ActionButton>
      {onSlow && (
        <ToggleButton pressed={!!slow} onPressedChange={onSlow}>
          Slow motion ¼×
        </ToggleButton>
      )}
    </div>
  );
}

/**
 * A vector drawn on a body with its name at the tip. (dx, dy) are in screen
 * pixels; the name is placed just beyond the arrowhead.
 */
export function namedArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  colour: string,
  text: string,
  width = 2,
): void {
  arrow(ctx, x, y, dx, dy, colour, width);
  const length = Math.hypot(dx, dy);
  if (length < 3 || !text) return;
  const ux = dx / length;
  const uy = dy / length;
  const align: CanvasTextAlign = ux > 0.4 ? 'left' : ux < -0.4 ? 'right' : 'center';
  label(ctx, text, x + dx + ux * 7, y + dy + uy * 11, colour, align);
}

/** Hatched ground below a line from (x0, y) to (x1, y). */
export function ground(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, offset = 0): void {
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const shift = ((offset % 14) + 14) % 14;
  for (let x = x0 - 14 - shift; x < x1 + 14; x += 14) {
    ctx.moveTo(Math.max(x0, Math.min(x1, x + 8)), y + 1);
    ctx.lineTo(Math.max(x0, Math.min(x1, x)), y + 9);
  }
  ctx.stroke();
  ctx.restore();
}

/** A rounded rectangle path. */
export function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A solid body: a filled, outlined rounded box with a caption in the middle. */
export function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  fill: string,
  caption?: string,
): void {
  ctx.save();
  roundedRect(ctx, x, y, w, h, Math.min(5, w / 4, h / 4));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  if (caption) label(ctx, caption, x + w / 2, y + h / 2, INK.text, 'center');
}

/** Clamp the drawn length of a vector component so it stays on the canvas. */
export function clampLength(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}
