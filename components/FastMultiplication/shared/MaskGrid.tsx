import React from 'react';
import { INK } from './palette';

/** A small grid of the entries a product uses, from a bit mask. */
export function MaskGrid({ mask, rows, columns, colour, size = 9 }: { mask: number; rows: number; columns: number; colour: string; size?: number }) {
  return (
    <span className="inline-grid gap-px align-middle" style={{ gridTemplateColumns: `repeat(${columns}, ${size}px)` }} aria-hidden>
      {Array.from({ length: rows * columns }, (_, i) => (
        <span key={i} style={{ width: size, height: size, borderRadius: 1, background: (mask >> i) & 1 ? colour : INK.panel }} />
      ))}
    </span>
  );
}

/** Spoken form of a mask, for screen readers: "entries 1, 4". */
export const maskWords = (mask: number, size: number) =>
  Array.from({ length: size }, (_, i) => i)
    .filter((i) => (mask >> i) & 1)
    .map((i) => i + 1)
    .join(', ');
