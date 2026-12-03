'use client';

import React from 'react';
import { formatBig } from '@/lib/crypto/bigint';
import { INK, SERIES } from '../shared/canvas';

/** Pieces shared by the three Factoring demos. */

/** The method lanes of the race, in the order they are drawn, with a colour each. */
export const METHODS = [
  { id: 'trial', name: 'Trial division', colour: SERIES[0] },
  { id: 'fermat', name: 'Fermat', colour: SERIES[1] },
  { id: 'rho', name: 'Pollard’s rho', colour: SERIES[3] },
  { id: 'pminus1', name: 'Pollard’s p − 1', colour: SERIES[6] },
  { id: 'qs', name: 'Quadratic sieve', colour: SERIES[2] },
] as const;

/** A big number in a monospace font, wrapped rather than cut off. */
export function Num({ value, colour, max = 60, className = '' }: { value: bigint | null; colour?: string; max?: number; className?: string }) {
  return (
    <span className={`break-all font-mono ${className}`} style={{ color: colour }}>
      {value === null ? '—' : formatBig(value, max)}
    </span>
  );
}

/** An operation count in words: 1,234 or 3.2 million. */
export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n < 1e6) return Math.round(n).toLocaleString('en-GB');
  if (n < 1e9) return `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)} million`;
  return `${(n / 1e9).toFixed(n < 1e10 ? 2 : 1)} billion`;
}

/** Milliseconds for a readout: "0.4 ms", "12 ms", "3.1 s". */
export function formatMs(ms: number): string {
  if (!Number.isFinite(ms)) return '—';
  if (ms < 10) return `${ms.toFixed(1)} ms`;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

/** 1st, 2nd, 3rd, 4th, 5th. */
export function ordinal(i: number): string {
  return ['1st', '2nd', '3rd', '4th', '5th'][i] ?? `${i + 1}th`;
}

/** The panel background used under every demo. */
export function Dark({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-3 p-4 ${className}`} style={{ background: INK.background }}>
      {children}
    </div>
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
