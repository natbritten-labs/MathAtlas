'use client';

import React, { useState } from 'react';
import { endless, member, upTo, type Drift, type EndlessFamily, type Ends } from '@/lib/measure-theory/lines';
import { Board, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, disc, fmt, label, line } from '../shared/kit';

const DRIFTS = [{ value: -1, label: 'moves down' }, { value: 0, label: 'stays put' }, { value: 1, label: 'moves up' }];
const write = (e: Ends) => `${e.hasFrom ? '[' : '('}${fmt(e.from, 2)}, ${fmt(e.to, 2)}${e.hasTo ? ']' : ')'}`;

export function EndlessUnions() {
  const [f, setF] = useState<EndlessFamily>({ a: 0.2, b: 0.8, step: 0.25, left: 1, right: -1, closed: true, join: 'union' });
  const [n, setN] = useState(8);
  const put = (p: Partial<EndlessFamily>) => setF((o) => ({ ...o, ...p }));
  const now = upTo(f, n);
  const end = endless(f);
  const nothing = now.to < now.from;
  const draw = ({ ctx, x, y }: Pen) => {
    const bar = (e: Ends, h: number, colour: string, w: number) => {
      if (e.to < e.from) return;
      line(ctx, x(e.from), y(h), x(e.to), y(h), colour, w);
      for (const [v, has] of [[e.from, e.hasFrom], [e.to, e.hasTo]] as const) {
        const r = w > 4 ? 6 : 3;
        disc(ctx, x(v), y(h), r, colour);
        if (!has) disc(ctx, x(v), y(h), r - 2, INK.background);
      }
    };
    for (const v of [f.a, f.b]) line(ctx, x(v), y(1), x(v), y(0), INK.muted, 1, [3, 4]);
    const shown = Math.min(n, 18);
    for (let k = 1; k <= shown; k++) {
      const [from, to] = member(f, k);
      bar({ from, to, hasFrom: f.closed, hasTo: f.closed }, 0.97 - (k - 1) * Math.min(0.09, 0.6 / shown), INK.outer, 2.5);
    }
    if (n > 18) label(ctx, `… and ${n - 18} more`, x(0.5), y(0.345), INK.dim, 'center');
    label(ctx, `${f.join} of the first ${n}`, x(0.5), y(0.27), INK.set, 'center');
    bar(now, 0.21, INK.set, 6);
    label(ctx, `${f.join} of all of them, without end`, x(0.5), y(0.12), INK.mass, 'center');
    bar(end, 0.05, INK.mass, 6);
  };
  const advice = f.join === 'union'
    ? f.closed ? 'Let an end move outwards to get something new.' : 'A union of open intervals is open, however many there are. Switch to closed intervals to get something new.'
    : f.closed ? 'An intersection of closed intervals is closed, however many there are. Switch to open intervals to get something new.' : 'Let an end move inwards to get something new.';
  const kind = (e: Ends) => (e.hasFrom && e.hasTo ? 'closed' : !e.hasFrom && !e.hasTo ? 'open' : 'half open');
  return (
    <DemoFrame>
      <Board view={[-0.1, 1.1, 0, 1]} height={400} margin={{ left: 12, right: 12, top: 10, bottom: 14 }} draw={draw} label="A family of intervals, with its union or intersection" />
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Union or intersection" value={f.join} onValueChange={(join) => put({ join })} options={[{ value: 'union', label: 'Union' }, { value: 'intersection', label: 'Intersection' }]} />
          <OptionGroup aria-label="Ends included" value={f.closed ? 'closed' : 'open'} onValueChange={(v) => put({ closed: v === 'closed' })} options={[{ value: 'closed', label: 'Closed intervals' }, { value: 'open', label: 'Open intervals' }]} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="text-xs text-muted-foreground">Lower end<OptionGroup aria-label="Lower end" className="mt-1" value={-f.left || 0} onValueChange={(v) => put({ left: (-v || 0) as Drift })} options={DRIFTS} /></div>
          <div className="text-xs text-muted-foreground">Upper end<OptionGroup aria-label="Upper end" className="mt-1" value={-f.right || 0} onValueChange={(v) => put({ right: (-v || 0) as Drift })} options={DRIFTS} /></div>
        </div>
        <LabeledSlider label="How many intervals" value={n} min={1} max={200} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={nothing ? 'empty' : write(now)} label={`the first ${n}`} />
          <DemoStat value={write(end)} label="all of them" />
        </div>
        <DemoCallout>
          {nothing
            ? 'The first intervals have already drifted apart, so nothing is common to them all.'
            : kind(end) === (f.closed ? 'closed' : 'open')
              ? `Every finite stage is ${kind(now)}, and so is the endless one. ${advice}`
              : `Every finite stage is ${kind(now)}. The endless one is ${kind(end)}: ${f.join === 'union' ? 'the ends creep towards a point that no interval ever reaches' : 'a point that lies in every interval of the family survives, though the intervals close in on it'}. That is why a sigma-algebra must allow endless lists.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
