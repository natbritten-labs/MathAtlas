'use client';

import React from 'react';
import { MathText } from '@/components/shared/MathText';
import { STATUS_LABEL, type Status } from '@/lib/rh/state-of-play';

/**
 * Small pieces shared by the three demos of “What Is Actually Known”: the
 * colour for the machine-checked results of 2026,
 * status chips, source links and number formatting.
 */

/** New in 2026 and machine-checked: distinct from the teal of the older published theorems and the slate of a conjecture. */
export const MACHINE = '#a78bfa';
export const MACHINE_SOFT = 'rgba(167, 139, 250, 0.16)';

const CHIP_CLASS: Record<Status, string> = {
  proved: 'border-teal-400/50 text-teal-300',
  'formally-verified': 'border-violet-400/60 text-violet-300',
  preprint: 'border-teal-400/40 border-dashed text-teal-200',
  consequence: 'border-violet-400/60 text-violet-300',
  numerical: 'border-emerald-400/50 text-emerald-300',
  conjectured: 'border-slate-400/50 border-dashed text-slate-300',
  claimed: 'border-amber-400/50 border-dashed text-amber-200',
  'never-published': 'border-rose-400/50 text-rose-300',
  withdrawn: 'border-rose-400/50 text-rose-300',
  'not-accepted': 'border-rose-400/50 text-rose-300',
  record: 'border-slate-400/40 text-slate-300',
  anecdote: 'border-slate-400/40 border-dashed text-slate-300',
};

/** How a statement is known, as a small labelled chip. */
export function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] leading-tight ${CHIP_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
}

/** Links to the sources of an entry, labelled by site. */
export function SourceLinks({ sources }: { sources: string[] }) {
  return (
    <span className="text-xs text-muted-foreground">
      Sources:{' '}
      {sources.map((url, i) => (
        <React.Fragment key={url}>
          {i > 0 && ', '}
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
            {host(url)}
          </a>
        </React.Fragment>
      ))}
    </span>
  );
}

/** A year or a range of years. */
export function yearText(year: number | [number, number]): string {
  return typeof year === 'number' ? String(year) : `${year[0]}–${year[1]}`;
}

/** Text from the data file, with its formulas typeset. */
export function Prose({ children }: { children: string }) {
  return <MathText>{children}</MathText>;
}

/** A panel heading inside a demo with several parts. */
export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <div className="px-4 pt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{children}</div>;
}

/** 10^u written with a mantissa, as a string for MathText or a canvas label: "3.0 × 10^12". */
export function powerOfTen(log10Value: number, digits = 1): string {
  let exponent = Math.floor(log10Value);
  let mantissa = 10 ** (log10Value - exponent);
  if (Number(mantissa.toFixed(digits)) >= 10) {
    mantissa /= 10;
    exponent++;
  }
  const power = `10^${exponent < 0 ? '−' : ''}${Math.abs(exponent).toLocaleString('en-US')}`;
  return Number(mantissa.toFixed(digits)) === 1 ? power : `${mantissa.toFixed(digits)} × ${power}`;
}
