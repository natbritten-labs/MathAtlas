'use client';

import React from 'react';

/** Cube colours, shared by every A₅ demo so cube k is always the same colour. */
export const CUBE_COLORS = ['#f43f5e', '#f59e0b', '#34d399', '#38bdf8', '#a78bfa'] as const;
export const CUBE_NAMES = ['rose', 'amber', 'green', 'sky', 'violet'] as const;

/** Conjugacy-class colours for the 60 rotations. */
export const CLASS_COLORS: Record<string, string> = {
  identity: '#e2e8f0',
  edge: '#2dd4bf',
  vertex: '#fb923c',
  face72: '#f472b6',
  face144: '#818cf8',
};

const SLOT = Array.from({ length: 5 }, (_, i) => {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
  return [Math.cos(a), Math.sin(a)] as const;
});

/**
 * A permutation of the five cubes as a pentagon of coloured dots with an
 * arrow from each cube's position to where it is carried.
 */
export function RotationGlyph({
  perm,
  size = 44,
  className,
  strokeScale = 1,
  occupants,
}: {
  perm: readonly number[];
  /** Which cube sits at each position, if not cube k at position k. */
  occupants?: readonly number[];
  size?: number;
  className?: string;
  strokeScale?: number;
}) {
  const R = 1;
  const r = 0.26;
  const id = React.useId().replace(/:/g, '');
  const colorAt = (slot: number) => CUBE_COLORS[occupants ? occupants[slot] : slot];
  return (
    <svg viewBox="-1.45 -1.45 2.9 2.9" width={size} height={size} className={className} aria-hidden>
      <defs>
        {CUBE_COLORS.map((_, i) => (
          <marker key={i} id={`h${id}${i}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={colorAt(i)} />
          </marker>
        ))}
      </defs>
      {perm.map((to, from) => {
        if (to === from) return null;
        const [x1, y1] = SLOT[from];
        const [x2, y2] = SLOT[to];
        // Bow each arrow toward the centre; shorten both ends so it starts and stops at the dots.
        const mx = (x1 + x2) * 0.3;
        const my = (y1 + y2) * 0.3;
        const trim = (ax: number, ay: number, bx: number, by: number) => {
          const d = Math.hypot(bx - ax, by - ay);
          return [ax + ((bx - ax) * (r + 0.06)) / d, ay + ((by - ay) * (r + 0.06)) / d];
        };
        const [sx, sy] = trim(x1 * R, y1 * R, mx, my);
        const [ex, ey] = trim(x2 * R, y2 * R, mx, my);
        return (
          <path
            key={from}
            d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
            fill="none"
            stroke={colorAt(from)}
            strokeWidth={0.13 * strokeScale}
            markerEnd={`url(#h${id}${from})`}
          />
        );
      })}
      {SLOT.map(([x, y], i) => (
        <circle key={i} cx={x * R} cy={y * R} r={r} fill={colorAt(i)} stroke="#0a0a1a" strokeWidth={0.08} />
      ))}
    </svg>
  );
}
