'use client';

import React, { useState } from 'react';
import type { Diamond } from '@/lib/hodge/hodge-numbers';
import { bettiNumbers } from '@/lib/hodge/hodge-numbers';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '../shared/canvas';
import { type Cell, inDiamond, num, sameCell } from './format';

/**
 * The one diamond renderer the three demos share. Cell (p, q) sits in row p + q (h^{0,0} at the top,
 * h^{n,n} at the bottom), with h^{p,0} towards the left edge and h^{0,q} towards the right, so the middle
 * column holds h^{p,p}. Colours follow the module code: the holomorphic edge h^{p,0} teal, the
 * antiholomorphic edge h^{0,q} orange, the middle column outlined gold; zero cells are dimmed.
 *
 * `DiamondCells` is an SVG group, so one picture can hold several diamonds (the product demo);
 * `DiamondView` wraps it in its own SVG with the Betti numbers down the side.
 */

export interface DiamondCellsProps {
  h: Diamond;
  /** Text to show instead of h (running sums); null leaves a cell blank. */
  values?: (number | null)[][];
  /** Centre of the top cell, and the distance from a cell's centre to its corner, in SVG units. */
  cx: number;
  cy: number;
  s: number;
  /** The cell in focus: drawn with a cyan ring, and with its mirror cells marked when `mirrors` is set. */
  active?: Cell | null;
  mirrors?: boolean;
  /** A row (total degree p + q) to light up; the rest of the diamond is dimmed. */
  litRow?: number | null;
  /** Fill the middle column gold. */
  litColumn?: boolean;
  /** A cell to flash (the target of a Künneth contribution). */
  flash?: Cell | null;
  onHover?: (cell: Cell | null) => void;
  onPick?: (cell: Cell) => void;
  /** Prefix for the cells' accessible names, e.g. "X". */
  name?: string;
}

/** Where cell (p, q) is drawn, relative to the group's top cell. */
export function cellCentre(p: number, q: number, cx: number, cy: number, s: number): [number, number] {
  return [cx + (q - p) * s, cy + (p + q) * s];
}

function cellColours(p: number, q: number, litColumn: boolean) {
  if (p === q) return { stroke: INK.hodge, fill: litColumn ? INK.hodgeSoft : 'rgba(250, 204, 21, 0.07)' };
  if (q === 0) return { stroke: INK.holomorphic, fill: 'rgba(45, 212, 191, 0.12)' };
  if (p === 0) return { stroke: INK.antiholomorphic, fill: 'rgba(251, 146, 60, 0.12)' };
  return { stroke: 'rgba(148, 163, 184, 0.6)', fill: 'rgba(30, 27, 75, 0.45)' };
}

/** A font size that keeps up to four digits inside a cell. */
function fontFor(text: string, s: number) {
  const len = text.length;
  return s * (len <= 2 ? 0.62 : len === 3 ? 0.5 : len === 4 ? 0.4 : 0.32);
}

