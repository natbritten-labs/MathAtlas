'use client';

/**
 * Small pieces shared by the three "The L-function" demos: number formatting
 * that never prints NaN, and a hook that runs a computation once after mount,
 * so floating-point results (which can differ in the last digits between the
 * server's engine and the browser's) are never part of the first paint.
 */
import { useEffect, useState } from 'react';

const SUPER: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };

/** 10⁻¹² and the like, with real superscripts. */
export function powerOfTen(exponent: number): string {
  return '10' + String(exponent).split('').map((c) => SUPER[c] ?? c).join('');
}

/**
 * A number to `sig` significant figures with a real minus sign; very large or
 * small values as 1.23 × 10⁻⁵. Non-finite values come out as "—".
 */
export function num(x: number, sig = 6): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  let s: string;
  if (ax >= 1e-3 && ax < 1e7) {
    s = x.toPrecision(sig);
    if (s.includes('e')) s = String(Number(s));
  } else {
    const [m, e] = x.toExponential(Math.max(0, sig - 1)).split('e');
    s = `${m} × ${powerOfTen(Number(e))}`;
  }
  return s.replace(/^-/, '−');
}

/** A value to a fixed number of decimals with a real minus sign, or "—". */
export function fixed(x: number, decimals: number): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(decimals);
  return (Number(s) === 0 ? s.replace(/^-/, '') : s).replace(/^-/, '−');
}

/** Run `compute` after mount and whenever `key` changes; null until it has run. */
export function useAfterMount<T>(compute: () => T, key: string): T | null {
  const [state, setState] = useState<{ key: string; value: T } | null>(null);
  useEffect(() => {
    let cancelled = false;
    // Let the "computing…" state paint first.
    const id = requestAnimationFrame(() => {
      if (!cancelled) setState({ key, value: compute() });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state && state.key === key ? state.value : null;
}
