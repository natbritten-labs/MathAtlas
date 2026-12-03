'use client';

import React from 'react';
import { INK } from '../shared/canvas';

/**
 * The rank as a row of blocks, one per independent generator a descent sees:
 * solid for generators that are there, red outlines for "phantom" ones that
 * the conjecture attributes to Sha.
 */

export interface BlockSegment {
  count: number;
  colour: string;
  /** Dashed outline instead of a solid block. */
  phantom?: boolean;
  label: string;
}

export function BlockRow({ segments, caption }: { segments: BlockSegment[]; caption?: React.ReactNode }) {
  const total = segments.reduce((s, x) => s + x.count, 0);
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-[44px] flex-wrap items-center gap-1.5" role="img" aria-label={segments.map((s) => `${s.count} ${s.label}`).join(', ')}>
        {total === 0 && <span className="text-xs text-slate-500">no blocks: rank 0</span>}
        {segments.flatMap((s, i) =>
          Array.from({ length: s.count }, (_, j) => (
            <div
              key={`${i}-${j}`}
              className="h-10 w-10 rounded-md"
              style={
                s.phantom
                  ? { border: `2px dashed ${s.colour}`, background: 'rgba(248, 113, 113, 0.08)' }
                  : { background: s.colour, boxShadow: `0 0 12px ${s.colour}55` }
              }
              title={s.label}
            />
          )),
        )}
      </div>
      {caption && <div className="text-xs text-slate-400">{caption}</div>}
    </div>
  );
}

/** Demo 2's picture: points found, rank the L-function sees beyond them, and the Selmer surplus. */
export function RankBlocks({ lower, upper, analytic }: { lower: number; upper: number; analytic: number | null }) {
  const segments: BlockSegment[] = [{ count: lower, colour: INK.generator, label: 'independent points found' }];
  if (analytic === null) {
    segments.push({ count: upper - lower, colour: INK.muted, phantom: true, label: 'undecided' });
  } else {
    const real = Math.max(0, Math.min(upper, analytic) - lower);
    segments.push({ count: real, colour: INK.analytic, label: 'rank the L-function predicts, no point found yet' });
    segments.push({ count: Math.max(0, upper - Math.max(lower, analytic)), colour: INK.sha, phantom: true, label: 'Selmer surplus: Sha, by the conjecture' });
  }
  return (
    <div className="rounded-lg border border-slate-800 p-3">
      <div className="mb-2 text-xs text-slate-300">What the descent sees: {upper} block{upper === 1 ? '' : 's'}</div>
      <BlockRow
        segments={segments}
        caption={
          <span className="inline-flex flex-wrap gap-x-4 gap-y-1">
            {segments
              .filter((s) => s.count > 0)
              .map((s) => (
                <span key={s.label} style={{ color: s.colour }}>
                  {s.count} {s.label}
                </span>
              ))}
          </span>
        }
      />
    </div>
  );
}
