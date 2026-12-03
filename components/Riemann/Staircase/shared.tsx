'use client';

import React, { useEffect, useState } from 'react';
import { advancePrimeTable, makePrimeTable, type PrimeTable } from '@/lib/rh/prime-counting';

/** How far the lesson sieves: every prime up to ten million. */
export const SIEVE_LIMIT = 1e7;

let sharedTable: PrimeTable | null = null;
let pumping = false;
const listeners = new Set<() => void>();

function pump() {
  if (!sharedTable || sharedTable.done || listeners.size === 0) {
    pumping = false;
    return;
  }
  advancePrimeTable(sharedTable, 6);
  listeners.forEach((notify) => notify());
  requestAnimationFrame(pump);
}

/**
 * The lesson's one sieve, shared by its demos and run a slice per frame.
 * Returns null on the server and before the first effect; `sieved` changes as
 * the sieve advances, for use in dependency lists.
 */
export function usePrimeTable(): { table: PrimeTable | null; sieved: number } {
  const [, setTick] = useState(0);
  const [table, setTable] = useState<PrimeTable | null>(null);
  useEffect(() => {
    if (!sharedTable) sharedTable = makePrimeTable(SIEVE_LIMIT);
    setTable(sharedTable);
    const notify = () => setTick((t) => t + 1);
    listeners.add(notify);
    if (!pumping && !sharedTable.done) {
      pumping = true;
      requestAnimationFrame(pump);
    }
    return () => {
      listeners.delete(notify);
    };
  }, []);
  return { table, sieved: table ? table.sieved : -1 };
}

/** A whole number with thousands separators and a true minus sign. */
export function grouped(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  return (rounded < 0 ? '−' : '') + Math.abs(rounded).toLocaleString('en-US');
}

/** A number with an explicit sign, to the given number of decimals. */
export function signed(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  const text = Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (Number(Math.abs(value).toFixed(decimals)) === 0) return text;
  return (value < 0 ? '−' : '+') + text;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10ᵏ written with a superscript, for labels held as strings. */
export function powerOfTen(k: number): string {
  return `10${[...String(k)].map((d) => SUPERSCRIPTS[Number(d)]).join('')}`;
}

/** A labelled heading for one panel of a demo. */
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

/** A thin progress bar with its percentage. */
export function Progress({ fraction, idle, name }: { fraction: number; idle?: string; name: string }) {
  const percent = Math.round(100 * Math.max(0, Math.min(1, fraction)));
  return (
    <>
      <div
        className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{idle ?? `${percent}%`}</span>
    </>
  );
}

/** A coloured mark with a caption, for legends beside the controls. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      {children}
    </span>
  );
}

/** Colours for curves that the module's colour code does not already name. */
export const EXTRA = {
  /** Legendre's x/ln x, beside Gauss's li(x) in sky. */
  legendre: '#fb923c',
  /** Riemann's R(x). */
  riemann: '#a78bfa',
  /** A random model of the primes. */
  random: '#a78bfa',
  randomSoft: 'rgba(167, 139, 250, 0.35)',
  /** A fair coin. */
  coin: '#e2e8f0',
};
