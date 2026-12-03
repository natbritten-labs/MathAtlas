'use client';

import React, { useEffect, useState } from 'react';
import { MathText } from '@/components/shared/MathText';
import { advanceZeroScan, makeZeroScan, zerosBelow, type Milestone, type Standing, type ZeroScan } from '@/lib/rh/evidence';
import { useChunkedLoop } from '../shared/canvas';

/** The height the lesson's zero scan runs to: 10,142 zeros lie below it. */
export const SCAN_HEIGHT = 10_000;

let sharedScan: ZeroScan | null = null;

/**
 * Every zero up to `SCAN_HEIGHT`, found by this browser with the
 * Riemann–Siegel formula a few milliseconds a frame. The three demos of the
 * lesson share one scan, so whichever is on screen first does the work.
 */
export function useScannedZeros(): { scan: ZeroScan | null; zeros: number[]; found: number; ready: boolean } {
  const [found, setFound] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!sharedScan) sharedScan = makeZeroScan();
    setFound(sharedScan.zeros.length);
    setMounted(true);
  }, []);
  const scan = mounted ? sharedScan : null;
  const finished = scan !== null && scan.reached >= SCAN_HEIGHT;
  useChunkedLoop(
    (budgetMs) => {
      if (!sharedScan) return false;
      // A little past the top, so that a close pair straddling it is not left undecided.
      const more = advanceZeroScan(sharedScan, SCAN_HEIGHT + 1, budgetMs);
      setFound(sharedScan.zeros.length);
      return more;
    },
    mounted && !finished,
    { budgetMs: 8 },
  );
  const complete = scan ? (finished ? zerosBelow(scan, SCAN_HEIGHT) : Math.min(found, scan.zeros.length)) : 0;
  return { scan, zeros: scan ? scan.zeros : [], found: complete, ready: finished };
}

/** x = eᵘ written as a power of ten, for u far beyond what a double can hold: "1.397 × 10^316". */
export function powerOfTen(u: number, digits = 3): string {
  const log10 = u / Math.LN10;
  let exponent = Math.floor(log10);
  let mantissa = 10 ** (log10 - exponent);
  if (Number(mantissa.toFixed(digits)) >= 10) {
    mantissa /= 10;
    exponent++;
  }
  if (exponent < 6) return Math.round(Math.exp(u)).toLocaleString('en-US');
  return `${mantissa.toFixed(digits)} × 10^${exponent}`;
}

const STANDING_LABEL: Record<Standing, string> = {
  theorem: 'theorem',
  conditional: 'assumes a hypothesis',
  numerical: 'numerical evidence',
  conjecture: 'claim or conjecture',
  heuristic: 'heuristic',
};

const STANDING_CLASS: Record<Standing, string> = {
  theorem: 'border-teal-400/40 text-teal-300',
  conditional: 'border-slate-400/40 text-slate-300',
  numerical: 'border-lime-400/40 text-lime-300',
  conjecture: 'border-slate-400/40 text-slate-300',
  heuristic: 'border-slate-400/40 text-slate-300',
};

/** A dated list of results, each marked with how it is known and linked to its source. */
export function MilestoneList({ title, items }: { title: string; items: Milestone[] }) {
  return (
    <details className="rounded-lg border bg-muted/30 text-sm">
      <summary className="cursor-pointer px-3 py-2 font-medium">{title}</summary>
      <div className="overflow-x-auto border-t">
        <table className="w-full min-w-[520px] text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Year</th>
              <th className="px-3 py-2 font-medium">Who</th>
              <th className="px-3 py-2 font-medium">What</th>
              <th className="px-3 py-2 font-medium">Standing</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={`${item.year}-${item.who}`} className="border-t align-top">
                <td className="px-3 py-2 font-mono tabular-nums">{item.year}</td>
                <td className="px-3 py-2">{item.who}</td>
                <td className="px-3 py-2">
                  <MathText>{item.what}</MathText>{' '}
                  <a href={item.source} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                    source
                  </a>
                </td>
                <td className="px-3 py-2">
                  <span className={`inline-block whitespace-nowrap rounded border px-1.5 py-0.5 ${STANDING_CLASS[item.standing]}`}>
                    {STANDING_LABEL[item.standing]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** A panel heading inside a demo with several charts. */
export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <div className="px-4 pt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{children}</div>;
}
