'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import {
  FIRST_YEAR,
  LANES,
  LAST_YEAR,
  STATUSES,
  STATUS_LABEL,
  TIMELINE,
  VERIFIED_ON,
  countsByLane,
  knownBy,
  type Lane,
  type TimelineEntry,
} from '@/lib/pnp/state-of-play';
import { INK } from '../shared/canvas';
import { LANE_INK, LessonLink, PANEL_STYLE, SourceLink, StatusGlyph, StatusTag, statusShape, useWidth } from './shared';

/**
 * Seventy years of P versus NP on one strip: six lanes, one mark per result,
 * the shape of the mark giving its status. Drag across the strip (or use the
 * slider) to move the present; everything later fades, and the counts show
 * what was known by then.
 */

const AXIS_START = 1954;
const AXIS_END = 2028;
const ROW = 40;
const TOP = 10;
const AXIS_HEIGHT = 24;
const STRIP_HEIGHT = TOP + LANES.length * ROW + AXIS_HEIGHT;
const PLAY_INTERVAL_MS = 140;

const ERAS: { until: number; title: string; text: string }[] = [
  {
    until: 1970,
    title: 'Before the question',
    text: 'Efficient has just been given a meaning, polynomial time, and Gödel’s letter sits unread in an archive. Nobody has yet said that thousands of search problems are one problem.',
  },
  {
    until: 1984,
    title: 'A new question, and early confidence',
    text: 'NP-completeness spreads through every corner of computing within a few years. The first barrier arrives almost at once, but the problem is young and many expect it to fall soon.',
  },
  {
    until: 1993,
    title: 'The circuit years',
    text: 'Lower bounds for restricted circuits arrive one after another, and it looks as if the restrictions can be peeled away. Meanwhile randomness and interaction turn out to be far more powerful than anyone guessed.',
  },
  {
    until: 2010,
    title: 'The barriers close in',
    text: 'Natural proofs explain why the circuit programme stalled, and algebrisation later does the same for the techniques that beat relativisation. The problem becomes a prize problem.',
  },
  {
    until: Infinity,
    title: 'Indirect approaches',
    text: 'Progress comes sideways: lower bounds made out of algorithms, the hardness of measuring hardness, bounds for classes far above NP. In 2026 three old questions beside this one received Lean proofs, not yet refereed: the exponent of 3-SAT, unique games and arithmetic circuits. None of them settles P versus NP.',
  },
];

function entryYears(entry: TimelineEntry): string {
  return entry.endYear ? `${entry.year}–${String(entry.endYear).slice(2)}` : String(entry.year);
}

