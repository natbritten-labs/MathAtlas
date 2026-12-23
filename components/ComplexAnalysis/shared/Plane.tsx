'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDemoField } from '@/components/shared/DemoShare';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { cx, formatComplex, type Complex } from '@/lib/complex/arithmetic';
import { MAX_HALF, minHalf, type Paintable, type View } from '@/lib/complex/portrait';
import { numeric } from '@/lib/share/demo';
import { paintPortrait } from './painter';
import { INK } from './palette';
import { usePalette } from './usePalette';

/** Mapping between the plane and the picture, in CSS pixels, with a few drawing helpers. */
export interface Pen {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Pixels per unit. */
  unit: number;
  x: (re: number) => number;
  y: (im: number) => number;
  line: (points: readonly Complex[], colour: string, options?: { width?: number; dash?: number[]; closed?: boolean; halo?: boolean; fill?: string }) => void;
  dot: (z: Complex, colour: string, radius?: number) => void;
  /** Zeros are ringed and poles crossed, as engineers mark them, so that neither depends on colour. */
  ring: (z: Complex, colour?: string, radius?: number) => void;
  cross: (z: Complex, colour?: string, radius?: number) => void;
  arrow: (from: Complex, to: Complex, colour: string, width?: number) => void;
  text: (z: Complex, s: string, colour?: string, options?: { dx?: number; dy?: number; align?: CanvasTextAlign; size?: number }) => void;
}

export interface Handle {
  id: string;
  /** Read out by screen readers and used in shared links. */
  label: string;
  z: Complex;
  onMove: (z: Complex) => void;
  colour?: string;
  /** A letter shown beside the handle. */
  tag?: string;
  /** Smallest step for the arrow keys, for a handle that snaps to places a small step cannot leave. */
  keyStep?: number;
}

const HIT = 44;
const clampPx = (v: number) => Math.max(-1e5, Math.min(1e5, v));

function makePen(ctx: CanvasRenderingContext2D, width: number, height: number, view: View): Pen {
  const unit = width / (2 * view.half);
  const x = (re: number) => clampPx(width / 2 + (re - view.re) * unit);
  const y = (im: number) => clampPx(height / 2 - (im - view.im) * unit);
  const trace = (points: readonly Complex[], closed?: boolean) => {
    ctx.beginPath();
    let pen = false;
    for (const p of points) {
      if (!Number.isFinite(p.re) || !Number.isFinite(p.im)) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(x(p.re), y(p.im));
      else ctx.moveTo(x(p.re), y(p.im));
      pen = true;
    }
    if (closed) ctx.closePath();
  };
  /** Stroke a small mark in a colour over a dark outline. */
  const mark = (z: Complex, colour: string, shape: (px: number, py: number) => void) => {
    if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [c, w] of [['rgba(0, 0, 0, 0.8)', 5.5], [colour, 2.5]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      shape(x(z.re), y(z.im));
      ctx.stroke();
    }
    ctx.restore();
  };
  return {
    ctx, width, height, unit, x, y,
    ring: (z, colour = INK.white, r = 5.5) => mark(z, colour, (px, py) => ctx.arc(px, py, r, 0, 2 * Math.PI)),
    cross: (z, colour = INK.white, r = 4.5) => mark(z, colour, (px, py) => {
      for (const s of [-1, 1]) {
        ctx.moveTo(px - r, py - s * r);
        ctx.lineTo(px + r, py + s * r);
      }
    }),
    line: (points, colour, { width: w = 2, dash = [], closed, halo, fill } = {}) => {
      if (points.length < 2) return;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = dash.length ? 'butt' : 'round';
      trace(points, closed);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (halo) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.lineWidth = w + 2.5;
        ctx.stroke();
      }
      ctx.setLineDash(dash);
      ctx.strokeStyle = colour;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.restore();
    },
    dot: (z, colour, radius = 4) => {
      if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x(z.re), y(z.im), radius, 0, 2 * Math.PI);
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.stroke();
      ctx.restore();
    },
    arrow: (from, to, colour, w = 2.5) => {
      const [x0, y0, x1, y1] = [x(from.re), y(from.im), x(to.re), y(to.im)];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (!(l > 0.5) || !Number.isFinite(l)) return;
      const head = Math.min(9, 0.5 * l);
      const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
      ctx.save();
      ctx.lineCap = 'round';
      const draw = (c: string, extra: number) => {
        ctx.strokeStyle = c;
        ctx.fillStyle = c;
        ctx.lineWidth = w + extra;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1 - 0.8 * head * ux, y1 - 0.8 * head * uy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - head * ux - 0.5 * head * uy, y1 - head * uy + 0.5 * head * ux);
        ctx.lineTo(x1 - head * ux + 0.5 * head * uy, y1 - head * uy - 0.5 * head * ux);
        ctx.closePath();
        ctx.fill();
      };
      draw(colour, 0);
      ctx.restore();
    },
    text: (z, s, colour = INK.text, { dx = 8, dy = -8, align = 'left', size = 12 } = {}) => {
      ctx.save();
      ctx.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = align;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(5, 5, 16, 0.85)';
      // keep labels inside the picture
      const w = ctx.measureText(s).width;
      let px = x(z.re) + dx;
      const [left, right] = align === 'left' ? [0, w] : align === 'right' ? [w, 0] : [w / 2, w / 2];
      px = Math.max(left + 3, Math.min(width - right - 3, px));
      const py = Math.max(size, Math.min(height - 5, y(z.im) + dy));
      ctx.strokeText(s, px, py);
      ctx.fillStyle = colour;
      ctx.fillText(s, px, py);
      ctx.restore();
    },
  };
}

