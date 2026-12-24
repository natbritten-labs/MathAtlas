'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { AREA_LABELS, AS_OF, STATUS_CARDS, STATUS_LABELS, type Area, type Status, dateValue, filterCards } from '@/lib/kakeya/status';
import { INK } from '../shared/canvas';

/** The dated status board, filterable by status and by area. */

const STATUS_COLOUR: Record<Status, string> = { proved: INK.proved, checked: INK.field, unverified: INK.open, data: INK.data };
const STATUS_TONE = { proved: 'emerald', checked: 'teal', unverified: 'violet', data: 'orange' } as const;
const STATUSES = (Object.keys(STATUS_LABELS) as Status[]).filter((s) => STATUS_CARDS.some((c) => c.status === s));
const AREAS = Object.keys(AREA_LABELS) as Area[];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function formatDate(date: string): string {
  const [y, m, d] = date.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

export function StatusBoard() {
  const [statuses, setStatuses] = useState<Set<Status>>(new Set(STATUSES));
  const [areas, setAreas] = useState<Set<Area>>(new Set(AREAS));
  const cards = useMemo(() => filterCards(STATUS_CARDS, statuses, areas), [statuses, areas]);
  const toggle = <T,>(set: Set<T>, v: T, apply: (s: Set<T>) => void) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    apply(next);
  };

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {cards.map((c) => (
          <article key={c.id} className="rounded-lg border bg-background/40 p-3" style={{ borderLeft: `4px solid ${STATUS_COLOUR[c.status]}` }}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
              <span style={{ color: STATUS_COLOUR[c.status] }}>
                {c.status === 'unverified' ? '◐ ' : '● '}
                {STATUS_LABELS[c.status]}
              </span>
              <span>
                {AREA_LABELS[c.area]} · {formatDate(c.date)}
              </span>
            </div>
            <h4 className="mt-1 text-sm font-semibold text-foreground">{c.title}</h4>
            <p className="mt-1 text-xs text-foreground/80">{c.summary}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">{c.source}</p>
          </article>
        ))}
        {!cards.length && <p className="text-sm text-muted-foreground">No cards match these filters.</p>}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Status:</span>
          {STATUSES.map((s) => (
            <ToggleButton key={s} tone={STATUS_TONE[s]} pressed={statuses.has(s)} onPressedChange={() => toggle(statuses, s, setStatuses)} className="h-auto min-h-7 max-w-full whitespace-normal py-1 text-left">
              {STATUS_LABELS[s]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Area:</span>
          {AREAS.map((a) => (
            <ToggleButton key={a} pressed={areas.has(a)} onPressedChange={() => toggle(areas, a, setAreas)}>
              {AREA_LABELS[a]}
            </ToggleButton>
          ))}
        </div>
        <BoardCallout shown={cards.length} counts={(s) => cards.filter((c) => c.status === s).length} newest={cards[0]?.date} />
        <DemoNote>
          Emerald cards are proved results, teal cards rest on a Lean proof that has been re-checked independently but not refereed, violet cards are unverified claims, and orange cards record published facts such
          as prizes. Cards are sorted newest first; each has its own date, and the board as a whole is dated {formatDate(AS_OF)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function BoardCallout({ shown, counts, newest }: { shown: number; counts: (s: Status) => number; newest?: string }) {
  if (!shown) return <DemoCallout>Turn on at least one status and one area.</DemoCallout>;
  const proved = counts('proved');
  const checked = counts('checked');
  const unverified = counts('unverified');
  const age = newest ? Math.round((dateValue(AS_OF) - dateValue(newest)) / 30.4) : 0;
  return (
    <DemoCallout tone={unverified ? 'violet' : checked ? 'teal' : 'emerald'}>
      {shown} card{shown === 1 ? '' : 's'}: {proved} proved, {checked} with a re-checked Lean proof, {unverified} unverified.{' '}
      {unverified ? `The unverified card${unverified === 1 ? ' is a manuscript' : 's are manuscripts'} of September 2026 that nobody outside OpenAI has reported checking. ` : ''}
      {checked ? 'The re-checked proof is the one of October 2026 for local smoothing, which no journal has refereed. ' : ''}
      {age < 1 ? 'The newest card shown is from this month' : `The newest card shown is about ${age} month${age === 1 ? '' : 's'} old`}; statuses like these date quickly.
    </DemoCallout>
  );
}
