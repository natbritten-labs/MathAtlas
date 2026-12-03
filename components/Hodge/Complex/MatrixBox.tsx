'use client';

import React from 'react';
import type { Complex } from '@/lib/hodge/lattice';
import { fmt, fmtComplex } from './format';

/** A small real or complex matrix in a bordered box, with a caption above; "—" when it is missing. */
export function MatrixBox({
  title,
  entries,
  complex,
  digits = 3,
  colour,
}: {
  title: React.ReactNode;
  entries?: number[][] | null;
  complex?: Complex[][] | null;
  digits?: number;
  colour?: string;
}) {
  const rows: string[][] | null = complex
    ? complex.map((row) => row.map((z) => fmtComplex(z, digits)))
    : entries
      ? entries.map((row) => row.map((x) => fmt(x, digits)))
      : null;
  return (
    <div className="rounded-lg border border-border/60 p-3">
      <div className="text-[10px] leading-tight text-muted-foreground">{title}</div>
      {rows ? (
        <div className="relative mt-1 overflow-x-auto">
          <div
            className="inline-grid gap-x-4 gap-y-0.5 border-x-2 border-muted-foreground/50 px-2 font-mono text-sm tabular-nums"
            style={{ gridTemplateColumns: `repeat(${rows[0]?.length ?? 1}, auto)`, color: colour }}
          >
            {rows.flat().map((v, i) => (
              <span key={i} className="text-right">
                {v}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-1 font-mono text-sm">—</div>
      )}
    </div>
  );
}
