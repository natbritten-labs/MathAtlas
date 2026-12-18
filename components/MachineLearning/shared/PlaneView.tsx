'use client';

import React, { useEffect, useRef } from 'react';
import { useWidth, FONT } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { INK } from './palette';

/**
 * A square view of the plane for the 2D demos: an optional shaded background (a model's decision
 * regions or a loss surface, drawn on a small canvas and smoothed by the browser as it scales up),
 * points on top, and anything else the demo draws in SVG. Tapping empty space calls onTap;
 * dragging a point calls onDragPoint. Both work by touch (one finger) and mouse.
 */

export interface Domain {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface PlanePoint {
  x: number;
  y: number;
  fill: string;
  /** Draw hollow (for held-out points). */
  hollow?: boolean;
  /** Extra outline, e.g. a support vector or a misclassified point. */
  ring?: string;
  r?: number;
}

export interface Scales {
  sx: (x: number) => number;
  sy: (y: number) => number;
  size: number;
}

export function PlaneView({
  domain,
  label,
  heat,
  heatCells = 64,
  heatVersion,
  points = [],
  onTap,
  onDragPoint,
  children,
  maxSize = 440,
  axes = true,
}: {
  domain: Domain;
  label: string;
  /** RGBA (0–255) for the background at a point; omit for a plain background. */
  heat?: (x: number, y: number) => [number, number, number, number];
  heatCells?: number;
  /** Change this to redraw the background. */
  heatVersion?: unknown;
  points?: readonly PlanePoint[];
  onTap?: (x: number, y: number) => void;
  onDragPoint?: (index: number, x: number, y: number) => void;
  children?: (s: Scales) => React.ReactNode;
  maxSize?: number;
  axes?: boolean;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const size = Math.max(200, Math.min(maxSize, width));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { x0, x1, y0, y1 } = domain;
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * size;
  const sy = (y: number) => size - ((y - y0) / (y1 - y0)) * size;
  const toWorld = (px: number, py: number) => ({ x: x0 + (px / size) * (x1 - x0), y: y0 + ((size - py) / size) * (y1 - y0) });

  const heatRef = useRef(heat);
  heatRef.current = heat;
  useEffect(() => {
    const canvas = canvasRef.current;
    const f = heatRef.current;
    if (!canvas || !f) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const n = heatCells;
    const image = ctx.createImageData(n, n);
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const x = x0 + ((c + 0.5) / n) * (x1 - x0);
        const y = y1 - ((r + 0.5) / n) * (y1 - y0);
        const [R, G, B, A] = f(x, y);
        const k = 4 * (r * n + c);
        image.data[k] = R;
        image.data[k + 1] = G;
        image.data[k + 2] = B;
        image.data[k + 3] = A;
      }
    ctx.putImageData(image, 0, 0);
  }, [heatVersion, heatCells, x0, x1, y0, y1]);

  const svgPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { px: box.width > 0 ? ((e.clientX - box.left) / box.width) * size : 0, py: box.height > 0 ? ((e.clientY - box.top) / box.height) * size : 0 };
  };
  const drag = useSinglePointerDrag<{ index: number }, SVGSVGElement>({
    onStart: (e) => {
      const { px, py } = svgPoint(e);
      if (onDragPoint) {
        let best = -1;
        let bestD = 18;
        points.forEach((p, i) => {
          const d = Math.hypot(sx(p.x) - px, sy(p.y) - py);
          if (d < bestD) [best, bestD] = [i, d];
        });
        if (best >= 0) return { index: best };
      }
      if (onTap) {
        const w = toWorld(px, py);
        onTap(w.x, w.y);
      }
      return null;
    },
    onMove: (e, s) => {
      const { px, py } = svgPoint(e);
      const w = toWorld(Math.max(0, Math.min(size, px)), Math.max(0, Math.min(size, py)));
      onDragPoint?.(s.index, w.x, w.y);
    },
  });
  const interactive = Boolean(onTap || onDragPoint);

  return (
    <div ref={ref} className="flex w-full justify-center">
      <div className="relative" style={{ width: size, height: size, background: INK.background }}>
        {heat && <canvas ref={canvasRef} width={heatCells} height={heatCells} className="absolute inset-0 h-full w-full" aria-hidden />}
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={label}
          className="absolute inset-0"
          style={{ touchAction: interactive ? 'pinch-zoom' : undefined, cursor: interactive ? 'crosshair' : undefined }}
          {...(interactive ? drag : {})}
        >
          {axes && (
            <g>
              {x0 < 0 && x1 > 0 && <line x1={sx(0)} x2={sx(0)} y1={0} y2={size} stroke={INK.grid} />}
              {y0 < 0 && y1 > 0 && <line x1={0} x2={size} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />}
            </g>
          )}
          {children?.({ sx, sy, size })}
          {points.map((p, i) => (
            <g key={i}>
              {p.ring && <circle cx={sx(p.x)} cy={sy(p.y)} r={(p.r ?? 4.5) + 3.5} fill="none" stroke={p.ring} strokeWidth={2} />}
              <circle
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={p.r ?? 4.5}
                fill={p.hollow ? INK.background : p.fill}
                stroke={p.hollow ? p.fill : 'rgba(10,10,26,0.9)'}
                strokeWidth={p.hollow ? 2 : 1}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/** A legend row of coloured dots with labels, in HTML so it wraps on a phone. */
export function Legend({ items }: { items: readonly { colour: string; label: React.ReactNode; hollow?: boolean; line?: boolean; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" style={{ fontSize: FONT.tick }}>
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.line ? (
            <svg width={18} height={8} aria-hidden>
              <line x1={1} x2={17} y1={4} y2={4} stroke={it.colour} strokeWidth={2.5} strokeDasharray={it.dashed ? '4 3' : undefined} />
            </svg>
          ) : (
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: it.hollow ? 'transparent' : it.colour, border: `2px solid ${it.colour}` }}
            />
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** Blend a class colour into the background with weight a ∈ [0, 1]. */
export function shade(rgb: readonly [number, number, number], a: number): [number, number, number, number] {
  const t = Math.max(0, Math.min(1, a));
  return [10 + (rgb[0] - 10) * t, 10 + (rgb[1] - 10) * t, 26 + (rgb[2] - 26) * t, 255];
}

/** A diverging two-class shade from a probability p of class 1: class 0 colour below ½, class 1 above. */
export function probabilityShade(p: number, c0: readonly [number, number, number], c1: readonly [number, number, number], strength = 0.35) {
  return p >= 0.5 ? shade(c1, (p - 0.5) * 2 * strength + 0.06) : shade(c0, (0.5 - p) * 2 * strength + 0.06);
}
