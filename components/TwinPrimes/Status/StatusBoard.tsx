'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CLAIMED_BOUNDS, STATUS_BOARD, STATUS_DATE_TEXT, formatDate, type StatusKind } from '@/lib/twin-primes/status';
import { INK } from '../shared/canvas';

/**
 * The dated status board: every card coloured by what kind of statement it is. Select one to read it.
 */

const KIND_STYLE: Record<StatusKind, { colour: string; label: string }> = {
  open: { colour: '#f87171', label: 'open' },
  proved: { colour: INK.proved, label: 'proved' },
  preprint: { colour: INK.prediction, label: 'preprint' },
  claimed: { colour: INK.claim, label: 'claimed, unverified' },
  conditional: { colour: INK.twin, label: 'conditional' },
  computed: { colour: INK.data, label: 'computed' },
};

type Filter = 'all' | StatusKind;

export function StatusBoard() {
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState('conjecture');
  const items = STATUS_BOARD.filter((s) => filter === 'all' || s.kind === filter);
  const current = STATUS_BOARD.find((s) => s.id === selected) ?? STATUS_BOARD[0];
  const style = KIND_STYLE[current.kind];

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((s) => {
            const k = KIND_STYLE[s.kind];
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelected(s.id)}
                className={`rounded-lg border p-3 text-left text-sm transition-colors hover:bg-muted/50 ${s.id === current.id ? 'bg-muted/60' : ''}`}
                style={{
                  borderTopColor: s.id === current.id ? k.colour : undefined,
                  borderRightColor: s.id === current.id ? k.colour : undefined,
                  borderBottomColor: s.id === current.id ? k.colour : undefined,
                  borderLeftWidth: 4,
                  borderLeftColor: k.colour,
                }}
              >
                <div className="text-[10px] uppercase tracking-wide" style={{ color: k.colour }}>
                  {k.label}
                </div>
                <div className="font-medium">{s.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{s.summary}</div>
              </button>
            );
          })}
        </div>
        <div className="space-y-2 rounded-lg border p-4 text-sm" style={{ borderColor: style.colour }}>
          <div className="text-xs uppercase tracking-wide" style={{ color: style.colour }}>
            {style.label}
          </div>
          <div className="text-base font-semibold">{current.title}</div>
          <p>{current.detail}</p>
          <p className="text-xs text-muted-foreground">Source: {current.source}</p>
          {current.lesson && (
            <Link href={`/twin-primes/${current.lesson}`} className="text-xs text-module hover:underline">
              More in this module →
            </Link>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Show"
          options={[
            { value: 'all', label: 'all' },
            { value: 'proved', label: 'proved' },
            { value: 'preprint', label: 'preprint' },
            { value: 'claimed', label: 'claimed' },
            { value: 'conditional', label: 'conditional' },
          ]}
          value={filter}
          onValueChange={setFilter}
        />
        <DemoCallout tone={current.kind === 'claimed' ? 'rose' : current.kind === 'proved' ? 'teal' : current.kind === 'preprint' ? 'amber' : undefined}>
          {current.kind === 'open' && 'The conjecture itself: open. Everything else on the board is a step towards it, a version of it in another setting, or evidence for it.'}
          {current.kind === 'proved' && 'Proved and accepted: refereed, published, and checked by other mathematicians over years.'}
          {current.kind === 'preprint' && 'A preprint by a specialist, posted openly with full details. Refereeing takes months; until then it is a strong claim, not an accepted theorem.'}
          {current.kind === 'claimed' &&
            'A claim made in public with a paper, but not refereed and not verified in full by anyone independent. Where there is Lean code, it proves that the bound follows from stated inputs; it does not prove the inputs.'}
          {current.kind === 'conditional' && 'Proved, but only assuming a conjecture about primes in arithmetic progressions that is itself open.'}
          {current.kind === 'computed' && 'Data, not proof: the counts agree with the prediction, but no computation can reach infinity.'}
        </DemoCallout>
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Every bound claimed below 246, by date ({CLAIMED_BOUNDS.length})</summary>
          <ul className="mt-3 divide-y">
            {CLAIMED_BOUNDS.map((c) => (
              <li key={`${c.date}-${c.who}`} className="flex gap-3 py-2">
                <span className="w-10 shrink-0 font-mono font-semibold" style={{ color: c.who === 'Julia Stadlmann' ? INK.prediction : INK.claim }}>
                  {c.bound}
                </span>
                <span className="min-w-0">
                  <span className="block">
                    {c.who}, {formatDate(c.date)}
                  </span>
                  <span className="block break-words text-xs text-muted-foreground">
                    k = {c.k}
                    {c.spanMinusTwo ? `, tuple of width ${c.bound + 2}` : ''}. {c.basis}. Source: {c.source}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </details>
        <DemoNote>Status as of {STATUS_DATE_TEXT}, from the papers and repositories cited on each card. Recent claims date quickly.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
