'use client';

import React, { useEffect, useRef, useState } from 'react';
import { prepareCanvas } from '@/components/Complexity/shared/canvas';
import { useDemoField } from '@/components/shared/DemoShare';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { numeric } from '@/lib/share/demo';
import { INK, clamp } from './kit';

export interface Pen {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** True on a phone. */
  narrow: boolean;
  x: (v: number) => number;
  y: (v: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export interface Handle {
  id: string;
  /** Read out by screen readers. */
  label: string;
  x: number;
  y: number;
  onMove: (x: number, y: number) => void;
  /** Whether it moves only across or only up and down. */
  axis?: 'x' | 'y';
  colour?: string;
  /** Size of one arrow-key step. */
  step?: number;
  /** What to read out in place of the coordinates. */
  says?: string;
}
type View = readonly [x0: number, x1: number, y0: number, y1: number];
interface Margin {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const NO_MARGIN: Margin = { left: 0, right: 0, top: 0, bottom: 0 };

/** Pixel positions for a view; `even` gives both directions the same scale and centres the result. */
export function scales(width: number, height: number, [x0, x1, y0, y1]: View, m: Margin, even: boolean) {
  let [ux, uy] = [Math.max(1, width - m.left - m.right) / (x1 - x0), Math.max(1, height - m.top - m.bottom) / (y1 - y0)];
  if (even) ux = uy = Math.min(ux, uy);
  const [cx, cy] = [(m.left + width - m.right) / 2, (m.top + height - m.bottom) / 2];
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return { x: (v: number) => cx + (v - mx) * ux, y: (v: number) => cy - (v - my) * uy, xInv: (px: number) => mx + (px - cx) / ux, yInv: (py: number) => my - (py - cy) / uy };
}

function HandleField({ handle, axis, view }: { handle: Handle; axis: 'x' | 'y'; view: View }) {
  const [lo, hi] = axis === 'x' ? view : [view[2], view[3]];
  useDemoField(numeric(`${handle.id}.${axis}`, Number(handle[axis].toPrecision(6)), Math.min(lo, handle[axis]), Math.max(hi, handle[axis]), (v) => (axis === 'x' ? handle.onMove(v, handle.y) : handle.onMove(handle.x, v))));
  return null;
}

/**
 * A canvas that fills its frame, drawn in the units of `view`. Handles are real buttons, so that they
 * work by mouse, touch and arrow keys. With `onPaint` a finger or the mouse paints; from the keyboard
 * the arrow keys move a cross and the space bar puts the brush down or lifts it.
 */
export function Board({
  view,
  draw,
  label,
  height,
  aspect,
  margin = NO_MARGIN,
  even = false,
  handles = [],
  onPaint,
  onTap,
  onZoom,
  onPan,
  cursorStep = 1 / 40,
}: {
  view: View;
  draw: (pen: Pen) => void;
  label: string;
  /** Pixels; or give `aspect`, width over height. */
  height?: number;
  aspect?: number;
  margin?: Margin;
  even?: boolean;
  handles?: readonly Handle[];
  onPaint?: (x: number, y: number, first: boolean) => void;
  onTap?: (x: number, y: number) => void;
  /** Wheel or pinch; return false at a limit so that the page scrolls. */
  onZoom?: (x: number, y: number, factor: number) => boolean;
  /** Drag the picture itself; distances in the units of the view. */
  onPan?: (dx: number, dy: number) => void;
  /** Keyboard steps as a share of the view. */
  cursorStep?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cursor, setCursor] = useState<{ x: number; y: number; down: boolean } | null>(null);
  const [m, e] = [margin, even];
  const s = scales(size.w || 1, size.h || 1, view, m, e);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize((old) => (old.w === el.clientWidth && old.h === el.clientHeight ? old : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const ready = canvas.current && prepareCanvas(canvas.current);
    if (!ready) return;
    const { ctx, width, height: h } = ready;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, h);
    ctx.lineJoin = 'round';
    const t = scales(width, h, view, m, e);
    draw({ ctx, width, height: h, narrow: width < 520, x: t.x, y: t.y, left: t.x(view[0]), right: t.x(view[1]), top: t.y(view[3]), bottom: t.y(view[2]) });
    if (cursor) {
      const [px, py] = [t.x(cursor.x), t.y(cursor.y)];
      ctx.strokeStyle = cursor.down ? INK.inner : INK.exact;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 9, py);
      ctx.lineTo(px + 9, py);
      ctx.moveTo(px, py - 9);
      ctx.lineTo(px, py + 9);
      ctx.stroke();
    }
  });

  const place = (ev: { clientX: number; clientY: number }): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    const t = scales(r.width || 1, r.height || 1, view, m, e);
    return [t.xInv(ev.clientX - r.left), t.yInv(ev.clientY - r.top)];
  };
  useWheelZoom(box, (ev) => onZoom?.(s.xInv(ev.x), s.yInv(ev.y), ev.factor) ?? false, { enabled: !!onZoom });
  const drag = useSinglePointerDrag<{ x: number; y: number; moved: boolean; px: number; py: number }, HTMLDivElement>({
    onStart: (ev) => {
      setCursor(null);
      const [x, y] = place(ev);
      if (onPaint) onPaint(x, y, true);
      return onPaint || onTap || onPan ? { x, y, moved: false, px: ev.clientX, py: ev.clientY } : null;
    },
    onMove: (ev, d) => {
      const [x, y] = place(ev);
      if (Math.hypot(ev.clientX - d.px, ev.clientY - d.py) > 4) d.moved = true;
      if (onPaint) onPaint(x, y, false);
      else if (onPan && d.moved) {
        // The view moves under the pointer, so measure each step in pixels.
        const [x0, y0] = place({ clientX: d.px, clientY: d.py });
        onPan(x - x0, y - y0);
        d.px = ev.clientX;
        d.py = ev.clientY;
      }
    },
    onEnd: (d) => {
      if (!d.moved && !onPaint) onTap?.(d.x, d.y);
    },
  });