export function DiamondCells({
  h,
  values,
  cx,
  cy,
  s,
  active = null,
  mirrors = true,
  litRow = null,
  litColumn = false,
  flash = null,
  onHover,
  onPick,
  name = '',
}: DiamondCellsProps) {
  const n = h.length - 1;
  const focus = inDiamond(active, n);
  const conjugate = focus && mirrors ? { p: focus.q, q: focus.p } : null;
  const dual = focus && mirrors ? { p: n - focus.p, q: n - focus.q } : null;
  const both = focus && mirrors ? { p: n - focus.q, q: n - focus.p } : null;
  const r = s * 0.93;
  const interactive = !!(onHover || onPick);

  const cells: React.ReactNode[] = [];
  for (let k = 0; k <= 2 * n; k++) {
    for (let p = Math.min(k, n); p >= 0 && k - p <= n; p--) {
      const q = k - p;
      const value = h[p][q];
      const shown = values ? values[p]?.[q] : value;
      const text = shown === null || shown === undefined ? '' : num(shown);
      const [x, y] = cellCentre(p, q, cx, cy, s);
      const { stroke, fill } = cellColours(p, q, litColumn);
      const zero = value === 0;
      const outOfRow = litRow !== null && k !== litRow;
      const opacity = (zero ? 0.4 : 1) * (outOfRow ? 0.35 : 1);
      const cell = { p, q };
      const isActive = sameCell(cell, focus);
      const isMirror = !isActive && (sameCell(cell, conjugate) || sameCell(cell, dual));
      const isFourth = !isActive && !isMirror && sameCell(cell, both);
      const isFlash = sameCell(cell, flash);
      const points = `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
      cells.push(
        <g
          key={`${p}-${q}`}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? `${name ? `${name}: ` : ''}Hodge number of type (${p}, ${q}) is ${value}` : undefined}
          onPointerEnter={onHover ? () => onHover(cell) : undefined}
          onFocus={onHover ? () => onHover(cell) : undefined}
          onClick={onPick ? () => onPick(cell) : undefined}
          onKeyDown={
            onPick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPick(cell);
                  }
                }
              : undefined
          }
          style={{ cursor: interactive ? 'pointer' : undefined, outline: 'none' }}
        >
          <title>{`Hodge number of type (${p}, ${q}): ${value}`}</title>
          <polygon
            points={points}
            fill={isFlash ? INK.accentSoft : fill}
            stroke={stroke}
            strokeWidth={p === q ? s * 0.09 : s * 0.06}
            opacity={opacity}
          />
          {(isActive || isMirror || isFourth || isFlash) && (
            <polygon
              points={`${x},${y - r * 1.12} ${x + r * 1.12},${y} ${x},${y + r * 1.12} ${x - r * 1.12},${y}`}
              fill="none"
              stroke={INK.accent}
              strokeWidth={isActive || isFlash ? s * 0.11 : s * 0.07}
              strokeDasharray={isMirror ? `${s * 0.18} ${s * 0.12}` : isFourth ? `${s * 0.06} ${s * 0.14}` : undefined}
            />
          )}
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={fontFor(text, s)}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight={zero ? 400 : 700}
            fill={zero ? INK.muted : p === q ? INK.hodge : INK.text}
            opacity={outOfRow ? 0.45 : 1}
            style={{ pointerEvents: 'none' }}
          >
            {text}
          </text>
        </g>,
      );
    }
  }
  return <g>{cells}</g>;
}

export interface DiamondViewProps extends Omit<DiamondCellsProps, 'cx' | 'cy' | 's'> {
  ariaLabel: string;
  /** Show b_k = … beside each row. */
  showBetti?: boolean;
  className?: string;
}

const S = 30;

/** A diamond in its own SVG, scaled to fit its box. */
export function DiamondView({ ariaLabel, showBetti = true, className, onHover, ...cells }: DiamondViewProps) {
  const n = cells.h.length - 1;
  const betti = bettiNumbers(cells.h);
  const half = (n + 1) * S;
  const labelWidth = showBetti ? 3.6 * S : 0;
  const width = 2 * half + labelWidth;
  const height = 2 * n * S + 2 * S;
  return (
    <svg
      viewBox={`${-half} 0 ${width} ${height}`}
      className={className ?? 'block h-auto max-h-[380px] w-full'}
      role="group"
      aria-label={ariaLabel}
      onPointerLeave={onHover ? () => onHover(null) : undefined}
      onBlur={onHover ? () => onHover(null) : undefined}
    >
      <rect x={-half} y={0} width={width} height={height} fill={INK.background} />
      <line x1={0} y1={S * 0.1} x2={0} y2={height - S * 0.1} stroke={INK.hodge} strokeOpacity={0.18} strokeDasharray="4 6" />
      <DiamondCells {...cells} onHover={onHover} cx={0} cy={S} s={S} />
      {showBetti &&
        betti.map((b, k) => (
          <text
            key={k}
            x={half + S * 0.2}
            y={S + k * S}
            dominantBaseline="central"
            fontSize={S * 0.42}
            fill={cells.litRow === k ? INK.accent : INK.dim}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            <SvgMathText>{`b_${k} = ${b}`}</SvgMathText>
          </text>
        ))}
    </svg>
  );
}

/** Hover and tap focus for a diamond: hovering previews a cell, tapping pins it. */
export function useCellFocus(initial: Cell | null) {
  const [pinned, setPinned] = useState<Cell | null>(initial);
  const [hover, setHover] = useState<Cell | null>(null);
  return { active: hover ?? pinned, pinned, setPinned, setHover };
}
