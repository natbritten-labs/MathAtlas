'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { STATUS_BOARD, STATUS_DATE, type StatusKind } from '@/lib/skolem/status';
import { SKOLEM_PAGES } from '@/lib/skolem-problem-config';
import { INK } from '../shared/canvas';
import { formatDate } from './format';

/** The state of the Skolem problem and its relatives on one board, dated. Filter by kind and open a card. */

export const KIND_STYLE: Record<StatusKind, { colour: string; label: string }> = {
  decidable: { colour: INK.proved, label: 'Decidable' },
  proved: { colour: INK.dominant, label: 'Proved' },
  conditional: { colour: INK.padic, label: 'Conditional' },
  open: { colour: INK.open, label: 'Open' },
  checked: { colour: INK.claim, label: 'Lean proof, not yet refereed' },
};

const KINDS = Object.keys(KIND_STYLE) as StatusKind[];

export function StatusBoard() {
  const [shown, setShown] = useState<Record<StatusKind, boolean>>({ decidable: true, proved: true, conditional: true, open: true, checked: true });
  const [open, setOpen] = useState<string>('order-five');
  const items = STATUS_BOARD.filter((s) => shown[s.kind]);
  const current = STATUS_BOARD.find((s) => s.id === open);
  const title = (slug: string) => SKOLEM_PAGES.find((p) => p.slug === slug)?.title ?? slug;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <ToggleButton key={k} pressed={shown[k]} onPressedChange={(p) => setShown((prev) => ({ ...prev, [k]: p }))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: KIND_STYLE[k].colour }} />
              {KIND_STYLE[k].label} ({STATUS_BOARD.filter((s) => s.kind === k).length})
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
            <div className="mt-1 text-xs text-foreground/75">
              <MathText>{s.summary}</MathText>
            </div>
          </button>
        ))}
        {items.length === 0 && <p className="text-sm text-muted-foreground">Nothing selected: switch a kind back on.</p>}
      </div>
      {current && shown[current.kind] && (
        <div className="mx-4 mb-4 rounded-lg border p-3 text-sm">
          <div className="font-semibold text-foreground">{current.title}</div>
          <p className="mt-1 text-foreground/80">
            <MathText>{current.detail}</MathText>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Source: {current.source}</p>
          {current.lesson && (
            <p className="mt-1 text-xs">
              More in{' '}
              <Link href={`/skolem-problem/${current.lesson}`} className="text-module hover:underline">
                {title(current.lesson)}
              </Link>
              .
            </p>
          )}
        </div>
      )}
      <DemoControls>
        <BoardCallout kind={current && shown[current.kind] ? current.kind : null} />
        <DemoNote>
          This board is dated. Results about recent work will age: check the sources for anything after {formatDate(STATUS_DATE)}. Where a paper was not read
          directly, the source is the survey of Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell (26 July 2026).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BoardCallout({ kind }: { kind: StatusKind | null }) {
  switch (kind) {
    case 'decidable':
      return (
        <DemoCallout tone="emerald">
          Decidable: there is an algorithm that always answers, usually because the proof gives a computable bound on where a zero can be, so a finite search
          settles every case.
        </DemoCallout>
      );
    case 'proved':
      return <DemoCallout tone="cyan">A theorem, proved and refereed. Several of these count zeros or bound them without saying where they are.</DemoCallout>;
    case 'conditional':
      return (
        <DemoCallout tone="teal">
          Conditional: proved decidable by assuming a conjecture. In the best of these the conjecture is needed only to know the algorithm stops; when it stops, the answer
          is correct and comes with a certificate anyone can check.
        </DemoCallout>
      );
    case 'open':
      return <DemoCallout tone="violet">Open: no algorithm is known, and no proof that there is none.</DemoCallout>;
    case 'checked':
      return (
        <DemoCallout tone="fuchsia">
          A computer has checked every step of the proof, and an independent check agreed. Mathematicians have not yet refereed it, or confirmed that the
          formal statement says what it should. In the published literature the problem is decided only up to order 4.
        </DemoCallout>
      );
    default:
      return <DemoCallout>Open a card to see its detail and where it is covered in this module.</DemoCallout>;
  }
}
