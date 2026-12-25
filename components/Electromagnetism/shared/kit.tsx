'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { clamp, label, makePlot, type Plot } from '@/components/QuantumMechanics/shared/kit';

export {
  DemoCallout,
  Key,
  Legend,
  PlayButtons,
  clamp,
  cssPoint,
  disc,
  drawArea,
  drawAxes,
  drawCurve,
  fmt,
  label,
  line,
  makePlot,
  percent,
  sci,
  tick,
  ticks,
  useCanvas,
  useRedraw,
  useSimLoop,
} from '@/components/QuantumMechanics/shared/kit';
export type { Plot } from '@/components/QuantumMechanics/shared/kit';
export { useOverlay } from '@/components/QuantumMechanics/shared/Handles';
export { superscript } from '@/components/Complexity/shared/canvas';

/**
 * Colour code, the same in every lesson, each with a second cue:
 *  - positive charge, high potential:    INK.pos (rose), marked +
 *  - negative charge, low potential:     INK.neg (sky), marked −
 *  - electric field:                     INK.E (amber)
 *  - magnetic field, north poles:        INK.B (teal)
 *  - electric current:                   INK.current (lime), drawn with moving dashes or arrows
 *  - energy and its flow:                INK.power (purple, the module accent)
 *  - forces and motion:                  INK.force (white arrows)
 *  - measurements and probes:            INK.measured (orange)
 *  - an exact formula:                   INK.exact (pale), dashed
 *  - metal and other matter:             INK.metal (slate)
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  pos: '#fb7185',
  posSoft: 'rgba(251, 113, 133, 0.25)',
  neg: '#38bdf8',
  negSoft: 'rgba(56, 189, 248, 0.25)',
  E: '#fbbf24',
  Esoft: 'rgba(251, 191, 36, 0.28)',
  B: '#2dd4bf',
  Bsoft: 'rgba(45, 212, 191, 0.28)',
  current: '#a3e635',
  currentSoft: 'rgba(163, 230, 53, 0.28)',
  power: '#c084fc',
  powerSoft: 'rgba(192, 132, 252, 0.28)',
  force: '#f8fafc',
  measured: '#fb923c',
  exact: '#e2e8f0',
  metal: '#94a3b8',
  metalSoft: 'rgba(148, 163, 184, 0.22)',
};

export const DEG = Math.PI / 180;

/** True when the reader has asked their system for less movement. */
export const calm = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Whether an animation is running; it waits to be started when the reader prefers less movement. */
export const useRunning = () => useState(() => !calm());

/** A number in plain digits, for canvas text and for screen readers, where a power of ten cannot be set. */
export function written(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return Number(v.toPrecision(digits + 1)).toLocaleString('en', { maximumFractionDigits: 12 }).replace('-', '−');
}

/** A straight arrow in pixels; the head shrinks with short arrows. */
export function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 2) {
  const l = Math.hypot(x1 - x0, y1 - y0);
  if (!(l > 0.5)) return;
  const h = Math.min(4 + 2.2 * width, l * 0.6);
  const ux = (x1 - x0) / l;
  const uy = (y1 - y0) / l;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5);
  ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A charge: a glowing ball with its sign on it. */
export function drawCharge(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, q: number) {
  if (!(r > 0)) return;
  const colour = q > 0 ? INK.pos : q < 0 ? INK.neg : INK.metal;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 2.4 * r);
  g.addColorStop(0, q > 0 ? INK.posSoft : q < 0 ? INK.negSoft : INK.metalSoft);
  g.addColorStop(1, 'rgba(10, 10, 26, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 2.4 * r, 0, 2 * Math.PI);
  ctx.fill();
  const b = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  b.addColorStop(0, '#ffffff');
  b.addColorStop(0.35, colour);
  b.addColorStop(1, colour);
  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  if (q === 0) return;
  ctx.strokeStyle = '#0a0a1a';
  ctx.lineWidth = Math.max(1.5, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y);
  ctx.lineTo(x + r * 0.5, y);
  if (q > 0) {
    ctx.moveTo(x, y - r * 0.5);
    ctx.lineTo(x, y + r * 0.5);
  }
  ctx.stroke();
}

