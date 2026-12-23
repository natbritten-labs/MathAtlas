'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { STATUS_BOARD, STATUS_DATE, type StatusKind } from '@/lib/diophantine/status';
import { DIOPHANTINE_PAGES } from '@/lib/diophantine-approximation-config';
import { INK } from '../shared/canvas';
import { formatDate } from './format';

/** The state of Diophantine approximation on one board, dated. Filter by kind and open a card for detail. */

const KIND_STYLE: Record<StatusKind, { colour: string; label: string }> = {
  effective: { colour: INK.effective, label: 'Effective' },
  ineffective: { colour: INK.ineffective, label: 'Ineffective' },
  proved: { colour: INK.convergent, label: 'Proved' },
  open: { colour: INK.bound, label: 'Open' },
  checked: { colour: INK.claim, label: 'Lean proof, not yet refereed' },
};

const KINDS = Object.keys(KIND_STYLE) as StatusKind[];

export function StatusBoard() {
  const [shown, setShown] = useState<Record<StatusKind, boolean>>({ effective: true, ineffective: true, proved: true, open: true, checked: true });
  const [open, setOpen] = useState<string>('roth');
  const items = STATUS_BOARD.filter((s) => shown[s.kind]);
  const current = STATUS_BOARD.find((s) => s.id === open);
  const title = (slug: string) => DIOPHANTINE_PAGES.find((p) => p.slug === slug)?.title ?? slug;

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
              <Link href={`/diophantine-approximation/${current.lesson}`} className="text-module hover:underline">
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
          This board is dated. Claims about recent work will age: check the sources for anything after {formatDate(STATUS_DATE)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BoardCallout({ kind }: { kind: StatusKind | null }) {
  switch (kind) {
    case 'effective':
      return (
        <DemoCallout tone="emerald">
          Effective: the proof comes with a bound you can compute, so a finite search settles every case. This is what solves equations.
        </DemoCallout>
      );
    case 'ineffective':
      return (
        <DemoCallout tone="violet">
          Ineffective: the published proof says the exceptions are finite, and even how many there can be, but not how large they are. From that proof alone,
          no search can ever be declared finished.
        </DemoCallout>
      );
    case 'proved':
      return <DemoCallout tone="teal">Settled, and refereed. The metric theory is in better shape than the theory of any single number.</DemoCallout>;
    case 'open':
      return <DemoCallout tone="rose">Open: neither proved nor refuted, despite strong computational evidence.</DemoCallout>;
    case 'checked':
      return (
        <DemoCallout tone="cyan">
          A computer has checked every step of the proof, and an independent check agreed. Mathematicians have not yet refereed it, or confirmed that the
          formal statement says what it should.
        </DemoCallout>
      );
    default:
      return <DemoCallout>Open a card to see its detail and where it is covered in this module.</DemoCallout>;
  }
}