/** Round numbers in [lo, hi] on a 1–2–5 step. */
function ticks(lo: number, hi: number, count: number): { at: number[]; digits: number } {
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5].find((m) => m * mag >= raw) ?? 10) * mag;
  const at: number[] = [];
  for (let k = Math.ceil(lo / step); k * step <= hi && at.length < 30; k++) at.push(k * step);
  return { at, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}

function drawAxes(pen: Pen, view: View, onPortrait: boolean) {
  const { ctx, width, height, x, y } = pen;
  const halfY = (view.half * height) / width;
  const xs = ticks(view.re - view.half, view.re + view.half, Math.max(3, width / 62));
  const ys = ticks(view.im - halfY, view.im + halfY, Math.max(3, height / 70));
  ctx.save();
  ctx.lineWidth = 1;
  if (!onPortrait) {
    ctx.strokeStyle = INK.grid;
    ctx.beginPath();
    for (const v of xs.at) {
      ctx.moveTo(x(v), 0);
      ctx.lineTo(x(v), height);
    }
    for (const v of ys.at) {
      ctx.moveTo(0, y(v));
      ctx.lineTo(width, y(v));
    }
    ctx.stroke();
  }
  ctx.strokeStyle = onPortrait ? 'rgba(10, 10, 26, 0.45)' : INK.axis;
  ctx.beginPath();
  ctx.moveTo(0, y(0));
  ctx.lineTo(width, y(0));
  ctx.moveTo(x(0), 0);
  ctx.lineTo(x(0), height);
  ctx.stroke();
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(5, 5, 16, 0.8)';
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  const put = (s: string, px: number, py: number) => (ctx.strokeText(s, px, py), ctx.fillText(s, px, py));
  const show = (v: number, digits: number) => {
    if (Math.abs(v) < 1e-14) return '0';
    const far = Math.max(Math.abs(view.re), Math.abs(view.im));
    if (digits > 5 && far > 0) return (v < 0 ? '−' : '') + Math.abs(v).toFixed(Math.min(12, digits));
    return v.toFixed(digits).replace('-', '−');
  };
  const wide = xs.digits > 4;
  ctx.textAlign = 'center';
  xs.at.forEach((v, k) => {
    if ((wide && k % 2) || x(v) < 14 || x(v) > width - 14) return;
    put(show(v, xs.digits), x(v), height - 5);
  });
  ctx.textAlign = 'left';
  for (const v of ys.at) {
    if (y(v) < 12 || y(v) > height - 22) continue;
    const s = show(v, ys.digits);
    put(Math.abs(v) < 1e-14 ? '0' : `${s === '1' ? '' : s === '−1' ? '−' : s}i`, 4, y(v) + 4);
  }
  ctx.restore();
}

