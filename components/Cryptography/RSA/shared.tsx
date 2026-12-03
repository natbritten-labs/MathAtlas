'use client';

import React, { useEffect, useRef, useState } from 'react';
import { formatBig } from '@/lib/crypto/bigint';
import { INK } from '../shared/canvas';

/**
 * Pieces shared by the three RSA demos: a hook that runs key generation across animation frames,
 * and small components for numbers, cards and Eve's view.
 */

/** Longest message the reader may type. */
export const MAX_MESSAGE = 200;

interface Generated<T, P> {
  key: string;
  value: T | null;
  progress: P | null;
  /** Milliseconds of computation (the sum of the slices, not the wall-clock time between frames). */
  ms: number | null;
}

/**
 * Run a generator (key generation, one prime candidate per step) in slices of about 12 ms per
 * animation frame, so the page stays responsive. Restarts whenever `key` changes. Nothing runs
 * during render, so the first paint (value null) is the same on the server and the client.
 */
export function useGenerated<T, P>(factory: () => Generator<P, T, void>, key: string): Generated<T, P> {
  const [state, setState] = useState<Generated<T, P>>({ key: '', value: null, progress: null, ms: null });
  const factoryRef = useRef(factory);
  factoryRef.current = factory;
  useEffect(() => {
    const gen = factoryRef.current();
    let cancelled = false;
    let busy = 0;
    let id = 0;
    const tick = () => {
      if (cancelled) return;
      const start = performance.now();
      let r = gen.next();
      while (!r.done && performance.now() - start < 12) r = gen.next();
      busy += performance.now() - start;
      if (r.done) setState({ key, value: r.value, progress: null, ms: busy });
      else {
        const progress = r.value;
        setState({ key, value: null, progress, ms: null });
        id = requestAnimationFrame(tick);
      }
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [key]);
  return state.key === key ? state : { key, value: null, progress: null, ms: null };
}

/** A big number in a monospace font, wrapped rather than cut off. */
export function Num({ value, colour, max = 60, className = '' }: { value: bigint | null; colour?: string; max?: number; className?: string }) {
  return (
    <span className={`break-all font-mono ${className}`} style={{ color: colour }}>
      {value === null ? '—' : formatBig(value, max)}
    </span>
  );
}

/** A labelled value on one line: "n = 3233". */
export function Line({ name, children }: { name: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="text-xs leading-relaxed">
      <span className="text-slate-400">{name} </span>
      {children}
    </div>
  );
}

/** One step card on the dark panel; lit when reached, dimmed before. */
export function StepCard({
  index,
  title,
  lit,
  colour,
  children,
}: {
  index: number;
  title: React.ReactNode;
  lit: boolean;
  colour: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="min-w-0 rounded-lg border-2 p-3 transition-opacity duration-300"
      style={{ borderColor: lit ? colour : 'rgba(148, 163, 184, 0.25)', background: 'rgba(15, 23, 42, 0.6)', opacity: lit ? 1 : 0.35 }}
    >
      <div className="mb-1.5 flex items-baseline gap-2 text-sm font-semibold" style={{ color: lit ? colour : INK.dim }}>
        <span className="font-mono text-xs text-slate-500">{index}</span>
        <span>{title}</span>
      </div>
      <div className="space-y-1 text-slate-200">{lit ? children : <div className="text-xs text-slate-500">waiting…</div>}</div>
    </div>
  );
}

/** The box listing what Eve has to work with. */
export function EveSees({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: 'rgba(248, 113, 113, 0.45)' }}>
      <div className="font-semibold" style={{ color: INK.attack }}>
        Eve sees only
      </div>
      {children}
    </div>
  );
}

/** "The fix" box at the end of an attack. */
export function TheFix({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3 text-xs leading-relaxed" style={{ borderColor: 'rgba(52, 211, 153, 0.45)' }}>
      <span className="font-semibold" style={{ color: INK.accent }}>
        The fix.{' '}
      </span>
      {children}
    </div>
  );
}

/** A spinner-free "working" line. */
export function Working({ children }: { children: React.ReactNode }) {
  return <div className="py-6 text-center text-sm text-slate-400">{children}</div>;
}

/** Text from a byte string for display: invalid UTF-8 shows as U+FFFD, control characters as ·. */
export function displayText(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f]/g, '·');
}

/** Cap a typed message at MAX_MESSAGE characters without splitting an emoji. */
export function capMessage(text: string, max = MAX_MESSAGE): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max).join('');
}
