'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { INK } from '../shared/canvas';
import { classColour, ELEMENT_NAMES } from './classColour';

/**
 * The partition as bins: each block is a soft-filled region in its own colour holding its elements as
 * discs. Tap an element to pick it up (it is ringed), then tap another bin, or an element in it, to
 * move it there; the dashed bin at the end starts a new block. Everything is a real button, so it
 * works by keyboard too.
 */
export function BlockBins({
  labels,
  picked,
  onPick,
  onMove,
  flash,
}: {
  labels: readonly number[];
  picked: number | null;
  onPick: (i: number | null) => void;
  /** Move element i into block k (k = number of blocks means a new block). */
  onMove: (i: number, k: number) => void;
  /** Glow every bin briefly (after the closure has merged blocks). */
  flash: boolean;
}) {
  const count = labels.length ? Math.max(...labels) + 1 : 0;
  const blocks = Array.from({ length: count }, (_, k) => labels.map((l, i) => (l === k ? i : -1)).filter((i) => i >= 0));
  const name = (i: number) => ELEMENT_NAMES[i];

  const tapElement = (i: number) => {
    if (picked === null) onPick(i);
    else if (picked === i) onPick(null);
    else onMove(picked, labels[i]);
  };

  return (
    <div className="flex min-h-[12rem] flex-wrap content-start gap-3" role="group" aria-label="The blocks of the partition">
      {blocks.map((members, k) => {
        const colour = classColour(k, count);
        return (
          <div
            key={k}
            className={cn('flex min-w-[5.5rem] flex-col gap-2 rounded-2xl border-2 p-2 transition-shadow duration-700')}
            style={{ borderColor: colour, background: `color-mix(in srgb, ${colour} 16%, transparent)`, boxShadow: flash ? `0 0 18px ${colour}` : undefined }}
          >
            <button
              type="button"
              disabled={picked === null || labels[picked] === k}
              onClick={() => picked !== null && onMove(picked, k)}
              className="rounded-md px-1 text-left font-mono text-xs disabled:cursor-default enabled:hover:bg-white/10"
              style={{ color: colour }}
              aria-label={`Block ${k + 1}, the class [${name(members[0])}]${picked !== null && labels[picked] !== k ? `: move ${name(picked)} here` : ''}`}
            >
              [{name(members[0])}]
            </button>
            <div className="flex flex-wrap gap-1.5">
              {members.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => tapElement(i)}
                  aria-pressed={picked === i}
                  aria-label={
                    picked === null
                      ? `Element ${name(i)}, in the block [${name(members[0])}]: pick it up`
                      : picked === i
                        ? `Element ${name(i)}, picked: tap again to put it down`
                        : `Element ${name(i)}: move ${name(picked)} into this block`
                  }
                  className="grid h-10 w-10 place-items-center rounded-full font-mono text-sm font-bold text-slate-950 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  style={{
                    background: colour,
                    boxShadow: picked === i ? `0 0 0 3px ${INK.background}, 0 0 0 6px ${INK.handle}` : undefined,
                    transform: picked === i ? 'scale(1.08)' : undefined,
                  }}
                >
                  {name(i)}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        disabled={picked === null || blocks[labels[picked]]?.length === 1}
        onClick={() => picked !== null && onMove(picked, count)}
        className="flex min-h-[5.5rem] min-w-[5.5rem] items-center justify-center rounded-2xl border-2 border-dashed p-2 text-center text-xs text-muted-foreground enabled:hover:bg-white/5 disabled:opacity-40"
        style={{ borderColor: INK.muted }}
        aria-label={picked === null ? 'New block: pick up an element first' : `Put ${name(picked)} in a new block of its own`}
      >
        new block
      </button>
    </div>
  );
}