  const active = !!(onPaint || onTap || onPan || onZoom);
  const onKey = (ev: React.KeyboardEvent) => {
    if (ev.target !== ev.currentTarget || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key] ?? [0, 0];
    const [w, h] = [view[1] - view[0], view[3] - view[2]];
    if (onPan && (dx || dy)) {
      ev.preventDefault();
      onPan(-dx * w * 0.08, -dy * h * 0.08);
      return;
    }
    if (onZoom && (ev.key === '+' || ev.key === '=' || ev.key === '-')) {
      ev.preventDefault();
      onZoom((view[0] + view[1]) / 2, (view[2] + view[3]) / 2, ev.key === '-' ? 1 / 1.4 : 1.4);
      return;
    }
    if (!onPaint && !onTap) return;
    const at = cursor ?? { x: (view[0] + view[1]) / 2, y: (view[2] + view[3]) / 2, down: false };
    if (dx || dy) {
      ev.preventDefault();
      const next = { ...at, x: clamp(at.x + dx * w * cursorStep, view[0], view[1]), y: clamp(at.y + dy * h * cursorStep, view[2], view[3]) };
      setCursor(next);
      if (next.down) onPaint?.(next.x, next.y, false);
    } else if (ev.key === ' ' || ev.key === 'Enter') {
      ev.preventDefault();
      if (onPaint) {
        if (!at.down) onPaint(at.x, at.y, true);
        setCursor({ ...at, down: !at.down });
      } else {
        setCursor(at);
        onTap?.(at.x, at.y);
      }
    } else if (ev.key === 'Escape') setCursor(null);
  };

