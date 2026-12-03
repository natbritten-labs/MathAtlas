'use client';

import { useEffect, useRef, useState } from 'react';

/** Helpers shared by the Circuits and Lower Bounds demos. */

/** Blend two #rrggbb colours; t = 0 gives the first, t = 1 the second. */
export function mix(from: string, to: string, t: number): string {
  const part = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  const channel = (i: number) => Math.round(part(from, i) + (part(to, i) - part(from, i)) * Math.max(0, Math.min(1, t)));
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

/** A step for axis ticks that gives about `count` round-numbered ticks across `span`. */
export function niceStep(span: number, count = 6): number {
  const raw = Math.max(span, 1e-9) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return Math.max(1, (unit < 1.5 ? 1 : unit < 3.5 ? 2 : unit < 7.5 ? 5 : 10) * power);
}

export function ticks(max: number, step: number): number[] {
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(v);
  return out;
}

/** The width of an element in CSS pixels, kept up to date as the layout changes. */
export function useElementWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || fallback);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fallback]);
  return [ref, width] as const;
}

/** The inputs of row x of a truth table as a string of bits, input 0 first. */
export function rowBits(x: number, n: number): string {
  return Array.from({ length: n }, (_, i) => (x >> i) & 1).join('');
}

/** A percentage that does not round small shares to zero or large ones to 100. */
export function percent(fraction: number): string {
  const value = fraction * 100;
  if (value === 0 || value === 100) return `${value}%`;
  if (value < 0.1) return '< 0.1%';
  if (value > 99.9) return '> 99.9%';
  return `${value < 10 || value > 90 ? value.toFixed(1) : Math.round(value)}%`;
}
