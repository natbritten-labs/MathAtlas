'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parse, pieces, show, type Formula, type Language, type Path } from '@/lib/logic/formula';
import { INK, truthInk } from './palette';

export { Board, Caption, Key, Panels, plural } from '@/components/Codes/shared/Kit';
export { PixelSvg, useLoop, useWidth } from '@/components/CollatzConjecture/shared/chart';

/** Text typed by the reader, with the last formula that could be read and the reason the present text cannot be, if it cannot. */
export function useFormula(initial: string, language: Language, refuse?: (f: Formula) => string | null) {
  const judge = (text: string): { formula?: Formula; error: string | null } => {
    const r = parse(text, language);
    if (!r.ok) return { error: r.error };
    const no = refuse?.(r.formula) ?? null;
    return no ? { error: no } : { formula: r.formula, error: null };
  };
  const [state, setState] = useState(() => ({ text: initial, formula: judge(initial).formula!, error: null as string | null }));
  const setText = (text: string) => {
    const j = judge(text);
    setState((s) => ({ text, formula: j.formula ?? s.formula, error: j.error }));
  };
  const setFormula = (f: Formula) => setState({ text: show(f), formula: f, error: null });
  return { ...state, setText, setFormula };
}
export type FormulaInput = ReturnType<typeof useFormula>;

const SIGNS: Record<Language, readonly string[]> = {
  propositional: ['¬', '∧', '∨', '→', '↔', '(', ')'],
  modal: ['□', '◇', '¬', '∧', '∨', '→', '(', ')'],
  'first-order': ['∀', '∃', '¬', '∧', '∨', '→', '↔', '(', ')'],
};

/** A box for typing a formula, with the signs a keyboard lacks. Letters such as "and", "->" and "forall" work too. */
export function FormulaField({ label, input, language, signs = SIGNS[language], hint }: { label: string; input: FormulaInput; language: Language; signs?: readonly string[]; hint?: React.ReactNode }) {
  const box = useRef<HTMLInputElement>(null);
  const insert = (s: string) => {
    const el = box.current;
    const from = el?.selectionStart ?? input.text.length;
    const to = el?.selectionEnd ?? from;
    input.setText((input.text.slice(0, from) + s + input.text.slice(to)).slice(0, 240));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(from + s.length, from + s.length);
    });
  };
  return (
    <div>
      <label className="block text-xs text-muted-foreground">
        {label}
        <input
          ref={box}
          type="text"
          className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-base text-foreground sm:text-sm"
          value={input.text}
          maxLength={240}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          aria-label={label}
          aria-invalid={input.error ? true : undefined}
          onChange={(e) => input.setText(e.target.value)}
        />
      </label>
      <div className="mt-1.5 flex flex-wrap items-center gap-1" role="group" aria-label="Insert a sign">
        {signs.map((s) => (
          <button key={s} type="button" aria-label={`Insert ${s}`} className="h-8 min-w-8 rounded border bg-background px-1.5 font-mono text-base hover:bg-accent" onClick={() => insert(s)}>
            {s}
          </button>
        ))}
        {hint && <span className="ml-1 text-xs text-muted-foreground">{hint}</span>}
      </div>
      {input.error && <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">{input.error[0].toUpperCase() + input.error.slice(1)}. The demo still shows the last formula it could read.</p>}
    </div>
  );
}

/** Ready-made formulas to put in the box. */
export function Presets({ items, onPick, label = 'Try' }: { items: readonly (readonly [text: string, name?: string])[]; onPick: (text: string) => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {items.map(([text, name]) => (
        <button key={text} type="button" className="min-h-8 rounded-md border bg-background px-2 py-1 text-left font-mono hover:bg-accent" onClick={() => onPick(text)}>
          {name ?? text}
        </button>
      ))}
    </div>
  );
}

