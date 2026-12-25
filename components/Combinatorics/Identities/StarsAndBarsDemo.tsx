'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { binomial, full } from '@/lib/combinatorics/exact';
import { DemoCallout, INK, Stage, Words, clamp, several, tint } from '../shared/kit';

const NAMES = ['Ada', 'Ben', 'Cleo', 'Dev', 'Eve', 'Finn'];

/** Bars at slots 0…n: bar i stands after bars[i] sweets. All settings in dictionary order. */
function settings(n: number, k: number, everyone: boolean): number[][] {
  const out: number[][] = [];
  const grow = (row: number[]) => {
    if (row.length === k - 1) {
      if (!everyone || k === 1 || row[row.length - 1] < n) out.push(row);
      return;
    }
    const last = row.length ? row[row.length - 1] : 0;
    for (let v = everyone ? last + 1 : last; v <= n; v++) grow([...row, v]);
  };
  grow([]);
  return out;
}

/** Sharing out sweets that are all alike: every way is one row of stars and bars. */
export function StarsAndBarsDemo() {
  const [n, setN] = useState(9);
  const [k, setK] = useState(4);
  const [bars, setBars] = useState([3, 4, 7]);
  const [everyone, setEveryone] = useState(false);
  const all = useMemo(() => settings(n, k, everyone), [n, k, everyone]);
  const index = Math.max(0, all.findIndex((b) => b.join() === bars.join()));
  const shares = Array.from({ length: k }, (_, i) => (i === k - 1 ? n : bars[i]) - (i ? bars[i - 1] : 0));
  const width = useRef(640);
  const [drag, setDrag] = useState<number | null>(null);

  const place = (nn: number, kk: number, ev: boolean, old: number[]) => {
    const next = Array.from({ length: kk - 1 }, (_, i) => clamp(old[i] ?? nn, ev ? i + 1 : 0, ev ? nn - (kk - 1 - i) : nn));
    for (let i = 1; i < next.length; i++) next[i] = Math.max(next[i], next[i - 1] + (ev ? 1 : 0));
    for (let i = next.length - 2; i >= 0; i--) next[i] = Math.min(next[i], next[i + 1] - (ev ? 1 : 0));
    setBars(next);
  };
  const move = (i: number, v: number) => {
    const gap = everyone ? 1 : 0;
    const lo = (i ? bars[i - 1] : 0) + gap;
    const hi = (i < bars.length - 1 ? bars[i + 1] : n) - gap;
    setBars(bars.map((b, j) => (j === i ? clamp(v, lo, hi) : b)));
  };
  // Each sweet and each bar takes one cell of the row.
  const cells = n + k - 1;
  const cellOf = (i: number) => bars[i] + i;
  const geometry = (w: number) => {
    const cell = Math.min(46, (w - 20) / cells);
    return { cell, left: (w - cell * cells) / 2 };
  };
  const colourAt = (star: number) => bars.filter((b) => b <= star).length;
  return (
    <DemoFrame>
      <Stage<{ i: number }>
        height={246}
        pan
        label={`Row of ${n} sweets and ${k - 1} bars. ${NAMES.slice(0, k).map((m, i) => `${m} gets ${shares[i]}`).join(', ')}.`}
        drag={{
          start: (x, y) => {
            if (y > 110) return null;
            const { cell, left } = geometry(width.current);
            const c = (x - left) / cell - 0.5;
            const i = bars.map((_, j) => j).sort((a, b) => Math.abs(cellOf(a) - c) - Math.abs(cellOf(b) - c))[0];
            if (i === undefined || Math.abs(cellOf(i) - c) > 1) return null;
            setDrag(i);
            return { i };
          },
          move: (x, _y, s) => {
            const { cell, left } = geometry(width.current);
            move(s.i, Math.round((x - left) / cell - 0.5 - s.i));
          },
          end: () => setDrag(null),
        }}
      >
        {(w, h) => {
          width.current = w;
          const { cell, left } = geometry(w);
          const at = (c: number) => left + (c + 0.5) * cell;
          const r = Math.min(15, cell * 0.4);
          const bowl = w / k;
          return (
            <>
              {Array.from({ length: n }, (_, s) => {
                const who = colourAt(s);
                const cx = at(s + who);
                const star = Array.from({ length: 10 }, (_, j) => {
                  const a = -Math.PI / 2 + (Math.PI * j) / 5;
                  const q = j % 2 ? r * 0.5 : r;
                  return `${cx + q * Math.cos(a)},${58 + q * Math.sin(a)}`;
                });
                return <polygon key={s} points={star.join(' ')} fill={tint(who)} />;
              })}
              {bars.map((_, i) => (
                <g key={i} role="slider" tabIndex={0} aria-label={`Bar ${i + 1}, between ${NAMES[i]} and ${NAMES[i + 1]}`} aria-valuemin={0} aria-valuemax={n} aria-valuenow={bars[i]} data-keyboard-scope="" className="cursor-ew-resize focus-visible:outline-2 focus-visible:outline-yellow-300" onKeyDown={(e) => {
                  const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                  if (!by) return;
                  e.preventDefault();
                  move(i, bars[i] + by);
                }}>
                  <rect x={at(cellOf(i)) - cell / 2} y={22} width={cell} height={76} fill="transparent" />
                  <rect x={at(cellOf(i)) - 3} y={26} width={6} height={64} rx={3} fill={drag === i ? INK.point : INK.exact} />
                </g>
              ))}
              {Array.from({ length: k }, (_, i) => {
                const cx = (i + 0.5) * bowl;
                const per = Math.max(3, Math.min(5, Math.floor((bowl - 12) / 15)));
                return (
                  <g key={i}>
                    <path d={`M${cx - bowl * 0.4},${h - 84} Q${cx},${h + 22} ${cx + bowl * 0.4},${h - 84}`} fill={INK.panel} stroke={tint(i)} strokeWidth={2} />
                    {Array.from({ length: shares[i] }, (_, s) => {
                      const row = Math.floor(s / per);
                      const inRow = Math.min(per, shares[i] - row * per);
                      return <circle key={s} cx={cx + ((s % per) - (inRow - 1) / 2) * Math.min(16, (bowl * 0.7) / per)} cy={h - 48 - row * 15} r={Math.min(6.5, (bowl * 0.32) / per)} fill={tint(i)} />;
                    })}
                    <Words x={cx} y={h - 14} size={12} colour={tint(i)} bold>{`${NAMES[i]}: ${shares[i]}`}</Words>
                  </g>
                );
              })}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Sweets" value={n} min={1} max={14} onValueChange={(v) => { const ev = everyone && v >= k; setN(v); setEveryone(ev); place(v, k, ev, bars); }} />
          <LabeledSlider label="Children" value={k} min={2} max={6} onValueChange={(v) => { const ev = everyone && n >= v; setK(v); setEveryone(ev); place(n, v, ev, bars); }} />
        </div>
        <LabeledSlider label="All the ways, in order" displayValue={`${full(index + 1)} of ${full(all.length)}`} value={index} min={0} max={Math.max(0, all.length - 1)} disabled={all.length < 2} onValueChange={(v) => setBars(all[v])} />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={everyone} onPressedChange={(on) => { setEveryone(on); place(n, k, on, bars); }} disabled={n < k}>Everyone gets at least one</ToggleButton>
          <ActionButton onClick={() => setBars(all[(index + 1) % all.length])}>Next way</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(all.length)} label={everyone ? `ways, with nobody left out: C(${n - 1}, ${k - 1})` : `ways: C(${n + k - 1}, ${k - 1})`} />
          <DemoStat value={full(BigInt(k) ** BigInt(n))} label={`ways if every sweet were different: ${k}^{${n}}`} tone="cyan" />
        </div>
        <DemoCallout>
          {everyone
            ? `Nobody may be left out, so each bar goes into its own gap between two sweets. There are ${several(n - 1, 'gap')} and ${several(k - 1, 'bar')}: C(${n - 1}, ${k - 1}) = ${full(binomial(n - 1, k - 1))}.`
            : `The row has ${several(n + k - 1, 'place')}, and ${k - 1 === 1 ? 'one of them holds the bar' : `${k - 1} of them hold bars`}. Choosing the places for the bars settles everything: C(${n + k - 1}, ${k - 1}) = ${full(binomial(n + k - 1, k - 1))}.${shares.includes(0) ? ` Two bars side by side, or a bar at an end, mean that somebody gets nothing: here ${NAMES.slice(0, k).filter((_, i) => !shares[i]).join(', ').replace(/, (?=[^,]*$)/, ' and ')}.` : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
