'use client';

import React, { useRef } from 'react';
import { DemoCallout } from '@/components/shared/DemoControls';
import { INK } from './palette';
import type { LM } from './useLM';

export { Axes, Board, Caption, Ink, Key, Panels, PixelSvg, TextField, linear, pathThrough, superscript, useLoop, useWidth } from '@/components/Codes/shared/Kit';
export { useInView, tickText } from '@/components/CollatzConjecture/shared/chart';

/** How a token's text is shown: spaces as a raised dot, newlines as a return arrow. */
export function shown(text: string): string {
  return text.replace(/\n/g, '↵').replace(/ /g, '·');
}

/** A token's text for running prose: leading space trimmed, newline named. */
export function plain(text: string): string {
  if (text === '\n') return '↵';
  return text.trim() === '' ? '·' : text;
}

/**
 * A row of tokens as chips. Neighbouring chips alternate in shade so their edges are visible. `fill` colours each
 * chip (for a value such as loss or attention), `onPick` makes each a button.
 */
export function TokenStrip({
  tokens,
  fill,
  picked,
  onPick,
  label,
  below,
  size = 'md',
}: {
  tokens: readonly string[];
  fill?: (i: number) => string | undefined;
  picked?: number | null;
  onPick?: (i: number) => void;
  label: string;
  below?: (i: number) => React.ReactNode;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-x-[3px] gap-y-1.5">
      {tokens.map((t, i) => {
        const bg = fill?.(i);
        const style: React.CSSProperties = {
          background: bg ?? (i % 2 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.28)'),
          color: INK.text,
          outline: picked === i ? `2px solid ${INK.picked}` : undefined,
          outlineOffset: 1,
          fontSize: size === 'sm' ? 12 : 14,
        };
        const cls = 'inline-flex min-h-6 items-center whitespace-pre rounded px-1 font-mono leading-tight';
        const body = shown(t) || '∅';
        const chip = onPick ? (
          <button type="button" className={`${cls} cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300`} style={style} onClick={() => onPick(i)} aria-label={`Token ${i + 1}: ${JSON.stringify(t)}. Press to choose.`} aria-pressed={picked === i}>
            {body}
          </button>
        ) : (
          <span className={cls} style={style} title={`token ${i + 1}: ${JSON.stringify(t)}`}>
            {body}
          </span>
        );
        return below ? (
          <span key={i} className="inline-flex flex-col items-center">
            {chip}
            <span className="mt-0.5 font-mono text-[10px] leading-none" style={{ color: INK.dim }}>{below(i)}</span>
          </span>
        ) : (
          <React.Fragment key={i}>{chip}</React.Fragment>
        );
      })}
    </div>
  );
}