/** A path in pixels with an arrowhead or two part-way along it. */
export function drawFieldLine(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], colour: string, width = 1.4, heads = 1) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let next = Math.min(total / (heads + 1), 90);
  let s = 0;
  ctx.fillStyle = colour;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (l > 0 && s + l >= next && next < total - 4) {
      const f = (next - s) / l;
      const x = ax + f * (bx - ax);
      const y = ay + f * (by - ay);
      const ux = (bx - ax) / l;
      const uy = (by - ay) / l;
      const h = 3.2 + 1.4 * width;
      ctx.beginPath();
      ctx.moveTo(x + ux * h, y + uy * h);
      ctx.lineTo(x - ux * h * 0.7 - uy * h * 0.75, y - uy * h * 0.7 + ux * h * 0.75);
      ctx.lineTo(x - ux * h * 0.7 + uy * h * 0.75, y - uy * h * 0.7 - ux * h * 0.75);
      ctx.fill();
      next += Math.max(110, total / (heads + 1));
    }
    s += l;
  }
  ctx.restore();
}

export interface Grip {
  /** Position in CSS pixels inside the box. */
  x: number;
  y: number;
  name: string;
  /** What a screen reader hears as the present value. */
  value?: string;
  colour?: string;
  /** Diameter of the touch target. */
  size?: number;
  /** Draw a ring; otherwise the grip is invisible over something already drawn. */
  ring?: boolean;
}

function GripSpot({ g, step, onMove, onDown, onUp, onKey, onSelect }: { g: Grip; step: number; onMove: (x: number, y: number) => void; onDown?: () => void; onUp?: () => void; onKey?: (key: string) => boolean; onSelect?: () => void }) {
  const drag = useSinglePointerDrag<{ dx: number; dy: number }, HTMLDivElement>({
    onStart: (e) => {
      onSelect?.();
      onDown?.();
      return { dx: g.x - e.clientX, dy: g.y - e.clientY };
    },
    onMove: (e, s) => onMove(e.clientX + s.dx, e.clientY + s.dy),
    onEnd: () => onUp?.(),
    onCancel: () => onUp?.(),
  });
  const size = g.size ?? 44;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={g.name}
      aria-valuenow={Math.round(g.x)}
      aria-valuetext={g.value ?? `${Math.round(g.x)}, ${Math.round(g.y)}`}
      className="absolute flex cursor-grab items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white active:cursor-grabbing"
      style={{ left: g.x, top: g.y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, touchAction: 'pinch-zoom' }}
      onFocus={onSelect}
      onKeyDown={(e) => {
        const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
        if (d) {
          e.preventDefault();
          const k = step * (e.shiftKey ? 4 : 1);
          onMove(g.x + d[0] * k, g.y + d[1] * k);
        } else if (onKey?.(e.key)) e.preventDefault();
      }}
      {...drag}
    >
      {g.ring !== false && <span aria-hidden className="block h-4 w-4 rounded-full border-2" style={{ borderColor: g.colour ?? INK.force, background: 'rgba(10, 10, 26, 0.7)' }} />}
    </div>
  );
}

/**
 * Things on a picture that can be picked up and moved anywhere. They are ordinary elements, so the
 * page still scrolls everywhere else, and the arrow keys (with Shift, faster) move whichever has focus.
 */
export function Grips({ grips, onMove, onDown, onUp, onKey, onSelect, step = 6 }: {
  grips: readonly Grip[];
  onMove: (i: number, x: number, y: number) => void;
  onDown?: (i: number) => void;
  onUp?: (i: number) => void;
  /** Handle another key; return true when it was used. */
  onKey?: (i: number, key: string) => boolean;
  onSelect?: (i: number) => void;
  step?: number;
}) {
  return (
    <>
      {grips.map((g, i) => (
        <GripSpot key={i} g={g} step={step} onMove={(x, y) => onMove(i, x, y)} onDown={onDown && (() => onDown(i))} onUp={onUp && (() => onUp(i))} onKey={onKey && ((k) => onKey(i, k))} onSelect={onSelect && (() => onSelect(i))} />
      ))}
    </>
  );
}

