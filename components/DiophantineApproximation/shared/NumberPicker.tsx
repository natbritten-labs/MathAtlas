'use client';

import React from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { NUMBERS, type NumberId } from '@/lib/diophantine/numbers';

/** Choose which number a demo approximates. */
export function NumberPicker({ value, onChange, options }: { value: NumberId; onChange: (id: NumberId) => void; options: readonly NumberId[] }) {
  return (
    <OptionGroup
      aria-label="number to approximate"
      value={value}
      onValueChange={onChange}
      options={options.map((id) => ({ value: id, label: NUMBERS[id].label }))}
    />
  );
}

/** A fraction p/q in mono type, with long numerators shortened. */
export function Frac({ p, q, className }: { p: bigint | number; q: bigint | number; className?: string }) {
  return (
    <span className={`font-mono ${className ?? ''}`}>
      {short(p)}/{short(q)}
    </span>
  );
}

export function short(n: bigint | number): string {
  const s = n.toString();
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const out = body.length <= 14 ? body.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : `${body.slice(0, 4)}…(${body.length} digits)`;
  return neg ? `−${out}` : out;
}
