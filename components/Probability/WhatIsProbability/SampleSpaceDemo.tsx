'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { DICE_EVENTS, diceEvent } from '@/lib/probability/chance';
import { mulberry32 } from '@/lib/probability/random';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The sample space of two dice: 36 equally likely outcomes. An event is any set of them. Pick a
 * named event or tap squares to build your own; its probability is the count over 36. Rolling
 * pairs drops counts into the squares, and the share landing in the event approaches the count.
 */

const key = (a: number, b: number) => (a - 1) * 6 + (b - 1);

export function SampleSpaceDemo() {
  const [eventId, setEventId] = useState('sum7');
  const [cells, setCells] = useState<boolean[]>(() => cellsFor('sum7'));
  const [hits, setHits] = useState<number[]>(() => new Array(36).fill(0));
  const seed = useRef(1);
  const rng = useRef(mulberry32(1));

  function cellsFor(id: string) {
    const ev = diceEvent(id);
    return Array.from({ length: 36 }, (_, i) => ev.test(1 + Math.floor(i / 6), 1 + (i % 6)));
  }

  const inEvent = cells.filter(Boolean).length;
  const total = hits.reduce((a, b) => a + b, 0);
  const eventHits = hits.reduce((s, h, i) => (cells[i] ? s + h : s), 0);
  const share = total ? eventHits / total : NaN;
  const custom = eventId === 'custom';

  const roll = (n: number) => {
    const next = hits.slice();
    for (let i = 0; i < n; i++) next[key(1 + Math.floor(rng.current() * 6), 1 + Math.floor(rng.current() * 6))]++;
    setHits(next);
  };

  const maxHit = Math.max(1, ...hits);
  const label = custom ? 'your event' : diceEvent(eventId).label.toLowerCase();

  const callout = useMemo(() => {
    if (inEvent === 0) return 'The empty event: no outcomes, probability 0. Tap squares to add outcomes to it.';
    if (inEvent === 36) return 'Every outcome: the whole sample space, probability 1. Something certainly happens.';
    let s = `${custom ? 'Your event' : `“${diceEvent(eventId).label}”`} contains ${inEvent} of the 36 outcomes, so its probability is ${inEvent}/36 = ${pct(inEvent / 36)}.`;
    if (total === 0) s += ' Roll some pairs to compare with what happens.';
    else if (total < 200) s += ` In ${int(total)} rolls it happened ${int(eventHits)} times, ${pct(share)}: still rough.`;
    else s += ` In ${int(total)} rolls it happened ${pct(share)} of the time, ${Math.abs(share - inEvent / 36) < 0.01 ? 'within a point of' : 'close to'} the count.`;
    return s;
  }, [inEvent, custom, eventId, total, eventHits, share]);

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="mx-auto max-w-md">
          <div className="mb-1 grid grid-cols-[1.5rem_repeat(6,1fr)] gap-1 text-center text-xs" style={{ color: INK.dim }}>
            <span />
            {[1, 2, 3, 4, 5, 6].map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
          {[1, 2, 3, 4, 5, 6].map((a) => (
            <div key={a} className="mb-1 grid grid-cols-[1.5rem_repeat(6,1fr)] gap-1">
              <span className="self-center text-center text-xs" style={{ color: INK.dim }}>
                {a}
              </span>
              {[1, 2, 3, 4, 5, 6].map((b) => {
                const i = key(a, b);
                const on = cells[i];
                return (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={on}
                    aria-label={`First die ${a}, second die ${b}${on ? ', in the event' : ''}`}
                    onClick={() => {
                      const next = cells.slice();
                      next[i] = !next[i];
                      setCells(next);
                      setEventId('custom');
                    }}
                    className="relative aspect-square rounded-md border text-xs font-mono"
                    style={{
                      borderColor: on ? INK.event : 'rgba(148,163,184,0.3)',
                      background: on ? 'rgba(52,211,153,0.22)' : 'rgba(255,255,255,0.03)',
                      color: INK.text,
                    }}
                  >
                    <span
                      className="absolute inset-x-0 bottom-0 rounded-b-md"
                      style={{ height: `${(100 * hits[i]) / maxHit}%`, background: INK.sim, opacity: 0.35 }}
                    />
                    <span className="relative">{hits[i] ? int(hits[i]) : `${a}${b}`}</span>
                  </button>
                );
              })}
            </div>
          ))}
          <p className="mt-2 text-center text-xs" style={{ color: INK.dim }}>
            Rows: first die. Columns: second die. Green squares are in {label}; amber fill shows how often each pair was rolled.
          </p>
        </div>
      </div>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Event
          <select
            className="mt-1 block w-full rounded-md border bg-background px-2 py-1 text-base sm:text-sm text-foreground"
            value={eventId}
            onChange={(e) => {
              const id = e.target.value;
              setEventId(id);
              if (id !== 'custom') setCells(cellsFor(id));
            }}
          >
            {DICE_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.label}
              </option>
            ))}
            <option value="custom">Your own (tap squares)</option>
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => roll(1)}>Roll a pair</ActionButton>
          <ActionButton onClick={() => roll(100)}>Roll 100 pairs</ActionButton>
          <ActionButton onClick={() => roll(10_000)}>Roll 10,000 pairs</ActionButton>
          <ActionButton
            onClick={() => {
              seed.current++;
              rng.current = mulberry32(seed.current);
              setHits(new Array(36).fill(0));
            }}
          >
            Clear rolls
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${inEvent}/36`} label="outcomes in the event" tone="emerald" />
          <DemoStat value={pct(inEvent / 36)} label="probability (count ÷ 36)" tone="cyan" />
          <DemoStat value={total ? pct(share) : '—'} label={`share of ${int(total)} rolls`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>The dice are told apart (first and second), which is what makes the 36 outcomes equally likely: a 3 and a 4 can arrive as 34 or 43.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
