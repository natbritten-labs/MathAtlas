'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import { superscript } from '../shared/canvas';

/** True while the element is (at least partly) on screen; used to pause training off screen. */
export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView];
}

/** Compact scientific notation: 3.2 × 10⁵. */
export function sci(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '∞';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 0.01 && a < 10000) return a >= 100 ? v.toFixed(0) : v.toPrecision(digits + 2);
  const e = Math.floor(Math.log10(a));
  const m = v / 10 ** e;
  return `${m.toFixed(digits)} × 10${superscript(e)}`;
}

/** Symmetric log: sign(y) · log₁₀(1 + |y|), so weights of either sign and any size share one axis. */
export function symlog(y: number): number {
  return Math.sign(y) * Math.log10(1 + Math.abs(y));
}

/** A hex colour with an alpha channel. */
export function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
