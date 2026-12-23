'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import {
  AS_OF,
  EVENT_KINDS,
  EVENTS,
  KIND_LABEL,
  START,
  dateFromYearFraction,
  eventsUntil,
  formatDate,
  provedCountAt,
  yearFraction,
  type EventKind,
  type TimelineEvent,
} from '@/lib/bsd/status';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { KIND_COLOUR, KindBadge, SourceLink, StatusBadge } from './shared';

/**
 * Sixty years of evidence as a timeline from Birch and Swinnerton-Dyer’s EDSAC 2 computations (1963)
 * to December 2026. The reader drags a date along it (on the picture or the slider): events up to that
 * date light up, the latest one opens as a card with its sources, and a readout gives the number of
 * curves for which the full formula had been proved by then, counted only where a source states it.
 */

const W = 800;
const H = 230;
const AXIS_Y = 120;
const LEFT = 24;
const RIGHT = W - 20;
const LANES = [-26, 26, -52, 52, -78, 78];
const MIN_GAP = 16;
const T0 = yearFraction(START);
const T1 = yearFraction(AS_OF);
const SPLIT = 2000;
const YEARS_PER_SECOND = 2.5;

/** x of a fractional year: 1963–2000 over the first 40% of the width, 2000–2026 over the rest. */
function xOf(t: number): number {
  const mid = LEFT + 0.4 * (RIGHT - LEFT);
  if (t <= SPLIT) return LEFT + ((t - T0) / (SPLIT - T0)) * (mid - LEFT);
  return mid + ((t - SPLIT) / (T1 - SPLIT)) * (RIGHT - mid);
}

function tOf(x: number): number {
  const mid = LEFT + 0.4 * (RIGHT - LEFT);
  if (x <= mid) return T0 + ((x - LEFT) / (mid - LEFT)) * (SPLIT - T0);
  return SPLIT + ((x - mid) / (RIGHT - mid)) * (T1 - SPLIT);
}

/** 16714 → “16,714”, the same on server and client. */
const commas = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const TICKS = [1965, 1975, 1985, 1995, 2000, 2005, 2010, 2015, 2020, 2026];

interface Placed {
  event: TimelineEvent;
  x: number;
  dy: number;
}

function place(events: readonly TimelineEvent[]): Placed[] {
  const last = LANES.map(() => -Infinity);
  return events.map((event) => {
    const x = xOf(yearFraction(event.date));
    let lane = LANES.findIndex((_, k) => x - last[k] >= MIN_GAP);
    if (lane < 0) lane = last.indexOf(Math.min(...last));
    last[lane] = x;
    return { event, x, dy: LANES[lane] };
  });
}

function EventCard({ event }: { event: TimelineEvent | undefined }) {
  if (!event) return <p className="text-sm text-muted-foreground">No event of the chosen kinds by this date. Drag the date later, or switch a kind back on.</p>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm">{formatDate(event.date, event.precision)}</span>
        <span className="text-base font-semibold">{event.title}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <KindBadge kind={event.kind}>{KIND_LABEL[event.kind]}</KindBadge>
        <StatusBadge status={event.status} />
      </div>
      <p className="text-sm">
        <strong>Who.</strong> {event.who}
      </p>
      <p className="text-sm">
        <strong>What.</strong> {event.what}
      </p>
      <p className="text-xs text-muted-foreground">
        Source{event.sources.length > 1 ? 's' : ''}:{' '}
        {event.sources.map((s, i) => (
          <React.Fragment key={s.url}>
            {i > 0 && '; '}
            <SourceLink source={s} />
          </React.Fragment>
        ))}
      </p>
    </div>
  );
}

