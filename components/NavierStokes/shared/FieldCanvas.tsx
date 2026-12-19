'use client';

import React, { useEffect, useRef } from 'react';
import { getCanvasPoint } from '@/lib/canvas-pointer';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { divergingRgb, dyeRgb, magnitudeRgb } from './palette';

export type Colormap = 'diverging' | 'dye' | 'magnitude';

/**
 * A scalar field on an nx × ny grid (row-major, index y·nx + x, y up the screen in the field's own
 * coordinates) drawn to a canvas at its container's width, smoothed. Optional stirring: a drag
 * reports positions and displacements in field coordinates (x from 0 to `extent[0]`, y from 0 to
 * `extent[1]`); arrow keys stir at the centre when the canvas has focus.
 */
export function FieldCanvas({
  field,
  nx,
  ny = nx,
  scale,
  colormap = 'diverging',
  extent = [2 * Math.PI, 2 * Math.PI],
  onStir,
  onPick,
  label,
  maxHeight = 520,
  overlay,
  revision,
}: {
  field: ArrayLike<number>;
  nx: number;
  ny?: number;
  /** The value drawn at full colour; larger values saturate. */
  scale: number;
  colormap?: Colormap;
  extent?: [number, number];
  onStir?: (x: number, y: number, dx: number, dy: number) => void;
  /** Reports a tap or click position in field coordinates (and drags, while the pointer is down). */
  onPick?: (x: number, y: number) => void;
  label: string;
  maxHeight?: number;
  /** Extra drawing on top, in canvas CSS pixels. */
  overlay?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  /** Change this to force a redraw when the field array is mutated in place. */
  revision?: number;
}) {
  const [box, width] = useWidth<HTMLDivElement>(480);
  const canvas = useRef<HTMLCanvasElement>(null);
  const off = useRef<HTMLCanvasElement | null>(null);
  const height = Math.min(maxHeight, Math.round((width * ny) / nx));
  const drawWidth = Math.round((height * nx) / ny) < width ? Math.round((height * nx) / ny) : width;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    c.width = Math.round(drawWidth * dpr);
    c.height = Math.round(height * dpr);
    if (!off.current) off.current = document.createElement('canvas');
    const o = off.current;
    o.width = nx;
    o.height = ny;
    const octx = o.getContext('2d');
    if (!octx) return;
    const img = octx.createImageData(nx, ny);
    const s = scale > 0 && Number.isFinite(scale) ? scale : 1;
    const map = colormap === 'diverging' ? divergingRgb : colormap === 'dye' ? dyeRgb : magnitudeRgb;
    for (let y = 0; y < ny; y++) {
      // Field row y is drawn with y increasing upwards.
      const row = ny - 1 - y;
      for (let x = 0; x < nx; x++) {
        const v = field[y * nx + x];
        const [r, g, b] = map(Number.isFinite(v) ? v / s : 0);
        const k = 4 * (row * nx + x);
        img.data[k] = r;
        img.data[k + 1] = g;
        img.data[k + 2] = b;
        img.data[k + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(o, 0, 0, drawWidth, height);
    if (overlay) overlay(ctx, drawWidth, height);
  }, [field, nx, ny, scale, colormap, drawWidth, height, overlay, revision]);

  const toField = (e: { clientX: number; clientY: number }) => {
    const p = getCanvasPoint(e, canvas.current!, drawWidth, height);
    return { x: (p.x / drawWidth) * extent[0], y: (1 - p.y / height) * extent[1] };
  };

  const drag = useSinglePointerDrag<{ x: number; y: number }>({
    onStart: (e) => {
      if (!onStir && !onPick) return null;
      const p = toField(e);
      onPick?.(p.x, p.y);
      return p;
    },
    onMove: (e, state) => {
      const p = toField(e);
      onPick?.(p.x, p.y);
      const dx = p.x - state.x;
      const dy = p.y - state.y;
      if (dx * dx + dy * dy > 1e-6) onStir?.(p.x, p.y, dx, dy);
      state.x = p.x;
      state.y = p.y;
    },
  });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!onStir) return;
    const step = 0.25;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    onStir(extent[0] / 2, extent[1] / 2, v[0], v[1]);
  };

  return (
    <div ref={box} className="w-full" data-keyboard-scope={onStir ? true : undefined}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        tabIndex={onStir ? 0 : undefined}
        onKeyDown={onKeyDown}
        style={{ width: drawWidth, height, display: 'block', margin: '0 auto', touchAction: onStir || onPick ? 'pinch-zoom' : undefined, cursor: onStir || onPick ? 'crosshair' : undefined }}
        {...(onStir || onPick ? drag : {})}
      />
    </div>
  );
}
