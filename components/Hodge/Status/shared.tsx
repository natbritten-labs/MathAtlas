'use client';

import React from 'react';
import { STATUS_LABEL, type EventKind, type EventStatus, type NodeStatus, type Source } from '@/lib/hodge/status';
import { INK } from '../shared/canvas';

/**
 * The status colours for this lesson, the same in all three demos: proved fuchsia (an algebraic
 * cycle has been found), preprint cyan, claimed orange, withdrawn grey, open gold.
 */
export const STATUS_COLOUR: Record<EventStatus | NodeStatus, string> = {
  proved: INK.algebraic,
  preprint: INK.accent,
  'claimed-unverified': INK.antiholomorphic,
  claimed: INK.antiholomorphic,
  withdrawn: '#94a3b8',
  record: INK.measured,
  open: INK.hodge,
};

export const KIND_COLOUR: Record<EventKind, string> = {
  theorem: INK.harmonic,
  counterexample: INK.coexact,
  statement: INK.loopB,
  prize: INK.exact,
  claim: INK.antiholomorphic,
  withdrawal: '#94a3b8',
};

export function StatusBadge({ status, label }: { status: EventStatus | NodeStatus; label?: string }) {
  const colour = STATUS_COLOUR[status];
  const text = label ?? (status === 'open' ? 'open' : status === 'claimed' ? 'claimed, not refereed' : STATUS_LABEL[status]);
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium"
      style={{ borderColor: colour, color: colour, borderStyle: status === 'withdrawn' || status === 'open' ? 'dashed' : 'solid' }}
    >
      {text}
    </span>
  );
}

export function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2 break-words">
      {source.label}
    </a>
  );
}
