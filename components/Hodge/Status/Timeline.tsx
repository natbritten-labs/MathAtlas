'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { AS_OF, EVENT_KINDS, EVENTS, KIND_LABEL, eventsUntil, formatDate, yearFraction, type EventKind, type TimelineEvent } from '@/lib/hodge/status';
import { INK, useAnimationLoop } from '../shared/canvas';
import { KIND_COLOUR, SourceLink, StatusBadge } from './shared';

/**
 * The history of the problem from 1924 to November 2026 as a timeline: horizontal on a wide screen
 * (with the crowded 2025–2026 stretch expandable), a vertical list on a phone. Events are coloured by
 * kind; clicking one opens a card with what happened, why it matters and the source, and Play walks
 * through them in order.
 */

type Scale = 'century' | 'recent';

const W = 800;
const H = 252;
const AXIS_Y = 128;
const LEFT = 28;
const RIGHT = W - 24;
const LANES = [-28, 28, -56, 56, -84, 84];
const MIN_GAP = 15;
const PLAY_SECONDS = 1.8;
const END = yearFraction(AS_OF) + 0.15;

/** The x-coordinate of a fractional year: linear over the century, or with 2025–2026 given most of the width. */
function xOf(year: number, scale: Scale): number {
  if (scale === 'century') return LEFT + ((year - 1920) / (END - 1920)) * (RIGHT - LEFT);
  const split = 2025;
  const mid = LEFT + 0.36 * (RIGHT - LEFT);
  if (year < split) return LEFT + ((year - 1920) / (split - 1920)) * (mid - 12 - LEFT);
  return mid + ((year - split) / (END - split)) * (RIGHT - mid);
}

const TICKS: Record<Scale, { year: number; label: string }[]> = {
  century: [1930, 1950, 1970, 1990, 2010].map((y) => ({ year: y, label: String(y) })).concat([{ year: 2026, label: '2026' }]),
  recent: [
    { year: 1924, label: '1924' },
    { year: 1950, label: '1950' },
    { year: 2000, label: '2000' },
    { year: 2025, label: 'Jan 2025' },
    { year: 2025.5, label: 'Jul 2025' },
    { year: 2026, label: 'Jan 2026' },
    { year: 2026.5, label: 'Jul 2026' },
    { year: 2026 + 10 / 12, label: 'Nov' },
  ],
};

interface Placed {
  event: TimelineEvent;
  x: number;
  dy: number;
}

function place(events: TimelineEvent[], scale: Scale): Placed[] {
  const last = LANES.map(() => -Infinity);
  return events.map((event) => {
    const x = xOf(yearFraction(event.date), scale);
    let lane = LANES.findIndex((_, k) => x - last[k] >= MIN_GAP);
    if (lane < 0) lane = last.indexOf(Math.min(...last));
    last[lane] = x;
    return { event, x, dy: LANES[lane] };
  });
}

function EventCard({ event }: { event: TimelineEvent | undefined }) {
  if (!event)
    return <p className="text-sm text-muted-foreground">No event selected. Click a dot, or press Play to walk through the history.</p>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm text-foreground">{formatDate(event.date, event.precision)}</span>
        <span className="text-base font-semibold">{event.title}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <span
          className="inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-slate-950"
          style={{ background: KIND_COLOUR[event.kind] }}
        >
          {KIND_LABEL[event.kind]}
        </span>
        <StatusBadge status={event.status} />
      </div>
      <p className="text-sm">
        <strong>What happened.</strong> {event.what}
      </p>
      <p className="text-sm">
        <strong>Why it matters.</strong> {event.why}
      </p>
      <p className="text-xs text-muted-foreground">
        Source: <SourceLink source={event.source} />
      </p>
    </div>
  );
}

