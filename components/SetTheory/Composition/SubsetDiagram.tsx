'use client';

import React from 'react';
import type { PartialFunction } from '@/lib/set-theory/functions';
import { INK } from '../shared/canvas';

/**
 * A two-column arrow diagram (the same geometry and colours as shared/ArrowDiagram) whose discs are
 * toggles: tapping an element puts it in or out of a chosen subset. Used to show images f(S) and
 * inverse images f⁻¹(V). The function itself is fixed here; each disc can be filled (selected or
 * reached), carry up to two small membership dots, and be ringed (a witness).
 */

export interface DiscMark {
  /** Filled in INK.result. */
  filled?: boolean;
  /** Small dots under the disc, one per subset it belongs to. */
  dots?: readonly string[];
  /** A ring colour (a witness). */
  ring?: string | null;
}

const R = 15;
const ROW = 46;
const TOP = 52;
const COL_W = 160;
const SIDE = 80;

export function SubsetDiagram({
  f,
  m,
  aNames,
  bNames,
  aMarks,
  bMarks,
  arrowColour,
  onTapA,
  onTapB,
  describeA,
  describeB,
  ariaLabel,
}: {
  f: PartialFunction;
  m: number;
  aNames: readonly string[];
  bNames: readonly string[];
  aMarks: readonly DiscMark[];
  bMarks: readonly DiscMark[];
  /** Colour of input i's arrow. */
  arrowColour: (i: number) => string;
  onTapA?: (i: number) => void;
  onTapB?: (t: number) => void;
  describeA?: (i: number) => string;
  describeB?: (t: number) => string;
  ariaLabel: string;
}) {
  const n = f.length;
  const maxSize = Math.max(1, n, m);
  const width = SIDE * 2 + COL_W;
  const height = TOP + maxSize * ROW + 18;
  const sizes = [n, m];
  const colX = (c: number) => SIDE + c * COL_W;
  const rowY = (c: number, i: number) => TOP + ((maxSize - sizes[c]) / 2) * ROW + (i + 0.5) * ROW;

  const blob = (c: number, colour: string, soft: string, label: string) => {
    const size = sizes[c];
    const y0 = size > 0 ? rowY(c, 0) - ROW / 2 + 4 : TOP + (maxSize * ROW) / 2 - 24;
    const y1 = size > 0 ? rowY(c, size - 1) + ROW / 2 - 4 : TOP + (maxSize * ROW) / 2 + 24;
    return (
      <g key={`blob${c}`}>
        <rect x={colX(c) - 34} y={y0} width={68} height={y1 - y0} rx={34} fill={soft} stroke={colour} strokeWidth={1.5} />
        <text x={colX(c)} y={Math.min(y0 - 10, TOP - 14)} textAnchor="middle" fill={colour} fontSize={17} fontWeight={700} fontStyle="italic">
          {label}
        </text>
        {size === 0 && (
          <text x={colX(c)} y={(y0 + y1) / 2 + 6} textAnchor="middle" fill={colour} fontSize={18}>
            ∅
          </text>
        )}
      </g>
    );
  };

  const disc = (c: number, i: number, mark: DiscMark, name: string, colour: string, onTap?: () => void, label?: string) => {
    const x = colX(c);
    const y = rowY(c, i);
    const dots = mark.dots ?? [];
    return (
      <g
        key={`${c}:${i}`}
        role={onTap ? 'button' : undefined}
        tabIndex={onTap ? 0 : undefined}
        aria-label={onTap ? label : undefined}
        aria-pressed={onTap ? !!mark.filled : undefined}
        onClick={onTap}
        onKeyDown={
          onTap
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTap();
                }
              }
            : undefined
        }
        className="focus-visible:outline-none [&:focus-visible>.focus-ring]:opacity-100"
        style={{ cursor: onTap ? 'pointer' : 'default' }}
      >
        {onTap && <circle cx={x} cy={y} r={22} fill="transparent" />}
        {mark.ring && <circle cx={x} cy={y} r={R + 6} fill={INK.badSoft} stroke={mark.ring} strokeWidth={2.5} />}
        <circle cx={x} cy={y} r={R} fill={mark.filled ? INK.resultSoft : '#0b1222'} stroke={mark.filled ? INK.result : colour} strokeWidth={2} />
        <text x={x} y={y + 4.5} textAnchor="middle" fill={mark.filled ? '#e0ecff' : colour} fontSize={13} fontWeight={600} pointerEvents="none">
          {name}
        </text>
        {dots.map((d, k) => (
          <circle key={k} cx={x - ((dots.length - 1) * 7) / 2 + k * 7} cy={y + R + 5} r={2.8} fill={d} pointerEvents="none" />
        ))}
        <circle className="focus-ring opacity-0" cx={x} cy={y} r={R + 10} fill="none" stroke="#f8fafc" strokeWidth={1.5} strokeDasharray="3 3" />
      </g>
    );
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full select-none" style={{ maxHeight: 420 }} role="group" aria-label={ariaLabel}>
      <rect x={0} y={0} width={width} height={height} rx={12} fill={INK.background} />
      {blob(0, INK.a, INK.aSoft, 'A')}
      {blob(1, INK.b, INK.bSoft, 'B')}
      <text x={(colX(0) + colX(1)) / 2} y={TOP - 24} textAnchor="middle" fill={INK.muted} fontSize={15} fontStyle="italic">
        f →
      </text>
      {f.map((t, i) => {
        if (t === null || t < 0 || t >= m) return null;
        const x1 = colX(0) + R + 2;
        const y1 = rowY(0, i);
        const x2 = colX(1) - R - 3;
        const y2 = rowY(1, t);
        const len = Math.hypot(x2 - x1, y2 - y1);
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        const bx = x2 - ux * 9;
        const by = y2 - uy * 9;
        const colour = arrowColour(i);
        return (
          <g key={`a${i}`} pointerEvents="none">
            <line x1={x1} y1={y1} x2={bx + ux} y2={by + uy} stroke={colour} strokeWidth={colour === INK.arrow ? 1.6 : 2.4} strokeLinecap="round" />
            <polygon points={`${x2},${y2} ${bx - uy * 4.5},${by + ux * 4.5} ${bx + uy * 4.5},${by - ux * 4.5}`} fill={colour} />
          </g>
        );
      })}
      {aNames.map((nm, i) => disc(0, i, aMarks[i] ?? {}, nm, INK.a, onTapA ? () => onTapA(i) : undefined, describeA?.(i)))}
      {bNames.map((nm, t) => disc(1, t, bMarks[t] ?? {}, nm, INK.b, onTapB ? () => onTapB(t) : undefined, describeB?.(t)))}
    </svg>
  );
}