/** Registers a handle's position with the demo's Share settings button. */
function HandleField({ handle, axis }: { handle: Handle; axis: 're' | 'im' }) {
  useDemoField(numeric(`${handle.id}.${axis}`, Number(handle.z[axis].toPrecision(6)), -1e4, 1e4, (v) => handle.onMove(axis === 're' ? cx(v, handle.z.im) : cx(handle.z.re, v))));
  return null;
}

/**
 * A picture of part of the complex plane: a phase portrait or a dark grid underneath, whatever the
 * demo draws on top, and handles to drag. Only the handles (and the canvas, while the reader has
 * asked to draw) take a finger over, so a page never sticks under a thumb.
 */
export function Plane({
  view,
  onView,
  paint,
  params,
  contours = false,
  backdrop,
  overlay,
  handles = [],
  onTap,
  drawing = false,
  onStroke,
  aspect = 1,
  axes = true,
  home,
  label,
  caption,
  className = '',
}: {
  view: View;
  /** Makes the plane pan and zoom. */
  onView?: (view: View) => void;
  paint?: Paintable | null;
  params?: readonly Complex[];
  contours?: boolean;
  /** A picture covering the view, instead of a portrait. */
  backdrop?: HTMLCanvasElement | null;
  overlay?: (pen: Pen) => void;
  handles?: readonly Handle[];
  /** A click or tap that was not a drag. */
  onTap?: (z: Complex) => void;
  /** While true a finger or the mouse draws, and `onStroke` gets the points when it lifts. */
  drawing?: boolean;
  onStroke?: (points: Complex[]) => void;
  /** Width over height. */
  aspect?: number;
  axes?: boolean;
  /** Where the reset button goes back to. */
  home?: View;
  label: string;
  caption?: React.ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 });
  const palette = usePalette();
  const latest = useRef({ view, onView });
  useLayoutEffect(() => {
    latest.current = { view, onView };
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize((s) => {
      const next = { w: el.clientWidth, h: el.clientHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) };
      return s.w === next.w && s.h === next.h && s.dpr === next.dpr ? s : next;
    });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paramKey = params?.map((p) => `${p.re},${p.im}`).join(';') ?? '';
  useEffect(() => {
    const canvas = base.current;
    if (!canvas || !size.w || !size.h) return;
    const [w, h] = [Math.round(size.w * size.dpr), Math.round(size.h * size.dpr)];
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (paint) return paintPortrait(canvas, paint, params ?? [], view, { palette, contours });
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      if (backdrop) ctx.drawImage(backdrop, 0, 0, w, h);
    }
    // params are compared by value through paramKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paint, paramKey, view.re, view.im, view.half, palette, contours, size, backdrop]);

  const stroke = useRef<Complex[] | null>(null);
  const drawTop = useCallback(() => {
    const canvas = top.current;
    if (!canvas || !size.w || !size.h) return;
    const [w, h] = [Math.round(size.w * size.dpr), Math.round(size.h * size.dpr)];
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const pen = makePen(ctx, size.w, size.h, view);
    if (axes) drawAxes(pen, view, !!paint || !!backdrop);
    overlay?.(pen);
    if (stroke.current) pen.line(stroke.current, INK.path, { width: 3, halo: true });
  }, [size, view, axes, paint, backdrop, overlay]);
  useEffect(drawTop);

  const toPlane = (e: { clientX: number; clientY: number }): Complex => {
    const r = box.current!.getBoundingClientRect();
    const v = latest.current.view;
    const unit = (r.width || 1) / (2 * v.half);
    return cx(v.re + (e.clientX - r.left - r.width / 2) / unit, v.im - (e.clientY - r.top - r.height / 2) / unit);
  };

  const zoomAt = useCallback((px: number, py: number, factor: number): boolean => {
    const { view: v, onView: set } = latest.current;
    const el = box.current;
    if (!set || !el) return false;
    const half = Math.max(minHalf(v), Math.min(MAX_HALF, v.half / factor));
    if (half === v.half) return false;
    const k = (2 * (v.half - half)) / (el.clientWidth || 1);
    set({ re: v.re + (px - el.clientWidth / 2) * k, im: v.im - (py - el.clientHeight / 2) * k, half });
    return true;
  }, []);
  useWheelZoom(box, (e) => zoomAt(e.x, e.y, e.factor), { enabled: !!onView && !drawing });

  // Two fingers pinch and pan the picture. The browser must be told not to, on a listener React cannot attach.
  useEffect(() => {
    const el = box.current;
    if (!el || !onView) return;
    let last: { x: number; y: number; d: number } | null = null;
    const read = (e: TouchEvent) => {
      const r = el.getBoundingClientRect();
      const [a, b] = [e.touches[0], e.touches[1]];
      return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 };
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        last = read(e);
        if (e.cancelable) e.preventDefault();
      } else last = null;
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !last) return;
      if (e.cancelable) e.preventDefault();
      const now = read(e);
      const { view: v, onView: set } = latest.current;
      const half = Math.max(minHalf(v), Math.min(MAX_HALF, (v.half * last.d) / now.d));
      const [u0, u1] = [el.clientWidth / (2 * v.half), el.clientWidth / (2 * half)];
      const re = v.re + (last.x - el.clientWidth / 2) / u0 - (now.x - el.clientWidth / 2) / u1;
      const im = v.im - (last.y - el.clientHeight / 2) / u0 + (now.y - el.clientHeight / 2) / u1;
      last = now;
      latest.current.view = { re, im, half };
      set?.({ re, im, half });
    };
    const end = () => (last = null);
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
    };
  }, [onView]);

  const drag = useRef<{ x: number; y: number; moved: boolean; id: number; from: View } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (drawing) {
      stroke.current = [toPlane(e)];
      e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    drag.current = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, from: view };
    if (onView && e.pointerType === 'mouse') e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (stroke.current) {
      const z = toPlane(e);
      const last = stroke.current[stroke.current.length - 1];
      if (Math.hypot(z.re - last.re, z.im - last.im) * (size.w / (2 * view.half)) > 2.5 && stroke.current.length < 3000) {
        stroke.current.push(z);
        drawTop();
      }
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) d.moved = true;
    if (d.moved && onView && e.pointerType === 'mouse') {
      const k = (2 * d.from.half) / (size.w || 1);
      onView({ re: d.from.re - (e.clientX - d.x) * k, im: d.from.im + (e.clientY - d.y) * k, half: d.from.half });
    }
  };
  const onUp = (e: React.PointerEvent) => {
    if (stroke.current) {
      const points = stroke.current;
      stroke.current = null;
      if (points.length > 5) onStroke?.(points);
      drawTop();
      return;
    }
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && d.id === e.pointerId) onTap?.(toPlane(e));
  };
  const onCancel = () => {
    stroke.current = null;
    drag.current = null;
    drawTop();
  };

  const held = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const halfY = view.half / aspect;
  const bounded = (z: Complex): Complex => cx(Math.max(view.re - 0.98 * view.half, Math.min(view.re + 0.98 * view.half, z.re)), Math.max(view.im - 0.97 * halfY, Math.min(view.im + 0.97 * halfY, z.im)));
  const nudge = (h: Handle, e: React.KeyboardEvent) => {
    const step = Math.max(h.keyStep ?? 0, view.half * (e.shiftKey ? 0.1 : 0.02));
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    h.onMove(bounded(cx(h.z.re + by[0], h.z.im + by[1])));
  };
  const panKey = (e: React.KeyboardEvent) => {
    if (!onView || e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
    const s = 0.15 * view.half;
    const next =
      e.key === 'ArrowLeft' ? { ...view, re: view.re - s }
      : e.key === 'ArrowRight' ? { ...view, re: view.re + s }
      : e.key === 'ArrowUp' ? { ...view, im: view.im + s }
      : e.key === 'ArrowDown' ? { ...view, im: view.im - s }
      : e.key === '+' || e.key === '=' ? { ...view, half: Math.max(minHalf(view), view.half / 1.4) }
      : e.key === '-' ? { ...view, half: Math.min(MAX_HALF, view.half * 1.4) }
      : null;
    if (!next) return;
    e.preventDefault();
    onView(next);
  };

  const button = 'flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-lg text-white hover:bg-[#0a0a1a] focus-visible:outline-2 focus-visible:outline-white';
  return (
    <figure className={className}>
      <div
        ref={box}
        className="relative w-full select-none overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
        style={{ aspectRatio: String(aspect), background: INK.background, touchAction: drawing ? 'none' : onView ? 'pan-y' : 'manipulation', cursor: drawing ? 'crosshair' : onView ? 'grab' : onTap ? 'pointer' : 'default' }}
        role="group"
        aria-label={label}
        tabIndex={onView ? 0 : undefined}
        onKeyDown={panKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
      >
        <canvas ref={base} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        <canvas ref={top} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {!drawing && handles.map((h) => {
          const left = 50 + ((h.z.re - view.re) / view.half) * 50;
          const up = 50 - ((h.z.im - view.im) / halfY) * 50;
          if (!(left > -4 && left < 104 && up > -4 && up < 104)) return null;
          return (
            <button
              key={h.id}
              type="button"
              aria-label={`${h.label}: ${formatComplex(h.z)}. Drag it, or use the arrow keys.`}
              className="group absolute flex -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full outline-none active:cursor-grabbing"
              style={{ left: `${left.toFixed(3)}%`, top: `${up.toFixed(3)}%`, width: HIT, height: HIT }}
              onKeyDown={(e) => nudge(h, e)}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button !== 0 || !e.isPrimary) return;
                const z = toPlane(e);
                held.current = { id: e.pointerId, dx: h.z.re - z.re, dy: h.z.im - z.im };
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                e.stopPropagation();
                if (held.current?.id !== e.pointerId) return;
                const z = toPlane(e);
                h.onMove(bounded(cx(z.re + held.current.dx, z.im + held.current.dy)));
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                held.current = null;
              }}
              onPointerCancel={() => (held.current = null)}
            >
              <span
                className="block h-4 w-4 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(5,5,16,0.7)] group-focus-visible:ring-4 group-focus-visible:ring-white/70"
                style={{ background: h.colour ?? INK.input }}
              />
              {h.tag && (
                <span className="pointer-events-none absolute -right-0.5 -top-0.5 text-sm font-bold italic text-white" style={{ textShadow: '0 0 3px #000, 0 0 3px #000, 0 0 5px #000' }}>
                  {h.tag}
                </span>
              )}
            </button>
          );
        })}
        {onView && !drawing && (
          <div className="absolute right-2 top-2 flex flex-col gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" className={button} aria-label="Zoom in" onClick={() => zoomAt((box.current?.clientWidth ?? 0) / 2, (box.current?.clientHeight ?? 0) / 2, 1.8)}>+</button>
            <button type="button" className={button} aria-label="Zoom out" onClick={() => zoomAt((box.current?.clientWidth ?? 0) / 2, (box.current?.clientHeight ?? 0) / 2, 1 / 1.8)}>−</button>
            {home && (
              <button type="button" className={button} aria-label="Back to the starting view" onClick={() => onView(home)}>
                <span className="text-sm">⟲</span>
              </button>
            )}
          </div>
        )}
      </div>
      {caption && <figcaption className="mt-1.5 text-center text-xs text-muted-foreground">{caption}</figcaption>}
      {handles.length <= 6 && handles.map((h) => (
        <React.Fragment key={h.id}>
          <HandleField handle={h} axis="re" />
          <HandleField handle={h} axis="im" />
        </React.Fragment>
      ))}
    </figure>
  );
}