export function FiftyYears() {
  const [year, setYear] = useState(LAST_YEAR);
  const [selectedId, setSelectedId] = useState('vp-vnp');
  const [hidden, setHidden] = useState<ReadonlySet<Lane>>(new Set());
  const [playing, setPlaying] = useState(false);
  const [wrapRef, width] = useWidth<HTMLDivElement>(640);
  const dragging = useRef(false);

  const lanes = useMemo(() => LANES.filter((lane) => !hidden.has(lane.id)), [hidden]);
  const entries = useMemo(() => TIMELINE.filter((e) => !hidden.has(e.lane)), [hidden]);
  const selected = TIMELINE.find((e) => e.id === selectedId) ?? TIMELINE[0];
  const counts = countsByLane(year);
  const known = knownBy(year, entries);
  const era = ERAS.find((e) => year <= e.until) ?? ERAS[ERAS.length - 1];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setYear((y) => {
        if (y >= LAST_YEAR) {
          setPlaying(false);
          return y;
        }
        return y + 1;
      });
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [playing]);

  // ---- strip geometry ------------------------------------------------------
  const padLeft = 12;
  const padRight = 12;
  const xOf = (y: number) => padLeft + ((y - AXIS_START) / (AXIS_END - AXIS_START)) * (width - padLeft - padRight);
  const yearAt = (x: number) => Math.round(AXIS_START + ((x - padLeft) / (width - padLeft - padRight)) * (AXIS_END - AXIS_START));
  const stripHeight = TOP + lanes.length * ROW + AXIS_HEIGHT;

  const marks = useMemo(() => {
    // Entries of one lane in the same year are stacked a little apart.
    const seen = new Map<string, number>();
    return entries.map((entry) => {
      const lane = lanes.findIndex((l) => l.id === entry.lane);
      const key = `${entry.lane}:${entry.year}`;
      const nth = seen.get(key) ?? 0;
      seen.set(key, nth + 1);
      return { entry, lane, nth, key };
    }).map(({ entry, lane, nth, key }) => {
      const n = seen.get(key)!;
      return { entry, lane, offset: n === 1 ? 0 : (nth - (n - 1) / 2) * (n === 2 ? 16 : 26 / (n - 1)) };
    });
  }, [entries, lanes]);

  const markPos = (m: (typeof marks)[number]) => ({ x: xOf(m.entry.year), y: TOP + m.lane * ROW + ROW / 2 + m.offset });

  const pick = (event: React.PointerEvent<SVGSVGElement>, start: boolean) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (start) {
      let best: { id: string; d: number } | null = null;
      for (const m of marks) {
        const p = markPos(m);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < 13 && (!best || d < best.d)) best = { id: m.entry.id, d };
      }
      if (best) {
        const entry = TIMELINE.find((e) => e.id === best!.id)!;
        setSelectedId(entry.id);
        if (entry.year > year) setYear(entry.year);
        return;
      }
      dragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (dragging.current) {
      setPlaying(false);
      setYear(Math.min(LAST_YEAR, Math.max(FIRST_YEAR - 1, yearAt(x))));
    }
  };

  const tickStep = width < 480 ? 20 : 10;
  const ticks: number[] = [];
  for (let t = 1960; t <= 2020; t += tickStep) ticks.push(t);

  const toggleLane = (lane: Lane) => {
    const next = new Set(hidden);
    if (next.has(lane)) next.delete(lane);
    else if (next.size < LANES.length - 1) next.add(lane);
    setHidden(next);
  };

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background, color: INK.text }}>
        {/* The strip */}
        <div ref={wrapRef} className="w-full">
          <svg
            width={width}
            height={stripHeight}
            className="block touch-none select-none"
            style={{ cursor: 'ew-resize', maxHeight: STRIP_HEIGHT }}
            role="img"
            aria-label={`Timeline from ${FIRST_YEAR} to ${LAST_YEAR} in ${lanes.length} lanes. The present is set to ${year}; ${known.length} of ${entries.length} entries had happened by then.`}
            onPointerDown={(e) => pick(e, true)}
            onPointerMove={(e) => pick(e, false)}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          >
            {/* the future, shaded */}
            <rect x={xOf(year + 0.5)} y={0} width={Math.max(0, width - xOf(year + 0.5))} height={stripHeight - AXIS_HEIGHT} fill="rgba(148,163,184,0.07)" />
            {lanes.map((lane, i) => (
              <g key={lane.id}>
                <line x1={padLeft} x2={width - padRight} y1={TOP + i * ROW + ROW / 2} y2={TOP + i * ROW + ROW / 2} stroke={LANE_INK[lane.id]} strokeOpacity={0.28} strokeWidth={1} />
                <text x={padLeft} y={TOP + i * ROW + 9} fontSize={10} fill={LANE_INK[lane.id]} fillOpacity={0.9}>
                  {lane.name}
                </text>
              </g>
            ))}
            {ticks.map((t) => (
              <g key={t}>
                <line x1={xOf(t)} x2={xOf(t)} y1={TOP} y2={stripHeight - AXIS_HEIGHT} stroke={INK.grid} strokeWidth={1} />
                <text x={xOf(t)} y={stripHeight - 8} fontSize={10} textAnchor="middle" fill={INK.dim}>
                  {t}
                </text>
              </g>
            ))}
            {marks.map((m) => {
              const p = markPos(m);
              const future = m.entry.year > year;
              const isSelected = m.entry.id === selected.id;
              return (
                <g key={m.entry.id} opacity={future ? 0.22 : 1}>
                  {m.entry.endYear && <line x1={p.x} x2={xOf(m.entry.endYear)} y1={p.y} y2={p.y} stroke={LANE_INK[m.entry.lane]} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.7} />}
                  {isSelected && <circle cx={p.x} cy={p.y} r={10.5} fill="none" stroke={INK.accent} strokeWidth={2} />}
                  {statusShape(m.entry.status, p.x, p.y, 6)}
                </g>
              );
            })}
            {/* the present */}
            <line x1={xOf(year + 0.5)} x2={xOf(year + 0.5)} y1={0} y2={stripHeight - AXIS_HEIGHT + 4} stroke={INK.accent} strokeWidth={2} />
            <text x={Math.min(width - 22, Math.max(22, xOf(year + 0.5)))} y={stripHeight - 8} fontSize={11} fontWeight={700} textAnchor="middle" fill={INK.accent} stroke={INK.background} strokeWidth={4} paintOrder="stroke">
              {year}
            </text>
          </svg>
        </div>

        {/* What was known by then */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-live="polite">
          {LANES.map((lane) => {
            const total = TIMELINE.filter((e) => e.lane === lane.id).length;
            const off = hidden.has(lane.id);
            return (
              <div key={lane.id} className="rounded-lg border border-white/10 p-2" style={{ ...PANEL_STYLE, opacity: off ? 0.4 : 1 }}>
                <div className="font-mono text-base font-bold tabular-nums" style={{ color: LANE_INK[lane.id] }}>
                  {counts[lane.id]}
                  <span className="text-[11px] font-normal" style={{ color: INK.dim }}>
                    {' '}
                    of {total}
                  </span>
                </div>
                <div className="text-[10px] leading-tight" style={{ color: INK.dim }}>
                  {lane.name} by {year}
                </div>
              </div>
            );
          })}
        </div>

        {/* The selected entry */}
        <div className="rounded-lg border p-3" style={{ ...PANEL_STYLE, borderColor: LANE_INK[selected.lane] }} aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <div className="text-sm font-semibold" style={{ color: LANE_INK[selected.lane] }}>
              <span className="font-mono">{entryYears(selected)}</span> · {selected.title}
            </div>
            <StatusTag status={selected.status} />
          </div>
          <div className="mt-0.5 text-[11px]" style={{ color: INK.dim }}>
            {selected.people}
          </div>
          <p className="mt-2 text-xs leading-5">{selected.statement}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] leading-5" style={{ color: INK.dim }}>
            <span>
              Source: <SourceLink href={selected.source}>{selected.sourceLabel}</SourceLink>
            </span>
            {selected.lesson && <LessonLink lesson={selected.lesson} prefix={selected.lesson.startsWith('/') ? 'The full story:' : 'Run it in'} />}
          </div>
        </div>

        {/* Every entry, lane by lane */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lanes.map((lane) => (
            <div key={lane.id} className="rounded-lg border border-white/10 p-2" style={PANEL_STYLE}>
              <div className="px-1 text-xs font-semibold" style={{ color: LANE_INK[lane.id] }}>
                {lane.name}
              </div>
              <div className="px-1 pb-1 text-[10px]" style={{ color: INK.dim }}>
                {lane.blurb}
              </div>
              <ul className="space-y-0.5">
                {TIMELINE.filter((e) => e.lane === lane.id).map((entry) => {
                  const future = entry.year > year;
                  const isSelected = entry.id === selected.id;
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedId(entry.id);
                          if (entry.year > year) setYear(entry.year);
                        }}
                        className="flex w-full items-start gap-2 rounded px-1 py-1 text-left text-xs leading-4 transition-colors hover:bg-white/5"
                        style={{ background: isSelected ? INK.accentSoft : undefined, opacity: future ? 0.4 : 1 }}
                      >
                        <span className="mt-px">
                          <StatusGlyph status={entry.status} />
                        </span>
                        <span className="w-12 shrink-0 font-mono text-[11px]" style={{ color: INK.dim }}>
                          {entryYears(entry)}
                        </span>
                        <span>{entry.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && year >= LAST_YEAR) setYear(FIRST_YEAR - 1);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setYear(Math.min(LAST_YEAR, year + 1));
            }}
            disabled={year >= LAST_YEAR}
          >
            Step a year
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setYear(LAST_YEAR);
              setHidden(new Set());
              setSelectedId('eth-claims');
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider
          label="The present"
          value={year}
          displayValue={String(year)}
          min={FIRST_YEAR - 1}
          max={LAST_YEAR}
          step={1}
          onValueChange={(v) => {
            setPlaying(false);
            setYear(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Lanes shown</span>
          {LANES.map((lane) => (
            <ToggleButton key={lane.id} size="sm" pressed={!hidden.has(lane.id)} onPressedChange={() => toggleLane(lane.id)}>
              {lane.name}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${known.length} of ${entries.length}`} label={`entries that had happened by ${year}`} tone="indigo" />
          <DemoStat value={known.filter((e) => e.status === 'proved').length} label="of them proved and published" tone="emerald" />
          <DemoStat value={known.filter((e) => e.status === 'preprint' || e.status === 'lean-checked').length} label="preprints and Lean proofs, not yet refereed" tone="amber" />
          <DemoStat value={known.filter((e) => e.status === 'not-accepted').length} label="claimed proofs not accepted" tone="rose" />
        </div>
        <DemoCallout tone="indigo">
          <strong>
            {year}: {era.title}.
          </strong>{' '}
          {era.text}
        </DemoCallout>
        <DemoNote>
          Drag across the strip or tap a mark. Shapes give the status:{' '}
          {STATUSES.filter((s) => TIMELINE.some((e) => e.status === s)).map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && ' · '}
              <StatusGlyph status={s} size={12} />
              {'\u00a0'}
              {STATUS_LABEL[s].replace(/^(?!Lean)./, (c) => c.toLowerCase())}
            </React.Fragment>
          ))}
          . A result is placed at the year it was announced. This is a selection of {TIMELINE.length} entries from thousands of papers,
          and other choices were possible; every entry links to its source, last checked on {VERIFIED_ON}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