export function Timeline() {
  const [scale, setScale] = useState<Scale>('recent');
  const [kinds, setKinds] = useState<EventKind[]>(EVENT_KINDS);
  const [selected, setSelected] = useState<string>('lefschetz');
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  const events = useMemo(() => eventsUntil(AS_OF, undefined, kinds), [kinds]);
  const placed = useMemo(() => place(events, scale), [events, scale]);
  const current = events.find((e) => e.id === selected);
  const position = events.findIndex((e) => e.id === selected);

  const step = (delta: number) => {
    if (events.length === 0) return;
    const next = position < 0 ? 0 : (position + delta + events.length) % events.length;
    setSelected(events[next].id);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < PLAY_SECONDS) return;
    clock.current = 0;
    if (events.length === 0 || position >= events.length - 1) {
      setPlaying(false);
      return;
    }
    setSelected(events[position + 1].id);
  }, playing);

  const play = () => {
    if (!playing && events.length > 0 && position >= events.length - 1) setSelected(events[0].id);
    clock.current = 0;
    setPlaying((v) => !v);
  };

  const toggleKind = (k: EventKind) => setKinds((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : EVENT_KINDS.filter((x) => x === k || cur.includes(x))));

  const recentStart = xOf(2025, 'recent');

  return (
    <DemoFrame>
      <div className="hidden sm:block" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="group" aria-label="Timeline of the Hodge conjecture, 1924 to 2026">
          {scale === 'recent' && (
            <>
              <rect x={recentStart - 6} y={20} width={RIGHT - recentStart + 18} height={H - 40} rx={8} fill="rgba(34, 211, 238, 0.06)" />
              <text x={recentStart} y={34} fill={INK.accent} fontSize={11}>
                2025–2026, expanded
              </text>
              <line x1={recentStart - 14} x2={recentStart - 10} y1={AXIS_Y - 6} y2={AXIS_Y + 6} stroke={INK.axis} />
              <line x1={recentStart - 10} x2={recentStart - 6} y1={AXIS_Y - 6} y2={AXIS_Y + 6} stroke={INK.axis} />
            </>
          )}
          <line x1={LEFT} x2={RIGHT} y1={AXIS_Y} y2={AXIS_Y} stroke={INK.axis} strokeWidth={1.5} />
          {TICKS[scale].map((t) => {
            const x = xOf(t.year, scale);
            return (
              <g key={t.label}>
                <line x1={x} x2={x} y1={AXIS_Y - 4} y2={AXIS_Y + 4} stroke={INK.axis} />
                <text x={x} y={H - 8} fill={INK.muted} fontSize={11} textAnchor="middle">
                  {t.label}
                </text>
              </g>
            );
          })}
          {placed.map(({ event, x, dy }) => {
            const isSel = event.id === selected;
            const y = AXIS_Y + dy;
            const colour = KIND_COLOUR[event.kind];
            return (
              <g
                key={event.id}
                role="button"
                tabIndex={0}
                aria-label={`${formatDate(event.date, event.precision)}: ${event.title}`}
                aria-pressed={isSel}
                onClick={() => {
                  setPlaying(false);
                  setSelected(event.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPlaying(false);
                    setSelected(event.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <line x1={x} x2={x} y1={AXIS_Y} y2={y} stroke={colour} strokeOpacity={isSel ? 0.9 : 0.4} />
                <circle cx={x} cy={y} r={12} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={isSel ? 8 : 6}
                  fill={event.status === 'withdrawn' ? INK.background : colour}
                  stroke={isSel ? '#ffffff' : colour}
                  strokeWidth={isSel ? 2.5 : 1.5}
                  strokeDasharray={event.status === 'withdrawn' ? '2 2' : undefined}
                />
              </g>
            );
          })}
          {current &&
            (() => {
              const pl = placed.find((q) => q.event.id === current.id);
              if (!pl) return null;
              const y = AXIS_Y + pl.dy + (pl.dy < 0 ? -14 : 22);
              const anchor = pl.x < 140 ? 'start' : pl.x > W - 140 ? 'end' : 'middle';
              return (
                <text x={pl.x} y={y} fill="#ffffff" fontSize={12} fontWeight={600} textAnchor={anchor} pointerEvents="none">
                  {current.title}
                </text>
              );
            })()}
        </svg>
      </div>

      <ol className="max-h-[420px] space-y-1 overflow-y-auto p-3 sm:hidden" aria-label="Timeline of the Hodge conjecture, 1924 to 2026">
        {events.map((e) => {
          const isSel = e.id === selected;
          return (
            <li key={e.id} className="relative border-l pl-4" style={{ borderColor: INK.axis }}>
              <span
                aria-hidden
                className="absolute -left-[6px] top-2 h-[11px] w-[11px] rounded-full border"
                style={{ background: e.status === 'withdrawn' ? 'transparent' : KIND_COLOUR[e.kind], borderColor: KIND_COLOUR[e.kind] }}
              />
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setSelected(e.id);
                }}
                aria-pressed={isSel}
                className="w-full rounded px-2 py-1 text-left text-sm"
                style={{ background: isSel ? 'rgba(34, 211, 238, 0.15)' : 'transparent' }}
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
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary size="sm" onClick={play}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton size="sm" onClick={() => { setPlaying(false); step(-1); }} aria-label="Previous event">
            ← Previous
          </ActionButton>
          <ActionButton size="sm" onClick={() => { setPlaying(false); step(1); }} aria-label="Next event">
            Next →
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            {position >= 0 ? `${position + 1} of ${events.length}` : `${events.length} events`}
          </span>
          <OptionGroup
            className="hidden sm:flex"
            aria-label="Timeline scale"
            value={scale}
            onValueChange={setScale}
            options={[
              { value: 'century', label: 'Whole century' },
              { value: 'recent', label: 'Expand 2025–2026' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Kinds:</span>
          {EVENT_KINDS.map((k) => (
            <ToggleButton key={k} size="sm" pressed={kinds.includes(k)} onPressedChange={() => toggleKind(k)} aria-label={`Show ${KIND_LABEL[k]} events`}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLOUR[k] }} />
              {KIND_LABEL[k]}
            </ToggleButton>
          ))}
        </div>
        {events.length === 0 && <p className="text-xs text-muted-foreground">Every kind is switched off; turn one back on to see events.</p>}
        <DemoNote>
          Dots are coloured by kind; a hollow dashed dot is a claim that was later withdrawn. Where only the year (or month) is known the
          dot sits at its start. {EVENTS.length} events, the last on {formatDate(EVENTS[EVENTS.length - 1].date)}; recent items checked
          against their sources on {formatDate(AS_OF)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
