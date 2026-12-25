'use client';

import React, { useMemo, useState } from 'react';
import { eventSpans } from '@/lib/measure-theory/chance';
import { common, totalLength } from '@/lib/measure-theory/lines';
import { Board, box, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, ToggleButton, disc, fmt, label, line } from '../shared/kit';

type D = readonly number[];
const heads = (d: D) => d.reduce((s, v) => s + v, 0);
const run = (d: D, k: number) => d.some((_, i) => i + k <= d.length && d.slice(i, i + k).every((v) => v === 1));
const EVENTS = {
  first: { name: 'toss 1 is heads', of: (d: D) => d[0] === 1 },
  third: { name: 'toss 3 is heads', of: (d: D) => d[2] === 1 },
  same: { name: 'tosses 1 and 2 agree', of: (d: D) => d[0] === d[1] },
  most: { name: 'more heads than tails', of: (d: D) => heads(d) > d.length / 2 },
  half: { name: 'exactly half are heads', of: (d: D) => 2 * heads(d) === d.length },
  even: { name: 'an even number of heads', of: (d: D) => heads(d) % 2 === 0 },
  run: { name: 'three heads in a row', of: (d: D) => run(d, 3) },
  apart: { name: 'no two heads in a row', of: (d: D) => !run(d, 2) },
};
type EventId = keyof typeof EVENTS;
const IDS = Object.keys(EVENTS) as EventId[];
const options = IDS.map((value) => ({ value, label: EVENTS[value].name }));

export function EventsOnALine() {
  const [a, setA] = useState<EventId>('first');
  const [b, setB] = useState<EventId>('same');
  const [n, setN] = useState(6);
  const [bits, setBits] = useState([1, 0, 1, 1, 0, 0, 1, 0, 1, 0]);
  const A = useMemo(() => eventSpans(n, EVENTS[a].of), [a, n]);
  const B = useMemo(() => eventSpans(n, EVENTS[b].of), [b, n]);
  const both = useMemo(() => common(A, B), [A, B]);
  const [pa, pb, pab] = [totalLength(A), totalLength(B), totalLength(both)];
  const independent = Math.abs(pab - pa * pb) < 1e-12;
  const point = bits.slice(0, n).reduce((s, v, i) => s + v * 2 ** -(i + 1), 0) + 2 ** -(n + 1);
  const draw = (pen: Pen) => {
    const rows = [[A, INK.outer, 'A'], [B, INK.other, 'B'], [both, INK.set, 'both']] as const;
    rows.forEach(([spans, colour, name], i) => {
      box(pen, 0, -i, 1, -i - 0.66, 'rgba(148,163,184,0.10)');
      for (const [x0, x1] of spans) box(pen, x0, -i, x1, -i - 0.66, colour);
      label(pen.ctx, name, pen.x(0) - 8, pen.y(-i - 0.33), colour, 'right');
    });
    for (let k = 0; k <= 8; k++) line(pen.ctx, pen.x(k / 8), pen.y(-2.8), pen.x(k / 8), pen.y(k % 4 ? -2.92 : -3), INK.axis, 1);
    line(pen.ctx, pen.x(point), pen.top - 8, pen.x(point), pen.bottom, INK.inner, 2);
    disc(pen.ctx, pen.x(point), pen.top - 8, 5, INK.inner);
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, -3.05, 0]} height={230} margin={{ left: 44, right: 16, top: 22, bottom: 10 }} draw={draw} label="Two events and their common part, as sets of points on a line" />
      <DemoControls>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">One run of tosses, the amber point. H is 1, T is 0.</p>
          <div className="flex flex-wrap gap-1">
            {bits.slice(0, n).map((v, i) => <ToggleButton key={i} pressed={v === 1} onPressedChange={(on) => setBits((o) => o.map((w, k) => (k === i ? Number(on) : w)))} aria-label={`toss ${i + 1}`} className="min-w-9 font-mono">{v ? 'H' : 'T'}</ToggleButton>)}
          </div>
        </div>
        <LabeledSlider label="Tosses" value={n} min={3} max={10} onValueChange={setN} />
        <div><p className="mb-1 text-xs text-muted-foreground">Event A</p><OptionGroup aria-label="Event A" value={a} onValueChange={setA} options={options} /></div>
        <div><p className="mb-1 text-xs text-muted-foreground">Event B</p><OptionGroup aria-label="Event B" value={b} onValueChange={setB} options={options} /></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(pa, 4)} label="length of A" />
          <DemoStat value={fmt(pb, 4)} label="length of B" />
          <DemoStat value={fmt(pab, 4)} label="length of both" />
          <DemoStat value={fmt(pa * pb, 4)} label="A times B" />
        </div>
        <DemoCallout>
          {a === b
            ? 'You chose the same event twice. Pick two different ones to compare them.'
            : pa === 0 || pb === 0
              ? `With ${n} tosses the heads can never be exactly half, so that event is the empty set, of length 0. Choose an even number of tosses.`
            : independent
              ? `The common part is exactly as long as the two lengths multiplied, so A and B are independent. Set B fills the same share of A as it does of the whole line.`
              : `The lengths multiplied give ${fmt(pa * pb, 4)}, but the common part has length ${fmt(pab, 4)}. Knowing that A happened makes B ${pab > pa * pb ? 'more' : 'less'} likely.`}{' '}
          The amber run lies in {EVENTS[a].of(bits.slice(0, n)) ? (EVENTS[b].of(bits.slice(0, n)) ? 'both' : 'A only') : EVENTS[b].of(bits.slice(0, n)) ? 'B only' : 'neither'}.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
