'use client';

import React from 'react';

/**
 * The bits of a float as tappable cells, coloured by field: sign rose, exponent sky, fraction
 * amber. Styled with classes rather than inline styles so a 64-bit row stays light. Cells wrap on
 * narrow screens; a small gap separates the fields.
 */
const FIELD = {
  sign: { on: 'border-rose-400 bg-rose-400/20 text-rose-400', label: 'sign' },
  exponent: {
    on: 'border-sky-400 bg-sky-400/20 text-sky-400',
    label: 'exponent',
  },
  fraction: {
    on: 'border-amber-400 bg-amber-400/20 text-amber-400',
    label: 'fraction',
  },
} as const;

export function FloatBits({ bits, expBits, onToggle, label }: { bits: readonly (0 | 1)[]; expBits: number; onToggle: (index: number) => void; label: string }) {
  const small = bits.length > 32;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-y-2" data-keyboard-scope="">
      {bits.map((b, i) => {
        const field = i === 0 ? FIELD.sign : i <= expBits ? FIELD.exponent : FIELD.fraction;
        const gap = i === 1 || i === expBits + 1;
        return (
          <button
            key={i}
            type="button"
            aria-label={`${field.label} bit ${bits.length - 1 - i}: ${b}`}
            aria-pressed={b === 1}
            onClick={() => onToggle(i)}
            className={`flex items-center justify-center rounded border-[1.5px] font-mono text-sm font-bold ${small ? 'h-6 w-5' : 'h-8 w-7'} ${gap ? 'ml-2' : 'ml-px'} ${
              b ? field.on : 'border-slate-400/45 text-slate-400'
            }`}
          >
            {b}
          </button>
        );
      })}
    </div>
  );
}
