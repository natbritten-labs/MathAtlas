'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import {
  AS_OF,
  CASE_STATUSES,
  EVENTS,
  KNOWN_CASES,
  STATED,
  STATUS_LABEL,
  casesAt,
  cellFamilyStatusAt,
  dateStops,
  formatDate,
  isKnownForAllAt,
  knownForAllSince,
  type CaseOnDate,
  type CaseStatus,
} from '@/lib/hodge/status';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SourceLink, STATUS_COLOUR, StatusBadge } from './shared';

/**
 * The (dimension n, codimension p) grid with a date slider from 1924 to `AS_OF`: cells turn
 * known as Lefschetz and hard Lefschetz arrive, dots mark special families as they are proved or
 * claimed (and vanish when a claim is withdrawn), and the list beneath gives each family’s status with
 * a card of the precise claim, dates and sources. All of it is read from `lib/hodge/status.ts`.
 */

const DIMS = [1, 2, 3, 4, 5, 6];
const CODIMS = [0, 1, 2, 3, 4, 5, 6];
const STOPS = dateStops();
const LAST = STOPS.length - 1;
const STEP_SECONDS = 0.12;

/** Dates known to the day; other stops are the first of a year (before 2025) or of a month. */
const DAY_DATES = new Set<string>([
  AS_OF,
  ...EVENTS.filter((e) => e.precision === 'day').map((e) => e.date),
  ...KNOWN_CASES.flatMap((c) => c.history.filter((h) => h.precision === 'day').map((h) => h.date)),
]);

function stopLabel(date: string): string {
  if (DAY_DATES.has(date)) return formatDate(date, 'day');
  if (date < '2025-01-01') return formatDate(date, 'year');
  return formatDate(date, 'month');
}

const SHORT: Record<CaseStatus, string> = {
  proved: 'proved',
  checked: 'checked',
  preprint: 'preprint',
  'claimed-unverified': 'claimed',
  withdrawn: 'withdrawn',
};

function cellReason(n: number, p: number): string {
  if (p === 0) return 'codimension 0: the variety itself traces the only class, so this is trivial';
  if (p === n) return 'codimension n: points trace the top class, so this is trivial';
  if (p === 1) return 'divisors: the Lefschetz (1,1) theorem of 1924';
  if (p === n - 1) return 'curves: the hard Lefschetz theorem carries divisor classes to curve classes (proved with Hodge’s harmonic theory, 1941)';
  return 'open in general: no method is known that builds the subvarieties';
}

