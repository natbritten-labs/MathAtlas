'use client';

import React, { useMemo, type ComponentProps, type RefObject } from 'react';
import { DemoCallout as SharedCallout, ToggleButton } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { setPalette, usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { useSimLoop as useSharedSimLoop } from '@/components/WavesAndOptics/shared/kit';
import type { Plot } from '@/components/Complexity/shared/canvas';
import { phaseCss, type Palette } from '@/lib/complex/portrait';
import type { Wave } from '@/lib/quantum-mechanics/line';

export {
  CanvasBox,
  Key,
  Legend,
  PlayButtons,
  clamp,
  cssPoint,
  disc,
  drawAxes,
  drawCurve,
  fmt,
  label,
  line,
  makePlot,
  polyline,
  useCanvas,
  useRedraw,
} from '@/components/WavesAndOptics/shared/kit';
export type { Plot };

/**
 * Shared pieces for the Quantum Mechanics demos.
 *
 * Colour code, the same in every lesson:
 *  - probability, |ψ|²:                     INK.prob (emerald, the module accent)
 *  - real part of ψ, or a real ψ:           INK.re (sky)
 *  - imaginary part of ψ:                   INK.im (fuchsia)
 *  - potential energy, forces, magnets:     INK.potential (amber)
 *  - an energy, a level:                    INK.energy (lime)
 *  - real measurements:                     INK.data (rose)
 *  - the answer of classical physics:       INK.classical (orange)
 *  - an exact formula, for comparison:      INK.exact (pale slate), dashed
 * Where the whole of ψ is drawn at once, hue is its phase and brightness its size.
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.9)',
  dim: 'rgba(226, 232, 240, 0.6)',
  prob: '#34d399',
  probSoft: 'rgba(52, 211, 153, 0.28)',
  re: '#38bdf8',
  im: '#e879f9',
  potential: '#fbbf24',
  potentialSoft: 'rgba(251, 191, 36, 0.16)',
  energy: '#a3e635',
  energySoft: 'rgba(163, 230, 53, 0.35)',
  data: '#fb7185',
  dataSoft: 'rgba(251, 113, 133, 0.35)',
  classical: '#f97316',
  classicalSoft: 'rgba(249, 115, 22, 0.3)',
  exact: '#e2e8f0',
  wall: '#94a3b8',
};

/** Scripts such as 10^{−7} typeset inside fragments too, which is where the callouts' sentences live. */
function mathInside(node: React.ReactNode): React.ReactNode {
  if (Array.isArray(node)) return node.map((c, i) => <React.Fragment key={i}>{mathInside(c)}</React.Fragment>);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) return mathInside(node.props.children);
  return withMath(node);
}

/** The shared callout, for sentences with computed numbers in them. */
export function DemoCallout({ children, ...props }: ComponentProps<typeof SharedCallout>) {
  return <SharedCallout {...props}>{mathInside(children)}</SharedCallout>;
}

/** An animation loop that runs only while `ref` is on screen; the step is never negative. */
export function useSimLoop(frame: (dt: number) => void, running: boolean, ref: RefObject<Element | null>) {
  useSharedSimLoop((dt) => frame(Math.max(0, dt)), running, ref);
}

const STEPS = 48;
const css: Partial<Record<Palette, string[]>> = {};
/** Colours for the phase, cut into 48 steps so that a wave can be drawn in runs of one colour. */
export function phaseTable(palette: Palette): string[] {
  return (css[palette] ??= Array.from({ length: STEPS }, (_, i) => phaseCss(((i + 0.5) / STEPS) * 2 * Math.PI, palette)));
}
export const phaseIndex = (re: number, im: number) => Math.min(STEPS - 1, Math.floor(((Math.atan2(im, re) / (2 * Math.PI) + 1) % 1) * STEPS));

/** The area under |ψ|² (or |ψ|), each slice coloured by the phase of ψ there. */
export function drawPhaseArea(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  x: ArrayLike<number>,
  w: Wave,
  palette: Palette,
  { base = 0, height = (p: number) => p }: { base?: number; height?: (density: number) => number } = {},
) {
  const table = phaseTable(palette);
  const n = x.length;
  // One slice per pixel is plenty.
  const step = Math.max(1, Math.floor(n / plot.width));
  const y0 = plot.y(base);
  for (let i = 0; i < n; i += step) {
    const d = w.re[i] ** 2 + w.im[i] ** 2;
    const y = plot.y(base + height(d));
    if (y0 - y < 0.3) continue;
    // Whole pixels, or thin seams show between the slices.
    const a = Math.floor(plot.x(x[i]));
    const b = Math.ceil(plot.x(x[Math.min(n - 1, i + step)]));
    ctx.fillStyle = table[phaseIndex(w.re[i], w.im[i])];
    ctx.fillRect(a, Math.max(plot.top, y), Math.max(1, b - a), y0 - Math.max(plot.top, y));
  }
}

/** A filled area between a curve and a base line, in plot coordinates. */
export function drawArea(ctx: CanvasRenderingContext2D, plot: Plot, pts: readonly (readonly [number, number])[], base: number, colour: string) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(plot.x(pts[0][0]), plot.y(base));
  for (const [x, y] of pts) ctx.lineTo(plot.x(x), plot.y(y));
  ctx.lineTo(plot.x(pts[pts.length - 1][0]), plot.y(base));
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

/** Points of a curve given on the grid x. */
export function curve(x: ArrayLike<number>, f: (i: number) => number, step = 1): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < x.length; i += step) out.push([x[i], f(i)]);
  return out;
}

/** The strip that says which colour is which phase, with the switch to colours without red and green. */
export function PhaseKey({ children = 'phase of ψ, once round the circle' }: { children?: React.ReactNode }) {
  const palette = usePalette();
  const gradient = useMemo(() => `linear-gradient(to right, ${Array.from({ length: 13 }, (_, i) => phaseCss((i / 12) * 2 * Math.PI, palette)).join(', ')})`, [palette]);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span aria-hidden className="inline-block h-2.5 w-16 rounded-full" style={{ background: gradient }} />
      <span>{children}</span>
      <ToggleButton pressed={palette === 'blue-yellow'} onPressedChange={(v) => setPalette(v ? 'blue-yellow' : 'wheel')} className="h-6 px-2 text-xs" aria-label="Use phase colours without red and green">
        colour-blind colours
      </ToggleButton>
    </span>
  );
}

/** Round tick values covering [lo, hi], about `count` of them. */
export function ticks(lo: number, hi: number, count = 5): number[] {
  const span = hi - lo;
  if (!(span > 0) || !Number.isFinite(span)) return [];
  const raw = span / count;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999) ?? 10 * p;
  const out: number[] = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9 * span; k++) out.push(Number((k * step).toPrecision(12)));
  return out;
}

const minus = (s: string) => s.replace('-', '−');
export const tick = (v: number) => minus(String(v));
/** "2.5 × 10^{−7}" for a number of any size, plain when it is of ordinary size. */
export function sci(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -2 && e < 4) return minus(Number(v.toPrecision(digits + 1)).toString());
  let m = v / 10 ** e;
  let k = e;
  if (Math.abs(Number(m.toFixed(digits))) >= 10) {
    m /= 10;
    k++;
  }
  return `${minus(m.toFixed(digits))} × 10^{${minus(String(k))}}`;
}
export const percent = (p: number, digits = 1) => (p > 1e-12 && p < 0.5 * 10 ** -(digits + 2) ? `less than ${(10 ** -digits).toFixed(digits)}%` : `${(100 * p).toFixed(digits)}%`);
