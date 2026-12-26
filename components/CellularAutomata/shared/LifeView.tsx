'use client';

import React, { useRef, useState, type RefObject } from 'react';
import type { Universe } from '@/lib/cellular-automata/universe';
import { panZoomKey, useWheelZoom } from '@/hooks/useWheelZoom';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { ActionButton, INK, count, drawCells, rgb, useCanvas } from './Kit';

/** The cell in the middle of the view, and how many pixels a cell is wide (far below 1 when zoomed out). */
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}
const LIVE = rgb(INK.live);
const MOST = 40;
/** The camera that shows a box of cells with some room round it. */
export const cameraFor = (b: { x0: number; y0: number; x1: number; y1: number } | null, width: number, height: number, room = 1.15): Camera =>
  b ? { x: (b.x0 + b.x1 + 1) / 2, y: (b.y0 + b.y1 + 1) / 2, zoom: Math.min(MOST, Math.min(width / ((b.x1 - b.x0 + 3) * room), height / ((b.y1 - b.y0 + 3) * room))) } : { x: 0, y: 0, zoom: 12 };

/** 10 million, 100 billion, 10 trillion and so on, for powers of ten; canvas text has no superscripts. */
const bigCount = (n: number): string => {
  const zeros = Math.round(Math.log10(n));
  const name = { 2: 'million', 3: 'billion', 4: 'trillion' }[Math.floor(zeros / 3)];
  return name ? `${10 ** (zeros % 3)} ${name}` : `1 with ${zeros} zeros,`;
};

