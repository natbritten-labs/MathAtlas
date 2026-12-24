'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWidth } from './Kit';
import { INK } from './palette';

/**
 * A grid of coloured cells on a canvas that can be painted on. A mouse always paints by dragging. A finger
 * paints by dragging only while `drawing` is on, so that otherwise it scrolls the page; a tap always works.
 * With the keyboard, arrows move a cursor and Space or Enter paints.
 */
export function PaintGrid({
  cols,
  rows,
  colour,
  outline,
  onPaint,
  drawing = false,
  label,
  max = 380,
  background = INK.background,
  smooth = false,
}: {
  cols: number;
  rows: number;
  colour: (i: number) => string;
  /** Border colour for a cell, or null. */
  outline?: (i: number) => string | null;
  /** Called with the cells under the brush. `first` starts a stroke, so a toggle can fix its value there. */
  onPaint?: (cells: number[], first: boolean) => void;
  drawing?: boolean;
  label: string;
  max?: number;
  background?: string;
  /** Leave no gaps between cells. */
  smooth?: boolean;
}) {
  const [ref, measured] = useWidth<HTMLDivElement>(320);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = Math.max(40, Math.min(max, measured));
  const cell = width / cols;
  const height = cell * rows;
  const [cursor, setCursor] = useState<number | null>(null);
  const used = useRef(false);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    // Edges are rounded to whole device pixels so that neighbouring cells meet exactly.
    const gap = smooth || cell < 7 ? 0 : 1;
    const edge = (k: number) => Math.round(k * cell * dpr) / dpr;
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      ctx.fillStyle = colour(i);
      ctx.fillRect(edge(c), edge(r), edge(c + 1) - edge(c) - gap, edge(r + 1) - edge(r) - gap);
    }
    const box = (i: number, c: string, w: number) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.strokeRect((i % cols) * cell + w / 2, Math.floor(i / cols) * cell + w / 2, cell - w, cell - w);
    };
    if (outline) for (let i = 0; i < cols * rows; i++) {
      const c = outline(i);
      if (c) box(i, c, Math.max(1, cell * 0.16));
    }
    if (cursor !== null) box(cursor, INK.picked, 2);
  }, [background, cell, colour, cols, cursor, height, outline, rows, smooth, width]);

  const at = (e: { clientX: number; clientY: number }, el: HTMLCanvasElement) => {
    const p = getCanvasPoint(e, el, cols, rows);
    const c = Math.max(0, Math.min(cols - 1, Math.floor(p.x)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(p.y)));
    return { c, r, i: r * cols + c };
  };
  const drag = useSinglePointerDrag<{ c: number; r: number }>({
    onStart: (e) => {
      used.current = false;
      if (!onPaint || (e.pointerType === 'touch' && !drawing)) return null;
      const p = at(e, e.currentTarget);
      used.current = true;
      setCursor(null);
      onPaint([p.i], true);
      return { c: p.c, r: p.r };
    },
    onMove: (e, s) => {
      const p = at(e, e.currentTarget);
      const steps = Math.max(Math.abs(p.c - s.c), Math.abs(p.r - s.r));
      if (!steps) return;
      const cells = Array.from({ length: steps }, (_, k) => Math.round(s.r + ((p.r - s.r) * (k + 1)) / steps) * cols + Math.round(s.c + ((p.c - s.c) * (k + 1)) / steps));
      s.c = p.c;
      s.r = p.r;
      onPaint?.(cells, false);
    },
  });

  return (
    <div ref={ref} className="w-full">
      <canvas
        ref={canvas}
        role={onPaint ? 'application' : 'img'}
        aria-label={onPaint ? `${label} Arrow keys move, Space paints.` : label}
        tabIndex={onPaint ? 0 : undefined}
        data-keyboard-scope={onPaint ? '' : undefined}
        className="mx-auto block rounded focus-visible:outline-2 focus-visible:outline-yellow-300"
        style={{ width, height, cursor: onPaint ? 'crosshair' : undefined, touchAction: onPaint && drawing ? 'pinch-zoom' : undefined }}
        {...(onPaint ? drag : {})}
        onClick={
          onPaint
            ? (e) => {
                // A mouse press or a drawing finger has already painted.
                if (!used.current) onPaint([at(e, e.currentTarget).i], true);
                used.current = false;
              }
            : undefined
        }
        onBlur={() => setCursor(null)}
        onKeyDown={
          onPaint
            ? (e) => {
                const now = cursor ?? 0;
                const c = now % cols;
                const r = Math.floor(now / cols);
                const move: Record<string, number> = {
                  ArrowLeft: r * cols + Math.max(0, c - 1),
                  ArrowRight: r * cols + Math.min(cols - 1, c + 1),
                  ArrowUp: Math.max(0, r - 1) * cols + c,
                  ArrowDown: Math.min(rows - 1, r + 1) * cols + c,
                };
                if (e.key in move) setCursor(cursor === null ? 0 : move[e.key]);
                else if (e.key === ' ' || e.key === 'Enter') {
                  setCursor(now);
                  onPaint([now], true);
                } else return;
                e.preventDefault();
              }
            : undefined
        }
      />
    </div>
  );
}
