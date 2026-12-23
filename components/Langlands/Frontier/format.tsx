import React from 'react';
import type { Setting, Status, TimelineStatus } from '@/lib/langlands/frontier';
import { INK } from '../shared/canvas';

/** A whole number with a real minus sign and thousands separators. */
export function signed(n: number): string {
  const body = Math.abs(n).toLocaleString('en-US');
  return n < 0 ? `−${body}` : body;
}

/** A decimal with a real minus sign. */
export function fixed(x: number, digits = 3): string {
  const rounded = Math.abs(x).toFixed(digits);
  return x < 0 && Number(rounded) !== 0 ? `−${rounded}` : rounded;
}

export function count(n: number): string {
  return n.toLocaleString('en-US');
}

/** A polynomial in T with whole coefficients, constant term first, as real markup. */
export function PolynomialInT({ coefficients }: { coefficients: readonly number[] }) {
  const parts: React.ReactNode[] = [];
  coefficients.forEach((c, i) => {
    if (c === 0) return;
    const first = parts.length === 0;
    const size = Math.abs(c).toLocaleString('en-US');
    const sign = c < 0 ? (first ? '−' : ' − ') : first ? '' : ' + ';
    parts.push(
      <React.Fragment key={i}>
        {sign}
        {i === 0 || Math.abs(c) !== 1 ? size : ''}
        {i > 0 && 'T'}
        {i > 1 && <sup>{i}</sup>}
      </React.Fragment>,
    );
  });
  return <span className="font-mono">{parts}</span>;
}

/**
 * How a status is drawn, the same in the map and on the timeline: proved is
 * solid emerald, a proof not yet refereed is an emerald outline, partial is
 * violet, open is a dashed slate outline.
 */
export const STATUS_INK: Record<TimelineStatus, { stroke: string; fill: string; dash?: string; text: string }> = {
  proved: { stroke: INK.match, fill: 'rgba(52, 211, 153, 0.22)', text: 'text-emerald-400' },
  preprint: { stroke: INK.match, fill: 'rgba(52, 211, 153, 0.04)', dash: '7 3', text: 'text-emerald-300' },
  partial: { stroke: INK.accent, fill: 'rgba(167, 139, 250, 0.2)', text: 'text-violet-400' },
  open: { stroke: INK.open, fill: 'rgba(148, 163, 184, 0.05)', dash: '3 4', text: 'text-slate-400' },
  milestone: { stroke: INK.truth, fill: 'rgba(226, 232, 240, 0.12)', text: 'text-slate-200' },
};

export const STATUS_SHORT: Record<Status, string> = {
  proved: 'Proved',
  preprint: 'Not yet refereed',
  partial: 'Partial',
  open: 'Open',
};

export const SETTING_SHORT: Record<Setting, string> = {
  local: 'Local',
  number: 'Number fields',
  function: 'Function fields',
  geometric: 'Geometric',
};

/** A small swatch in the style of a status, for legends and cards. */
export function StatusSwatch({ status, size = 12 }: { status: TimelineStatus; size?: number }) {
  const ink = STATUS_INK[status];
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden className="inline-block shrink-0 align-[-1px]">
      <rect
        x={1}
        y={1}
        width={10}
        height={10}
        rx={2.5}
        fill={ink.fill}
        stroke={ink.stroke}
        strokeWidth={1.5}
        strokeDasharray={ink.dash ? (status === 'open' ? '2 2' : '4 2') : undefined}
      />
    </svg>
  );
}
