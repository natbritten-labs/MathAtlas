'use client';

import React from 'react';
import { INK } from '../shared/canvas';

/** Pieces shared by the three Perfect Cipher demos. */

export const hex2 = (b: number) => b.toString(16).padStart(2, '0');

/** Cut a text to at most `max` UTF-8 bytes without splitting a character. */
export function cutToBytes(text: string, max: number): { text: string; cut: boolean } {
  let bytes = 0;
  let out = '';
  for (const ch of text) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > max) return { text: out, cut: true };
    bytes += size;
    out += ch;
  }
  return { text: out, cut: false };
}

/** The box listing what the attacker can see. */
export function EveSees({ title = 'Eve sees', children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 rounded-lg border border-red-400/40 p-3 text-xs">
      <div className="font-semibold" style={{ color: INK.attack }}>
        {title}
      </div>
      {children}
    </div>
  );
}

export interface Cell {
  text: React.ReactNode;
  colour: string;
  /** A second, smaller line under the symbol (hex, say). Pass '' to reserve the space. */
  sub?: string;
  faded?: boolean;
  struck?: boolean;
}

/**
 * One column of symbols that stays aligned when a long row wraps: an index on top, then the cells, each
 * of fixed height so neighbouring columns (and the name column) line up.
 */
export function SymbolColumn({
  index,
  cells,
  highlight = false,
  onClick,
  names = false,
  ariaLabel,
}: {
  index?: React.ReactNode;
  cells: Cell[];
  highlight?: boolean;
  onClick?: () => void;
  /** The column of row names at the start of a block. */
  names?: boolean;
  ariaLabel?: string;
}) {
  const body = (
    <>
      <span className="h-3 text-[9px] leading-3 text-muted-foreground">{index ?? ''}</span>
      {cells.map((c, i) => (
        <span key={i} className="flex flex-col items-center">
          <span
            className={names ? 'h-5 whitespace-nowrap text-[10px] leading-5' : 'h-5 font-mono text-sm leading-5'}
            style={{ color: c.colour, opacity: c.faded ? 0.4 : 1, textDecoration: c.struck ? 'line-through' : undefined }}
          >
            {c.text}
          </span>
          {c.sub !== undefined && (
            <span className="h-3 font-mono text-[9px] leading-3" style={{ color: c.colour, opacity: 0.7 }}>
              {c.sub}
            </span>
          )}
        </span>
      ))}
    </>
  );
  const className = `flex flex-col gap-0.5 rounded py-1 ${names ? 'items-end pr-1' : 'min-w-[1.5rem] items-center px-0.5'} ${
    highlight ? 'bg-emerald-400/15 ring-1 ring-emerald-400/60' : ''
  }`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={ariaLabel} className={`${className} hover:bg-white/10`}>
        {body}
      </button>
    );
  }
  return <div className={className}>{body}</div>;
}