  const held = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const move = (h: Handle, x: number, y: number) => h.onMove(h.axis === 'y' ? h.x : clamp(x, view[0], view[1]), h.axis === 'x' ? h.y : clamp(y, view[2], view[3]));
  return (
    <div
      ref={box}
      data-keyboard-scope={active || handles.length ? '' : undefined}
      role="group"
      aria-label={label + (onPaint ? '. Arrow keys move the brush, the space bar puts it down or lifts it.' : onTap ? '. Arrow keys move a cross, the space bar chooses.' : '')}
      tabIndex={active ? 0 : undefined}
      onKeyDown={active ? onKey : undefined}
      onBlur={() => setCursor(null)}
      className="relative w-full select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
      style={{ height: aspect ? undefined : height ?? 340, aspectRatio: aspect, background: INK.background, touchAction: onPaint ? 'pinch-zoom' : onPan ? 'pan-y' : 'manipulation', cursor: onPaint ? 'crosshair' : onPan ? 'grab' : onTap ? 'pointer' : 'default' }}
      {...(active ? drag : {})}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      {size.w > 0 && handles.map((h) => (
        <button
          key={h.id}
          type="button"
          aria-label={`${h.label}: ${h.says ?? `${h.x.toFixed(2)}${h.axis === 'x' ? '' : `, ${h.y.toFixed(2)}`}`}. Drag it, or use the arrow keys.`}
          className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full outline-none active:cursor-grabbing"
          style={{ left: s.x(h.x).toFixed(1) + 'px', top: s.y(h.y).toFixed(1) + 'px' }}
          onKeyDown={(ev) => {
            const step = (h.step ?? (view[1] - view[0]) / 50) * (ev.shiftKey ? 5 : 1);
            const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[ev.key];
            if (!by || ev.altKey || ev.ctrlKey || ev.metaKey) return;
            ev.preventDefault();
            ev.stopPropagation();
            move(h, h.x + by[0], h.y + by[1]);
          }}
          onPointerDown={(ev) => {
            ev.stopPropagation();
            if (ev.button !== 0 || !ev.isPrimary) return;
            const [x, y] = place(ev);
            held.current = { id: ev.pointerId, dx: h.x - x, dy: h.y - y };
            ev.currentTarget.setPointerCapture?.(ev.pointerId);
          }}
          onPointerMove={(ev) => {
            ev.stopPropagation();
            if (held.current?.id !== ev.pointerId) return;
            const [x, y] = place(ev);
            move(h, x + held.current.dx, y + held.current.dy);
          }}
          onPointerUp={(ev) => {
            ev.stopPropagation();
            held.current = null;
          }}
          onPointerCancel={() => (held.current = null)}
        >
          <span className="block h-4 w-4 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(5,5,16,0.7)] group-focus-visible:ring-4 group-focus-visible:ring-white/70" style={{ background: h.colour ?? INK.set }} />
        </button>
      ))}
      {handles.length <= 6 && handles.map((h) => (
        <React.Fragment key={h.id}>
          {h.axis !== 'y' && <HandleField handle={h} axis="x" view={view} />}
          {h.axis !== 'x' && <HandleField handle={h} axis="y" view={view} />}
        </React.Fragment>
      ))}
    </div>
  );
}

/** Tick marks and a frame for a chart, its vertical axis named above it. */
export function axes({ ctx, x, y, left, right, top, bottom }: Pen, xs: readonly number[], ys: readonly number[], { xName, yName, fx = String, fy = String }: { xName?: string; yName?: string; fx?: (v: number) => string; fy?: (v: number) => string } = {}) {
  ctx.save();
  ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.grid;
  ctx.fillStyle = INK.dim;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const v of xs) {
    ctx.beginPath();
    ctx.moveTo(x(v), top);
    ctx.lineTo(x(v), bottom);
    ctx.stroke();
    ctx.fillText(fx(v), x(v), bottom + 5);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const v of ys) {
    ctx.beginPath();
    ctx.moveTo(left, y(v));
    ctx.lineTo(right, y(v));
    ctx.stroke();
    ctx.fillText(fy(v), left - 5, y(v));
  }
  ctx.strokeStyle = INK.axis;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  if (yName) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = INK.text;
    ctx.fillText(yName, Math.max(4, left - 24), top - 6);
  }
  if (xName) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = INK.text;
    ctx.fillText(xName, right, bottom + 19);
  }
  ctx.restore();
}
/** Keep drawing inside the chart's frame while `f` runs. */
export function inside({ ctx, left, right, top, bottom }: Pen, f: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();
  f();
  ctx.restore();
}
/** A curve through points in the units of the view, optionally filled down to a base line. */
export function curve({ ctx, x, y }: Pen, pts: readonly (readonly [number, number])[], colour: string, { width = 2, dash = [], base, fill }: { width?: number; dash?: number[]; base?: number; fill?: string } = {}) {
  if (pts.length < 2) return;
  const trace = () => {
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b))));
  };
  ctx.save();
  if (fill && base !== undefined) {
    trace();
    ctx.lineTo(x(pts[pts.length - 1][0]), y(base));
    ctx.lineTo(x(pts[0][0]), y(base));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  trace();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}
/** A rectangle given by its corners in the units of the view. */
export function box({ ctx, x, y }: Pen, x0: number, y0: number, x1: number, y1: number, fill?: string | null, stroke?: string, width = 1) {
  const [a, b, c, d] = [Math.min(x(x0), x(x1)), Math.min(y(y0), y(y1)), Math.abs(x(x1) - x(x0)), Math.abs(y(y1) - y(y0))];
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(a, b, c, d);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.strokeRect(a, b, c, d);
  }
}
