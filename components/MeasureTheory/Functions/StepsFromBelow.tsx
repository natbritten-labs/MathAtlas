'use client';

import React, { useMemo, useState } from 'react';
import { readFormula } from '@/lib/functions/formula';
import { roundDown } from '@/lib/measure-theory/functions';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, TextBox, fmt, several } from '../shared/kit';

const PRESETS = [
  { value: '3*x*sin(5*x)^2+0.4', label: 'Hills' },
  { value: '1/sqrt(x)', label: 'Runs off to infinity' },
  { value: 'exp(2*x)/2', label: 'Growth' },
  { value: '4*(x-0.5)^2', label: 'Bowl' },
];
const CELLS = 2048;
const TOP = 4.4;

export function StepsFromBelow() {
  const [text, setText] = useState(PRESETS[0].value);
  const [n, setN] = useState(1);
  const read = useMemo(() => readFormula(text), [text]);
  const values = useMemo(() => (read.f ? Array.from({ length: CELLS }, (_, i) => read.f((i + 0.5) / CELLS)) : []), [read]);
  const bad = values.some((v) => !Number.isFinite(v)) ? 'This formula has no value at some points between 0 and 1.' : values.some((v) => v < 0) ? 'Give a function that is never negative. Others are handled in two halves, above and below 0.' : null;
  const ok = !read.error && !bad;
  const steps = useMemo(() => (ok ? values.map((v) => roundDown(v, n)) : []), [values, n, ok]);
  const heights = useMemo(() => new Set(steps).size, [steps]);
  const area = steps.reduce((s, v) => s + v, 0) / CELLS;
  const worst = steps.reduce((w, v, i) => Math.max(w, values[i] - v), 0);
  const capped = steps.some((v, i) => v === n && values[i] - v >= 2 ** -n);
  const draw = (pen: Pen) => {
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 1, 2, 3, 4], { yName: 'height' });
    inside(pen, () => {
      if (!ok) return;
      let from = 0;
      for (let i = 1; i <= CELLS; i++) {
        if (i < CELLS && steps[i] === steps[from]) continue;
        const t = Math.min(1, steps[from] / 4);
        box(pen, from / CELLS, 0, i / CELLS, steps[from], `hsl(${40 - 12 * t} 90% ${26 + 30 * t}%)`);
        from = i;
      }
      curve(pen, values.map((v, i): [number, number] => [(i + 0.5) / CELLS, Math.min(v, 99)]), INK.set, { width: 2.5 });
    });
  };
  return (
    <DemoFrame>
      <Board view={[0, 1, 0, TOP]} height={360} margin={{ left: 28, right: 14, top: 30, bottom: 24 }} draw={draw} label="A function and a staircase under it" />
      <DemoControls>
        <OptionGroup aria-label="Function" value={text} onValueChange={setText} options={PRESETS} />
        <TextBox label="f(x), never negative, for x from 0 to 1" value={text} onChange={setText} error={read.error ?? bad} />
        <LabeledSlider label="Stage n" value={n} min={0} max={8} onValueChange={setN} />
        {ok && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={heights} label="heights in use" />
            <DemoStat value={fmt(area, 4)} label="area under the steps, on 2,048 sample points" />
            <DemoStat value={worst > 999 ? 'over 999' : fmt(worst, 4)} label="largest shortfall at those points" />
          </div>
        )}
        <DemoCallout>
          {!ok
            ? 'Type a function that is never negative to go on.'
            : n === 0
              ? 'At stage 0 the staircase may not rise above 0. Move to stage 1.'
              : `At stage ${n} every height is rounded down to a multiple of ${n > 1 ? `1/${2 ** n}` : '1/2'}, and cut off at ${n}. That leaves ${several(heights, 'height')}. ${capped ? 'Where the graph is above the cut-off the staircase lags far behind, and each new stage lifts the lid by 1.' : `The staircase is nowhere more than ${2 ** -n} below the graph.`} From one stage to the next it only goes up.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
