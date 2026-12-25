'use client';

import React, { useEffect, useState } from 'react';
import { parseMathText } from '@/lib/math-text';

export { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton, ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
export { DemoCallout, useSimLoop } from '@/components/QuantumMechanics/shared/kit';
export { CanvasBox, Key, Legend, clamp, cssPoint, disc, label, line, useCanvas } from '@/components/WavesAndOptics/shared/kit';

/**
 * Shared pieces for the Group Theory demos.
 *
 * Colour code, the same in every lesson:
 *  - the identity:                                   INK.home (white)
 *  - what the reader has chosen or is holding:       INK.chosen (teal, the module accent)
 *  - the first generator, or a first element a:      INK.a (sky)
 *  - the second generator, or a second element b:    INK.b (amber)
 *  - a result, a product:                            INK.result (violet)
 *  - a clash, a failure:                             INK.bad (rose)
 * Cosets, classes and cycles are told apart with SERIES, and by a letter or number as well.
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  home: '#f8fafc',
  chosen: '#2dd4bf',
  a: '#38bdf8',
  b: '#fbbf24',
  result: '#a78bfa',
  bad: '#fb7185',
  idle: '#64748b',
};

/** Distinct colours for cosets, classes and cycles, varied in lightness as well as hue. */
export const SERIES = ['#2dd4bf', '#fbbf24', '#818cf8', '#fb7185', '#a3e635', '#e2e8f0', '#38bdf8', '#f97316', '#e879f9', '#0d9488', '#facc15', '#94a3b8'] as const;
/** Colours for generators, in order. */
export const LETTERS = [INK.a, INK.b, '#f472b6', '#a3e635', '#c4b5fd', '#fb923c'] as const;

const hex = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
/** Colour i of n, going round the hues with the lightness rising and falling so that neighbours differ. */
export function shade(i: number, n: number): string {
  if (n <= SERIES.length) return SERIES[((i % n) + n) % n];
  const h = (i / n) * 360;
  const l = 0.62 + 0.13 * Math.cos((i * 2 * Math.PI) / 3);
  const c = 0.75 * Math.min(l, 1 - l);
  const f = (k: number) => {
    const x = (k + h / 30) % 12;
    return 255 * (l - c * Math.max(-1, Math.min(x - 3, 9 - x, 1)));
  };
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}
export const rgb = (c: string): [number, number, number] => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** A blend of two colours, t from the first to the second. */
export function blend(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => hex(v + (y[i] - v) * t)).join('')}`;
}
export const alpha = (c: string, a: number) => `rgba(${rgb(c).join(', ')}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/** Whether the reader has asked for less motion. Demos then move only when told to, and jump rather than glide. */
export function useStill(): boolean {
  const [still, setStill] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query?.addEventListener) return;
    const read = () => setStill(query.matches);
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  return still;
}

export const count = (n: number | bigint) => n.toLocaleString('en-US');
/** "3 pieces", "1 piece". */
export const several = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
export const listed = (xs: readonly (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export const INPUT = 'w-full min-w-0 rounded-md border bg-background px-3 py-2 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm';

/** A labelled text box with room underneath for what is wrong with it. */
export function TextBox({ label, value, onChange, error, placeholder }: { label: string; value: string; onChange: (v: string) => void; error?: string | null; placeholder?: string }) {
  return (
    <label className="block min-w-0 flex-1 text-xs text-muted-foreground">
      <span className="mb-1 block">{label}</span>
      <input type="text" value={value} placeholder={placeholder} spellCheck={false} autoCapitalize="none" autoCorrect="off" onChange={(e) => onChange(e.target.value.slice(0, 120))} className={INPUT} aria-invalid={!!error} />
      {error && <span className="mt-1 block text-rose-600 dark:text-rose-400">{error}</span>}
    </label>
  );
}

/** Dark lettering on a bright shape, which needs no halo. Understands r^{2} and Z_{4}. */
export function mark(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour = '#020617') {
  const font = (px: number) => `700 ${px.toFixed(1)}px ui-sans-serif, system-ui, sans-serif`;
  const parts = parseMathText(text).map((s) => {
    ctx.font = font(s.script ? size * 0.72 : size);
    return { ...s, width: ctx.measureText(s.text).width };
  });
  ctx.fillStyle = colour;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let at = x - parts.reduce((s, p) => s + p.width, 0) / 2;
  for (const p of parts) {
    ctx.font = font(p.script ? size * 0.72 : size);
    ctx.fillText(p.text, at, y + (p.script === 'sup' ? -0.32 * size : p.script === 'sub' ? 0.28 * size : 0));
    at += p.width;
  }
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Two panels side by side, stacked on phones. */
export function Panels({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-px bg-border md:grid-cols-2">{children}</div>;
}
