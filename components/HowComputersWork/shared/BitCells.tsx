'use client';

import React from 'react';
import { INK } from './palette';

/**
 * A row of bits as cells, most significant first, each a button when `onToggle` is given. Cells
 * wrap onto further lines on a narrow screen rather than shrinking below a legible size. Group
 * boundaries (every 4 bits by default, or explicit `groups`) get a little extra space.
 */
export function BitCells({
  bits,
  onToggle,
  colours,
  labels,
  groupEvery = 4,
  label,
  size = 'md',
}: {
  bits: readonly (0 | 1)[];
  onToggle?: (index: number) => void;
  /** Per-bit colour for the cell border and the 1 fill (e.g. sign, exponent, fraction). */
  colours?: readonly string[];
  /** Small caption under each cell (e.g. place values). */
  labels?: readonly string[];
  groupEvery?: number;
  label: string;
  size?: 'sm' | 'md';
}) {
  const w = size === 'sm' ? 20 : 28;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-y-2" data-keyboard-scope="">
      {bits.map((b, i) => {
        const colour = colours?.[i] ?? INK.one;
        const gap = groupEvery > 0 && i > 0 && (bits.length - i) % groupEvery === 0;
        const style: React.CSSProperties = {
          width: w,
          height: w + 4,
          marginLeft: gap ? 6 : 1,
          border: `1.5px solid ${b ? colour : 'rgba(148,163,184,0.45)'}`,
          background: b ? `${colour}33` : 'transparent',
          color: b ? colour : INK.dim,
        };
        const content = <span className="font-mono text-sm font-bold">{b}</span>;
        return (
          <div key={i} className="flex flex-col items-center">
            {onToggle ? (
              <button
                type="button"
                className="flex items-center justify-center rounded"
                style={style}
                aria-label={`bit ${bits.length - 1 - i}: ${b}`}
                aria-pressed={b === 1}
                onClick={() => onToggle(i)}
              >
                {content}
              </button>
            ) : (
              <div className="flex items-center justify-center rounded" style={style}>
                {content}
              </div>
            )}
            {labels?.[i] !== undefined && (
              <span className="mt-0.5 font-mono text-[10px] leading-none text-muted-foreground" style={{ marginLeft: gap ? 6 : 1 }}>
                {labels[i]}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