/** Horizontal probability bars, most likely first. `onPick` makes each row a button. */
export function ProbBars({
  rows,
  colour = INK.predict,
  onPick,
  highlight,
  max,
  label,
}: {
  rows: readonly { id: number; text: string; p: number; note?: React.ReactNode }[];
  colour?: string;
  onPick?: (id: number) => void;
  highlight?: number;
  max?: number;
  label: string;
}) {
  const top = max ?? Math.max(1e-9, ...rows.map((r) => r.p));
  return (
    <div role="list" aria-label={label} className="space-y-1">
      {rows.map((r) => {
        const inner = (
          <>
            <span className="w-24 shrink-0 truncate text-left font-mono text-xs sm:w-28" style={{ color: r.id === highlight ? INK.picked : INK.text }}>
              {shown(r.text)}
            </span>
            <span className="relative h-4 flex-1 overflow-hidden rounded-sm" style={{ background: INK.panel }}>
              <span className="absolute inset-y-0 left-0" style={{ width: `${Math.max(0.5, (100 * r.p) / top)}%`, background: r.id === highlight ? INK.picked : colour }} />
            </span>
            <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums" style={{ color: INK.dim }}>
              {probText(r.p)}
            </span>
            {r.note !== undefined && <span className="w-16 shrink-0 text-right text-[11px]" style={{ color: INK.dim }}>{r.note}</span>}
          </>
        );
        return onPick ? (
          <button key={r.id} role="listitem" type="button" className="flex w-full items-center gap-2 rounded px-1 py-0.5 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-yellow-300" onClick={() => onPick(r.id)} aria-label={`${JSON.stringify(r.text)}, probability ${probText(r.p)}. Press to choose it.`}>
            {inner}
          </button>
        ) : (
          <div key={r.id} role="listitem" className="flex items-center gap-2 px-1 py-0.5">
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/** "37%", "4.2%", "0.31%", "<0.01%". */
export function probText(p: number): string {
  if (!Number.isFinite(p)) return '–';
  const x = 100 * p;
  if (x >= 99.95 && x < 100) return '>99.9%';
  if (x >= 10) return `${x.toFixed(0)}%`;
  if (x >= 1) return `${x.toFixed(1)}%`;
  if (x >= 0.01) return `${x.toFixed(2)}%`;
  return x > 0 ? '<0.01%' : '0%';
}

/** Shows what is happening while a model loads, and a clear message if it cannot. */
export function ModelGate({ lm, children, what = 'the model' }: { lm: LM; children: React.ReactNode; what?: string }) {
  if (lm.status === 'error')
    return (
      <div role="alert" className="p-4 text-sm" style={{ background: INK.background, color: INK.loss }}>
        <p>Could not load {what}: {lm.error}. The rest of the page still works.</p>
        <button type="button" onClick={lm.retry} className="mt-3 min-h-9 rounded-md border px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ borderColor: INK.faint, color: INK.text }}>
          Try again
        </button>
      </div>
    );
  if (lm.status === 'loading')
    return (
      <div className="flex min-h-40 items-center justify-center p-4 text-sm" style={{ background: INK.background, color: INK.dim }} role="status">
        Loading {what}…
      </div>
    );
  return <>{children}</>;
}

/** A small line under a demo saying where the model runs. */
export function WhereNote({ lm }: { lm: LM }) {
  return (
    <span>
      {lm.where === 'worker' ? 'The model runs in a background thread of this page.' : 'Background threads are unavailable here, so the model runs on the page itself and may pause it briefly.'} Nothing you type leaves your device.
    </span>
  );
}

/**
 * A grid of coloured cells drawn on a canvas, crisp at any pixel ratio. `colour(r, c)` gives each cell's colour.
 * With `onPick`, a tap or click reports the cell.
 */
export function Grid({
  rows,
  columns,
  colour,
  cell,
  label,
  onPick,
  gap = 1,
}: {
  rows: number;
  columns: number;
  colour: (r: number, c: number) => string;
  cell: number;
  label: string;
  onPick?: (r: number, c: number) => void;
  gap?: number;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const w = columns * cell;
  const h = rows * cell;
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < columns; c++) {
        g.fillStyle = colour(r, c);
        g.fillRect(c * cell, r * cell, Math.max(1, cell - gap), Math.max(1, cell - gap));
      }
  });
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      style={{ width: w, height: h, display: 'block', cursor: onPick ? 'pointer' : undefined, touchAction: 'manipulation' }}
      onClick={
        onPick
          ? (e) => {
              const b = e.currentTarget.getBoundingClientRect();
              const c = Math.floor(((e.clientX - b.left) / b.width) * columns);
              const r = Math.floor(((e.clientY - b.top) / b.height) * rows);
              if (r >= 0 && r < rows && c >= 0 && c < columns) onPick(r, c);
            }
          : undefined
      }
    />
  );
}

/** A multi-line text box. Sixteen-pixel text on phones stops iOS zooming in. */
export function TextArea({ label, value, onChange, rows = 3, maxLength = 2000, error }: { label: string; value: string; onChange: (t: string) => void; rows?: number; maxLength?: number; error?: string | null }) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <textarea
        className="mt-1 w-full resize-y rounded-md border bg-background px-2 py-1.5 font-mono text-base text-foreground sm:text-sm"
        rows={rows}
        value={value}
        maxLength={maxLength}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">{error}</span>}
    </label>
  );
}

/** A row of figures: three across on a wide screen; two on a phone, where an odd last one takes the whole row. */
export const STATS = 'grid grid-cols-2 gap-3 [&>:last-child:nth-child(odd)]:col-span-2 sm:grid-cols-3 sm:[&>:last-child:nth-child(odd)]:col-span-1';

/** Nats to bits. */
export const bits = (nats: number): number => nats / Math.LN2;

/** A deterministic seed from a string, so a demo's random choices repeat for the same input. */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * False until the element first comes within a screen of view, then true for good. Demos with slow requests wait
 * for it, so a page of demos does not queue all its heavy work in the shared model thread at once. Returns a ref to
 * attach to the element (which may mount later, after a model loads) and the flag.
 */
export function useSeen(): [(el: Element | null) => void, boolean] {
  const [el, setEl] = React.useState<Element | null>(null);
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [el, seen]);
  return [setEl, seen];
}

/**
 * Words and numbers about the model's answer. While a newer answer is on its way these keep what they last said,
 * dimmed, so they never describe an old answer with new settings. `empty` replaces them when there is nothing to ask.
 */
export function Settled({ lm, empty, children }: { lm: LM; empty?: string | false; children: React.ReactNode }) {
  const kept = useRef<React.ReactNode>(null);
  const waiting = lm.waiting.current.size > 0;
  if (!waiting) kept.current = children;
  if (empty && lm.status === 'ready') return <DemoCallout>{empty}</DemoCallout>;
  const old = waiting && kept.current !== null;
  return (
    <div className={`space-y-4 transition-opacity ${old ? 'opacity-50 delay-150' : ''}`} aria-busy={waiting}>
      {old ? kept.current : children}
    </div>
  );
}