export function SixtyYearsOfEvidence() {
  const [t, setT] = useState(yearFraction('1965-06-01'));
  const [kinds, setKinds] = useState<EventKind[]>(EVENT_KINDS);
  const [playing, setPlaying] = useState(false);
  // Several events share a date (three on 1 January 2014), so a click remembers which one it chose.
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const dragging = useRef(false);

  const date = dateFromYearFraction(t);
  const shown = useMemo(() => EVENTS.filter((e) => kinds.includes(e.kind)), [kinds]);
  const placed = useMemo(() => place(shown), [shown]);
  const sofar = eventsUntil(date, kinds);
  const latest = sofar[sofar.length - 1];
  const pinned = pinnedId ? sofar.find((e) => e.id === pinnedId) : undefined;
  const current = pinned && latest && pinned.date === latest.date ? pinned : latest;
  const count = provedCountAt(date);

  useAnimationLoop((dt) => {
    const next = t + Math.min(dt, 0.1) * YEARS_PER_SECOND;
    if (next >= T1) {
      setT(T1);
      setPlaying(false);
    } else setT(next);
  }, playing);

  const jump = (dir: 1 | -1) => {
    setPlaying(false);
    if (shown.length === 0) return;
    if (dir === 1) {
      const next = shown.find((e) => e.date > date);
      if (next) setT(yearFraction(next.date));
    } else {
      const before = shown.filter((e) => e.date < (current ? current.date : date));
      const prev = before[before.length - 1];
      setT(yearFraction(prev ? prev.date : START));
    }
  };

  const fromPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setT(Math.max(T0, Math.min(T1, tOf(x))));
  };

  const toggleKind = (k: EventKind) => setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : EVENT_KINDS.filter((x) => x === k || cur.includes(x))));
  const byKind = (k: EventKind) => sofar.filter((e) => e.kind === k).length;
  const cursorX = xOf(t);

  return (
    <DemoFrame>
      <div className="hidden sm:block" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full cursor-ew-resize touch-none select-none"
          role="slider"
          aria-label="Date on the timeline"
          aria-valuemin={1963}
          aria-valuemax={2026}
          aria-valuenow={Math.floor(t)}
          aria-valuetext={formatDate(date)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setT((v) => Math.min(T1, v + 0.5));
            if (e.key === 'ArrowLeft') setT((v) => Math.max(T0, v - 0.5));
          }}
          onPointerDown={(e) => {
            dragging.current = true;
            setPlaying(false);
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) fromPointer(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
        >
          <rect x={xOf(SPLIT)} y={14} width={RIGHT - xOf(SPLIT)} height={H - 40} rx={6} fill="rgba(251, 191, 36, 0.05)" />
          <text x={xOf(SPLIT) + 6} y={28} fill={INK.muted} fontSize={10}>
            2000 onwards, stretched
          </text>
          <line x1={LEFT} x2={RIGHT} y1={AXIS_Y} y2={AXIS_Y} stroke={INK.axis} strokeWidth={1.5} />
          <line x1={LEFT} x2={cursorX} y1={AXIS_Y} y2={AXIS_Y} stroke={INK.accent} strokeWidth={3} />
          {TICKS.map((y) => {
            const x = xOf(y);
            return (
              <g key={y}>
                <line x1={x} x2={x} y1={AXIS_Y - 4} y2={AXIS_Y + 4} stroke={INK.axis} />
                <text x={x} y={H - 8} fill={INK.muted} fontSize={11} textAnchor="middle">
                  {y}
                </text>
              </g>
            );
          })}
          {placed.map(({ event, x, dy }) => {
            const reached = event.date <= date;
            const isCur = current?.id === event.id;
            const colour = KIND_COLOUR[event.kind];
            const y = AXIS_Y + dy;
            return (
              <g key={event.id} opacity={reached ? 1 : 0.28}>
                <line x1={x} x2={x} y1={AXIS_Y} y2={y} stroke={colour} strokeOpacity={0.5} />
                <circle
                  cx={x}
                  cy={y}
                  r={isCur ? 8 : 5.5}
                  fill={event.status === 'retracted' || !reached ? INK.background : colour}
                  stroke={isCur ? '#ffffff' : colour}
                  strokeWidth={isCur ? 2.5 : 1.5}
                  strokeDasharray={event.status === 'retracted' ? '2 2' : undefined}
                />
              </g>
            );
          })}
          <line x1={cursorX} x2={cursorX} y1={18} y2={H - 26} stroke={INK.accent} strokeWidth={1.5} strokeDasharray="4 3" />
          <circle cx={cursorX} cy={AXIS_Y} r={7} fill={INK.handle} stroke="#ffffff" strokeWidth={2} />
          <text x={Math.min(RIGHT - 4, Math.max(LEFT + 4, cursorX))} y={14} fill={INK.accent} fontSize={11} fontWeight={600} textAnchor={cursorX > W - 90 ? 'end' : cursorX < 90 ? 'start' : 'middle'}>
            {formatDate(date)}
          </text>
        </svg>
      </div>

      <ol className="max-h-[360px] space-y-1 overflow-y-auto p-3 sm:hidden" aria-label="Timeline of the Birch and Swinnerton-Dyer conjecture, 1963 to 2026">
        {shown.map((e) => {
          const reached = e.date <= date;
          return (
            <li key={e.id} className="relative border-l pl-4" style={{ borderColor: INK.axis, opacity: reached ? 1 : 0.4 }}>
              <span
                aria-hidden
                className="absolute -left-[6px] top-2 h-[11px] w-[11px] rounded-full border"
                style={{ background: reached && e.status !== 'retracted' ? KIND_COLOUR[e.kind] : 'transparent', borderColor: KIND_COLOUR[e.kind] }}
              />
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPinnedId(e.id);
                  setT(yearFraction(e.date));
                }}
                aria-pressed={current?.id === e.id}
                className="w-full rounded px-2 py-1 text-left text-sm"
                style={{ background: current?.id === e.id ? 'rgba(251, 191, 36, 0.15)' : 'transparent' }}
              >
                <span className="mr-2 font-mono text-xs text-muted-foreground">{formatDate(e.date, e.precision)}</span>
                {e.title}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="border-t p-4">
        <EventCard event={current} />
      </div>

      <DemoControls>
        <LabeledSlider
          label="Date"
          value={Math.round(t * 4) / 4}
          min={Math.ceil(T0 * 4) / 4}
          max={Math.ceil(T1 * 4) / 4}
          step={0.25}
          displayValue={formatDate(date, 'month')}
          onValueChange={(v) => {
            setPlaying(false);
            setT(Math.min(v, T1));
          }}
        />
        <SimButtons
          running={playing}
          onToggle={() => {
            if (!playing && t >= T1 - 1e-9) setT(T0);
            setPlaying((p) => !p);
          }}
          onStep={() => jump(1)}
          onReset={() => {
            setPlaying(false);
            setT(T0);
          }}
        >
          <ActionButton onClick={() => jump(-1)} aria-label="Previous event">
            ← Previous
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Show:</span>
          {EVENT_KINDS.map((k) => (
            <ToggleButton key={k} pressed={kinds.includes(k)} onPressedChange={() => toggleKind(k)} aria-label={`Show ${KIND_LABEL[k]} events`}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLOUR[k] }} />
              {KIND_LABEL[k]} ({byKind(k)})
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sofar.length} label={`events by ${formatDate(date, 'month')}`} />
          <DemoStat value={byKind('theorem')} label="theorems" tone="emerald" />
          <DemoStat value={byKind('computation')} label="computations" tone="teal" />
          <DemoStat
            value={count === null ? '—' : count.count === 'infinite' ? 'infinitely many' : commas(count.count)}
            label="curves with the full formula proved"
            tone="amber"
          />
        </div>
        <DemoCallout tone="amber">
          {count === null
            ? 'Full formula proved: not counted yet. The counts this demo uses start with Miller’s computer-assisted proofs in October 2010; the 2009 verifications left a few small primes unchecked.'
            : count.count === 'infinite'
              ? `Since ${formatDate(count.date)}: ${count.scope}, on top of every curve of rank 0 or 1 and conductor below 5000. Every one of these has analytic rank 0 or 1; for higher rank the formula is not proved for any curve.`
              : `By ${formatDate(count.date)}: the full formula proved for ${commas(count.count)} of the ${commas(count.of ?? 0)} ${count.scope}.`}
        </DemoCallout>
        <DemoNote>
          Dots are coloured by kind (theorem emerald, computation teal, statistics violet, claim red, milestone amber); a hollow dashed dot is a claim later retracted.
          Papers are dated by their first public appearance, and the status badge says whether they are published; the Lean proof of December 2026 has been checked by computer but not refereed. Where only the year is known the dot sits at its
          start. {EVENTS.length} events; every source checked on {formatDate(AS_OF)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
