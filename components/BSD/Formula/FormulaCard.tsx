'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { TERM_LESSON, type TermKey } from '@/lib/bsd/formula-display';
import { TERM_META } from './shared';

/**
 * One term of the formula as a card: its symbol, the computed value (or "?"
 * until its computation has run), one line on how it was computed, the LMFDB
 * value where the catalogue holds one, and a link to the lesson that builds it.
 */
export function FormulaCard({
  term,
  state,
  value,
  how,
  reference,
  ms,
  power,
}: {
  term: TermKey;
  state: 'waiting' | 'computing' | 'done' | 'fresh';
  value: string;
  how: React.ReactNode;
  reference?: React.ReactNode;
  ms?: number;
  /** A superscript after the symbol (the torsion is squared). */
  power?: string;
}) {
  const meta = TERM_META[term];
  const lesson = TERM_LESSON[term];
  const filled = state === 'done' || state === 'fresh';
  return (
    <Link
      href={`/birch-swinnerton-dyer/${lesson.slug}`}
      title={`Built in ${lesson.title}`}
      className={cn(
        'group relative flex min-w-0 flex-col gap-1 rounded-lg border-2 bg-[#0a0a1a] p-3 text-left transition-shadow',
        state === 'computing' && 'animate-pulse border-dashed',
        state === 'waiting' && 'border-dashed opacity-70',
      )}
      style={{
        borderColor: meta.colour,
        boxShadow: state === 'fresh' ? `0 0 0 3px ${meta.colour}55, 0 0 18px ${meta.colour}66` : undefined,
      }}
    >
      <span className="flex items-baseline justify-between gap-2 text-xs" style={{ color: meta.colour }}>
        <span className="text-sm font-semibold">
          {meta.symbol}
          {power && <sup>{power}</sup>}
        </span>
        <span className="text-[10px] text-slate-400">{meta.name}</span>
      </span>
      <span className="break-all font-mono text-lg font-bold tabular-nums text-slate-100">
        {state === 'computing' ? 'computing…' : filled ? value : '?'}
      </span>
      <span className="text-[11px] leading-snug text-slate-300">{filled ? how : state === 'computing' ? '…' : 'not yet computed'}</span>
      {filled && reference && <span className="text-[10px] text-slate-400">{reference}</span>}
      <span className="mt-auto flex justify-between gap-2 pt-1 text-[10px] text-slate-500">
        <span className="underline-offset-2 group-hover:underline">built in {lesson.title} →</span>
        {filled && ms !== undefined && <span className="tabular-nums">{ms < 1 ? '< 1 ms' : `${Math.round(ms)} ms`}</span>}
      </span>
    </Link>
  );
}
