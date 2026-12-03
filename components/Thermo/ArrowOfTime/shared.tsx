'use client';

import { useCallback, useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';

/** Small pieces shared by the three "The Arrow of Time" demos. */

/** A counter to redraw canvases whose data live in refs. */
export function useRedraw(): [number, () => void] {
  const [tick, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  return [tick, redraw];
}

/** Ten to a power given as a logarithm: an ordinary number when it is small enough to read. */
export function powerText(log10: number, digits = 0): string {
  if (!Number.isFinite(log10)) return '—';
  if (Math.abs(log10) < 9) {
    const v = 10 ** log10;
    if (Math.abs(v - Math.round(v)) < 1e-9 * v) return Math.round(v).toLocaleString('en-US');
    return v >= 100 ? Math.round(v).toLocaleString('en-US') : fixed(v, v >= 10 ? 1 : 2);
  }
  return `10^{${fixed(log10, digits)}}`;
}

/** Odds e^ΔS, from an entropy change in units of k: "252 to 1", "1 to 252". */
export function oddsText(change: number): string {
  const size = powerText(Math.abs(change) / Math.LN10, Math.abs(change) > 230 ? 0 : 1);
  if (Math.abs(change) < 0.005) return 'even';
  return change > 0 ? `${size} to 1` : `1 to ${size}`;
}
