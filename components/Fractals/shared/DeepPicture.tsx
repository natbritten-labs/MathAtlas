'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { panZoomKey, useWheelZoom } from '@/hooks/useWheelZoom';
import { fromFixed } from '@/lib/fractals/fixed';
import type { Family } from '@/lib/fractals/escape';
import { MAX_HALF, MIN_HALF, moveView, zoomView, type DeepView } from '@/lib/fractals/scene';
import { paintDeep, type Look, type PaintReport } from './deepPainter';

const KEY_ZOOM = 1.25;

/**
 * An escape-time picture that can be moved and magnified. The wheel, two fingers, the arrow keys and
 * + and − always work, and a mouse drags it. One finger scrolls the page, as everywhere else, until
 * the reader presses the button that gives the picture that finger too.
 */
export function DeepPicture({ family, view, onView, steps, look, plain = false, aspect = 1.4, label, onReport, onPoint, children }: {
  family: Family;
  view: DeepView;
  onView: (v: DeepView) => void;
  steps: number;
  look: Look;
  plain?: boolean;
  aspect?: number;
  label: string;
  onReport?: (r: PaintReport) => void;
  /** The point of the plane under the mouse, or under a finger that taps. */
  onPoint?: (re: number, im: number) => void;
  /** Things to lay over the picture. */
  children?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [grab, setGrab] = useState(false);
  const [touch, setTouch] = useState(false);
  const latest = useRef({ view, onView, onReport, onPoint });
  latest.current = { view, onView, onReport, onPoint };
  /** What is on the canvas now, to stretch into place while the next picture is computed. */
  const shown = useRef<{ view: DeepView; family: Family } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    setTouch(!!window.matchMedia?.('(any-pointer: coarse)').matches);
    const read = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      setSize({ w: Math.round(el.clientWidth * dpr), h: Math.round(el.clientHeight * dpr) });
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { palette, shading } = look;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !size.w || !size.h) return;
    const before = shown.current;
    if (el.width !== size.w || el.height !== size.h) {
      el.width = size.w;
      el.height = size.h;
      shown.current = null;
    } else if (before && before.family === family && before.view !== view) {
      const ctx = el.getContext('2d');
      const copy = document.createElement('canvas');
      copy.width = size.w;
      copy.height = size.h;
      copy.getContext('2d')?.drawImage(el, 0, 0);
      const k = before.view.half / view.half;
      const unit = size.w / (2 * view.half);
      const dx = fromFixed(before.view.centre.re - view.centre.re) * unit;
      const dy = -fromFixed(before.view.centre.im - view.centre.im) * unit;
      if (ctx && k > 0.02 && k < 50 && Math.hypot(dx, dy) < 50 * size.w) {
        ctx.fillStyle = '#06060e';
        ctx.fillRect(0, 0, size.w, size.h);
        ctx.drawImage(copy, size.w / 2 + dx - (k * size.w) / 2, size.h / 2 + dy - (k * size.h) / 2, k * size.w, k * size.h);
      }
    }
    shown.current = { view, family };
    let stop = () => {};
    const start = () => (stop = paintDeep(el, { family, view, steps, plain }, { palette, shading }, (r) => latest.current.onReport?.(r)));
    // Deep or long pictures wait until the view has stopped changing.
    const wait = steps > 4000 || view.half < 1e-24 || plain ? 90 : 0;
    const timer = wait ? setTimeout(start, wait) : undefined;
    if (!wait) start();
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [family, view, steps, palette, shading, plain, size]);

  const zoomAt = useCallback((px: number, py: number, factor: number): boolean => {
    const el = box.current;
    const { view: v, onView: set } = latest.current;
    if (!el) return false;
    if ((factor > 1 && v.half <= MIN_HALF) || (factor < 1 && v.half >= MAX_HALF)) return false;
    const w = el.clientWidth || 1;
    const unit = (2 * v.half) / w;
    // Several wheel events can arrive before the next render, so the next one starts from here.
    latest.current.view = zoomView(v, factor, (px - w / 2) * unit, ((el.clientHeight || 1) / 2 - py) * unit);
    set(latest.current.view);
    return true;
  }, []);
  useWheelZoom(box, (e) => zoomAt(e.x, e.y, e.factor));

  // Two fingers move and magnify. React cannot attach the listeners that keep the browser from doing it instead.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let last: { x: number; y: number; d: number } | null = null;
    const read = (e: TouchEvent) => {
      const r = el.getBoundingClientRect();
      const [a, b] = [e.touches[0], e.touches[1]];
      return { x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 };
    };
    const start = (e: TouchEvent) => {
      last = e.touches.length === 2 ? read(e) : null;
      if (last && e.cancelable) e.preventDefault();
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !last) return;
      if (e.cancelable) e.preventDefault();
      const now = read(e);
      const { view: v, onView: set } = latest.current;
      const unit = (2 * v.half) / (el.clientWidth || 1);
      const moved = moveView(v, (last.x - now.x) * unit, (now.y - last.y) * unit);
      const next = zoomView(moved, now.d / last.d, (now.x - el.clientWidth / 2) * unit, (el.clientHeight / 2 - now.y) * unit);
      last = now;
      latest.current.view = next;
      set(next);
    };
    const end = () => (last = null);
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, []);

  const drag = useRef<{ id: number; x: number; y: number; from: DeepView; moved: boolean } | null>(null);
  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const unit = (2 * view.half) / (r.width || 1);
    onPoint?.(fromFixed(view.centre.re) + (e.clientX - r.left - r.width / 2) * unit, fromFixed(view.centre.im) - (e.clientY - r.top - r.height / 2) * unit);
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (!e.isPrimary) {
      // A second finger: the pinch takes over, from where the drag began.
      if (drag.current?.moved) onView(drag.current.from);
      drag.current = null;
      return;
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: view, moved: false };
    if (e.pointerType === 'mouse' || grab) e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      if (e.pointerType === 'mouse') point(e);
      return;
    }
    if (d.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) d.moved = true;
    if (!d.moved || (e.pointerType !== 'mouse' && !grab)) return;
    const unit = (2 * d.from.half) / (e.currentTarget.clientWidth || 1);
    onView(moveView(d.from, (d.x - e.clientX) * unit, (e.clientY - d.y) * unit));
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (d && d.id === e.pointerId && !d.moved) point(e);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const act = panZoomKey(e);
    if (!act) return;
    e.preventDefault();
    e.stopPropagation();
    if ('zoom' in act) onView(zoomView(view, act.zoom > 0 ? KEY_ZOOM : 1 / KEY_ZOOM));
    else onView(moveView(view, 0.2 * act.pan[0] * view.half, (0.2 * act.pan[1] * view.half) / aspect));
  };

  const button = 'pointer-events-auto flex h-10 w-10 items-center justify-center rounded-md border border-white/20 bg-[#0a0a1a]/75 text-lg text-white hover:bg-[#0a0a1a] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-white';
  return (
    <div className="relative" data-keyboard-scope>
      <div
        ref={box}
        role="application"
        tabIndex={0}
        aria-label={label}
        className="relative w-full cursor-grab select-none overflow-hidden bg-[#06060e] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white active:cursor-grabbing"
        style={{ aspectRatio: String(aspect), touchAction: grab ? 'none' : 'pan-y' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={onKey}
      >
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ touchAction: grab ? 'none' : 'pan-y' }} aria-hidden="true" />
      </div>
      <div className="pointer-events-none absolute right-2 top-2 flex flex-col gap-1.5">
        <button type="button" className={button} aria-label="Zoom in" disabled={view.half <= MIN_HALF} onClick={() => onView(zoomView(view, 2))}>+</button>
        <button type="button" className={button} aria-label="Zoom out" disabled={view.half >= MAX_HALF} onClick={() => onView(zoomView(view, 0.5))}>−</button>
      </div>
      {touch && (
        <div className="pointer-events-none absolute left-2 top-2">
          <ToggleButton pressed={grab} onPressedChange={setGrab} className="pointer-events-auto bg-[#0a0a1a]/75 text-white" aria-label="Move the picture with one finger">
            {grab ? 'Done' : 'Drag with one finger'}
          </ToggleButton>
        </div>
      )}
      {children}
    </div>
  );
}
