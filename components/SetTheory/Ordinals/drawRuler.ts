'use client';

import { markLevel, ordinalText, type RulerLayout, type Tick } from '@/lib/set-theory/well-orders';
import { compare, type Ordinal } from '@/lib/set-theory/ordinals';
import { INK, label } from '../shared/canvas';

/**
 * Draw an ordinal ruler laid out by `layout`: a base line, one matchstick per point (0 tallest, then
 * limits by their last exponent, successors shortest, all shrinking deep inside a run), brackets
 * under the marked copies of a product, and labels at the positions with the most room.
 */
export interface RulerStyle {
  /** y of the base line. */
  y: number;
  /** Height of the tallest mark. */
  height: number;
  colour: (tick: Tick) => string;
  /** Colour of the copy brackets. */
  bracketColour?: string;
  /** Draw position labels under the line. */
  labels?: boolean;
  /** Label text for a tick (defaults to its position); null leaves it unlabelled. */
  labelText?: (tick: Tick) => string | null;
  /** Colour of a tick's label. */
  labelColour?: (tick: Tick) => string;
  font?: string;
}

export function tickHeight(t: Tick, height: number): number {
  const level = markLevel(t.pos);
  return height * Math.min(1, 0.32 + 0.14 * level) * (0.4 + 0.6 * t.scale);
}

export function drawRuler(ctx: CanvasRenderingContext2D, lay: RulerLayout, x0: number, x1: number, style: RulerStyle): void {
  const { y, height } = style;
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y + 0.5);
  ctx.lineTo(x1, y + 0.5);
  ctx.stroke();

  if (style.bracketColour) {
    ctx.strokeStyle = style.bracketColour;
    ctx.lineWidth = 1.5;
    for (const b of lay.brackets) {
      const l = b.x0 + 1;
      const r = Math.max(l + 1, b.x1 - 2);
      ctx.beginPath();
      ctx.moveTo(l, y + 4);
      ctx.lineTo(l, y + 7);
      ctx.lineTo(r, y + 7);
      ctx.lineTo(r, y + 4);
      ctx.stroke();
    }
  }

  for (const t of lay.ticks) {
    const h = tickHeight(t, height);
    ctx.strokeStyle = style.colour(t);
    ctx.lineWidth = markLevel(t.pos) > 0 ? 2 : 1.25;
    ctx.beginPath();
    ctx.moveTo(t.x + 0.5, y);
    ctx.lineTo(t.x + 0.5, y - h);
    ctx.stroke();
  }

  if (style.labels) drawLabels(ctx, lay.ticks, style);
  ctx.restore();
}

/** Greedy labels: limits first (the larger the last exponent, the sooner), then the rest, left to right. */
function drawLabels(ctx: CanvasRenderingContext2D, ticks: Tick[], style: RulerStyle): void {
  const text = style.labelText ?? ((t: Tick) => ordinalText(t.pos, 2));
  const order = ticks
    .map((t, i) => ({ t, i, level: markLevel(t.pos) }))
    .sort((a, b) => b.level - a.level || a.i - b.i);
  const taken: [number, number][] = [];
  const font = style.font ?? '11px ui-sans-serif, system-ui, sans-serif';
  ctx.font = font;
  let placed = 0;
  for (const { t } of order) {
    const s = text(t);
    if (!s) continue;
    const w = ctx.measureText(s.replace(/[_^{}()]/g, '')).width + 8;
    const l = t.x - w / 2;
    const r = t.x + w / 2;
    if (taken.some(([a, b]) => l < b && r > a)) continue;
    taken.push([l, r]);
    label(ctx, s, t.x, style.y + 18, style.labelColour ? style.labelColour(t) : INK.dim, 'center', font);
    if (++placed > 60) break;
  }
}

/** The tick nearest to x (within `reach` pixels), or null. */
export function nearestTick(ticks: Tick[], x: number, reach = 14): Tick | null {
  let best: Tick | null = null;
  let bestD = reach;
  for (const t of ticks) {
    const d = Math.abs(t.x - x) - markLevel(t.pos) * 0.4;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/** The last tick at or before position a (for marking a position too deep in a run to have its own mark). */
export function tickAtOrBefore(ticks: Tick[], a: Ordinal): Tick | null {
  let lo = 0;
  let hi = ticks.length - 1;
  let found: Tick | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (compare(ticks[mid].pos, a) <= 0) {
      found = ticks[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}
