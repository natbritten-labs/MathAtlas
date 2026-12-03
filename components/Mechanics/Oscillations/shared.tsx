'use client';

import React, { useCallback, useRef, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { INK, label } from '../shared/canvas';

/** Small pieces shared by the three "Oscillations and Resonance" demos. */

export const DEG = Math.PI / 180;

export const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

/** Colours for the two normal-mode coordinates, which are not in the module's colour code. */
export const MODE_INK = { together: '#e2e8f0', mirror: '#f472b6' };

/** Returns a counter that changes when `redraw` is called, for readouts driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/**
 * Turns the time since the last frame into a whole number of fixed physics
 * steps, carrying the remainder so no simulated time is lost or invented.
 */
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

/** Play / Pause, Step, an optional reset and an optional slow-motion switch. */
export function SimButtons({
  running,
  onToggle,
  onStep,
  onReset,
  resetLabel = 'Reset',
  slow,
  onSlow,
  children,
}: {
  running: boolean;
  onToggle: () => void;
  onStep: () => void;
  onReset?: () => void;
  resetLabel?: string;
  slow?: boolean;
  onSlow?: (slow: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton onClick={onToggle} primary={!running}>
        {running ? 'Pause' : 'Play'}
      </ActionButton>
      <ActionButton onClick={onStep} disabled={running}>
        Step
      </ActionButton>
      {onReset && <ActionButton onClick={onReset}>{resetLabel}</ActionButton>}
      {onSlow && (
        <ToggleButton pressed={!!slow} onPressedChange={onSlow}>
          Slow motion ¼×
        </ToggleButton>
      )}
      {children}
    </div>
  );
}

export interface Shown {
  force: boolean;
  velocity: boolean;
  acceleration: boolean;
}

/** One switch for each vector drawn on the moving body. */
export function VectorToggles({ shown, onChange }: { shown: Shown; onChange: (shown: Shown) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span>Arrows</span>
      <ToggleButton pressed={shown.force} onPressedChange={(force) => onChange({ ...shown, force })} tone="rose">
        Force
      </ToggleButton>
      <ToggleButton pressed={shown.velocity} onPressedChange={(velocity) => onChange({ ...shown, velocity })} tone="blue">
        Velocity
      </ToggleButton>
      <ToggleButton
        pressed={shown.acceleration}
        onPressedChange={(acceleration) => onChange({ ...shown, acceleration })}
        tone="purple"
      >
        Acceleration
      </ToggleButton>
    </div>
  );
}

/** A coil spring drawn from (x0, y0) to (x1, y1). */
export function drawSpring(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  coils = 10,
  halfWidth = 7,
  colour: string = INK.text,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const lead = Math.min(8, length * 0.12);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + ux * lead, y0 + uy * lead);
  const n = coils * 2;
  for (let i = 0; i < n; i++) {
    const along = lead + ((length - 2 * lead) * (i + 0.5)) / n;
    const side = i % 2 ? halfWidth : -halfWidth;
    ctx.lineTo(x0 + ux * along - uy * side, y0 + uy * along + ux * side);
  }
  ctx.lineTo(x1 - ux * lead, y1 - uy * lead);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/** A rounded, filled, outlined box. */
export function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, fill: string): void {
  const r = Math.min(5, w / 4, h / 4);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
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

export interface Bar {
  name: string;
  value: number;
  colour: string;
}

/**
 * Horizontal energy bars, one per row (16 px each), sharing a scale of `max`.
 * The value is printed at the right with `decimals` places and the unit.
 */
export function drawBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  bars: Bar[],
  max: number,
  unit: string,
  decimals = 3,
  nameWidth = 62,
): void {
  const valueWidth = 70;
  const span = Math.max(10, width - nameWidth - valueWidth);
  bars.forEach((bar, i) => {
    const top = y + i * 16;
    label(ctx, bar.name, x, top + 6, INK.dim, 'left');
    ctx.fillStyle = INK.grid;
    ctx.fillRect(x + nameWidth, top + 1, span, 10);
    ctx.fillStyle = bar.colour;
    ctx.fillRect(x + nameWidth, top + 1, span * clamp(max > 0 ? bar.value / max : 0, 0, 1), 10);
    label(ctx, `${fixed(bar.value, decimals)} ${unit}`, x + width, top + 6, bar.colour, 'right');
  });
}

/** A rolling record of several quantities against time, for strip charts. */
export class Trace {
  t: number[] = [];
  values: number[][];
  constructor(
    channels: number,
    private capacity = 2400,
  ) {
    this.values = Array.from({ length: channels }, () => []);
  }
  push(t: number, ...sample: number[]): void {
    this.t.push(t);
    sample.forEach((v, i) => this.values[i].push(v));
    if (this.t.length > this.capacity * 1.25) {
      const drop = this.t.length - this.capacity;
      this.t.splice(0, drop);
      for (const channel of this.values) channel.splice(0, drop);
    }
  }
  clear(): void {
    this.t.length = 0;
    for (const channel of this.values) channel.length = 0;
  }
}

export interface Lane {
  channel: number;
  colour: string;
  /** The value drawn at the top of the lane; the bottom is −scale. */
  scale: number;
  name?: string;
  width?: number;
  dash?: number[];
}

/**
 * Draw channels of a trace against time in the box (x, y, w, h), covering
 * the `window` seconds ending at `tEnd`, with a zero line and second ticks.
 */
export function drawStrip(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  trace: Trace,
  tEnd: number,
  window: number,
  lanes: Lane[],
  options: { tick?: number; timeLabels?: boolean } = {},
): (t: number) => number {
  const t0 = Math.max(0, tEnd - window);
  const px = (t: number) => box.x + ((t - t0) / window) * box.w;
  const mid = box.y + box.h / 2;
  ctx.save();
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  const tick = options.tick ?? 1;
  ctx.beginPath();
  for (let t = Math.ceil(t0 / tick) * tick; t <= t0 + window + 1e-9; t += tick) {
    ctx.moveTo(px(t), box.y);
    ctx.lineTo(px(t), box.y + box.h);
  }
  ctx.moveTo(box.x, mid);
  ctx.lineTo(box.x + box.w, mid);
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  const n = trace.t.length;
  let first = 0;
  while (first < n && trace.t[first] < t0) first++;
  first = Math.max(0, first - 1);
  for (const lane of lanes) {
    const data = trace.values[lane.channel];
    ctx.strokeStyle = lane.colour;
    ctx.lineWidth = lane.width ?? 1.75;
    ctx.setLineDash(lane.dash ?? []);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = first; i < n; i++) {
      const y = mid - (data[i] / lane.scale) * (box.h / 2 - 3);
      if (i === first) ctx.moveTo(px(trace.t[i]), y);
      else ctx.lineTo(px(trace.t[i]), y);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (options.timeLabels !== false) {
    const every = tick * Math.max(1, Math.ceil(46 / ((tick / window) * box.w)));
    for (let t = Math.ceil(t0 / every) * every; t <= t0 + window + 1e-9; t += every) {
      label(ctx, `${fixed(t, every < 1 ? 1 : 0)} s`, px(t), box.y + box.h + 9, INK.dim, 'center');
    }
  }
  let nameX = box.x + 5;
  for (const lane of lanes) {
    if (!lane.name) continue;
    label(ctx, lane.name, nameX, box.y + 9, lane.colour, 'left');
    nameX += lane.name.length * 6.4 + 16;
  }
  return px;
}
