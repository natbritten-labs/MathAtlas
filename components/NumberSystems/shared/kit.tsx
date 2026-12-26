'use client';

import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { withMath } from '@/components/shared/MathText';
import { BOLD, INK as BASE, Legend as SharedLegend, clamp, disc, label, line, SMALL } from '@/components/Relativity/shared/kit';

export { arrow, BOLD, Callout, clamp, disc, fmt, Grip, Keep, KeepPoint, Key, label, LabeledSlider, line, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '@/components/Relativity/shared/kit';
export { TextField, tags, picture, paste, chart, trace } from '@/components/Chaos/shared/kit';

/**
 * Shared pieces for the Number Systems demos.
 *
 * Colour code, the same in every lesson:
 *  - the number the reader holds, or the first of two:   INK.one (cyan)
 *  - the second number:                                  INK.two (amber)
 *  - the answer: a sum, a product, an image:             INK.out (fuchsia)
 *  - a law that holds, a wish granted, a fraction:       INK.good (lime)
 *  - a law that breaks, a gap, a zero divisor:           INK.bad (rose)
 *  - an exact value to compare with, and pure structure: INK.exact (white)
 *  - a third kind of thing:                              INK.third (violet)
 */
export const INK = {
  background: BASE.background,
  grid: BASE.grid,
  axis: BASE.axis,
  text: BASE.text,
  dim: BASE.dim,
  one: '#22d3ee',
  oneSoft: 'rgba(34, 211, 238, 0.22)',
  two: '#fbbf24',
  twoSoft: 'rgba(251, 191, 36, 0.22)',
  out: '#e879f9',
  outSoft: 'rgba(232, 121, 249, 0.22)',
  good: '#a3e635',
  goodSoft: 'rgba(163, 230, 53, 0.2)',
  bad: '#fb7185',
  badSoft: 'rgba(251, 113, 133, 0.22)',
  exact: '#f8fafc',
  third: '#a78bfa',
  thirdSoft: 'rgba(167, 139, 250, 0.22)',
  faint: 'rgba(148, 163, 184, 0.35)',
};
export const BIG = '600 20px ui-sans-serif, system-ui, sans-serif';
export const MONO = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
/** Text without the dark rim that `label` gives it, for dark letters on a bright ground. */
export function stamp(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour = '#0a0a1a', font = BOLD, align: CanvasTextAlign = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.restore();
}
export function Legend({ children }: { children: ReactNode }) {
  return <div className="px-4 py-2"><SharedLegend>{children}</SharedLegend></div>;
}
/** #rrggbb with an opacity. */
export const fade = (hex: string, alpha: number): string => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${clamp(alpha, 0, 1)})`;

/** A plane with the same scale both ways. */
export interface View { w: number; h: number; unit: number; X: (x: number) => number; Y: (y: number) => number; x: (px: number) => number; y: (py: number) => number }
export function makeView(w: number, h: number, reach: number, cx = 0, cy = 0): View {
  const unit = Math.min(w, h) / (2 * reach);
  return {
    w, h, unit,
    X: (x) => clamp(w / 2 + (x - cx) * unit, -8000, 8000 + w),
    Y: (y) => clamp(h / 2 - (y - cy) * unit, -8000, 8000 + h),
    x: (px) => cx + (px - w / 2) / unit,
    y: (py) => cy + (h / 2 - py) / unit,
  };
}
export function drawGrid(ctx: CanvasRenderingContext2D, v: View, { step = 1, names = true, up = 'imaginary', across = 'real' }: { step?: number; names?: boolean; up?: string; across?: string } = {}) {
  for (let k = Math.ceil(v.x(0) / step); k * step <= v.x(v.w); k++) line(ctx, v.X(k * step), 0, v.X(k * step), v.h, k ? INK.grid : INK.axis);
  for (let k = Math.ceil(v.y(v.h) / step); k * step <= v.y(0); k++) line(ctx, 0, v.Y(k * step), v.w, v.Y(k * step), k ? INK.grid : INK.axis);
  if (!names) return;
  if (across) label(ctx, across, v.w - 6, clamp(v.Y(0) - 9, 10, v.h - 8), INK.dim, 'right', SMALL);
  if (up) label(ctx, up, clamp(v.X(0) + 6, 4, v.w - 60), 11, INK.dim, 'left', SMALL);
}
/** A dot with a soft halo, for the things that matter most. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string) {
  if (!(r > 0)) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 3.2 * r);
  g.addColorStop(0, fade(hex, 0.55));
  g.addColorStop(1, fade(hex, 0));
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x - 3.2 * r, y - 3.2 * r, 6.4 * r, 6.4 * r);
  ctx.restore();
  disc(ctx, x, y, r, hex);
}
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
export function fillArea(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], colour: string, edge?: string, width = 1.5) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke(); }
  ctx.restore();
}
/** −3 with a true minus sign. */
export const sgn = (n: number | string): string => String(n).replace(/-/g, '−');
/** 1,234,567 */
export const comma = (n: number): string => sgn(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','));

/** Moves a value smoothly to its target, or at once for readers who prefer less motion. */
export function useGlide(target: number, speed = 7): number {
  const [now, setNow] = useState(target);
  const live = useRef(target);
  useEffect(() => {
    const still = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || Math.abs(live.current - target) < 1e-9) { live.current = target; setNow(target); return; }
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      live.current += (target - live.current) * (1 - Math.exp(-speed * dt));
      if (Math.abs(live.current - target) < 0.002) live.current = target;
      setNow(live.current);
      if (live.current !== target) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, speed]);
  return now;
}
/** Arrow keys as steps, for canvases driven from the keyboard. */
export function arrowKey(e: React.KeyboardEvent): [number, number] | null {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  const d = ({ ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[e.key];
  if (d) e.preventDefault();
  return d ?? null;
}
/** Scripts such as e_3 typeset inside fragments too. */
function typeset(node: ReactNode): ReactNode {
  if (Array.isArray(node)) return node.map((c, i) => <React.Fragment key={i}>{typeset(c)}</React.Fragment>);
  if (React.isValidElement<{ children?: ReactNode }>(node) && node.type === React.Fragment) return typeset(node.props.children);
  return withMath(node);
}
/** A list of results below a picture. */
export function Rows({ children }: { children: ReactNode }) {
  return <div className="divide-y rounded-lg border text-sm">{children}</div>;
}
export function Row({ name, tone, children }: { name: ReactNode; tone?: 'good' | 'bad'; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:gap-3">
      <span className="shrink-0 font-medium sm:w-44">
        {tone ? <span aria-hidden className={tone === 'good' ? 'text-lime-600 dark:text-lime-400' : 'text-rose-600 dark:text-rose-400'}>{tone === 'good' ? '✓ ' : '✗ '}</span> : null}
        {withMath(name)}
      </span>
      <span className="min-w-0 break-words text-muted-foreground">{typeset(children)}</span>
    </div>
  );
}
