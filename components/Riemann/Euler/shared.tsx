'use client';

import React from 'react';

/** A coloured dot (or dashed stroke) with a caption, for the legend under a chart. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      <span>{children}</span>
    </span>
  );
}

/** A row of legend keys. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

/** A thin progress bar for a computation that runs in slices. */
export function Progress({ fraction, name }: { fraction: number; name: string }) {
  const percent = Math.round(100 * Math.max(0, Math.min(1, fraction)));
  return (
    <div className="flex min-w-[160px] flex-1 items-center gap-2">
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{percent}%</span>
    </div>
  );
}

/** A whole number with thousands separators. */
export function grouped(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
