'use client';

import React, { useMemo } from 'react';
import { type Drawing, type StrandPiece, type Vec2, normalise, pathData, strandPieces } from '@/lib/knots/layout';
import { INK, STRAND } from './palette';

/**
 * A knot diagram drawn as SVG, with a gap in the under-strand at every crossing so over and under
 * read at a glance. Coordinates are math-style (y up) and flipped for the screen, so the
 * counterclockwise order in the PD code is counterclockwise on screen too.
 */

export interface CrossingMark {
  index: number;
  colour: string;
  label?: string;
  /** Draw a filled disc rather than a ring. */
  filled?: boolean;
}

export interface DiagramViewProps {
  drawing: Drawing;
  height?: number;
  /** Colour of each drawn piece (a piece runs from one under-pass to the next, i.e. it is an arc). */
  pieceColour?: (piece: StrandPiece) => string;
  marks?: CrossingMark[];
  onCrossingClick?: (index: number) => void;
  /** Small arrows showing each component's direction. */
  arrows?: boolean;
  strokeWidth?: number;
  /** Extra SVG drawn in the same coordinates: receives the map from drawing to screen coordinates. */
  overlay?: (toScreen: (p: Vec2) => Vec2) => React.ReactNode;
  ariaLabel: string;
  /** Skip rescaling (when several drawings must share a scale). */
  raw?: boolean;
}

const VIEW = 300;
const PAD = 22;

export function DiagramView({ drawing, height = 320, pieceColour, marks, onCrossingClick, arrows = false, strokeWidth = 3.2, overlay, ariaLabel, raw = false }: DiagramViewProps) {
  const dr = useMemo(() => (raw ? drawing : normalise(drawing)), [drawing, raw]);
  const scale = (VIEW - 2 * PAD) / 2;
  const toScreen = (p: Vec2): Vec2 => [VIEW / 2 + p[0] * scale, VIEW / 2 - p[1] * scale];
  const pieces = useMemo(() => strandPieces(dr, 0.075), [dr]);
  const arrowMarks = useMemo(() => {
    if (!arrows) return [];
    return dr.strands.flatMap((s, comp) => {
      const n = s.length;
      if (n < 8) return [];
      const count = Math.max(2, Math.min(4, Math.round(n / 60)));
      return Array.from({ length: count }, (_, k) => {
        const i = Math.floor(((k + 0.25) * n) / count);
        const a = s[i], b = s[(i + 2) % n];
        return { comp, at: a, angle: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
      });
    });
  }, [arrows, dr]);

  return (
    <svg viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={ariaLabel} className="mx-auto block w-full" style={{ height, background: INK.background }}>
      {pieces.map((piece, k) => (
        <path
          key={k}
          d={pathData(piece.points.map(toScreen))}
          fill="none"
          stroke={pieceColour ? pieceColour(piece) : STRAND[piece.comp % STRAND.length]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {arrowMarks.map((m, k) => {
        const [x, y] = toScreen(m.at);
        return (
          <path
            key={`a${k}`}
            d="M -5 -4 L 3 0 L -5 4"
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((m.angle * 180) / Math.PI).toFixed(1)})`}
            fill="none"
            stroke={INK.text}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        );
      })}
      {overlay?.(toScreen)}
      {marks?.map((m) => {
        const c = dr.crossings[m.index];
        if (!c) return null;
        const [x, y] = toScreen(c.p);
        return (
          <g key={`m${m.index}`} pointerEvents="none">
            <circle cx={x} cy={y} r={m.label ? 8 : 6.5} fill={m.filled ? m.colour : 'none'} stroke={m.colour} strokeWidth={2} opacity={0.95} />
            {m.label && (
              <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9.5" fontWeight={700} fill={m.filled ? '#0a0a1a' : m.colour}>
                {m.label}
              </text>
            )}
          </g>
        );
      })}
      {onCrossingClick &&
        dr.crossings.map((c, i) => {
          const [x, y] = toScreen(c.p);
          return (
            <circle
              key={`h${i}`}
              cx={x}
              cy={y}
              r={13}
              fill="transparent"
              className="cursor-pointer"
              role="button"
              aria-label={`Crossing ${i + 1}`}
              onClick={() => onCrossingClick(i)}
            />
          );
        })}
    </svg>
  );
}
