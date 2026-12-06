'use client';

/**
 * Small x–y chart helpers shared by the reserve-price, multi-unit, spectrum,
 * VCG and ad-auction demos: a plot box with an x range as well as a y range,
 * axis ticks on both sides, polylines through (x, y) points and markers.
 */
import { drawScreenText } from '@/components/Calculus/shared/plot';
import { TINY, type Box } from '@/components/EmergentEconomies/shared/sim';
import { INK } from '../shared/ink';

export interface XY {
  box: Box;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  sx: (x: number) => number;
  sy: (y: number) => number;
}

export function xy(box: Box, x0: number, x1: number, y0: number, y1: number): XY {
  const dx = x1 - x0 || 1;
  const dy = y1 - y0 || 1;
  return {
    box,
    x0,
    x1,
    y0,
    y1,
    sx: (x) => box.x + ((x - x0) / dx) * box.w,
    sy: (y) => box.y + box.h - ((y - y0) / dy) * box.h,
  };
}

/** Grid lines and labels on both axes. */
export function axes(
  ctx: CanvasRenderingContext2D,
  p: XY,
  xs: readonly number[],
  ys: readonly number[],
  fx: (v: number) => string,
  fy: (v: number) => string,
  { xLabel, yLabel }: { xLabel?: string; yLabel?: string } = {}
) {
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const y of ys) {
    const py = Math.round(p.sy(y)) + 0.5;
    ctx.moveTo(p.box.x, py);
    ctx.lineTo(p.box.x + p.box.w, py);
  }
  for (const x of xs) {
    const px = Math.round(p.sx(x)) + 0.5;
    ctx.moveTo(px, p.box.y);
    ctx.lineTo(px, p.box.y + p.box.h);
  }
  ctx.stroke();
  for (const y of ys) drawScreenText(ctx, fy(y), p.box.x - 4, p.sy(y), { color: INK.muted, align: 'right', baseline: 'middle', font: TINY });
  for (const x of xs) drawScreenText(ctx, fx(x), p.sx(x), p.box.y + p.box.h + 3, { color: INK.muted, align: 'center', baseline: 'top', font: TINY });
  if (xLabel) drawScreenText(ctx, xLabel, p.box.x + p.box.w, p.box.y + p.box.h + 15, { color: INK.muted, align: 'right', baseline: 'top', font: TINY });
  if (yLabel) drawScreenText(ctx, yLabel, p.box.x + 4, p.box.y + 2, { color: INK.muted, align: 'left', baseline: 'top', font: TINY });
}

/** A polyline through points, clipped to the box. Non-finite y values break the line. */
export function line(
  ctx: CanvasRenderingContext2D,
  p: XY,
  pts: readonly (readonly [number, number])[],
  color: string,
  { width = 2, dash, fill }: { width?: number; dash?: number[]; fill?: string } = {}
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.box.x, p.box.y - 2, p.box.w, p.box.h + 4);
  ctx.clip();
  const clampY = (y: number) => Math.max(p.box.y - 2, Math.min(p.box.y + p.box.h + 2, p.sy(y)));
  if (fill && pts.length > 1) {
    ctx.beginPath();
    ctx.moveTo(p.sx(pts[0][0]), p.sy(Math.max(p.y0, 0)));
    for (const [x, y] of pts) if (Number.isFinite(y)) ctx.lineTo(p.sx(x), clampY(y));
    ctx.lineTo(p.sx(pts[pts.length - 1][0]), p.sy(Math.max(p.y0, 0)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.beginPath();
  let started = false;
  for (const [x, y] of pts) {
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(p.sx(x), clampY(y));
    else ctx.moveTo(p.sx(x), clampY(y));
    started = true;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.stroke();
  ctx.restore();
}

/** A vertical dashed marker with an optional label at its top. */
export function vMarker(ctx: CanvasRenderingContext2D, p: XY, x: number, color: string, text?: string, align: CanvasTextAlign = 'left') {
  const px = p.sx(x);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(px, p.box.y);
  ctx.lineTo(px, p.box.y + p.box.h);
  ctx.stroke();
  ctx.setLineDash([]);
  if (text) drawScreenText(ctx, text, px + (align === 'left' ? 4 : align === 'right' ? -4 : 0), p.box.y + 2, { color, align, font: TINY });
}

/** A filled dot. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, stroke?: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** Evenly spaced tick values from lo to hi inclusive. */
export function ticks(lo: number, hi: number, count: number): number[] {
  return Array.from({ length: count + 1 }, (_, i) => lo + ((hi - lo) * i) / count);
}

/** A row of legend swatches, laid out left to right, wrapping when it runs out of width. */
export function legend(ctx: CanvasRenderingContext2D, x: number, y: number, maxW: number, items: readonly [string, string][]) {
  let cx = x;
  let cy = y;
  ctx.font = TINY;
  for (const [color, text] of items) {
    const w = ctx.measureText(text).width + 22;
    if (cx + w > x + maxW && cx > x) {
      cx = x;
      cy += 14;
    }
    ctx.fillStyle = color;
    ctx.fillRect(cx, cy + 3, 10, 6);
    drawScreenText(ctx, text, cx + 14, cy, { color: INK.text, font: TINY });
    cx += w;
  }
  return cy + 14;
}

/** Round tick values (multiples of 1, 2 or 5 × a power of ten) covering lo..hi, at most about `maxCount` of them. */
export function niceTicks(lo: number, hi: number, maxCount = 5): number[] {
  const span = Math.max(1e-12, hi - lo);
  const raw = span / Math.max(1, maxCount);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v / step) * step);
  return out;
}

/** Plain text with no dark halo, for dark labels drawn on top of coloured fills. */
export function fillLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { color, font, align = 'center', baseline = 'middle' }: { color: string; font: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline }
) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
