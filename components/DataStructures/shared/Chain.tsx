'use client';

import React from 'react';
import { INK } from './palette';

export interface ChainItem {
  label: string;
  sub?: string;
  fill: string;
  ink?: string;
}

/** Nodes joined by arrows, in HTML so the chain wraps onto new lines on a narrow screen. */
export function Chain({ items, head = 'head', tail = 'null', label }: { items: readonly ChainItem[]; head?: string | null; tail?: string | null; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-y-2 font-mono text-xs" role="img" aria-label={label}>
      {head && (
        <span className="mr-1" style={{ color: INK.pointer }}>
          {head} →
        </span>
      )}
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center">
          <span className="inline-flex min-w-[2.4rem] flex-col items-center rounded px-1.5 py-1" style={{ background: it.fill, color: it.ink ?? INK.background }}>
            <span className="text-sm font-bold leading-none">{it.label}</span>
            {it.sub && <span className="mt-0.5 text-[10px] leading-none opacity-80">{it.sub}</span>}
          </span>
          {(i < items.length - 1 || tail) && (
            <span className="px-1" style={{ color: INK.dim }}>
              →
            </span>
          )}
        </span>
      ))}
      {tail && <span style={{ color: INK.faint }}>{tail}</span>}
    </div>
  );
}
