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

/** A labelled heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** A whole number with thousands separators and a true minus sign. */
export function grouped(n: number): string {
  const rounded = Math.round(n);
  return (rounded < 0 ? '−' : '') + Math.abs(rounded).toLocaleString('en-US');
}

/** The value at parameter u of a quantity sampled at increasing parameters, by linear interpolation. */
export function sampleAt(us: number[], values: number[], u: number): number {
  let lo = 0;
  let hi = us.length - 1;
  if (u <= us[0]) return values[0];
  if (u >= us[hi]) return values[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (us[mid] <= u) lo = mid;
    else hi = mid;
  }
  const f = (u - us[lo]) / (us[hi] - us[lo]);
  return values[lo] + f * (values[hi] - values[lo]);
}
