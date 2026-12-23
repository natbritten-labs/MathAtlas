'use client';

import React from 'react';
import { STATUS_LABEL, type EventKind, type EventStatus, type Level, type Source } from '@/lib/bsd/status';
import { INK } from '../shared/canvas';

/**
 * Colours shared by the three "Where It Stands" demos. Levels of the map: proved for all curves
 * emerald, by a Lean proof not yet refereed violet, for many curves sky, for particular curves amber, open slate (dashed). Event kinds:
 * theorem emerald, computation teal (the point counts), statistics violet, claim red, milestone amber.
 */
export const LEVEL_COLOUR: Record<Level, string> = {
  all: INK.generator,
  lean: INK.torsion,
  many: INK.point,
  some: INK.accent,
  open: '#64748b',
};

export const LEVEL_FILL: Record<Level, string> = {
  all: 'rgba(52, 211, 153, 0.55)',
  lean: 'rgba(167, 139, 250, 0.42)',
  many: 'rgba(56, 189, 248, 0.40)',
  some: 'rgba(251, 191, 36, 0.30)',
  open: 'rgba(100, 116, 139, 0.10)',
};

export const KIND_COLOUR: Record<EventKind, string> = {
  theorem: INK.generator,
  computation: INK.modp,
  statistics: INK.torsion,
  claim: INK.sha,
  milestone: INK.accent,
};

const STATUS_COLOUR: Record<EventStatus, string> = {
  proved: INK.generator,
  checked: INK.torsion,
  preprint: INK.point,
  retracted: '#94a3b8',
  record: INK.measured,
};

export function StatusBadge({ status }: { status: EventStatus }) {
  const colour = STATUS_COLOUR[status];
  return (
    <span
      className="inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-medium"
      style={{ borderColor: colour, color: colour, borderStyle: status === 'retracted' ? 'dashed' : 'solid' }}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function KindBadge({ kind, children }: { kind: EventKind; children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-950" style={{ background: KIND_COLOUR[kind] }}>
      {children}
    </span>
  );
}

export function SourceLink({ source }: { source: Source }) {
  return (
    <a href={source.url} target="_blank" rel="noreferrer" className="break-words text-primary underline underline-offset-2">
      {source.label}
    </a>
  );
}

/** A small yes / no mark for what is proved, with the word for screen readers. */
export function ProvedMark({ proved, lean = false, numerical = false }: { proved: boolean; lean?: boolean; numerical?: boolean }) {
  if (proved)
    return (
      <span className="font-semibold" style={{ color: INK.generator }}>
        proved
      </span>
    );
  if (lean)
    return (
      <span className="font-semibold" style={{ color: INK.torsion }}>
        Lean proof
      </span>
    );
  return <span style={{ color: numerical ? INK.accent : '#94a3b8' }}>{numerical ? 'numerical only' : 'not known'}</span>;
}
