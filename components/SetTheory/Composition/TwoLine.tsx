'use client';

import React, { useState } from 'react';
import { MathText } from '@/components/shared/MathText';
import { INK } from '../shared/canvas';

/**
 * Two-line notation for a permutation: the elements on top, where each goes underneath, coloured by
 * cycle. With `onSwap`, the bottom entries are buttons: press two to swap them (which keeps the map a
 * bijection). `differ` marks columns in rose, for comparing two permutations.
 */
export function TwoLine({
  p,
  names,
  colours,
  onSwap,
  differ,
  label,
}: {
  p: readonly number[];
  names: readonly string[];
  colours: readonly string[];
  onSwap?: (i: number, j: number) => void;
  differ?: readonly boolean[];
  label: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  // Forget a pick made before the set changed size, so it cannot point past the end.
  const [pickKey, setPickKey] = useState(p.length);
  if (pickKey !== p.length) {
    setPickKey(p.length);
    setPicked(null);
  }
  const press = (i: number) => {
    if (!onSwap) return;
    if (picked === null) setPicked(i);
    else {
      if (picked !== i) onSwap(picked, i);
      setPicked(null);
    }
  };
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <span className="shrink-0 font-mono text-lg font-semibold">
        <MathText>{label}</MathText> =
      </span>
      <div className="flex items-stretch rounded-md border-x-2 border-muted-foreground/60 px-1">
        {p.map((y, i) => (
          <div
            key={i}
            className="flex w-8 shrink-0 flex-col items-center gap-0.5 rounded font-mono text-base"
            style={{ background: differ?.[i] ? INK.badSoft : undefined }}
          >
            <span className="text-muted-foreground">{names[i]}</span>
            {onSwap ? (
              <button
                type="button"
                onClick={() => press(i)}
                aria-pressed={picked === i}
                aria-label={`${names[i]} goes to ${names[y]}${picked === null ? '; press, then press another entry to swap them' : picked === i ? '; picked' : `; press to swap with the entry under ${names[picked]}`}`}
                className="h-7 w-7 rounded font-bold outline-none focus-visible:ring-2 focus-visible:ring-primary"
                style={{
                  color: colours[i],
                  boxShadow: picked === i ? `0 0 0 2px ${INK.handle}` : undefined,
                  background: picked === i ? INK.accentSoft : undefined,
                }}
              >
                {names[y]}
              </button>
            ) : (
              <span className="h-7 font-bold leading-7" style={{ color: colours[i] }}>
                {names[y]}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
