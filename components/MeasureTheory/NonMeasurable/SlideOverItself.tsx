'use client';

import React, { useMemo, useState } from 'react';
import { fatPieces } from '@/lib/measure-theory/cantor';
import { common, merge, totalLength, type Span } from '@/lib/measure-theory/lines';
import { seeded } from '@/lib/measure-theory/random';
import { Board, axes, box, curve, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, fmt, label, line } from '../shared/kit';

const ROUND = 7;
const SHAPES = [{ value: 'fat', label: 'Fat Cantor set' }, { value: 'comb', label: 'Even comb' }, { value: 'random', label: 'Random crumbs' }, { value: 'block', label: 'One block' }];
function make(shape: string, m: number, teeth: number): Span[] {
  if (shape === 'fat') return fatPieces(m, ROUND);
  if (shape === 'block') return [[0, m]];
  if (shape === 'comb') return Array.from({ length: teeth }, (_, i) => [i / teeth, (i + m) / teeth]);
  // Crumbs of equal size, one at a random place in each of the equal cells.
  const rand = seeded(5);
  return merge(Array.from({ length: teeth }, (_, i) => { const at = (i + rand() * (1 - m)) / teeth; return [at, at + m / teeth]; }));
}
const slid = (s: readonly Span[], t: number): Span[] => s.map(([a, b]) => [a + t, b + t]);

export function SlideOverItself() {
  const [shape, setShape] = useState('fat');
  const [m, setM] = useState(0.4);
  const [teeth, setTeeth] = useState(12);
  const [t, setT] = useState(0.06);
  const A = useMemo(() => make(shape, m, teeth), [shape, m, teeth]);
  const size = totalLength(A);
  const graph = useMemo(() => Array.from({ length: 501 }, (_, i): [number, number] => [i / 1000, totalLength(common(A, slid(A, i / 1000)))]), [A]);
  const both = common(A, slid(A, t));
  const overlap = totalLength(both);
  const first = graph.find(([, v]) => v < 1e-9)?.[0];
  const rows = (pen: Pen) => {
    const { ctx, x, y } = pen;
    for (const [a, b] of A) box(pen, a, 2, b, 2.7, INK.set);
    for (const [a, b] of slid(A, t)) box(pen, a, 1, b, 1.7, INK.other);
    for (const [a, b] of both) box(pen, a, 0, b, 0.7, INK.mass);
    label(ctx, 'the set', x(0), y(2.84), INK.set);
    label(ctx, 'slid along', x(0), y(1.84), INK.other);
    label(ctx, 'points of both', x(0), y(0.84), INK.mass);
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 0.1, 0.2, 0.3, 0.4, 0.5], [0, 0.5, 1], { yName: 'length of the overlap', xName: 'distance slid' });
    curve(pen, graph, INK.mass, { base: 0, fill: 'rgba(45,212,191,0.15)' });
    line(pen.ctx, pen.x(t), pen.top, pen.x(t), pen.bottom, INK.other, 1.5, [4, 4]);
  };
  return (
    <DemoFrame>
      <Board view={[0, 1.5, 0, 3]} height={170} margin={{ left: 14, right: 14, top: 6, bottom: 2 }} draw={rows} label="A set, a slid copy of it, and what they have in common" handles={[{ id: 'slide', label: 'distance slid', x: t, y: 1.35, axis: 'x', colour: INK.other, step: 0.002, says: fmt(t, 3), onMove: (x) => setT(clamp(x, 0, 0.5)) }]} />
      <Board view={[0, 0.5, 0, 1]} height={210} margin={{ left: 32, right: 16, top: 28, bottom: 40 }} draw={chart} label="Overlap against distance" />
      <DemoControls>
        <OptionGroup aria-label="Set" value={shape} onValueChange={setShape} options={SHAPES} />
        <LabeledSlider label="Length of the set" displayValue={fmt(m, 2)} value={m} min={0.05} max={0.95} step={0.01} onValueChange={setM} />
        <LabeledSlider label="Number of crumbs" value={teeth} min={1} max={60} disabled={shape === 'fat' || shape === 'block'} onValueChange={setTeeth} />
        <LabeledSlider label="Distance slid" displayValue={fmt(t, 3)} value={t} min={0} max={0.5} step={0.001} onValueChange={setT} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(size, 3)} label={shape === 'fat' ? `length at round ${ROUND}` : 'length of the set'} />
          <DemoStat value={fmt(overlap, 3)} label="length of the overlap" />
          <DemoStat value={first === undefined ? 'never' : fmt(first, 3)} label="first slide, in steps of 0.001, with no overlap" />
        </div>
        <DemoCallout>
          {t === 0
            ? 'Not slid at all, the set overlaps itself fully. The graph leaves this height without a jump, so small slides keep most of the overlap.'
            : overlap > 1e-9
              ? `Slid by ${fmt(t, 3)}, the set still meets itself in a length of ${fmt(overlap, 3)}. So it contains two points exactly ${fmt(t, 3)} apart, and plenty of them.`
              : `At this distance the copies miss each other. But look at the graph near 0: it starts at ${fmt(size, 2)} and falls without a jump. However fine the crumbs, some stretch of small slides is safe.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
