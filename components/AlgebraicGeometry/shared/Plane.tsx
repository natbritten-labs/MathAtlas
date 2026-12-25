'use client';

import React, { useRef } from 'react';
import { useCanvas } from '@/components/WavesAndOptics/shared/kit';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { cn } from '@/lib/utils';
import type { CurveTopology, View } from '@/lib/algebraic-geometry/curve';
import { strands } from '@/lib/algebraic-geometry/curve';
import { clipPath } from '@/lib/algebraic-geometry/clip';
import { clamp, INK, useSize } from './kit';

export interface Window {
  cx: number;
  cy: number;
  /** Half the shorter side, in units of the plane. */
  span: number;
}
export interface Frame {
  width: number;
  height: number;
  x: (v: number) => number;
  y: (v: number) => number;
  xInv: (px: number) => number;
  yInv: (py: number) => number;
  /** Pixels to one unit. */
  unit: number;
  view: View;
}
export function frameFor({ cx, cy, span }: Window, width: number, height: number): Frame {
  const unit = Math.min(width, height) / (2 * span);
  const x = (v: number) => width / 2 + (v - cx) * unit;
  const y = (v: number) => height / 2 - (v - cy) * unit;
  const xInv = (p: number) => cx + (p - width / 2) / unit;
  const yInv = (p: number) => cy - (p - height / 2) / unit;
  return { width, height, unit, x, y, xInv, yInv, view: { x0: xInv(0), x1: xInv(width), y0: yInv(height), y1: yInv(0) } };
}

export interface Handle {
  id: string;
  x: number;
  y: number;
  /** Read out by screen readers, as in "Point 3". */
  label: string;
  colour?: string;
  /** Shown beside the handle. */
  tag?: string;
  hollow?: boolean;
}

/**
 * A piece of the plane that fills its frame at every width, with points to drag on it. Handles are real
 * buttons, so they work with a finger, a mouse or the arrow keys. Where `onWindow` is given the plane
 * can also be moved and zoomed.
 */
export function Plane({
  window: win,
  onWindow,
  draw,
  deps,
  handles = [],
  onMove,
  onTap,
  label,
  className = 'aspect-square sm:aspect-[8/5]',
  grid = true,
  limits = [0.05, 200],
  children,
}: {
  window: Window;
  onWindow?: (w: Window) => void;
  draw: (ctx: CanvasRenderingContext2D, f: Frame) => void;
  deps: unknown[];
  handles?: Handle[];
  onMove?: (id: string, x: number, y: number) => void;
  onTap?: (x: number, y: number) => void;
  label: string;
  className?: string;
  grid?: boolean;
  limits?: [number, number];
  children?: React.ReactNode;
}) {
  const [box, size] = useSize<HTMLDivElement>();
  const frame = frameFor(win, size.width, size.height);
  const canvas = useCanvas(
    (ctx, w, h) => {
      const f = frameFor(win, w, h);
      if (grid) drawGrid(ctx, f);
      draw(ctx, f);
    },
    [win.cx, win.cy, win.span, grid, ...deps],
  );
  const zoom = (factor: number, px = size.width / 2, py = size.height / 2) => {
    if (!onWindow) return false;
    const span = clamp(win.span / factor, limits[0], limits[1]);
    if (span === win.span) return false;
    const k = span / win.span;
    const [x, y] = [frame.xInv(px), frame.yInv(py)];
    onWindow({ span, cx: x + (win.cx - x) * k, cy: y + (win.cy - y) * k });
    return true;
  };
  useWheelZoom(box, ({ factor, x, y }) => zoom(factor, x, y), { enabled: !!onWindow });
  const pan = useSinglePointerDrag<{ x: number; y: number; from: Window; moved: boolean }, HTMLCanvasElement>({
    onStart: (e) => (onWindow || onTap ? { x: e.clientX, y: e.clientY, from: win, moved: false } : null),
    onMove: (e, s) => {
      const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
      if (Math.hypot(dx, dy) > 4) s.moved = true;
      if (s.moved) onWindow?.({ ...s.from, cx: s.from.cx - dx / frame.unit, cy: s.from.cy + dy / frame.unit });
    },
    onEnd: (s) => {
      if (s.moved || !onTap || !box.current) return;
      const r = box.current.getBoundingClientRect();
      onTap(frame.xInv(s.x - r.left), frame.yInv(s.y - r.top));
    },
  });
  const tool = 'flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/80 text-white hover:bg-[#1e1b4b] focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div ref={box} className={cn('relative w-full select-none overflow-hidden', className)} style={{ background: INK.background, maxHeight: 620 }}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className={cn('absolute inset-0 h-full w-full', onWindow && 'cursor-grab active:cursor-grabbing')}
        style={{ touchAction: onWindow ? 'pan-y pinch-zoom' : undefined }}
        {...pan}
      />
      {handles.map((h) => (
        <DragHandle key={h.id} handle={h} frame={frame} onMove={onMove} />
      ))}
      {onWindow && (
        <div className="absolute bottom-2 right-2 flex gap-1.5">
          <button type="button" className={tool} aria-label="Zoom out" onClick={() => zoom(1 / 1.4)}>−</button>
          <button type="button" className={tool} aria-label="Zoom in" onClick={() => zoom(1.4)}>+</button>
        </div>
      )}
      {children}
    </div>
  );
}