function GridCell({
  n,
  p,
  date,
  statuses,
  selected,
  onSelect,
}: {
  n: number;
  p: number;
  date: string;
  statuses: CaseStatus[];
  selected: boolean;
  onSelect: () => void;
}) {
  if (p > n) return <div aria-hidden className="h-9" />;
  const known = isKnownForAllAt(n, p, date);
  const family = cellFamilyStatusAt(n, p, date, statuses);
  const stated = date >= STATED;
  const word = known ? 'known' : stated ? 'open' : '—';
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Dimension ${n}, codimension ${p}: ${known ? 'known for all varieties' : 'open in general'}${family ? `, a special family ${SHORT[family]}` : ''}`}
      className="relative h-9 rounded-md border text-xs font-medium transition-colors"
      style={{
        background: known ? 'rgba(232, 121, 249, 0.28)' : 'rgba(250, 204, 21, 0.06)',
        borderColor: selected ? INK.accent : known ? 'rgba(232, 121, 249, 0.6)' : 'rgba(250, 204, 21, 0.45)',
        borderStyle: known || selected ? 'solid' : 'dashed',
        borderWidth: selected ? 2 : 1,
        color: known ? INK.text : INK.hodge,
      }}
    >
      {word}
      {family && <span aria-hidden className="absolute right-1 top-1 h-2 w-2 rounded-full" style={{ background: STATUS_COLOUR[family] }} />}
    </button>
  );
}

function CaseCard({ item }: { item: CaseOnDate }) {
  const c = item.case;
  return (
    <div className="mt-2 space-y-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
      <p className="text-sm text-foreground">{c.claim}</p>
      <ul className="space-y-1">
        {c.history.map((h) => (
          <li key={h.date + h.note} className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-foreground">{formatDate(h.date, h.precision)}</span>
            <StatusBadge status={h.status} />
            <span>{h.note}</span>
          </li>
        ))}
      </ul>
      {c.remark && <p>{c.remark}</p>}
      <p className="space-x-1">
        <span>Source{c.sources.length > 1 ? 's' : ''}:</span>
        {c.sources.map((s, i) => (
          <React.Fragment key={s.url}>
            {i > 0 && <span>·</span>}
            <SourceLink source={s} />
          </React.Fragment>
        ))}
      </p>
    </div>
  );
}

export function WhatIsKnown() {
  const [index, setIndex] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const [statuses, setStatuses] = useState<CaseStatus[]>(CASE_STATUSES);
  const [cell, setCell] = useState<[number, number]>([4, 2]);
  const [open, setOpen] = useState<string | null>('abelian-fourfolds');
  const clock = useRef(0);

  const date = STOPS[Math.min(Math.max(0, index), LAST)];
  const stated = date >= STATED;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (index >= LAST - 1) setPlaying(false);
    setIndex(Math.min(LAST, index + 1));
  }, playing);

  const all = useMemo(() => casesAt(date), [date]);
  const shown = useMemo(() => casesAt(date, statuses), [date, statuses]);
  const counts = useMemo(() => {
    const c: Record<CaseStatus, number> = { proved: 0, checked: 0, preprint: 0, 'claimed-unverified': 0, withdrawn: 0 };
    for (const x of all) c[x.status]++;
    return c;
  }, [all]);

  const [n, p] = cell;
  const known = isKnownForAllAt(n, p, date);
  const reaching = shown.filter((x) => x.status !== 'withdrawn' && x.case.touches(n, p));
  const since = knownForAllSince(n, p);

  const toggleStatus = (s: CaseStatus) =>
    setStatuses((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : CASE_STATUSES.filter((x) => x === s || cur.includes(x))));

  const play = () => {
    if (index >= LAST) setIndex(0);
    clock.current = 0;
    setPlaying((v) => !v);
  };

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border lg:grid-cols-[3fr_2fr]">
        <div className="space-y-2 bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-mono text-lg text-foreground">{stopLabel(date)}</div>
            <div className="text-xs" style={{ color: stated ? INK.hodge : INK.muted }}>
              {stated ? 'The Hodge conjecture: open in general' : 'The conjecture is not yet stated (Hodge, 1950)'}
            </div>
          </div>
          <div className="text-xs text-muted-foreground">codimension p of the subvarieties (classes in H<sup>2p</sup>) →</div>
          <div className="relative overflow-x-auto">
            <div className="grid min-w-[340px] gap-1" style={{ gridTemplateColumns: 'auto repeat(7, minmax(0, 1fr))' }}>
              <div className="pr-2 text-right text-[10px] leading-tight text-muted-foreground">n ↓ p →</div>
              {CODIMS.map((q) => (
                <div key={q} className="text-center font-mono text-xs text-muted-foreground">
                  {q}
                </div>
              ))}
              {DIMS.map((d) => (
                <React.Fragment key={d}>
                  <div className="pr-2 text-right font-mono text-xs leading-9 text-muted-foreground">{d}</div>
                  {CODIMS.map((q) => (
                    <GridCell
                      key={q}
                      n={d}
                      p={q}
                      date={date}
                      statuses={statuses}
                      selected={d === n && q === p}
                      onSelect={() => setCell([d, q])}
                    />
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="text-xs text-muted-foreground">↑ dimension n of the variety</div>
        </div>

        <div className="space-y-2 bg-card p-4">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Special families on this date</div>
          {shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {all.length === 0
                ? 'None yet: the first special family in this list, cubic fourfolds, arrives in 1977.'
                : 'None with the statuses selected. Turn a status filter back on below.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {shown.map((item) => {
                const isOpen = open === item.case.id;
                const touches = item.status !== 'withdrawn' && item.case.touches(n, p) && !known;
                return (
                  <li
                    key={item.case.id}
                    className="rounded-lg border p-2"
                    style={{ borderColor: touches ? INK.accent : 'var(--border)', opacity: item.status === 'withdrawn' ? 0.7 : 1 }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : item.case.id)}
                      aria-expanded={isOpen}
                      className="flex w-full flex-wrap items-center gap-2 text-left"
                    >
                      <span className={`text-sm font-medium ${item.status === 'withdrawn' ? 'line-through' : ''}`}>{item.case.name}</span>
                      <span className="text-xs text-muted-foreground">{item.case.who}</span>
                      <StatusBadge status={item.status} />
                    </button>
                    {isOpen && <CaseCard item={item} />}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-[11px] text-muted-foreground">Click a family for the precise claim, dates and sources. Outlined: it reaches the selected cell.</p>
        </div>
      </div>

      <DemoControls>
        <LabeledSlider
          label="Date"
          value={index}
          min={0}
          max={LAST}
          onValueChange={(v) => {
            setPlaying(false);
            setIndex(Math.round(v));
          }}
          displayValue={stopLabel(date)}
          aria-label={`Date, from 1924 to ${formatDate(AS_OF)}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary size="sm" onClick={play}>
            {playing ? 'Pause' : index >= LAST ? 'Replay history' : 'Play history'}
          </ActionButton>
          <ActionButton
            size="sm"
            onClick={() => {
              setPlaying(false);
              setIndex(LAST);
            }}
          >
            Today
          </ActionButton>
          <span className="mx-1 text-xs text-muted-foreground">Show:</span>
          {CASE_STATUSES.map((s) => (
            <ToggleButton key={s} size="sm" pressed={statuses.includes(s)} onPressedChange={() => toggleStatus(s)} aria-label={`Show ${STATUS_LABEL[s]}`}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: STATUS_COLOUR[s] }} />
              {SHORT[s]}
            </ToggleButton>
          ))}
        </div>
        <Legend>
          <Key colour={INK.algebraic}>known for every smooth projective variety</Key>
          <Key colour={INK.hodge} dashed>
            open in general
          </Key>
          <span>dot: a special family reaches the cell (strongest live status)</span>
        </Legend>
        <DemoCallout tone={known ? 'fuchsia' : 'amber'}>
          <strong>
            Dimension {n}, codimension {p}:
          </strong>{' '}
          {cellReason(n, p)}.{' '}
          {known
            ? 'Known for every variety of this dimension.'
            : since
              ? `Known for every variety from ${formatDate(since, 'year')}.`
              : reaching.length > 0
                ? `On this date, special families reach it: ${reaching.map((x) => `${x.case.name.toLowerCase()} (${SHORT[x.status]})`).join('; ')}.`
                : 'On this date no family in the list reaches it.'}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={stated ? 'open in general' : 'not yet stated'} label="the Hodge conjecture on this date" tone="amber" />
          <DemoStat value={String(counts.proved)} label="special families proved" tone="fuchsia" />
          <DemoStat value={String(counts.checked)} label="checked independently, not yet refereed" tone="emerald" />
          <DemoStat value={String(counts.preprint)} label="preprints, not yet refereed" tone="cyan" />
          <DemoStat value={String(counts['claimed-unverified'])} label="claimed, not independently verified" tone="orange" />
          <DemoStat value={String(counts.withdrawn)} label="withdrawn" />
        </div>
        <DemoNote>
          “Known” means proved for every smooth projective variety of that dimension in that codimension; a dot means some special family
          is known or claimed there, never the whole cell. The list is a selection of special families, with the 2025–2026 items checked
          against their sources on {formatDate(AS_OF)}. Unrefereed postings claiming a complete proof, and rumours, also circulate online;
          none has been accepted, and they are not listed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
