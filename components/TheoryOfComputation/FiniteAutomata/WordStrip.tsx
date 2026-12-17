'use client';

import React from 'react';
import { INK } from '../shared/palette';

/**
 * A word drawn as a row of sky-blue symbol boxes, with the symbols already read dimmed and the
 * next one framed in yellow. Wraps on narrow screens. `marks` colours ranges of positions (for
 * example the loop of a pumping split).
 */
export function WordStrip({
  word,
  read,
  marks = [],
  label,
}: {
  word: string;
  /** How many symbols have been read. */
  read: number;
  marks?: readonly { from: number; to: number; colour: string }[];
  label: string;
}) {
  const symbols = [...word];
  if (symbols.length === 0) {
    return (
      <div className="font-mono text-sm" style={{ color: INK.dim }} aria-label={label}>
        ε (the empty word)
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1" role="img" aria-label={`${label}: ${word}, ${read} read`}>
      {symbols.map((c, i) => {
        const mark = marks.find((m) => i >= m.from && i < m.to);
        const next = i === read;
        return (
          <span
            key={i}
            className="inline-flex h-7 min-w-[1.6rem] items-center justify-center rounded px-1 font-mono text-sm"
            style={{
              background: mark ? `${mark.colour}33` : 'rgba(56, 189, 248, 0.12)',
              color: i < read ? INK.dim : mark ? mark.colour : INK.symbol,
              outline: next ? `2px solid ${INK.current}` : undefined,
              border: `1px solid ${mark ? mark.colour : INK.grid}`,
            }}
          >
            {c}
          </span>
        );
      })}
    </div>
  );
}

/** Letters A, B, …, Z, then A1, B1, … for naming many states briefly. */
export function letterName(k: number): string {
  const base = String.fromCharCode(65 + (k % 26));
  return k < 26 ? base : `${base}${Math.floor(k / 26)}`;
}
