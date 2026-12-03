'use client';

import React from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { Button } from '@/components/ui/button';
import { INK } from '../shared/canvas';

/** Element names for posets the reader builds. */
export const LETTER_NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export type Pair = [number, number];

/** Drop pairs that mention elements beyond the first n. */
export const keepPairs = (pairs: readonly Pair[], n: number): Pair[] => pairs.filter(([a, b]) => a < n && b < n);

/**
 * The controls for a poset the reader builds from "before" pairs: how many elements, and the list of
 * pairs with a remove button on each. Pairs are added by tapping two elements in the picture; the
 * demo owns that logic. `highlight(pair)` colours a pair (for example rose when it is on a cycle).
 */
export function PairEditor({
  n,
  onSize,
  pairs,
  onRemove,
  onClear,
  names,
  pending,
  highlight,
  minSize = 2,
  maxSize = 8,
}: {
  n: number;
  onSize: (n: number) => void;
  pairs: readonly Pair[];
  onRemove: (index: number) => void;
  onClear: () => void;
  names: readonly string[];
  pending: number | null;
  highlight?: (pair: Pair) => string | undefined;
  minSize?: number;
  maxSize?: number;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs text-muted-foreground">Elements</span>
        <div className="inline-flex items-center gap-1" role="group" aria-label="Number of elements">
          <Button type="button" variant="secondary" size="sm" className="h-8 w-8 px-0" disabled={n <= minSize} onClick={() => onSize(n - 1)} aria-label="One element fewer">
            −
          </Button>
          <span className="min-w-[2rem] text-center font-mono font-bold tabular-nums" aria-live="polite">
            {n}
          </span>
          <Button type="button" variant="secondary" size="sm" className="h-8 w-8 px-0" disabled={n >= maxSize} onClick={() => onSize(n + 1)} aria-label="One element more">
            +
          </Button>
        </div>
        <ActionButton onClick={onClear} disabled={pairs.length === 0}>
          Clear pairs
        </ActionButton>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {pending === null ? 'Tap one element, then one that must come after it.' : `${names[pending]} picked: now tap what comes after it (or ${names[pending]} again to cancel).`}
        </span>
      </div>
      <ul className="flex flex-wrap gap-1.5" aria-label="Pairs you have added">
        {pairs.length === 0 && <li className="text-xs text-muted-foreground">No pairs yet: every element stands alone.</li>}
        {pairs.map((p, i) => {
          const colour = highlight?.(p);
          return (
            <li key={`${p[0]}-${p[1]}`}>
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-xs hover:bg-muted"
                style={colour ? { borderColor: colour, color: colour } : undefined}
                aria-label={`Remove the pair ${names[p[0]]} before ${names[p[1]]}`}
              >
                <span style={{ color: colour ?? INK.text }}>
                  {names[p[0]]} before {names[p[1]]}
                </span>
                <span aria-hidden className="text-muted-foreground">
                  ×
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
