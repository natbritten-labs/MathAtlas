'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { knotsTo10, prettyName } from '@/lib/knots/table';

/**
 * Choose a knot from the table (KnotInfo, up to 10 crossings): first the crossing number, then the
 * knot. `extra` adds named entries (families, links) shown before the table.
 */
export function KnotPicker({
  value,
  onChange,
  min = 3,
  max = 10,
  extra = [],
  className,
}: {
  value: string;
  onChange: (name: string) => void;
  min?: number;
  max?: number;
  extra?: readonly { id: string; label: string }[];
  className?: string;
}) {
  const knots = useMemo(() => knotsTo10().filter((k) => k.crossings >= min && k.crossings <= max), [min, max]);
  const current = knots.find((k) => k.name === value);
  const [n, setN] = useState(current?.crossings ?? min);
  const shown = knots.filter((k) => k.crossings === n);
  const crossingNumbers = [...new Set(knots.map((k) => k.crossings))];
  return (
    <div className={cn('space-y-2', className)}>
      {extra.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {extra.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onChange(e.id)}
              aria-pressed={value === e.id}
              className={cn('h-7 rounded border px-2 text-xs', value === e.id ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent')}
            >
              {e.label}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        <span className="mr-1">Crossings:</span>
        {crossingNumbers.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setN(c)}
            aria-pressed={n === c}
            className={cn('h-7 min-w-7 rounded border px-1.5 font-mono tabular-nums', n === c ? 'border-primary text-foreground ring-1 ring-primary' : 'hover:bg-accent')}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
        {shown.map((k) => (
          <button
            key={k.name}
            type="button"
            onClick={() => onChange(k.name)}
            aria-pressed={value === k.name}
            aria-label={`Knot ${k.name.replace('_', ' ')}`}
            className={cn(
              'h-7 min-w-[2.75rem] rounded border px-1.5 font-mono text-xs tabular-nums',
              value === k.name ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-accent',
            )}
          >
            {prettyName(k.name)}
          </button>
        ))}
      </div>
    </div>
  );
}
