'use client';

import React, { useCallback, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { INK, arrow, label, useAnimationLoop } from '../shared/canvas';

/** Small pieces shared by the three "Rotation and Angular Momentum" demos. */

/** Physics time step for the simulations in this lesson, s. */
const STEP = 1 / 240;

export const DEG = Math.PI / 180;

export const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

/**
 * Drive a simulation held in refs: `step(h)` is called with the fixed time
 * step as many times as the elapsed frame time needs (times `speed`), then
 * the component re-renders. Returns the render tick and a function that
 * advances by a given time, for a Step button.
 */
export function useSimulation(step: (h: number) => void, running: boolean, speed = 1, h = STEP) {
  const [tick, setTick] = useState(0);
  const clock = useRef(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  const advance = (dt: number) => {
    clock.current += dt * speed;
    let guard = 0;
    while (clock.current >= h && guard++ < 400) {
      clock.current -= h;
      step(h);
    }
    redraw();
  };
  useAnimationLoop(advance, running);
  return { tick, advance, redraw };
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
  children,
}: {
  running: boolean;
  onToggle: () => void;
  onStep: () => void;
  onReset: () => void;
  slow?: boolean;
  onSlow?: (slow: boolean) => void;
  resetLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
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

/** A vector drawn on a body with its name just beyond the tip. (dx, dy) in screen pixels. */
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

/** Shrink a screen vector to at most `limit` pixels long, keeping its direction. */
export function capLength(dx: number, dy: number, limit: number): [number, number] {
  const length = Math.hypot(dx, dy);
  return length > limit ? [(dx / length) * limit, (dy / length) * limit] : [dx, dy];
}

/**
 * A curved arrow for a torque or a sense of rotation: an arc of radius
 * `radius` about (x, y) starting at screen angle `start` and turning through
 * `sweep` radians. Positive sweep is anticlockwise as seen on screen.
 */
export function arcArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  start: number,
  sweep: number,
  colour: string,
  width = 2,
): void {
  if (Math.abs(sweep) < 0.02) return;
  // Canvas angles run clockwise because y points down, so anticlockwise on screen is a negative canvas angle.
  const a0 = -start;
  const a1 = -(start + sweep);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, radius, a0, a1, sweep > 0);
  ctx.stroke();
  const tipX = x + radius * Math.cos(a1);
  const tipY = y + radius * Math.sin(a1);
  // Direction of travel at the tip.
  const sense = sweep > 0 ? -1 : 1;
  const tx = -Math.sin(a1) * sense;
  const ty = Math.cos(a1) * sense;
  const head = Math.min(9, 4 + width * 2);
  ctx.beginPath();
  ctx.moveTo(tipX + tx * head * 0.5, tipY + ty * head * 0.5);
  ctx.lineTo(tipX - tx * head * 0.6 - ty * head * 0.55, tipY - ty * head * 0.6 + tx * head * 0.55);
  ctx.lineTo(tipX - tx * head * 0.6 + ty * head * 0.55, tipY - ty * head * 0.6 - tx * head * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A dashed straight line in screen pixels. */
export function dashed(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1.5,
  pattern: number[] = [6, 4],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(pattern);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** A stroked circle. */
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 1.5, pattern: number[] = []): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(pattern);
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A horizontal stack of labelled energy bars, drawn upward from a baseline. */
export function energyBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseline: number,
  height: number,
  scale: number,
  bars: { value: number; colour: string; name: string }[],
  barWidth = 22,
  gap = 14,
): void {
  bars.forEach((bar, i) => {
    const bx = x + i * (barWidth + gap);
    const h = clamp((bar.value / scale) * height, 0, height);
    ctx.fillStyle = INK.panel;
    ctx.fillRect(bx, baseline - height, barWidth, height);
    ctx.fillStyle = bar.colour;
    ctx.fillRect(bx, baseline - h, barWidth, h);
    label(ctx, bar.name, bx + barWidth / 2, baseline + 10, bar.colour, 'center');
  });
}
