'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { signed } from '@/lib/set-theory/quotients';

/** A small integer picker: − and + buttons around the value, with an accessible name. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  colour,
  format = signed,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  colour?: string;
  format?: (v: number) => string;
}) {
  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={label}>
      <Button type="button" variant="secondary" size="sm" className="h-8 w-8 px-0" disabled={value - step < min} onClick={() => onChange(value - step)} aria-label={`${label}: down by ${step}`}>
        −
      </Button>
      <span className="min-w-[3rem] text-center font-mono text-base font-bold tabular-nums" style={{ color: colour }} aria-live="polite">
        {format(value)}
      </span>
      <Button type="button" variant="secondary" size="sm" className="h-8 w-8 px-0" disabled={value + step > max} onClick={() => onChange(value + step)} aria-label={`${label}: up by ${step}`}>
        +
      </Button>
    </div>
  );
}