/** The device-pixel size to give a canvas of w × h CSS pixels, no larger than `cap` across. */
export function backing(w: number, h: number, cap = 1600): [number, number] {
  const r = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2, cap / Math.max(1, w));
  return [Math.max(1, Math.round(w * r)), Math.max(1, Math.round(h * r))];
}

/** A value kept in step with state, for loops and handlers that outlive a render. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** Calls `fn` a short while after `key` last changed, for work too heavy to do on every movement. */
export function useSettled(fn: () => void, key: string, ms = 60) {
  const latest = useLatest(fn);
  useEffect(() => {
    const id = setTimeout(() => latest.current(), ms);
    return () => clearTimeout(id);
  }, [key, ms, latest]);
}

/** A dashed line that appears to flow, for currents. */
export function flow(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], colour: string, offset: number, width = 3, dash = [2, 12]) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.lineDashOffset = -offset;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

/** Paint an array of colours made by `shade` into a rectangle, smoothly enlarged. */
export function paintGrid(ctx: CanvasRenderingContext2D, nx: number, ny: number, rect: { x: number; y: number; w: number; h: number }, shade: (k: number, rgb: [number, number, number]) => void, smooth = true) {
  if (nx < 1 || ny < 1) return;
  const img = new ImageData(nx, ny);
  const c: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < nx * ny; k++) {
    shade(k, c);
    img.data[4 * k] = c[0];
    img.data[4 * k + 1] = c[1];
    img.data[4 * k + 2] = c[2];
    img.data[4 * k + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = nx;
  off.height = ny;
  const o = off.getContext('2d');
  if (!o) return;
  o.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(off, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

/** Rose for positive, sky for negative, dark for zero; v from −1 to 1. */
export function signed(v: number, out: [number, number, number], strength = 1) {
  const t = clamp(Number.isFinite(v) ? v : 0, -1, 1) * strength;
  const a = Math.abs(t);
  if (t >= 0) {
    out[0] = 10 + 215 * a;
    out[1] = 10 + 70 * a;
    out[2] = 26 + 80 * a;
  } else {
    out[0] = 10 + 26 * a;
    out[1] = 10 + 130 * a;
    out[2] = 26 + 205 * a;
  }
}

/** A plot inside a rectangle of a larger canvas; the rectangle holds its labels too. */
export function panel(w: number, h: number, r: { x: number; y: number; w: number; h: number }, x: [number, number], y: [number, number], pad = { left: 52, right: 12, top: 28, bottom: 40 }) {
  return makePlot(w, h, x, y, { left: r.x + pad.left, right: w - r.x - r.w + pad.right, top: r.y + pad.top, bottom: h - r.y - r.h + pad.bottom });
}

/** The name of a vertical axis, written level above the plot. */
export const above = (ctx: CanvasRenderingContext2D, p: Plot, text: string, colour = INK.dim) => label(ctx, text, p.left, p.top - 13, colour);

/** Signed balls laid over a three-dimensional picture, so that nothing hides them. */
export function Balls({ balls }: { balls: readonly { x: number; y: number; q: number; size?: number }[] }) {
  return (
    <>
      {balls.map((b, i) => {
        const size = b.size ?? 22;
        return (
          <span key={i} aria-hidden className="pointer-events-none absolute flex items-center justify-center rounded-full font-bold leading-none" style={{ left: b.x - size / 2, top: b.y - size / 2, width: size, height: size, fontSize: size * 0.8, color: INK.background, background: b.q > 0 ? INK.pos : b.q < 0 ? INK.neg : INK.metal, boxShadow: `0 0 14px ${b.q > 0 ? INK.pos : b.q < 0 ? INK.neg : INK.metal}` }}>
            {b.q > 0 ? '+' : b.q < 0 ? '−' : ''}
          </span>
        );
      })}
    </>
  );
}
