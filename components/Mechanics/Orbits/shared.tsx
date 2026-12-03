'use client';

import React, { useCallback, useState } from 'react';
import { ActionButton, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import type { OrbitKind } from '@/lib/mechanics/orbits';
import type { Vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label } from '../shared/canvas';

/** Small pieces shared by the three "Gravity and Orbits" demos. */

export const DEG = Math.PI / 180;

export const clamp = (value: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, value));

/** Colours for the kinds of orbit, which are not in the module's colour code. */
export const ORBIT_INK: Record<OrbitKind | 'lands' | 'other', string> = {
  lands: '#94a3b8',
  circle: '#f8fafc',
  ellipse: INK.body,
  parabola: INK.other,
  hyperbola: '#f472b6',
  other: '#c4b5fd',
};

/** Colours of the Sun and planets, for recognising them. */
export const BODY_INK: Record<string, string> = {
  Sun: '#fde047',
  Mercury: '#cbd5e1',
  Venus: '#fcd34d',
  Earth: '#60a5fa',
  Mars: '#f87171',
  Jupiter: '#d6a574',
  Saturn: '#eab308',
  Uranus: '#67e8f9',
  Neptune: '#818cf8',
};

/** Returns a counter that changes when `redraw` is called, for readouts driven by a simulation held in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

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

const RATES = [
  { value: 0.25, label: '¼×' },
  { value: 1, label: '1×' },
  { value: 4, label: '4×' },
];

/** Play / Pause, Step and a speed switch, with room for the demo's own buttons in front. */
export function SimButtons({
  running,
  onToggle,
  onStep,
  rate,
  onRate,
  children,
}: {
  running: boolean;
  onToggle: () => void;
  onStep: () => void;
  rate?: number;
  onRate?: (rate: number) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
      <ActionButton onClick={onToggle}>{running ? 'Pause' : 'Play'}</ActionButton>
      <ActionButton onClick={onStep} disabled={running}>
        Step
      </ActionButton>
      {onRate && <OptionGroup options={RATES} value={rate ?? 1} onValueChange={onRate} aria-label="Playback speed" />}
    </div>
  );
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

/** Maps positions (y up) to pixels. */
export interface View {
  cx: number;
  cy: number;
  scale: number;
}

export const toX = (view: View, p: Vec2) => view.cx + p.x * view.scale;
export const toY = (view: View, p: Vec2) => view.cy - p.y * view.scale;

/** Stroke a path through positions; a null lifts the pen. */
export function strokePath(
  ctx: CanvasRenderingContext2D,
  view: View,
  points: ArrayLike<Vec2 | null>,
  colour: string,
  width = 1.5,
  dash: number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (!p) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(toX(view, p), toY(view, p));
    else ctx.moveTo(toX(view, p), toY(view, p));
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** A vector drawn on a body with its name just beyond the tip. (dx, dy) in screen pixels, capped at `limit`. */
export function namedArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  colour: string,
  text: string,
  width = 2,
  limit = 110,
): void {
  const length = Math.hypot(dx, dy);
  const f = length > limit ? limit / length : 1;
  arrow(ctx, x, y, dx * f, dy * f, colour, width);
  if (length < 5 || !text) return;
  const ux = dx / length;
  const uy = dy / length;
  const align: CanvasTextAlign = ux > 0.4 ? 'left' : ux < -0.4 ? 'right' : 'center';
  label(ctx, text, x + dx * f + ux * 7, y + dy * f + uy * 11, colour, align);
}

/** The Sun: a glowing disc. */
export function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, r = 7): void {
  const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  disc(ctx, x, y, r * 3.2, 'transparent');
  ctx.fillStyle = glow;
  ctx.fill();
  disc(ctx, x, y, r, BODY_INK.Sun);
}

/**
 * Signed horizontal bars about a common zero, one per 34 px row, with the
 * value printed beside the name. Used for energies, which are negative when bound.
 */
export function drawSignedBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  bars: { name: string; value: number; colour: string }[],
  scale: number,
  unit: string,
  decimals: number,
): void {
  const zero = x + width / 2;
  const rows = bars.length * 34;
  bars.forEach((bar, i) => {
    const top = y + i * 34;
    label(ctx, bar.name, x, top + 6, bar.colour);
    label(ctx, `${fixed(bar.value, decimals)} ${unit}`, x + width, top + 6, bar.colour, 'right');
    ctx.fillStyle = INK.grid;
    ctx.fillRect(x, top + 15, width, 11);
    const length = clamp(bar.value / scale, -1, 1) * (width / 2);
    ctx.fillStyle = bar.colour;
    ctx.fillRect(Math.min(zero, zero + length), top + 15, Math.abs(length), 11);
  });
  line(ctx, zero, y + 12, zero, y + rows - 2, INK.text, 1);
  label(ctx, '0', zero, y + rows + 6, INK.dim, 'center');
}
