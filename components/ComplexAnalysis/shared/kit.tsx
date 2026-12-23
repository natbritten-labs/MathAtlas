'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useDemoField } from '@/components/shared/DemoShare';
import { numeric } from '@/lib/share/demo';
import { abs, cx, formatComplex, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { resample } from '@/lib/complex/contour';
import { tryFormula, type Formula } from '@/lib/complex/formula';
import { phaseCss, type View } from '@/lib/complex/portrait';
import { INK } from './palette';
import { setPalette, usePalette } from './usePalette';

import { DemoStat as PlainStat } from '@/components/shared/DemoControls';
export { DemoFrame, DemoControls, DemoCallout, DemoNote, LabeledSlider, OptionGroup, ToggleButton, ActionButton } from '@/components/shared/DemoControls';
export { useLoop } from '@/components/Fourier/shared/kit';

/** A figure with its caption. Complex numbers are long, so on a phone they wrap instead of being cut short. */
export function DemoStat({ className = '', ...rest }: React.ComponentProps<typeof PlainStat>) {
  return <PlainStat className={`min-w-0 [overflow-wrap:anywhere] [&>div:first-child]:whitespace-normal [&>div:first-child]:text-base sm:[&>div:first-child]:text-lg ${className}`} {...rest} />;
}

export interface Preset {
  label: string;
  value: string;
}

/** A formula in z with its text, kept in step: the last text that parsed stays in force. */
export function useFormula(start: string, params: readonly string[] = NO_PARAMS): [Formula, (source: string) => void] {
  const [source, setSource] = useState(start);
  const f = useMemo(() => tryFormula(source, params).value ?? tryFormula(start, params).value!, [source, start, params]);
  return [f, setSource];
}
const NO_PARAMS: readonly string[] = [];

/** The formula box: parsed at every keystroke, errors shown beneath, and how it was understood echoed back. */
export function FormulaInput({
  name = 'f(z)',
  formula,
  onChange,
  presets = [],
  check,
  params = NO_PARAMS,
}: {
  name?: string;
  formula: Formula;
  onChange: (source: string) => void;
  presets?: readonly Preset[];
  /** Turn down a formula that parses but does not suit the demo, with a reason. */
  check?: (f: Formula) => string | null;
  params?: readonly string[];
}) {
  const id = useId();
  const [text, setText] = useState(formula.source);
  const [error, setError] = useState<string | null>(null);
  const [force, setForce] = useState(formula.source);
  // follow changes made elsewhere (a preset, a shared link)
  if (formula.source !== force) {
    setForce(formula.source);
    if (formula.source !== text) {
      setText(formula.source);
      setError(null);
    }
  }
  const commit = (source: string) => {
    setText(source);
    const r = tryFormula(source, params);
    const problem = r.error ?? check?.(r.value!) ?? null;
    setError(problem);
    if (!problem) onChange(source);
  };
  const chosen = presets.findIndex((p) => p.value === formula.source);
  useDemoField(numeric(`formula:${name}`, chosen, -1, presets.length - 1, (k) => {
    if (Number.isInteger(k) && presets[k]) commit(presets[k].value);
  }));
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="shrink-0 font-serif text-sm italic text-muted-foreground">
          {name} =
        </label>
        <input
          id={id}
          type="text"
          value={text}
          onChange={(e) => commit(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          aria-label={`Formula for ${name}`}
          aria-invalid={!!error}
          className={cn('min-w-0 flex-1 rounded-md border bg-background px-3 py-1.5 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-sm', error && 'border-rose-500/70')}
        />
      </div>
      <p className={cn('text-xs', error ? 'text-rose-600 dark:text-rose-400' : 'text-muted-foreground')} role={error ? 'alert' : undefined}>
        {error ? `${error}. The picture still shows ${formula.text}.` : <>Read as {formula.text}</>}
      </p>
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Examples for ${name}`}>
          {presets.map((p, k) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={k === chosen}
              onClick={() => commit(p.value)}
              className={cn('min-h-8 rounded-full border px-3 py-1 text-xs transition-colors', k === chosen ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted')}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The key to a phase portrait: which colour stands for which direction, and the choice of colours. */
export function PortraitKey({ contours, onContours }: { contours?: boolean; onContours?: (on: boolean) => void }) {
  const palette = usePalette();
  const N = 48;
  const wedge = (k: number) => {
    const [a, b] = [(2 * Math.PI * (k - 0.6)) / N, (2 * Math.PI * (k + 0.6)) / N];
    const p = (r: number, t: number) => `${(30 + r * Math.cos(t)).toFixed(2)},${(30 - r * Math.sin(t)).toFixed(2)}`;
    return `M${p(11, a)}L${p(19, a)}L${p(19, b)}L${p(11, b)}Z`;
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <svg viewBox="0 0 60 60" width={60} height={60} role="img" aria-label="Colour wheel: the colour of each direction of f(z)">
        {Array.from({ length: N }, (_, k) => <path key={k} d={wedge(k)} fill={phaseCss((2 * Math.PI * k) / N, palette)} />)}
        <g fontSize={10} fill="currentColor" textAnchor="middle">
          <text x={54} y={33.5}>1</text>
          <text x={30} y={9}>i</text>
          <text x={5} y={33.5}>−1</text>
          <text x={30} y={59}>−i</text>
        </g>
      </svg>
      <span className="min-w-32 flex-1">
        {palette === 'wheel'
          ? 'Colour is the direction of f(z). Zeros are dark, poles are white.'
          : 'Colour is the direction of f(z): positive numbers pale, negative ones dark. All the colours meet at a zero or a pole.'}
      </span>
      <button type="button" className="min-h-8 rounded-full border px-3 hover:bg-muted" onClick={() => setPalette(palette === 'wheel' ? 'blue-yellow' : 'wheel')}>
        {palette === 'wheel' ? 'Use blue–yellow colours' : 'Use rainbow colours'}
      </button>
      {onContours && (
        <button type="button" aria-pressed={contours} className={cn('min-h-8 rounded-full border px-3 hover:bg-muted', contours && 'border-primary bg-primary/15 text-foreground')} onClick={() => onContours(!contours)}>
          Contour lines
        </button>
      )}
    </div>
  );
}

/** A legend of colours for drawings on the dark background. */
/** Each entry is a colour, or the mark ○ or × that zeros and poles carry in the pictures. */
export function Legend({ items }: { items: readonly (readonly [colour: string, meaning: React.ReactNode])[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(([colour, meaning], k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          {colour === '○' || colour === '×'
            ? <span aria-hidden className="w-2.5 shrink-0 text-center text-sm font-bold leading-none text-foreground">{colour}</span>
            : <span aria-hidden className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colour }} />}
          <span>{meaning}</span>
        </span>
      ))}
    </div>
  );
}

/** Two numbers that a theorem says are equal, computed separately, and whether they are. */
export function TwoSides({ left, right, leftLabel, rightLabel, digits = 6, tolerance = 1e-6 }: { left: Complex | null; right: Complex | null; leftLabel: React.ReactNode; rightLabel: React.ReactNode; digits?: number; tolerance?: number }) {
  const gap = left && right ? abs(sub(left, right)) / Math.max(1, abs(left)) : Infinity;
  const agree = gap <= tolerance;
  const close = gap <= 0.05;
  const cell = (z: Complex | null, label: React.ReactNode, colour: string) => (
    <div className="min-w-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="break-words font-mono text-sm font-semibold tabular-nums" style={{ color: colour }}>
        {z ? formatComplex(tidyZero(z, tolerance), digits) : 'undefined'}
      </div>
    </div>
  );
  return (
    <div className="grid items-center gap-2 rounded-lg p-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-4" style={{ background: INK.background }}>
      <div className="contents [&_.text-muted-foreground]:text-slate-300">
        {cell(left, leftLabel, INK.measured)}
        <div className="text-lg font-bold" style={{ color: agree ? INK.exact : close ? INK.measured : INK.bad }} aria-label={agree ? 'equal' : close ? 'nearly equal' : 'not equal'}>
          {agree ? '=' : close ? '≈' : left && right ? '≠' : '?'}
        </div>
        {cell(right, rightLabel, INK.exact)}
      </div>
    </div>
  );
}

/** Drop parts that are rounding noise, so 1e-17 does not print as −0.000000. */
export function tidyZero(z: Complex, tolerance = 1e-9): Complex {
  const t = tolerance * Math.max(1, abs(z)) * 0.01;
  return cx(Math.abs(z.re) < t ? 0 : z.re, Math.abs(z.im) < t ? 0 : z.im);
}

/** A closed loop the reader can draw freehand, with a starting shape. Points are evenly spaced. */
export function useLoopPath(start: readonly Complex[], points = 160) {
  const [loop, setLoop] = useState<Complex[]>(() => start.slice());
  const [drawing, setDrawing] = useState(false);
  const onStroke = useCallback((p: Complex[]) => {
    setDrawing(false);
    if (p.length > 5) setLoop(resample(smooth(p), points, true));
  }, [points]);
  return { loop, setLoop, drawing, setDrawing, onStroke };
}

/** Take the pointer's jitter out of a stroke. */
export function smooth(p: readonly Complex[], rounds = 2): Complex[] {
  let out = p.slice();
  for (let r = 0; r < rounds; r++) out = out.map((z, k) => (k === 0 || k === out.length - 1 ? z : cx((out[k - 1].re + 2 * z.re + out[k + 1].re) / 4, (out[k - 1].im + 2 * z.im + out[k + 1].im) / 4)));
  return out;
}

export function circlePath(c: Complex, r: number, n = 160, turns = 1): Complex[] {
  return Array.from({ length: n }, (_, k) => cx(c.re + r * Math.cos((2 * Math.PI * turns * k) / n), c.im + r * Math.sin((2 * Math.PI * turns * k) / n)));
}

export function ellipsePath(c: Complex, a: number, b: number, tilt = 0, n = 160): Complex[] {
  return circlePath(cx(0), 1, n).map((p) => {
    const [x, y] = [a * p.re, b * p.im];
    return cx(c.re + x * Math.cos(tilt) - y * Math.sin(tilt), c.im + x * Math.sin(tilt) + y * Math.cos(tilt));
  });
}

export const boxOf = (v: View, aspect = 1) => ({ left: v.re - v.half, right: v.re + v.half, bottom: v.im - v.half / aspect, top: v.im + v.half / aspect });

/** A value that follows `value` after it has rested for a moment: for work too heavy to do on every move. */
export function useSettled<T>(value: T, ms = 160): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/** Limit z to a disc. */
export const within = (z: Complex, r: number): Complex => (abs(z) > r ? scale(z, r / abs(z)) : z);

/** A small line chart with labelled axes, drawn as SVG at its real size so its text never shrinks. */
export function LineChart({
  series,
  x: [x0, x1],
  y: [y0, y1],
  height = 200,
  label,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  marks = [],
  formatX = (v) => String(v).replace('-', '−'),
  formatY = (v) => String(v).replace('-', '−'),
}: {
  series: readonly { points: readonly (readonly [number, number])[]; colour: string; width?: number; dash?: string; dots?: boolean }[];
  x: readonly [number, number];
  y: readonly [number, number];
  height?: number;
  label: string;
  xTicks: readonly number[];
  yTicks: readonly number[];
  xLabel?: string;
  yLabel?: string;
  marks?: readonly { x?: number; y?: number; colour: string; dash?: boolean }[];
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  const clip = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => el.clientWidth && setWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [left, right, top, bottom] = [44, width - 12, yLabel ? 24 : 12, height - (xLabel ? 36 : 22)];
  const px = (v: number) => left + ((v - x0) / (x1 - x0)) * (right - left);
  const py = (v: number) => bottom - ((v - y0) / (y1 - y0)) * (bottom - top);
  const bound = (v: number) => Math.max(-2000, Math.min(4000, v)).toFixed(1);
  const path = (points: readonly (readonly [number, number])[]) => {
    let d = '';
    let pen = false;
    for (const [a, b] of points) {
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${bound(px(a))},${bound(py(b))}`;
      pen = true;
    }
    return d;
  };
  return (
    <div ref={ref} className="w-full overflow-hidden rounded-lg" style={{ background: INK.background }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block" role="img" aria-label={label}>
        <clipPath id={clip}>
          <rect x={left} y={top} width={Math.max(0, right - left)} height={bottom - top} />
        </clipPath>
        <g fontSize={11} fill={INK.dim}>
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={left} x2={right} y1={py(v)} y2={py(v)} stroke={INK.grid} />
              <text x={left - 6} y={py(v) + 4} textAnchor="end">{formatY(v)}</text>
            </g>
          ))}
          {xTicks.map((v) => (
            <text key={v} x={px(v)} y={bottom + 15} textAnchor="middle">{formatX(v)}</text>
          ))}
          {xLabel && <text x={(left + right) / 2} y={height - 5} textAnchor="middle">{xLabel}</text>}
          {yLabel && <text x={6} y={14}>{yLabel}</text>}
        </g>
        <line x1={left} x2={right} y1={bottom} y2={bottom} stroke={INK.axis} />
        <g clipPath={`url(#${clip})`}>
          {marks.map((m, k) => m.x !== undefined
            ? <line key={k} x1={px(m.x)} x2={px(m.x)} y1={top} y2={bottom} stroke={m.colour} strokeDasharray={m.dash === false ? undefined : '4 4'} strokeWidth={1.5} />
            : <line key={k} x1={left} x2={right} y1={py(m.y!)} y2={py(m.y!)} stroke={m.colour} strokeDasharray={m.dash === false ? undefined : '4 4'} strokeWidth={1.5} />)}
          {series.map((s, k) => (
            <g key={k}>
              <path d={path(s.points)} fill="none" stroke={s.colour} strokeWidth={s.width ?? 2} strokeDasharray={s.dash} strokeLinejoin="round" />
              {s.dots && s.points.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)).map(([a, b], j) => <circle key={j} cx={bound(px(a))} cy={bound(py(b))} r={2.6} fill={s.colour} />)}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
