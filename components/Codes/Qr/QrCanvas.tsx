'use client';

import React, { useCallback } from 'react';
import { PaintGrid } from '../shared/PaintGrid';

/** Blank border the standard asks for, in modules. */
const QUIET = 4;

/** A QR symbol with its white border. `colour` can repaint any module; null leaves it black or white. */
export function QrCanvas({ modules, size, colour, onPaint, drawing, label, max = 380, quiet = QUIET }: {
  modules: readonly number[];
  size: number;
  colour?: (module: number, dark: boolean) => string | null;
  onPaint?: (modules: number[], first: boolean) => void;
  drawing?: boolean;
  label: string;
  max?: number;
  quiet?: number;
}) {
  const cols = size + 2 * quiet;
  const toModule = useCallback((i: number) => {
    const r = Math.floor(i / cols) - quiet;
    const c = (i % cols) - quiet;
    return r < 0 || c < 0 || r >= size || c >= size ? -1 : r * size + c;
  }, [cols, quiet, size]);
  const paint = useCallback((i: number) => {
    const m = toModule(i);
    if (m < 0) return '#ffffff';
    const dark = modules[m] === 1;
    return colour?.(m, dark) ?? (dark ? '#000000' : '#ffffff');
  }, [colour, modules, toModule]);
  return (
    <PaintGrid
      cols={cols} rows={cols} max={max} smooth background="#ffffff" colour={paint} label={label} drawing={drawing}
      onPaint={onPaint && ((cells, first) => onPaint(cells.map(toModule).filter((m) => m >= 0), first))}
    />
  );
}