export interface LifeViewProps {
  read: () => Universe;
  camera: Camera;
  onCamera: (c: Camera) => void;
  redraw: unknown;
  label: string;
  /** With `onPaint` a drag draws; without it a drag moves the view. */
  onPaint?: (x: number, y: number, first: boolean) => void;
  overlay?: (ctx: CanvasRenderingContext2D, at: (x: number, y: number) => [number, number], zoom: number, width: number, height: number) => void;
  height?: number;
  colour?: readonly [number, number, number];
  boxRef?: RefObject<HTMLDivElement | null>;
  buttons?: React.ReactNode;
  /** Smallest zoom allowed. */
  least?: number;
}
/** A window on an unlimited grid: drag to move, wheel, buttons or + and − to zoom, down to patterns billions of cells wide. */
export function LifeView({ read, camera, onCamera, redraw, label: name, onPaint, overlay, height = 420, colour = LIVE, boxRef, buttons, least = 2e-12 }: LifeViewProps) {
  const own = useRef<HTMLDivElement>(null);
  const box = boxRef ?? own;
  const [cursor, setCursor] = useState(false);
  const size = useRef({ w: 600, h: height });
  const held = useRef(new Float32Array(0));
  const ref = useCanvas(
    (ctx, w, h) => {
      size.current = { w, h };
      const { x, y, zoom } = camera;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Squares of 2^k cells, each covering at least one device pixel.
      const s = 2 ** Math.max(0, Math.ceil(Math.log2(1 / (zoom * dpr))));
      const x0 = Math.floor((x - w / 2 / zoom) / s) * s;
      const y0 = Math.floor((y - h / 2 / zoom) / s) * s;
      const nw = Math.ceil(w / zoom / s) + 2;
      const nh = Math.ceil(h / zoom / s) + 2;
      if (held.current.length < nw * nh) held.current = new Float32Array(nw * nh);
      const full = held.current;
      full.fill(0, 0, nw * nh);
      read().view(full, nw, nh, x0, y0, s);
      const at = (cx: number, cy: number): [number, number] => [w / 2 + (cx - x) * zoom, h / 2 + (cy - y) * zoom];
      const [px, py] = at(x0, y0);
      drawCells(
        ctx,
        nw,
        nh,
        (i, data, k) => {
          const v = full[i];
          // A square that holds even one cell stays visible.
          const b = v > 0 ? 0.42 + 0.58 * Math.sqrt(v) : 0;
          data[k] = 10 + (colour[0] - 10) * b;
          data[k + 1] = 10 + (colour[1] - 10) * b;
          data[k + 2] = 26 + (colour[2] - 26) * b;
        },
        { x: px, y: py, w: nw * s * zoom, h: nh * s * zoom },
      );
      if (zoom >= 7) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= nw; i++) {
          ctx.moveTo(px + i * zoom, 0);
          ctx.lineTo(px + i * zoom, h);
        }
        for (let j = 0; j <= nh; j++) {
          ctx.moveTo(0, py + j * zoom);
          ctx.lineTo(w, py + j * zoom);
        }
        ctx.stroke();
      }
      overlay?.(ctx, at, zoom, w, h);
      if (cursor && onPaint) {
        const [a, b] = at(Math.floor(x), Math.floor(y));
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(a - 1, b - 1, zoom + 2, zoom + 2);
      }
      // A scale bar: a round number of cells.
      const cells = 10 ** Math.floor(Math.log10((w * 0.3) / zoom));
      const n = cells >= 1 ? cells : 1;
      ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
      ctx.fillRect(8, h - 30, Math.max(70, n * zoom + 12, ctx.measureText(count(n)).width + 40), 24);
      ctx.fillStyle = INK.exact;
      ctx.fillRect(14, h - 12, n * zoom, 2);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(n >= 1e6 ? `${bigCount(n)} cells` : `${count(n)} ${n === 1 ? 'cell' : 'cells'}`, 14, h - 17);
    },
    [redraw, camera, cursor, colour, !!onPaint],
  );
  const zoomed = (factor: number, px = size.current.w / 2, py = size.current.h / 2): Camera | null => {
    const zoom = Math.max(least, Math.min(MOST, camera.zoom * factor));
    if (zoom === camera.zoom) return null;
    const [dx, dy] = [px - size.current.w / 2, py - size.current.h / 2];
    return { x: camera.x + dx / camera.zoom - dx / zoom, y: camera.y + dy / camera.zoom - dy / zoom, zoom };
  };
  useWheelZoom(box, (e) => {
    const next = zoomed(e.factor, e.x, e.y);
    if (next) onCamera(next);
    return !!next;
  });
  const cellAt = (e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.floor(camera.x + (e.clientX - r.left - r.width / 2) / camera.zoom), Math.floor(camera.y + (e.clientY - r.top - r.height / 2) / camera.zoom)];
  };
  const drag = useSinglePointerDrag<{ paint: boolean; x: number; y: number; from: Camera }>({
    onStart: (e) => {
      setCursor(false);
      if (onPaint) {
        const [x, y] = cellAt(e);
        onPaint(x, y, true);
        return { paint: true, x, y, from: camera };
      }
      return { paint: false, x: e.clientX, y: e.clientY, from: camera };
    },
    onMove: (e, d) => {
      if (!d.paint) {
        onCamera({ ...camera, x: d.from.x - (e.clientX - d.x) / camera.zoom, y: d.from.y - (e.clientY - d.y) / camera.zoom });
        return;
      }
      const [x, y] = cellAt(e);
      const n = Math.max(Math.abs(x - d.x), Math.abs(y - d.y));
      for (let k = 1; k <= n && n < 2000; k++) onPaint?.(Math.round(d.x + ((x - d.x) * k) / n), Math.round(d.y + ((y - d.y) * k) / n), false);
      d.x = x;
      d.y = y;
    },
  });
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (onPaint && (e.key === ' ' || e.key === 'Enter')) {
      setCursor(true);
      onPaint(Math.floor(camera.x), Math.floor(camera.y), true);
      e.preventDefault();
      return;
    }
    const action = panZoomKey(e);
    if (!action) return;
    e.preventDefault();
    if ('zoom' in action) {
      const next = zoomed(action.zoom > 0 ? 1.5 : 1 / 1.5);
      if (next) onCamera(next);
      return;
    }
    // While drawing, the arrows move by one cell under a cursor in the middle.
    const by = onPaint ? 1 : 60 / camera.zoom;
    if (onPaint) setCursor(true);
    onCamera({ ...camera, x: (onPaint ? Math.floor(camera.x) + 0.5 : camera.x) + action.pan[0] * by, y: (onPaint ? Math.floor(camera.y) + 0.5 : camera.y) - action.pan[1] * by });
  };
  return (
    <div ref={box} className="relative" style={{ background: INK.background }}>
      <canvas
        ref={ref}
        role="application"
        aria-label={name}
        tabIndex={0}
        className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        style={{ height, touchAction: 'pinch-zoom', cursor: onPaint ? 'crosshair' : 'grab' }}
        onKeyDown={onKeyDown}
        onBlur={() => setCursor(false)}
        {...drag}
      />
      <div className="absolute right-2 top-2 flex gap-1">
        {buttons}
        <ActionButton aria-label="Zoom in" onClick={() => { const c = zoomed(2); if (c) onCamera(c); }}>+</ActionButton>
        <ActionButton aria-label="Zoom out" onClick={() => { const c = zoomed(0.5); if (c) onCamera(c); }}>−</ActionButton>
      </div>
    </div>
  );
}
