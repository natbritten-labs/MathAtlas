'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { IUT_EVENTS, SIDE_LABELS, type Side } from '@/lib/abc/iut';

/**
 * Fourteen years of the inter-universal Teichmüller dispute on one line. Select an event to read
 * it with its source; switch the parties on and off.
 */

const SIDE_COLOURS: Record<Side, string> = {
  kyoto: '#fbbf24',
  critics: '#38bdf8',
  independent: '#94a3b8',
  lana: '#a78bfa',
};

const START = 2012;
const END = 2027;

function yearOf(date: string): number {
  const [y, m = '6', d = '15'] = date.split('-');
  return Number(y) + (Number(m) - 1) / 12 + (Number(d) - 1) / 365;
}

export function IutTimeline() {
  const [shown, setShown] = useState<Record<Side, boolean>>({ kyoto: true, critics: true, independent: true, lana: true });
  const [index, setIndex] = useState(IUT_EVENTS.length - 1);
  const visible = IUT_EVENTS.map((e, i) => ({ e, i })).filter(({ e }) => shown[e.side]);
  const current = IUT_EVENTS[index];
  const step = (dir: 1 | -1) => {
    const pos = visible.findIndex((v) => v.i === index);
    const next = visible[Math.max(0, Math.min(visible.length - 1, (pos < 0 ? 0 : pos) + dir))];
    if (next) setIndex(next.i);
  };

  const W = 720;
  const H = 120;
  const x = (y: number) => 30 + ((y - START) / (END - START)) * (W - 60);
  // Stagger labels to avoid collisions.
  const rows = [26, 52, 78];

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SIDE_LABELS) as Side[]).map((s) => (
            <ToggleButton key={s} pressed={shown[s]} onPressedChange={(p) => setShown((prev) => ({ ...prev, [s]: p }))}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: SIDE_COLOURS[s] }} />
              {SIDE_LABELS[s]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex gap-2">
          <ActionButton onClick={() => step(-1)}>Earlier</ActionButton>
          <ActionButton onClick={() => step(1)}>Later</ActionButton>
        </div>
      </DemoControls>
      <div className="overflow-x-auto p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[560px]" role="img" aria-label="Timeline of the inter-universal Teichmüller theory dispute, 2012 to 2026">
          <rect x="0" y="0" width={W} height={H} rx="8" fill="#0a0a1a" />
          <line x1={x(START)} x2={x(END)} y1={96} y2={96} stroke="rgba(148,163,184,0.5)" />
          {Array.from({ length: END - START }, (_, k) => START + k).map((y) => (
            <g key={y}>
              <line x1={x(y)} x2={x(y)} y1={92} y2={100} stroke="rgba(148,163,184,0.5)" />
              {(y - START) % 2 === 0 && (
                <text x={x(y)} y={114} fill="rgba(226,232,240,0.55)" fontSize="11" textAnchor="middle">
                  {y}
                </text>
              )}
            </g>
          ))}
          {visible.map(({ e, i }, k) => {
            const cx = x(yearOf(e.date));
            const cy = rows[k % rows.length];
            const selected = i === index;
            return (
              <g key={e.date + e.title} onClick={() => setIndex(i)} style={{ cursor: 'pointer' }}>
                <line x1={cx} x2={cx} y1={cy + 6} y2={96} stroke={SIDE_COLOURS[e.side]} strokeOpacity={0.5} />
                <circle cx={cx} cy={cy} r={selected ? 8 : 5.5} fill={SIDE_COLOURS[e.side]} stroke={selected ? '#fff' : 'none'} strokeWidth={2} />
                <title>{`${e.date}: ${e.title}`}</title>
              </g>
            );
          })}
        </svg>
        <div className="mt-3 rounded-lg border p-3">
          <div className="text-xs text-muted-foreground">
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: SIDE_COLOURS[current.side] }} />
            {current.date} · {SIDE_LABELS[current.side]}
          </div>
          <div className="mt-1 font-semibold text-foreground">{current.title}</div>
          <p className="mt-1 text-sm text-foreground/80">{current.text}</p>
          <p className="mt-2 text-xs text-muted-foreground">Source: {current.source}</p>
        </div>
      </div>
      <DemoControls>
        <TimelineCallout index={index} visibleCount={visible.length} />
        <DemoNote>
          Dates are given to the month where the sources give only the month. Colours mark who acted, not who is right: amber for Mochizuki and RIMS, sky for
          Scholze and Stix, violet for Project LANA, grey for others.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TimelineCallout({ index, visibleCount }: { index: number; visibleCount: number }) {
  const e = IUT_EVENTS[index];
  if (visibleCount === 0) return <DemoCallout>Switch at least one party back on to see its events.</DemoCallout>;
  const years = (yearOf(e.date) - 2012.6).toFixed(1);
  let line: string;
  if (e.date.startsWith('2012')) line = 'The claim starts here. Everything after is the attempt to check it.';
  else if (e.side === 'critics') line = 'This is the objection that still frames the debate: the step from Theorem 3.11 to Corollary 3.12.';
  else if (e.date.startsWith('2020') || e.date.startsWith('2021')) line = 'Publication in a refereed journal usually ends a debate. Here it did not: the critics said the published version left the step to Corollary 3.12 unrepaired, and the journal is edited at Mochizuki’s own institute, with Mochizuki as chief editor (he recused himself).';
  else if (e.side === 'lana') line = 'For the first time both sides are discussing the disputed step in a shared formal language, Lean, though the Lean code so far still contains many black boxes.';
  else line = 'Outside the two camps, attempts to explain, reformulate or test the theory continue.';
  return (
    <DemoCallout tone="violet">
      {e.date.startsWith('2012') ? `${e.title}. ${line}` : `${e.title}, about ${years} years after the preprints. ${line}`}
    </DemoCallout>
  );
}
