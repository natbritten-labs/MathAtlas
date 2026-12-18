'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { INK } from './palette';

/**
 * A grid of cells drawn on a canvas at its container's width. With `onPaint`, pressing and dragging
 * paints cells (each cell once per drag); keyboard users move a cursor with the arrow keys and
 * paint with Space or Enter. `path` is drawn as a line through cell centres; `labels` put a letter
 * in a cell (start and goal).
 */
export function GridBoard({
  w,
  h,
  colour,
  path,
  labels,
  onPaint,
  label,
  maxHeight = 420,
}: {
  w: number;
  h: number;
  colour: (i: number) => string;
  path?: readonly number[];
  labels?: { cell: number; text: string; colour: string }[];
  onPaint?: (i: number, first: boolean) => void;
  label: string;
  maxHeight?: number;
}) {
  const [wrapRef, width] = useWidth<HTMLDivElement>(480);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cell = Math.max(4, Math.min(Math.floor((width - 4) / w), Math.floor(maxHeight / h), 32));
  const W = cell * w;
  const H = cell * h;
  const [cursor, setCursor] = useState<number | null>(null);
  const painted = useRef(new Set<number>());

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, W, H);
    const gap = cell >= 10 ? 1 : 0;
    for (let i = 0; i < w * h; i++) {
      const x = i % w;
      const y = (i - x) / w;
      ctx.fillStyle = colour(i);
      ctx.fillRect(x * cell + gap / 2, y * cell + gap / 2, cell - gap, cell - gap);
    }
    if (path && path.length > 1) {
      ctx.strokeStyle = INK.done;
      ctx.lineWidth = Math.max(2, cell / 4);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      path.forEach((p, k) => {
        const px = (p % w) * cell + cell / 2;
        const py = Math.floor(p / w) * cell + cell / 2;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    for (const l of labels ?? []) {
      const px = (l.cell % w) * cell;
      const py = Math.floor(l.cell / w) * cell;
      ctx.fillStyle = l.colour;
      ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
      if (cell >= 12) {
        ctx.fillStyle = INK.background;
        ctx.font = `bold ${Math.min(14, cell - 4)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(l.text, px + cell / 2, py + cell / 2 + 1);
      }
    }
    if (cursor !== null && onPaint) {
      ctx.strokeStyle = INK.current;
      ctx.lineWidth = 2;
      ctx.strokeRect((cursor % w) * cell + 1, Math.floor(cursor / w) * cell + 1, cell - 2, cell - 2);
    }
  }, [W, H, w, h, cell, colour, path, labels, cursor, onPaint]);

  const cellAt = (e: { clientX: number; clientY: number }, el: HTMLCanvasElement) => {
    const p = getCanvasPoint(e, el, W, H);
    const x = Math.floor(p.x / cell);
    const y = Math.floor(p.y / cell);
    return x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1;
  };
  const drag = useSinglePointerDrag<true>({
    onStart: (e) => {
      if (!onPaint) return null;
      painted.current = new Set();
      const i = cellAt(e, e.currentTarget);
      if (i >= 0) {
        painted.current.add(i);
        onPaint(i, true);
      }
      return true;
    },
    onMove: (e) => {
      const i = cellAt(e, e.currentTarget);
      if (i >= 0 && !painted.current.has(i)) {
        painted.current.add(i);
        onPaint?.(i, false);
      }
    },
  });
  const onKey = (e: React.KeyboardEvent) => {
    if (!onPaint) return;
    const cur = cursor ?? Math.floor(h / 2) * w + Math.floor(w / 2);
    const x = cur % w;
    const y = Math.floor(cur / w);
    const moves: Record<string, number> = {
      ArrowLeft: x > 0 ? cur - 1 : cur,
      ArrowRight: x < w - 1 ? cur + 1 : cur,
      ArrowUp: y > 0 ? cur - w : cur,
      ArrowDown: y < h - 1 ? cur + w : cur,
    };
    if (e.key in moves) {
      e.preventDefault();
      setCursor(moves[e.key]);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setCursor(cur);
      onPaint(cur, true);
    }
  };

  return (
    <div ref={wrapRef} className="flex w-full justify-center">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        tabIndex={onPaint ? 0 : undefined}
        data-keyboard-scope={onPaint ? true : undefined}
        onKeyDown={onKey}
        onBlur={() => setCursor(null)}
        style={{ width: W, height: H, touchAction: onPaint ? 'pinch-zoom' : undefined, cursor: onPaint ? 'crosshair' : undefined }}
        {...(onPaint ? drag : {})}
      />
    </div>
  );
}