function DragHandle({ handle: h, frame, onMove }: { handle: Handle; frame: Frame; onMove?: (id: string, x: number, y: number) => void }) {
  const grip = useRef<HTMLButtonElement>(null);
  const [px, py] = [clamp(frame.x(h.x), 8, frame.width - 8), clamp(frame.y(h.y), 8, frame.height - 8)];
  const drag = useSinglePointerDrag<{ dx: number; dy: number }, HTMLButtonElement>({
    onStart: (e) => ({ dx: px - e.clientX, dy: py - e.clientY }),
    onMove: (e, s) => onMove?.(h.id, frame.xInv(clamp(e.clientX + s.dx, 8, frame.width - 8)), frame.yInv(clamp(e.clientY + s.dy, 8, frame.height - 8))),
  });
  const colour = h.colour ?? '#ffffff';
  const step = frame.unit > 0 ? 8 / frame.unit : 0.1;
  const nice = 10 ** Math.round(Math.log10(step));
  return (
    <button
      ref={grip}
      type="button"
      data-keyboard-scope
      aria-label={`${h.label}, at ${h.x.toFixed(2)}, ${h.y.toFixed(2)}. Move with the arrow keys.`}
      className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full outline-none active:cursor-grabbing"
      style={{ left: px, top: py, touchAction: 'none' }}
      onKeyDown={(e) => {
        const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        const k = nice * (e.shiftKey ? 5 : 1);
        onMove?.(h.id, h.x + by[0] * k, h.y + by[1] * k);
      }}
      {...drag}
    >
      <span
        className="block h-4 w-4 rounded-full border-2 shadow-[0_0_0_3px_rgba(10,10,26,0.8)] transition-transform group-hover:scale-125 group-focus-visible:scale-125 group-focus-visible:ring-2 group-focus-visible:ring-white group-active:scale-125"
        style={{ borderColor: '#ffffff', background: h.hollow ? '#0a0a1a' : colour, borderStyle: h.hollow ? 'dashed' : 'solid' }}
      />
      {h.tag && <span className="pointer-events-none absolute left-7 top-0 text-xs font-semibold text-white [text-shadow:0_0_4px_#0a0a1a,0_0_4px_#0a0a1a]">{h.tag}</span>}
    </button>
  );
}

export function drawGrid(ctx: CanvasRenderingContext2D, f: Frame) {
  const raw = 70 / f.unit;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((v) => v >= raw) ?? p * 10;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const { x0, x1, y0, y1 } = f.view;
  const write = (v: number) => (Math.abs(v) < step / 2 ? '0' : v.toFixed(digits).replace('-', '−'));
  for (let k = Math.ceil(x0 / step); k * step <= x1; k++) {
    const px = Math.round(f.x(k * step)) + 0.5;
    ctx.strokeStyle = k === 0 ? INK.axis : INK.grid;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, f.height);
    ctx.stroke();
    if (px > 30 && px < f.width - 90) {
      ctx.fillStyle = INK.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(write(k * step), px, f.height - 5);
    }
  }
  for (let k = Math.ceil(y0 / step); k * step <= y1; k++) {
    const py = Math.round(f.y(k * step)) + 0.5;
    ctx.strokeStyle = k === 0 ? INK.axis : INK.grid;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(f.width, py);
    ctx.stroke();
    if (py > 14 && py < f.height - 26) {
      ctx.fillStyle = INK.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(write(k * step), 6, py);
    }
  }
  ctx.restore();
}

