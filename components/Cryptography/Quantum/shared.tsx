'use client';

import React from 'react';
import { scientific } from '@/lib/crypto/factoring';
import { INK } from '../shared/canvas';

/** Pieces shared by the three Quantum Threat demos. */

/** The panel background used under every demo. */
export function Dark({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-3 p-4 ${className}`} style={{ background: INK.background }}>
      {children}
    </div>
  );
}

/** 2^log2 as a readable count: exact digits below a million, then "1.5 × 10¹⁶". */
export function pow2Count(log2: number | null): string {
  if (log2 === null || !Number.isFinite(log2)) return '—';
  if (log2 < 20) return Math.round(2 ** log2).toLocaleString('en-GB');
  return scientific(log2 * Math.LOG10E * Math.LN2);
}

/** Years from log₁₀ years: "460 years", "3.2 × 10¹² years", "under a day". */
export function formatYears(log10y: number | null): string {
  if (log10y === null || !Number.isFinite(log10y)) return '—';
  const y = 10 ** log10y;
  if (y < 1 / 365.25) return 'under a day';
  if (y < 1) return `${Math.max(1, Math.round(y * 365.25))} days`;
  if (y < 1e6) return `${Math.round(y).toLocaleString('en-GB')} years`;
  return `${scientific(log10y)} years`;
}

/** A qubit count in words: 2,330, 20 million, 1 billion. */
export function qubitWords(n: number): string {
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)} billion`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)} million`;
  return Math.round(n).toLocaleString('en-GB');
}
