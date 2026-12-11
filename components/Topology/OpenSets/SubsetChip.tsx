'use client';

import React from 'react';
import { setName } from '@/lib/topology/finiteSpaces';
import { INK } from '../shared/palette';

/** A subset of a finite space as a chip: green when open, ringed when it is part of a failure. */
export function SubsetChip({
  set,
  n,
  on,
  tone,
  onClick,
}: {
  set: number;
  n: number;
  on: boolean;
  tone?: 'witness' | 'missing';
  onClick?: () => void;
}) {
  const border = tone === 'witness' ? INK.closed : tone === 'missing' ? INK.highlight : on ? INK.open : INK.grid;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={onClick ? on : undefined}
      aria-label={`${setName(set, n)}${on ? ', open' : ''}`}
      className="rounded-md px-2 py-1 font-mono text-xs transition-colors"
      style={{
        background: on ? 'rgba(52, 211, 153, 0.18)' : 'transparent',
        color: on ? INK.open : INK.dim,
        border: `1.5px ${tone === 'missing' ? 'dashed' : 'solid'} ${border}`,
      }}
    >
      {setName(set, n)}
    </button>
  );
}