/** The last strands worked out for each curve, for demos that move something else over a curve that stays put. */
const lastStrands = new WeakMap<CurveTopology, { key: string; pieces: ReturnType<typeof strands> }>();
function strandsIn(c: CurveTopology, f: Frame) {
  const key = [f.view.x0, f.view.x1, f.view.y0, f.view.y1, f.unit].join();
  let kept = lastStrands.get(c);
  if (kept?.key !== key) lastStrands.set(c, (kept = { key, pieces: strands(c, f.view, 1 / f.unit) }));
  return kept!.pieces;
}

/** Ink a traced curve, with a soft glow under a crisp line. */
export function inkCurve(ctx: CanvasRenderingContext2D, f: Frame, c: CurveTopology | null, colour: string, { width = 2.5, glow = true, dash = [] as number[] } = {}) {
  if (!c) return;
  const pieces = strandsIn(c, f);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = colour;
  ctx.beginPath();
  for (const { points } of pieces) points.forEach(([x, y], i) => (i ? ctx.lineTo(f.x(x), f.y(y)) : ctx.moveTo(f.x(x), f.y(y))));
  if (glow) {
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = width * 4;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  for (const s of c.singular) if (s.kind === 'isolated') {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(f.x(s.x), f.y(s.y), width * 1.4, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

/** A straight line right across the frame through two points. */
export function throughLine(ctx: CanvasRenderingContext2D, f: Frame, a: readonly [number, number], b: readonly [number, number], colour: string, width = 1.5, dash: number[] = []) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy);
  if (!(l > 1e-12)) return;
  const far = (4 * (f.width + f.height)) / f.unit + Math.hypot(a[0] - f.xInv(f.width / 2), a[1] - f.yInv(f.height / 2));
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  const ends: [number, number][] = [-far, far].map((t) => [f.x(a[0] + (dx / l) * t), f.y(a[1] + (dy / l) * t)]);
  for (const [s, e] of clipPath(ends, -400, 4000)) {
    ctx.beginPath();
    ctx.moveTo(...s);
    ctx.lineTo(...e);
    ctx.stroke();
  }
  ctx.restore();
}

export type MarkShape = 'disc' | 'diamond' | 'square' | 'cross' | 'ring';
/** Marks with a shape as well as a colour. A number above 1 is written beside the mark. */
export function mark(ctx: CanvasRenderingContext2D, px: number, py: number, shape: MarkShape, colour: string, r = 6, times = 1) {
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  ctx.save();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.shadowColor = INK.background;
  ctx.shadowBlur = 5;
  ctx.beginPath();
  if (shape === 'disc' || shape === 'ring') ctx.arc(px, py, r, 0, 7);
  else if (shape === 'square') ctx.rect(px - r * 0.85, py - r * 0.85, 1.7 * r, 1.7 * r);
  else if (shape === 'diamond') {
    ctx.moveTo(px, py - r * 1.2);
    ctx.lineTo(px + r * 1.2, py);
    ctx.lineTo(px, py + r * 1.2);
    ctx.lineTo(px - r * 1.2, py);
    ctx.closePath();
  } else {
    ctx.moveTo(px - r, py - r);
    ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r);
    ctx.lineTo(px - r, py + r);
  }
  if (shape === 'disc') ctx.fill();
  else if (shape === 'cross' || shape === 'ring') ctx.stroke();
  else {
    ctx.fillStyle = INK.background;
    ctx.fill();
    ctx.stroke();
  }
  if (times > 1) {
    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK.background;
    ctx.strokeText(`×${times}`, px + r + 5, py - r);
    ctx.fillStyle = colour;
    ctx.fillText(`×${times}`, px + r + 5, py - r);
  }
  ctx.restore();
}
