'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';
import { superscript } from '../shared/canvas';

/** True while the element is (at least partly) on screen; used to pause animations off screen. */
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

/** Compact scientific notation for residuals and errors: 3.2 × 10⁻⁵. */
export function sci(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  if (v >= 0.01 && v < 1000) return v.toPrecision(digits + 1);
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / 10 ** e;
  return `${m.toFixed(digits)} × 10${superscript(e)}`;
}
