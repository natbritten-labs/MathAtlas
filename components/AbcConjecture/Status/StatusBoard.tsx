'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { STATUS_BOARD, STATUS_DATE, type StatusKind } from '@/lib/abc/status';
import { ABC_PAGES } from '@/lib/abc-conjecture-config';

/** The state of the abc conjecture on one board, dated. Filter by kind and open a card for detail. */

const KIND_STYLE: Record<StatusKind, { colour: string; label: string }> = {
  checked: { colour: '#22d3ee', label: 'Lean proof, not yet refereed' },
  proved: { colour: '#34d399', label: 'Proved' },
  computed: { colour: '#fb923c', label: 'Computed' },
  disputed: { colour: '#fbbf24', label: 'Disputed claim' },
  claimed: { colour: '#a78bfa', label: 'Unverified claim' },
};

const KINDS = Object.keys(KIND_STYLE) as StatusKind[];

export function StatusBoard() {
  const [shown, setShown] = useState<Record<StatusKind, boolean>>({ checked: true, proved: true, computed: true, disputed: true, claimed: true });
  const [open, setOpen] = useState<string>('abc');
  const items = STATUS_BOARD.filter((s) => shown[s.kind]);
  const current = STATUS_BOARD.find((s) => s.id === open);
  const title = (slug: string) => ABC_PAGES.find((p) => p.slug === slug)?.title ?? slug;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <ToggleButton key={k} pressed={shown[k]} onPressedChange={(p) => setShown((prev) => ({ ...prev, [k]: p }))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: KIND_STYLE[k].colour }} />
              {KIND_STYLE[k].label}
            </ToggleButton>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">As of {formatDate(STATUS_DATE)}</div>
      </DemoControls>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {items.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setOpen(s.id)}
            aria-pressed={open === s.id}
            className={`rounded-lg border p-3 text-left text-sm transition-colors ${open === s.id ? 'border-primary bg-primary/10' : 'hover:border-primary/40'}`}
          >
            <span className="inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-950" style={{ backgroundColor: KIND_STYLE[s.kind].colour }}>
              {KIND_STYLE[s.kind].label}
            </span>
            <div className="mt-1 font-semibold text-foreground">{s.title}</div>
            <div className="mt-1 text-xs text-foreground/75"><MathText>{s.summary}</MathText></div>
          </button>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing selected: switch a kind back on.</p>}
      </div>
      {current && shown[current.kind] && (
        <div className="mx-4 mb-4 rounded-lg border p-3 text-sm">
          <div className="font-semibold text-foreground">{current.title}</div>
          <p className="mt-1 text-foreground/80"><MathText>{current.detail}</MathText></p>
          <p className="mt-2 text-xs text-muted-foreground">Source: {current.source}</p>
          {current.lesson && (
            <p className="mt-1 text-xs">
              More in{' '}
              <Link href={`/abc-conjecture/${current.lesson}`} className="text-module hover:underline">
                {title(current.lesson)}
              </Link>
              .
            </p>
          )}
        </div>
      )}
      <DemoControls>
        <DemoCallout tone="violet">
          {current?.kind === 'claimed'
            ? 'Papers on their own have to be read and checked by people, and that has not happened yet.'
            : current?.kind === 'disputed'
              ? 'Published in a refereed journal, and not accepted by most of the experts who have studied the disputed step. Both facts are true at once.'
              : current?.kind === 'proved'
                ? 'This much is settled, and it is either weaker than abc or a different setting from it.'
                : current?.kind === 'computed'
                  ? 'Data of this kind can refute the conjecture in a strong form but never prove it.'
                  : `The bottom line, on ${formatDate(STATUS_DATE)}: a computer has checked two separate proofs of abc, and mathematicians have not yet refereed either.`}
        </DemoCallout>
        <DemoNote>
          This board is dated. Claims about recent work will age: check the sources for anything after {formatDate(STATUS_DATE)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}
