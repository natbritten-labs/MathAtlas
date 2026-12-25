'use client';

import React from 'react';
import { INK } from './palette';

export { Axes, Board, Caption, Cells, Ink, Key, Panels, PixelSvg, TextField, WRAP_STAT, linear, pathThrough, percent, plural, scientific, superscript, useLoop, useWidth } from '@/components/Codes/shared/Kit';
export { niceTicks, tickText, useInView } from '@/components/CollatzConjecture/shared/chart';
export type { CellSpec } from '@/components/Codes/shared/Kit';

/** A matrix drawn as a grid of numbers in brackets. `tint` colours each cell; `onPick` makes cells buttons. */
export function MatrixView({
  values,
  columns,
  colour,
  tint,
  label,
  size = 34,
  onPick,
  picked,
  format = (v) => String(v),
}: {
  values: readonly number[];
  columns: number;
  colour: string;
  tint?: (i: number) => string | undefined;
  label: string;
  size?: number;
  onPick?: (i: number) => void;
  picked?: number;
  format?: (v: number) => string;
}) {
  const rows = Math.ceil(values.length / columns);
  return (
    <div role="group" aria-label={label} className="inline-flex items-stretch gap-1">
      <span aria-hidden className="w-1.5 rounded-l border-y-2 border-l-2" style={{ borderColor: colour }} />
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${columns}, ${size}px)`, gridTemplateRows: `repeat(${rows}, ${Math.round(size * 0.82)}px)` }}>
        {values.map((v, i) => {
          const fill = tint?.(i);
          const style: React.CSSProperties = {
            color: fill ? '#0a0a1a' : colour,
            background: fill ?? 'transparent',
            outline: picked === i ? `2px solid ${INK.picked}` : undefined,
            fontSize: Math.min(15, size * 0.42),
          };
          const cls = 'flex items-center justify-center rounded font-mono tabular-nums leading-none';
          const name = `row ${Math.floor(i / columns) + 1}, column ${(i % columns) + 1}: ${format(v)}`;
          return onPick ? (
            <button key={i} type="button" className={`${cls} focus-visible:outline-2 focus-visible:outline-yellow-300`} style={style} aria-label={`${label}, ${name}. Press to choose.`} onClick={() => onPick(i)}>
              {format(v)}
            </button>
          ) : (
            <span key={i} className={cls} style={style} title={name}>
              {format(v)}
            </span>
          );
        })}
      </div>
      <span aria-hidden className="w-1.5 rounded-r border-y-2 border-r-2" style={{ borderColor: colour }} />
    </div>
  );
}

/** Whole numbers with thin separators: 12,345. */
export const whole = (n: number | bigint): string => n.toLocaleString('en-US');

/** A big count, written in words past a million so a phone can show it. */
export function count(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1e6) return Math.round(n).toLocaleString('en-US');
  const units: [number, string][] = [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
  if (n >= 1e18) return `${(n / 10 ** Math.floor(Math.log10(n))).toFixed(1)} × 10^${Math.floor(Math.log10(n))}`;
  const [u, name] = units.find(([u]) => n >= u)!;
  return `${(n / u).toFixed(n / u < 10 ? 2 : 1)} ${name}`;
}

/** Short counts for narrow stat boxes: 2,048, then 2.8M, 1.4T. */
export const compact = (n: number): string => (n < 1e4 ? count(n) : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n));

/** A bar of a given share, for comparing counts. */
export function Bar({ share, colour, label, value }: { share: number; colour: string; label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs">
        <span>{label}</span>
        <span className="font-mono tabular-nums">{value}</span>
      </div>
      <div className="mt-1 h-3 overflow-hidden rounded" style={{ background: INK.panel }}>
        <div className="h-full" style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, background: colour }} />
      </div>
    </div>
  );
}

/** True when the reader has asked the system for less motion. */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => {
    const q = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!q) return;
    setReduce(q.matches);
    const on = () => setReduce(q.matches);
    q.addEventListener?.('change', on);
    return () => q.removeEventListener?.('change', on);
  }, []);
  return reduce;
}
