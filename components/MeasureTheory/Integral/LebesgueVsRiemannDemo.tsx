'use client';

import React, { useMemo, useState } from 'react';
import { SAMPLES, byHeight, byWidth } from '@/lib/measure-theory/functions';
import { Board, axes, box, inside, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, OptionGroup, TextBox, count, fmt, line, tick, ticks } from '../shared/kit';
import { FUNCTIONS, choose, paintFunction, reach, type FunctionId } from './choices';

const M = { left: 36, right: 12, top: 28, bottom: 22 };

export function LebesgueVsRiemannDemo() {
  const [id, setId] = useState<FunctionId>('fat');
  const [text, setText] = useState('0.2+x*sin(7*x)^2');
  const [n, setN] = useState(16);
  const { f, error } = useMemo(() => choose(id, text), [id, text]);
  const strips = useMemo(() => f && byWidth(f, n), [f, n]);
  const layers = useMemo(() => f && byHeight(f, n), [f, n]);
  const view: [number, number, number, number] = f ? [0, 1, ...reach(id, f)] : [0, 1, 0, 1];
  const ys = ticks(view[2], view[3], 4);
  const width = (pen: Pen) => {
    axes(pen, [0, 0.5, 1], ys, { yName: 'strips of the axis', fy: tick });
    if (!f || !strips) return;
    inside(pen, () => {
      strips.strips.forEach(([lo, hi], i) => {
        box(pen, i / n, lo, (i + 1) / n, Math.min(hi, 1e4), INK.outerSoft, 'rgba(56,189,248,0.6)');
        if (lo !== 0) box(pen, i / n, 0, (i + 1) / n, lo, INK.innerSoft, 'rgba(251,191,36,0.6)');
      });
      paintFunction(pen, id, f);
    });
  };
  const height = (pen: Pen) => {
    axes(pen, [0, 0.5, 1], ys, { yName: 'layers of height, by length', fy: tick });
    if (!f || !layers) return;
    inside(pen, () => {
      // Each layer is as wide as the set where f is above it; pushed to one side, layer on layer.
      for (let i = 0; i < n; i++) {
        const [a, b] = [layers.levels[i], layers.levels[i + 1]];
        box(pen, 0, a, layers.lengths[i], b, INK.outerSoft, 'rgba(56,189,248,0.6)');
        box(pen, 0, a, f.atLeast?.(b) ?? layers.lengths[i + 1], b, INK.innerSoft, 'rgba(251,191,36,0.6)');
      }
      line(pen.ctx, pen.x(0), pen.y(f.low), pen.x(1), pen.y(f.low), INK.set, 1.5);
    });
  };
  const gapW = strips ? strips.upper - strips.lower : 0;
  const gapH = layers ? layers.upper - layers.lower : 0;
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={view} height={300} margin={M} draw={width} label="Riemann: strips of the axis with least and greatest values" />
        <Board view={view} height={300} margin={M} draw={height} label="Lebesgue: layers of height, each as wide as the set above it is long" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" value={id} onValueChange={setId} options={FUNCTIONS} />
        {id === 'typed' && <TextBox label="f(x), for x from 0 to 1" value={text} onChange={setText} error={error} />}
        <LabeledSlider label="Strips, and layers" value={n} min={1} max={128} onValueChange={setN} />
        {f && strips && layers && (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={`${fmt(strips.lower)} to ${fmt(strips.upper)}`} label="the integral by strips" />
            <DemoStat value={`${fmt(layers.lower)} to ${fmt(layers.upper)}`} label="the integral by layers" />
          </div>
        )}
        {id === 'typed' && <DemoNote>A typed formula is read at {count(SAMPLES)} evenly spaced points, and both sums are taken over those values.</DemoNote>}
        <DemoCallout>
          {!f
            ? 'Type a formula in x to go on.'
            : id === 'dirichlet'
              ? 'Every strip contains fractions and other numbers, so its values run from 0 to 1 however thin it is. The strips never decide between 0 and 1. The layers see that the function is above 0 only on a set of length 0, and the answer is 0 at once.'
              : id === 'fat'
                ? `By strips the lower sum is stuck at 0, because every strip contains a gap, and the upper sum stays above 0.5. By layers the answer is 0.5, the length of the set, with ${n === 1 ? 'a single layer' : `${n} layers`}.`
                : id === 'spikes'
                  ? 'The first strip holds spikes of every height, so its greatest value is infinite, at every number of strips. By layers, tall spikes cost little, because they are thin. The total is 1/2 + 1/4 + 1/8 + …, which is 1.'
                  : id === 'thomae'
                    ? `Riemann copes with this one. Only a few fractions have a small denominator, so the tall values sit in few strips, and the upper sum sinks to 0 (it is ${fmt(strips!.upper, 3)} here). The layers give 0 at once.`
                    : `Both methods close in on ${id === 'staircase' ? '1/2' : fmt(f.integral!, 4)}. The gap is ${fmt(gapW, 4)} by strips and ${fmt(gapH, 4)} by layers. For a function without breaks they always agree in the end.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
