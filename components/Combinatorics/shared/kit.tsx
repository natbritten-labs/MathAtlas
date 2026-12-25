'use client';

import React, { useEffect, useRef } from 'react';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { SvgMathText } from '@/components/shared/MathText';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { several } from '@/components/Fractals/shared/kit';

export { DemoCallout, Key, Legend, clamp, count, cssPoint, disc, drawAxes, drawCurve, label, line, makePlot, percent, polyline, rgb, several, useCanvas, useSimLoop, useStill } from '@/components/Fractals/shared/kit';
export { TextField } from '@/components/Codes/shared/Kit';
export { WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';

/**
 * Shared pieces for the Combinatorics demos.
 *
 * Colour code, the same in every lesson:
 *  - the object being built or counted:       INK.main (orange, the module accent)
 *  - a second object, for comparison:         INK.other (sky)
 *  - what the reader has picked or is moving: INK.point (yellow)
 *  - a rule kept, a job finished:             INK.good (teal)
 *  - a rule broken:                           INK.warn (rose), always with a second mark such as a cross
 *  - an exact value or limit curve:           INK.exact (pale slate), dashed
 * Objects of the same sort that need telling apart use TINTS, with a letter or number as well.
 */
export const INK = {
  background: '#0a0a1a',
  panel: '#17172e',
  grid: 'rgba(148, 163, 184, 0.16)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.64)',
  main: '#fb923c',
  mainSoft: 'rgba(251, 146, 60, 0.26)',
  other: '#38bdf8',
  otherSoft: 'rgba(56, 189, 248, 0.24)',
  point: '#fde047',
  pointSoft: 'rgba(253, 224, 71, 0.28)',
  good: '#2dd4bf',
  goodSoft: 'rgba(45, 212, 191, 0.24)',
  warn: '#fb7185',
  warnSoft: 'rgba(251, 113, 133, 0.26)',
  exact: '#e2e8f0',
};

/** Ten tints that stay apart without red–green vision when they carry a letter too. */
const TINTS = ['#fb923c', '#38bdf8', '#fde047', '#2dd4bf', '#e879f9', '#a3e635', '#fb7185', '#a78bfa', '#e2e8f0', '#fbbf9d'] as const;
export const tint = (i: number): string => TINTS[((i % TINTS.length) + TINTS.length) % TINTS.length];

export const SANS = 'ui-sans-serif, system-ui, sans-serif';

export interface StageDrag<S> {
  /** Return what is being dragged, or null for a press on nothing. */
  start: (x: number, y: number) => S | null;
  move?: (x: number, y: number, state: S) => void;
  end?: (state: S) => void;
}

/**
 * An SVG drawn in real pixels at the width of its box, so text never shrinks. With `drag` one
 * finger moves things and two still zoom the page.
 */
export function Stage<S>({ height, label, drag, children, className = '', pan = false, onKeyDown }: {
  height: number | ((width: number) => number);
  label: string;
  drag?: StageDrag<S>;
  children: (width: number, height: number) => React.ReactNode;
  className?: string;
  /** Let one finger scroll the page up and down: for stages that only need taps or sideways drags. */
  pan?: boolean;
  /** Makes the whole stage one focusable control. */
  onKeyDown?: (e: React.KeyboardEvent) => void;
}) {
  const [ref, measured] = useWidth<HTMLDivElement>(640);
  const width = Math.max(260, measured);
  const h = Math.round(typeof height === 'function' ? height(width) : height);
  const at = (e: React.PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) * width) / (r.width || width), ((e.clientY - r.top) * h) / (r.height || h)];
  };
  const handlers = useSinglePointerDrag<{ held: S }, SVGSVGElement>({
    onStart: (e) => {
      const held = drag?.start(...at(e));
      return held === null || held === undefined ? null : { held };
    },
    onMove: (e, s) => drag?.move?.(...at(e), s.held),
    onEnd: (s) => drag?.end?.(s.held),
    onCancel: (s) => drag?.end?.(s.held),
  });
  // A key can take away the very shape that had the focus. Pass the focus to the shape now in its place,
  // or the next arrow key would go to the page and turn it to another lesson.
  const svg = useRef<SVGSVGElement>(null);
  const pressed = useRef(-1);
  const shapes = () => [...(svg.current?.querySelectorAll<SVGElement>('[tabindex="0"]') ?? [])];
  useEffect(() => {
    if (pressed.current < 0) return;
    if (document.activeElement === document.body) {
      const now = shapes();
      now[Math.min(pressed.current, now.length - 1)]?.focus();
    }
    pressed.current = -1;
  });
  return (
    <div ref={ref} className={`w-full ${className}`} style={{ background: INK.background }}>
      <svg
        ref={svg}
        onKeyDownCapture={(e) => { pressed.current = shapes().indexOf(e.target as SVGElement); }}
        width="100%"
        height={h}
        viewBox={`0 0 ${width} ${h}`}
        role={onKeyDown ? 'application' : drag ? 'group' : undefined}
        aria-label={label}
        tabIndex={onKeyDown ? 0 : undefined}
        data-keyboard-scope={onKeyDown ? '' : undefined}
        onKeyDown={onKeyDown}
        className="block select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300"
        style={{ touchAction: drag ? (pan ? 'pan-y pinch-zoom' : 'pinch-zoom') : undefined, fontFamily: SANS }}
        {...(drag ? handlers : {})}
      >
        {!onKeyDown && !drag && <title>{label}</title>}
        {children(width, h)}
      </svg>
    </div>
  );
}

/** What makes a shape in a stage a button: pressed by click, tap, Enter or the space bar. */
export function pressable(label: string, onPress: () => void, extra: { pressed?: boolean; onKey?: (key: string) => boolean } = {}) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': extra.pressed,
    'data-keyboard-scope': extra.onKey ? '' : undefined,
    className: 'cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300',
    onClick: onPress,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (extra.onKey?.(e.key)) e.preventDefault();
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPress();
      }
    },
  };
}

/** Text in a stage, with a dark edge so that lines behind it do not cut through. Accepts x_{1} and x^{2}. */
export function Words({ x, y, children, size = 12, colour = INK.text, anchor = 'middle', bold = false, halo = true }: { x: number; y: number; children: string; size?: number; colour?: string; anchor?: 'start' | 'middle' | 'end'; bold?: boolean; halo?: boolean }) {
  return (
    <text x={x} y={y} fontSize={size} fill={colour} textAnchor={anchor} dominantBaseline="central" fontWeight={bold ? 700 : 400} stroke={halo ? INK.background : undefined} strokeWidth={halo ? 3 : undefined} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
      <SvgMathText>{children}</SvgMathText>
    </text>
  );
}

/** Minus and plus buttons round a number. */
export function Stepper({ label, value, min, max, onChange, shown }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; shown?: React.ReactNode }) {
  const button = 'flex h-9 w-9 items-center justify-center rounded-md border bg-background text-lg leading-none text-foreground hover:bg-accent disabled:opacity-35';
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      <span className="mr-1 text-xs text-muted-foreground">{label}</span>
      <button type="button" className={button} disabled={value <= min} aria-label={`${label}: one fewer`} onClick={() => onChange(value - 1)}>−</button>
      <span className="min-w-8 text-center font-mono text-sm tabular-nums">{shown ?? value}</span>
      <button type="button" className={button} disabled={value >= max} aria-label={`${label}: one more`} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

/** "1 way", "12 ways" for counts of any size. */
export const ways = (n: bigint | number, one = 'way', many = `${one}s`): string => (typeof n === 'number' ? several(n, one, many) : `${n.toLocaleString('en-US')} ${n === BigInt(1) ? one : many}`);
