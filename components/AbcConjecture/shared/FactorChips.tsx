'use client';

import React from 'react';
import type { PrimePower } from '@/lib/abc/factor';
import { primeColour } from './canvas';

/**
 * A factorisation as a row of chips, one per prime power, each prime in its own colour (the same
 * colour in every demo; primes above 29 are grey). `unknown` marks an unsplit composite part.
 */
export function FactorChips({
  factors,
  unknown,
  size = 'md',
  className = '',
}: {
  factors: readonly PrimePower[];
  unknown?: bigint;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const pad = size === 'sm' ? 'px-1.5 py-0 text-[11px]' : 'px-2 py-0.5 text-xs';
  if (factors.length === 0 && !unknown) {
    return <span className={`inline-flex rounded border border-border font-mono ${pad} ${className}`}>1</span>;
  }
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
      {factors.map(({ p, e }) => (
        <span
          key={p.toString()}
          className={`inline-flex items-baseline rounded font-mono font-semibold text-slate-950 ${pad}`}
          style={{ backgroundColor: primeColour(p) }}
          title={`prime ${p}${e > 1 ? `, to the power ${e}` : ''}`}
        >
          <span className="break-all">{p.toString()}</span>
          {e > 1 && <sup className="ml-px text-[0.7em]">{e}</sup>}
        </span>
      ))}
      {unknown !== undefined && unknown > BigInt(1) && (
        <span className={`inline-flex rounded border border-dashed border-border font-mono text-muted-foreground ${pad}`} title="composite, not split within the time allowed">
          {unknown.toString().length}-digit composite
        </span>
      )}
    </span>
  );
}