/** A formula in the logician's notation. Each sign knows the subformula it belongs to, so it can be colored or pressed. */
export function FormulaText({ f, ink, onPick, can, pick, className = '', describe }: { f: Formula; /** Which parts may be pressed; all of them if left out. */ can?: (path: Path) => boolean; ink?: (path: Path) => string | undefined; onPick?: (path: Path) => void; pick?: Path | null; className?: string; describe?: (path: Path) => string }) {
  const ps = useMemo(() => pieces(f), [f]);
  return (
    <span className={`font-mono [overflow-wrap:anywhere] ${className}`}>
      {ps.map((p, i) => {
        const inside = pick !== undefined && pick !== null && p.path.startsWith(pick);
        const style = { color: ink?.(p.path), background: inside ? 'rgba(253,224,71,0.16)' : undefined };
        if (!onPick || p.text === '(' || p.text === ')' || (can && !can(p.path))) return <span key={i} style={style} className="whitespace-pre-wrap">{p.text}</span>;
        return (
          <button key={i} type="button" style={style} className="whitespace-pre-wrap rounded-sm underline decoration-dotted decoration-1 underline-offset-4 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-yellow-300" aria-label={describe?.(p.path) ?? `Pick the part with ${p.text.trim()}`} onClick={() => onPick(p.path)}>
            {p.text}
          </button>
        );
      })}
    </span>
  );
}

/** T or F in its color. */
export function Tf({ x }: { x: boolean }) {
  return <span className="font-mono font-bold" style={{ color: truthInk(x) }}>{x ? 'T' : 'F'}</span>;
}

/** A row that scrolls sideways inside its own box, never the page. */
export function Wide({ children, label }: { children: React.ReactNode; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const look = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const before = el.scrollLeft > 4;
    const after = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) => (m.before === before && m.after === after ? m : { before, after }));
  }, []);
  useEffect(() => {
    look();
    if (typeof ResizeObserver === 'undefined' || !box.current) return;
    const o = new ResizeObserver(look);
    o.observe(box.current);
    for (const c of box.current.children) o.observe(c);
    return () => o.disconnect();
  }, [look]);
  const fade = (end: boolean) => <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 w-10 ${end ? 'right-0' : 'left-0'}`} style={{ background: `linear-gradient(to ${end ? 'left' : 'right'}, ${INK.background}, transparent)` }} />;
  const nudge = (d: number) => box.current?.scrollBy({ left: d * box.current.clientWidth * 0.7, behavior: reduced() ? 'auto' : 'smooth' });
  return (
    <div className="max-w-full">
      <div className="relative">
        <div ref={box} onScroll={look} className="max-w-full overflow-x-auto pb-1" tabIndex={0} role="region" aria-label={label}>
          {children}
        </div>
        {more.before && fade(false)}
        {more.after && fade(true)}
      </div>
      {(more.before || more.after) && (
        <div className="mt-1 flex items-center justify-center gap-3 text-xs" style={{ color: INK.dim }}>
          <button type="button" aria-label="Scroll back" disabled={!more.before} onClick={() => nudge(-1)} className="min-h-9 min-w-9 rounded border border-white/30 text-base text-white disabled:opacity-30">←</button>
          Wider than the screen: swipe sideways
          <button type="button" aria-label="Scroll on" disabled={!more.after} onClick={() => nudge(1)} className="min-h-9 min-w-9 rounded border border-white/30 text-base text-white disabled:opacity-30">→</button>
        </div>
      )}
    </div>
  );
}

/** A press on an SVG mark that also works from the keyboard. */
export const pressable = (label: string, go: () => void) => ({
  role: 'button',
  tabIndex: 0,
  'aria-label': label,
  className: 'cursor-pointer focus:outline-none focus-visible:[outline:2px_solid_#fde047]',
  onClick: go,
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      go();
    }
  },
});

export const reduced = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const listed = (xs: readonly string[], join = 'and'): string => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ${join} ${xs[xs.length - 1]}`);
export { INK };
