import React from 'react';
import type { Shape } from '@/lib/data-structures/catalan';
import { INK } from '../shared/palette';

interface Dot {
  x: number;
  y: number;
  parent: number;
}

function dotsOf(shape: Shape): Dot[] {
  const dots: Dot[] = [];
  let column = 0;
  const walk = (s: Shape, y: number): number => {
    const left = s.left ? walk(s.left, y + 1) : -1;
    const me = dots.push({ x: column++, y, parent: -1 }) - 1;
    if (left >= 0) dots[left].parent = me;
    if (s.right) dots[walk(s.right, y + 1)].parent = me;
    return me;
  };
  walk(shape, 0);
  return dots;
}

/** A tree shape drawn in a w × h box, each node in the column of its rank; `labels` writes the ranks 1..n. */
export function ShapeView({ shape, w, h, r = 3, colour = INK.item, labels = false }: { shape: Shape; w: number; h: number; r?: number; colour?: string; labels?: boolean }) {
  const dots = dotsOf(shape);
  const n = dots.length;
  const X = (d: Dot) => ((d.x + 0.5) / n) * w;
  const Y = (d: Dot) => r + 2 + (d.y * (h - 2 * r - 4)) / Math.max(1, n - 1);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden style={{ display: 'block', maxWidth: '100%' }}>
      {dots.map((d, i) => d.parent >= 0 && <line key={i} x1={X(d)} y1={Y(d)} x2={X(dots[d.parent])} y2={Y(dots[d.parent])} stroke={INK.axis} strokeWidth={1.3} />)}
      {dots.map((d, i) => (
        <g key={i}>
          <circle cx={X(d)} cy={Y(d)} r={r} fill={colour} />
          {labels && (
            <text x={X(d)} y={Y(d) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK.background}>
              {i + 1}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
