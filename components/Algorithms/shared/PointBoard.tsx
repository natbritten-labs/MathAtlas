'use client';

import React, { useState } from 'react';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Point } from '@/lib/algorithms/core/mst';
import { INK } from './palette';

const PAD = 16;

/**
 * Points in the unit square drawn on an SVG at its container's width. In 'drag' mode points can
 * be dragged (one finger; two still pinch-zoom), and from the keyboard the arrow keys nudge the
 * selected point and Space selects the next. In 'tap' mode a press activates a point, and the
 * arrow keys move the selection and Space or Enter activates it. `under` draws edges beneath the
 * points, in the same pixel coordinates.
 */
export function PointBoard({
  points,
  mode,
  onMove,
  onActivate,
  fill,
  ring,
  under,
  height,
  label,
  radius = 7,
}: {
  points: readonly Point[];
  mode: 'drag' | 'tap';
  onMove?: (i: number, p: Point) => void;
  onActivate?: (i: number) => void;
  fill: (i: number) => string;
  ring?: (i: number) => string | undefined;
  under?: (X: (p: Point) => number, Y: (p: Point) => number, w: number, h: number) => React.ReactNode;
  height: (w: number) => number;
  label: string;
  radius?: number;
}) {
  const [ref, width] = useWidth<HTMLDivElement>(480);
  const w = Math.max(240, width);
  const h = Math.round(height(w));
  const X = (p: Point) => PAD + p.x * (w - 2 * PAD);
  const Y = (p: Point) => PAD + p.y * (h - 2 * PAD);
  const [focused, setFocused] = useState(false);
  const [selected, setSelected] = useState(0);
  const sel = Math.min(selected, points.length - 1);

  const toUnit = (e: { clientX: number; clientY: number }, el: Element): Point => {
    const box = el.getBoundingClientRect();
    const px = ((e.clientX - box.left) / (box.width || 1)) * w;
    const py = ((e.clientY - box.top) / (box.height || 1)) * h;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    return { x: clamp((px - PAD) / (w - 2 * PAD)), y: clamp((py - PAD) / (h - 2 * PAD)) };
  };
  const nearest = (p: Point) => {
    let best = -1;
    let bestD = Infinity;
    points.forEach((q, i) => {
      const d = Math.hypot((q.x - p.x) * (w - 2 * PAD), (q.y - p.y) * (h - 2 * PAD));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return bestD <= radius + 14 ? best : -1;
  };
  const drag = useSinglePointerDrag<number, SVGSVGElement>({
    onStart: (e) => {
      const i = nearest(toUnit(e, e.currentTarget));
      if (i < 0) return null;
      setSelected(i);
      if (mode === 'tap') {
        onActivate?.(i);
        return null;
      }
      return i;
    },
    onMove: (e, i) => onMove?.(i, toUnit(e, e.currentTarget)),
  });
  const onKey = (e: React.KeyboardEvent) => {
    if (!points.length) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (e.key in arrows) {
      e.preventDefault();
      const [dx, dy] = arrows[e.key];
      if (mode === 'drag') {
        const p = points[sel];
        onMove?.(sel, { x: Math.min(1, Math.max(0, p.x + dx * 0.02)), y: Math.min(1, Math.max(0, p.y + dy * 0.02)) });
      } else setSelected((sel + dx + dy + points.length) % points.length);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (mode === 'drag') setSelected((sel + 1) % points.length);
      else onActivate?.(sel);
    }
  };

  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg
        width="100%"
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        tabIndex={0}
        data-keyboard-scope
        onKeyDown={onKey}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ display: 'block', touchAction: 'pinch-zoom', cursor: mode === 'drag' ? 'grab' : 'pointer', outline: 'none' }}
        {...drag}
      >
        {under?.(X, Y, w, h)}
        {points.map((p, i) => {
          const r = ring?.(i);
          return (
            <g key={i}>
              {focused && i === sel && <circle cx={X(p)} cy={Y(p)} r={radius + 5} fill="none" stroke={INK.current} strokeWidth={1.5} strokeDasharray="3 2" />}
              <circle cx={X(p)} cy={Y(p)} r={radius} fill={fill(i)} stroke={r ?? INK.background} strokeWidth={r ? 2.5 : 1.5} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
