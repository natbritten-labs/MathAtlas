'use client';

import React from 'react';
import { type BallPiece, HUB, type P2 } from '@/lib/topology/metrics';
import { INK } from '../shared/palette';

/** A square window [−L, L]² onto the plane, for drawing balls of plane metrics. */
const VIEW = 2;
export const SIZE = 300;
export const toScreen = ([x, y]: P2): [number, number] => [((x + VIEW) / (2 * VIEW)) * SIZE, ((VIEW - y) / (2 * VIEW)) * SIZE];
const fromScreen = (sx: number, sy: number): P2 => [(sx / SIZE) * 2 * VIEW - VIEW, VIEW - (sy / SIZE) * 2 * VIEW];

/** Read a click on the SVG as a point of the plane, rounded to 0.05. */
export function clickPoint(e: React.MouseEvent<SVGSVGElement>): P2 | null {
  const rect = e.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const [x, y] = fromScreen(((e.clientX - rect.left) / rect.width) * SIZE, ((e.clientY - rect.top) / rect.height) * SIZE);
  const r = (v: number) => Math.max(-VIEW, Math.min(VIEW, Math.round(v * 20) / 20));
  return [r(x), r(y)];
}

export function BallPieces({ pieces, colour, opacity = 0.28 }: { pieces: BallPiece[]; colour: string; opacity?: number }) {
  return (
    <g>
      {pieces.map((p, i) => {
        if (p.type === 'everything') return <rect key={i} x={0} y={0} width={SIZE} height={SIZE} fill={colour} opacity={opacity} />;
        if (p.type === 'point') {
          const [x, y] = toScreen(p.p);
          return <circle key={i} cx={x} cy={y} r={4} fill={colour} />;
        }
        if (p.type === 'segment') {
          const [x1, y1] = toScreen(p.a);
          const [x2, y2] = toScreen(p.b);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={4} strokeLinecap="round" />;
        }
        const d = p.points.map((q, k) => `${k ? 'L' : 'M'}${toScreen(q).map((v) => v.toFixed(1)).join(' ')}`).join(' ') + 'Z';
        return <path key={i} d={d} fill={colour} fillOpacity={opacity} stroke={colour} strokeWidth={1.5} strokeDasharray="5 3" />;
      })}
    </g>
  );
}

export function PlaneGrid({ showHub }: { showHub: boolean }) {
  const lines = [-2, -1, 0, 1, 2];
  return (
    <g>
      {lines.map((v) => {
        const [x] = toScreen([v, 0]);
        const [, y] = toScreen([0, v]);
        return (
          <g key={v}>
            <line x1={x} x2={x} y1={0} y2={SIZE} stroke={INK.grid} strokeWidth={v === 0 ? 1.2 : 0.6} />
            <line x1={0} x2={SIZE} y1={y} y2={y} stroke={INK.grid} strokeWidth={v === 0 ? 1.2 : 0.6} />
          </g>
        );
      })}
      {showHub && (
        <g>
          <rect x={toScreen(HUB)[0] - 6} y={toScreen(HUB)[1] - 6} width={12} height={12} fill="none" stroke={INK.data} strokeWidth={2} />
          <text x={toScreen(HUB)[0] + 9} y={toScreen(HUB)[1] - 8} fontSize={10} fill={INK.data}>
            hub
          </text>
        </g>
      )}
    </g>
  );
}
