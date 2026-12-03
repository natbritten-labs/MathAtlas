'use client';

import React from 'react';
import { sig } from '../Vacuum/plot';

/** A numbered heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** A fraction as a signed percentage to two significant figures. */
export function percent(fraction: number): string {
  if (!Number.isFinite(fraction)) return '—';
  if (Math.abs(fraction) < 5e-13) return '0%';
  return `${fraction > 0 ? '+' : ''}${sig(100 * fraction, 2)}%`;
}
