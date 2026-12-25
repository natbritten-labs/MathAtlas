'use client';

import React, { useMemo, useState } from 'react';
import { badCut, outerMeasure, passing } from '@/lib/measure-theory/families';
import { Board, box, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, clamp, disc, fmt, label } from '../shared/kit';

const TOP = 3;
const OFF = 3.3;
const N = 3;
/** Prices of the seven non-empty tiles, by mask; OFF means not for sale. */
const LISTS: Record<string, { name: string; prices: number[] }> = {
  bulk: { name: 'Bulk discount', prices: [0, 1, 1, 1.2, OFF, OFF, OFF, 2] },
  fair: { name: 'Fair prices', prices: [0, 0.5, 1, 1.5, 1.2, 1.7, 2.2, 2.7] },
  one: { name: 'One big tile', prices: [0, OFF, OFF, OFF, OFF, OFF, OFF, 1] },
  pair: { name: 'A pair and a single', prices: [0, OFF, OFF, 1, 0.8, OFF, OFF, 2.5] },
};
const name = (s: number) => (s ? `{${[1, 2, 3].filter((i) => (s >> (i - 1)) & 1).join(', ')}}` : '∅');

export function PriceList() {
  const [list, setList] = useState('bulk');
  const [prices, setPrices] = useState(LISTS.bulk.prices);
  const [E, setE] = useState(1);
  const outer = useMemo(() => outerMeasure(N, new Map(prices.flatMap((p, s) => (s && p <= TOP ? [[s, p] as [number, number]] : [])))), [prices]);
  const good = passing(outer);
  const bad = badCut(outer, E);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    for (let v = 0; v <= TOP; v++) {
      box(pen, 0, v, 8, v, null, INK.grid);
      label(ctx, String(v), x(0) - 6, y(v), INK.dim, 'right');
    }
    label(ctx, 'cost', x(0) - 20, y(TOP) - 20, INK.text);
    label(ctx, 'not for sale', x(8), y(OFF) - 11, INK.dim, 'right');
    box(pen, 0, OFF, 8, OFF, null, 'rgba(167,139,250,0.35)');
    for (let s = 0; s < 8; s++) {
      const ok = good.includes(s);
      if (s === E) box(pen, s + 0.04, 0, s + 0.96, OFF + 0.1, 'rgba(251,191,36,0.13)', INK.inner);
      const high = outer[s] > TOP;
      box(pen, s + 0.2, 0, s + 0.8, high ? OFF : outer[s], ok ? INK.mass : INK.outerSoft, ok ? INK.mass : INK.outer);
      if (high) label(ctx, fmt(outer[s], 1), x(s + 0.5), y(0.2), ok ? INK.background : INK.text, 'center', '600 12px ui-sans-serif, system-ui, sans-serif');
      const [X, Y] = [x(s + 0.5), y(0) + 24];
      // The points of the set, as a small triangle.
      [[0, -9], [-9, 7], [9, 7]].forEach(([dx, dy], i) => disc(ctx, X + dx, Y + dy, (s >> i) & 1 ? 5 : 2, (s >> i) & 1 ? INK.set : INK.muted));
      label(ctx, ok ? 'passes' : 'fails', X, Y + 26, ok ? INK.mass : INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
    }
  };
  return (
    <DemoFrame>
      <Board
        view={[0, 8, 0, 3.4]}
        height={380}
        margin={{ left: 30, right: 10, top: 34, bottom: 62 }}
        draw={draw}
        label="Prices of tiles, and the cheapest cost of covering each set"
        onTap={(x) => setE(clamp(Math.floor(x), 0, 7))}
        cursorStep={1 / 8}
        handles={prices.flatMap((p, s) => (s ? [{ id: `price${s}`, label: `price of the tile ${name(s)}`, x: s + 0.5, y: Math.min(p, OFF), axis: 'y' as const, colour: INK.other, step: 0.1, says: p > TOP ? 'not for sale' : fmt(p, 1), onMove: (_: number, v: number) => setPrices((old) => old.map((o, k) => (k === s ? (v > TOP + 0.12 ? OFF : clamp(Math.round(v * 10) / 10, 0, TOP)) : o))) }] : []))}
      />
      <DemoControls>
        <OptionGroup aria-label="Price list" value={list} onValueChange={(k) => (setList(k), setPrices(LISTS[k].prices))} options={Object.entries(LISTS).map(([value, l]) => ({ value, label: l.name }))} />
        <OptionGroup aria-label="Set to test" value={E} onValueChange={setE} options={Array.from({ length: 8 }, (_, s) => ({ value: s, label: name(s) }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(outer[E], 1)} label={`cheapest cover of ${name(E)}`} />
          <DemoStat value={good.length} label="sets that pass" />
          <DemoStat value={bad ? fmt(bad.excess, 1) : '0.0'} label="overcharge at the worst cut" />
        </div>
        <DemoCallout>
          {!Number.isFinite(outer[7])
            ? 'Some points can no longer be covered at any price, so their sets have infinite cost. Only test sets with a finite cost are used below. '
            : ''}
          {bad
            ? `${name(E)} fails. It cuts the test set ${name(bad.test)} into ${name(bad.test & E)} and ${name(bad.test & ~E)}, which cost ${fmt(outer[bad.test & E], 1)} and ${fmt(outer[bad.test & ~E], 1)} apart, but only ${fmt(outer[bad.test], 1)} together.`
            : E === 0 || E === 7
              ? `${name(E)} passes, as the empty set and the whole always do: they cut nothing.`
              : `${name(E)} passes. Whatever set it cuts in two, the two costs add up to the cost of the whole.`}{' '}
          {good.length === 8 ? 'Every set passes, so the costs simply add up: cost is a measure on all eight sets.' : `On the ${good.length} sets that pass, cost is a true measure.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
