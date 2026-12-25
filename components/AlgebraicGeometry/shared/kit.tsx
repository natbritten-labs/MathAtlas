'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { parsePoly, type Poly } from '@/lib/algebraic-geometry/poly';
import { label } from '@/components/Mechanics/shared/canvas';
import { polyline as inkPath } from '@/components/WavesAndOptics/shared/kit';
import { clipPath } from '@/lib/algebraic-geometry/clip';

export { DemoCallout } from '@/components/QuantumMechanics/shared/kit';
export { Key, Legend, clamp, disc, fmt, line, useSimLoop } from '@/components/WavesAndOptics/shared/kit';
export { label };
export { count, useStill } from '@/components/Fractals/shared/kit';

/** Inks a path of pixels, cut to a little more than any canvas could show. */
export function polyline(ctx: CanvasRenderingContext2D, pts: readonly [number, number][], colour: string, width = 2, dash: number[] = []) {
  for (const part of clipPath(pts, -400, 4000)) inkPath(ctx, part, colour, width, dash);
}

/**
 * Colour code for the Algebraic Geometry demos, the same in every lesson:
 *  - the curve or surface being studied:       INK.curve (violet, the module accent)
 *  - a second curve, or a comparison:          INK.other (amber)
 *  - a point the reader can drag:              white ring
 *  - a point the mathematics finds:            INK.found (emerald), a filled disc if it is real
 *  - complex points:                           INK.complex (sky), a hollow diamond
 *  - points at infinity:                       INK.infinite (rose), a square
 *  - singular points and things gone wrong:    INK.singular (rose), a cross
 *  - construction lines:                       INK.guide (slate), dashed
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.13)',
  axis: 'rgba(148, 163, 184, 0.42)',
  muted: 'rgba(148, 163, 184, 0.6)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.6)',
  curve: '#a78bfa',
  curveSoft: 'rgba(167, 139, 250, 0.3)',
  other: '#fbbf24',
  otherSoft: 'rgba(251, 191, 36, 0.3)',
  found: '#34d399',
  complex: '#38bdf8',
  infinite: '#fb7185',
  singular: '#fb7185',
  guide: 'rgba(203, 213, 225, 0.55)',
};
/** For pieces that have to be told apart: chosen to differ without red–green vision. */
export const PIECES = ['#a78bfa', '#fbbf24', '#38bdf8', '#fb7185', '#34d399', '#e2e8f0', '#fb923c', '#c084fc'] as const;

/** The size of an element, following it as it changes. */
export function useSize<T extends HTMLElement>(): [React.RefObject<T | null>, { width: number; height: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 640, height: 400 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      if (el.clientWidth && el.clientHeight) setSize((s) => (s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export interface PolyState {
  text: string;
  setText: (s: string) => void;
  /** The last polynomial that could be read. */
  poly: Poly;
  /** What is wrong with the text now, if anything. */
  message: string | null;
}
/** A polynomial the reader can type. While the text makes no sense, the last good one stays. */
export function usePoly(initial: string, names: string, { maxDegree = 6, check }: { maxDegree?: number; check?: (p: Poly) => string | null } = {}): PolyState {
  const [state, setState] = useState(() => {
    const p = parsePoly(initial, names, { maxDegree: 12 });
    if (!p.ok) throw new Error(`${initial}: ${p.message}`);
    return { text: initial, poly: p.poly, message: null as string | null };
  });
  const latest = useRef({ names, maxDegree, check });
  latest.current = { names, maxDegree, check };
  const setText = useMemo(
    () => (text: string) => {
      const { names: n, maxDegree: m, check: c } = latest.current;
      const p = parsePoly(text, n, { maxDegree: m });
      const wrong = p.ok ? (c?.(p.poly) ?? null) : p.message;
      setState((s) => ({ text, poly: p.ok && !wrong ? p.poly : s.poly, message: wrong }));
    },
    [],
  );
  return { ...state, setText };
}

export function PolyInput({ state, label: name, colour = INK.curve, suffix = '= 0', className }: { state: PolyState; label: string; colour?: string; suffix?: string; className?: string }) {
  return (
    <div className={className}>
      <label className="flex items-center gap-2">
        <span className="sr-only">{name}</span>
        <span aria-hidden className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: colour }} />
        <input
          type="text"
          value={state.text}
          onChange={(e) => state.setText(e.target.value)}
          aria-label={name}
          aria-invalid={!!state.message}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={400}
          className={cn('min-w-0 flex-1 rounded-md border bg-background px-3 py-2 font-mono text-base sm:text-sm', state.message && 'border-rose-500')}
        />
        {suffix && <span className="shrink-0 font-mono text-sm text-muted-foreground">{suffix}</span>}
      </label>
      {state.message && (
        <p role="alert" className="mt-1 pl-3.5 text-xs text-rose-600 dark:text-rose-400">
          {state.message} The picture shows the last equation that could be read.
        </p>
      )}
    </div>
  );
}

/** Example equations to try, as small buttons. */
export function Examples({ items, onPick, label: name = 'Try' }: { items: readonly { name: string; value: string }[]; onPick: (value: string) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted-foreground">{name}</span>
      {items.map((i) => (
        <button key={i.name} type="button" onClick={() => onPick(i.value)} className="rounded-full border px-2.5 py-1 text-xs hover:border-primary/50 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary">
          {i.name}
        </button>
      ))}
    </div>
  );
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** "two ovals", "no ovals", "12 ovals". */
export const words = (n: number, one: string, many = `${one}s`) => `${WORDS[n] ?? n} ${n === 1 ? one : many}`;
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const listing = (parts: string[]) => (parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);
