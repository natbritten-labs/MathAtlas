'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Board, axes, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, fmt, line, useSimLoop, useStill } from '../shared/kit';

const N = 96;
const wave = (i: number) => clamp(0.45 + 0.28 * Math.sin(i / 6) + 0.2 * Math.sin(i / 2.3 + 1), 0, 1);
const SHAPES: { name: string; f: (i: number) => number }[] = [
  { name: 'Waves', f: wave },
  { name: 'Two towers', f: (i) => (Math.abs(i - 24) < 8 ? 0.9 : Math.abs(i - 68) < 12 ? 0.6 : 0.12) },
  { name: 'Flat', f: () => 0.5 },
];

export function PourIntoOrder() {
  const [heights, setHeights] = useState(() => Array.from({ length: N }, (_, i) => wave(i)));
  const [percent, setPercent] = useState(0);
  const [moving, setMoving] = useState(false);
  const [t, setT] = useState(0.5);
  const brush = useRef<[number, number] | null>(null);
  const goal = useRef(100);
  const still = useStill();
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    const next = goal.current > percent ? Math.min(100, percent + 45 * dt) : Math.max(0, percent - 45 * dt);
    setPercent(next);
    if (next === goal.current) setMoving(false);
  }, moving, holder);
  /** Place of each column once they stand in order of height. */
  const rank = useMemo(() => {
    const out = Array<number>(N);
    heights.map((h, i) => [h, i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]).forEach(([, i], k) => (out[i] = k));
    return out;
  }, [heights]);
  const e = (percent / 100) ** 2 * (3 - 2 * (percent / 100));
  const paint = (x: number, y: number, first: boolean) => {
    setMoving(false);
    setPercent(0);
    const [i, h] = [clamp(Math.floor(x * N), 0, N - 1), clamp(y, 0, 1)];
    const [i0, h0] = first || !brush.current ? [i, h] : brush.current;
    brush.current = [i, h];
    setHeights((old) => old.map((v, k) => (k < Math.min(i, i0) || k > Math.max(i, i0) ? v : i === i0 ? h : h0 + ((h - h0) * (k - i0)) / (i - i0))));
  };
  const draw = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'height' });
    heights.forEach((h, i) => {
      const at = (i + e * (rank[i] - i)) / N;
      box(pen, at, 0, at + 1 / N, h, `hsl(${345 - (115 * i) / N} 80% 62% / 0.78)`);
      if (h > t) box(pen, at, t, at + 1 / N, t + 0.012, INK.exact);
    });
    line(pen.ctx, pen.x(0), pen.y(t), pen.x(1), pen.y(t), INK.outer, 1.5, [5, 4]);
  };
  const area = heights.reduce((s, h) => s + h, 0) / N;
  const square = heights.reduce((s, h) => s + h * h, 0) / N;
  const pieces = heights.filter((h, i) => h > t && !(i && heights[i - 1] > t)).length;
  const above = heights.filter((h) => h > t).length / N;
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[0, 1, 0, 1.05]} height={340} margin={{ left: 32, right: 26, top: 28, bottom: 24 }} draw={draw} onPaint={paint} cursorStep={1 / 48} label="Columns that you can draw, and that can be put in order of height" handles={[{ id: 'level', label: 'height of the cut', x: 1, y: t, axis: 'y', colour: INK.outer, step: 0.01, says: fmt(t, 2), onMove: (_, y) => setT(clamp(y, 0, 1)) }]} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { goal.current = percent > 50 ? 0 : 100; if (still) setPercent(goal.current); else setMoving(true); }}>{percent > 50 ? 'Put them back' : 'Pour into order'}</ActionButton>
          {SHAPES.map((s) => <ActionButton key={s.name} onClick={() => (setMoving(false), setPercent(0), setHeights(Array.from({ length: N }, (_, i) => s.f(i))))}>{s.name}</ActionButton>)}
        </div>
        <LabeledSlider label="From the original order to order of height" displayValue={`${Math.round(percent)}%`} value={Math.round(percent)} min={0} max={100} onValueChange={(v) => (setMoving(false), setPercent(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area, 4)} label="integral of f" />
          <DemoStat value={fmt(square, 4)} label="integral of f^2" />
          <DemoStat value={fmt(above, 3)} label={`length where f is above ${fmt(t, 2)}`} />
        </div>
        <DemoCallout>
          {percent > 99
            ? `All the columns stand in order now, and all three numbers are what they were. At height ${fmt(t, 2)} the cut is ${fmt(above, 3)} long. ${pieces > 1 ? `It used to be in ${pieces} pieces.` : ''} The Lebesgue integral only asks how much of the line lies above each height, never where.`
            : 'Draw over the columns to make a function of your own. Then pour them into order of height, and watch the three numbers.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
