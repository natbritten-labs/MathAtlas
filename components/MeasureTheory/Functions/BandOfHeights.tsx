'use client';

import React, { useMemo, useState } from 'react';
import { readFormula } from '@/lib/functions/formula';
import { preimage } from '@/lib/measure-theory/functions';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, TextBox, fmt, intervals, label } from '../shared/kit';

const PRESETS = [
  { value: '0.5+0.4*sin(9*x)', label: 'Waves' },
  { value: 'x', label: 'Slope' },
  { value: '0.5+0.45*sin(1/(x+0.02))', label: 'Wild near 0' },
  { value: '4*x*(1-x)', label: 'Arch' },
];
const CELLS = 1200;

export function BandOfHeights() {
  const [text, setText] = useState(PRESETS[0].value);
  const [ends, setEnds] = useState([0.55, 0.8]);
  const [lo, hi] = [Math.min(...ends), Math.max(...ends)];
  const read = useMemo(() => readFormula(text), [text]);
  const pts = useMemo(() => (read.f ? Array.from({ length: CELLS + 1 }, (_, i): [number, number] => [i / CELLS, read.f(i / CELLS)]) : []), [read]);
  const spans = useMemo(() => (read.f ? preimage(read.f, lo, hi, CELLS) : []), [read, lo, hi]);
  const length = spans.reduce((s, [a, b]) => s + b - a, 0);
  const missing = pts.some(([, y]) => !Number.isFinite(y));
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'f(x)' });
    box(pen, 0, lo, 1, hi, INK.outerSoft);
    for (const [a, b] of spans) {
      box(pen, a, -0.2, b, hi, 'rgba(45,212,191,0.13)');
      box(pen, a, -0.21, b, -0.14, INK.mass);
    }
    inside(pen, () => {
      let run: [number, number][] = [];
      for (const p of [...pts, [NaN, NaN] as [number, number]]) {
        if (Number.isFinite(p[1])) run.push(p);
        else {
          curve(pen, run, INK.set, { width: 2.5 });
          run = [];
        }
      }
    });
    label(ctx, 'where f lands in the band', x(0), y(-0.27), INK.mass);
  };
  return (
    <DemoFrame>
      <Board
        view={[0, 1, -0.32, 1.12]}
        height={380}
        margin={{ left: 34, right: 26, top: 30, bottom: 24 }}
        draw={draw}
        label="A graph, a band of heights, and the points that the function sends into the band"
        handles={ends.map((v, i) => ({ id: `edge${i}`, label: `edge ${i + 1} of the band`, x: 1, y: v, axis: 'y' as const, colour: INK.outer, step: 0.01, says: fmt(v, 2), onMove: (_: number, y: number) => setEnds((o) => o.map((e, k) => (k === i ? Math.max(-0.1, Math.min(1.1, y)) : e))) }))}
      />
      <DemoControls>
        <OptionGroup aria-label="Function" value={text} onValueChange={setText} options={PRESETS} />
        <TextBox label="f(x), for x from 0 to 1" value={text} onChange={setText} error={read.error} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(lo, 2)} to ${fmt(hi, 2)}`} label="band of heights, without its upper edge" />
          <DemoStat value={spans.length} label={spans.length === 1 ? 'interval found' : 'intervals found'} />
          <DemoStat value={fmt(length, 4)} label="their total length" />
        </div>
        <DemoCallout>
          {read.error
            ? 'Type a formula in x to go on.'
            : `${spans.length === 0 ? 'The function never lands in this band. The empty set is an answer too, with length 0.' : `The function lands in the band on ${intervals(spans.length)}, of total length ${fmt(length, 3)}. A union of intervals can be measured, so this band causes no trouble.`}${missing ? ' Where the formula has no value, nothing is counted.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
