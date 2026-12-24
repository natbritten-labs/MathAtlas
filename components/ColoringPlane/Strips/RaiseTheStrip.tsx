'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { oddWalk, rowColors, rowHeight } from '@/lib/coloring-plane/strips';
import { Board, Caption, PaintKey, Plane, Stick } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** A thin strip is not a line: any height at all needs a third color. */
export function RaiseTheStrip() {
  const [percent, setPercent] = useState(40);
  const [show, setShow] = useState<'coloring' | 'walk'>('walk');
  const h = percent / 100;
  const k = rowColors(h);
  const walk = useMemo(() => (h > 0 ? oddWalk(h) : null), [h]);
  const width = k ? Math.min(Math.sqrt(Math.max(0, 1 - h * h)), 1) : 0;
  const long = walk ? walk.points.reduce((m, p) => Math.max(m, p[0]), 0) : 1;
  const span: [number, number] = show === 'walk' ? [Math.max(1.6, long + 0.4), Math.max(0.7, h + 0.4)] : [3.6, 1.35];
  return (
    <DemoFrame>
      <Board>
        <Plane height={210} span={span} center={[show === 'walk' ? long / 2 : 1.6, h / 2]} label={show === 'walk' ? `A strip of height ${h.toFixed(2)}${walk ? ` with a closed walk of ${walk.points.length} unit steps` : ''}` : `A strip of height ${h.toFixed(2)} in ${k ?? 'too many'} colors`}>
          {(v) => (
            <g>
              <rect x={0} width={v.w} y={v.y(h)} height={Math.max(2, v.y(0) - v.y(h))} fill={INK.panel} />
              {show === 'coloring' && k && Array.from({ length: Math.ceil(v.w / (width * v.unit)) + 4 }, (_, i) => {
                const x = v.x((i - 2) * width);
                const c = (((i - 2) % k) + k) % k;
                return (
                  <g key={i}>
                    <rect x={x} width={width * v.unit} y={v.y(h)} height={Math.max(6, v.y(0) - v.y(h))} fill={PAINTS[c]} stroke={INK.background} />
                    {h > 0.2 && width * v.unit > 14 && <text x={x + (width * v.unit) / 2} y={v.y(h / 2)} dy="0.36em" textAnchor="middle" fontSize={13} fontWeight={700} fill={INK.background}>{c + 1}</text>}
                  </g>
                );
              })}
              {show === 'coloring' && k && h > 0 && <Stick v={v} a={[width, 0]} b={[2 * width, h]} clash={false} />}
              {show === 'walk' && walk && (
                <g>
                  <polygon points={walk.points.map(([x, y]) => `${v.x(x)},${v.y(y)}`).join(' ')} fill="none" stroke={INK.picked} strokeWidth={2} />
                  {walk.points.map(([x, y], i) => <circle key={i} cx={v.x(x)} cy={v.y(y)} r={7} fill={PAINTS[i === walk.points.length - 1 ? 2 : i % 2]} stroke={INK.background} strokeWidth={1.5} />)}
                </g>
              )}
            </g>
          )}
        </Plane>
        {show === 'coloring' && k ? <PaintKey count={k > 7 ? 7 : k} /> : <Caption>Sides of the walk are all one unit long. It starts at the lower corner, runs along the bottom, and zigzags home.</Caption>}
      </Board>
      <DemoControls>
        <LabeledSlider label="Height of the strip" value={percent} min={0} max={98} displayValue={h.toFixed(2)} onValueChange={setPercent} />
        <OptionGroup aria-label="Show" value={show} onValueChange={setShow} options={[{ value: 'walk', label: 'Why two colors fail' }, { value: 'coloring', label: 'A coloring that works' }]} />
        <DemoStat value={k ?? 'more'} label="colors used by one row of rectangles" />
        <DemoCallout tone={show === 'walk' && h > 0 ? 'rose' : undefined}>
          {h === 0
            ? <>Height zero is a line, and two colors are enough. Raise it by any amount and see what happens.</>
            : show === 'walk'
              ? walk!.points.length === 3
                ? <>The strip now holds a triangle with unit sides, and two colors cannot do three corners.</>
                : <>This closed walk has {walk!.points.length} unit steps, an odd number. Two colors would have to alternate all the way round and match up at the end, and an odd loop never does. A thinner strip only makes the loop longer.</>
              : k! <= 5
                ? <>Each rectangle’s diagonal is one unit, and two rectangles of one color are {((k! - 1) * width).toFixed(3)} apart. One row of rectangles in {k} colors works up to height {rowHeight(k!).toFixed(3)}{k === 3 ? ', and no pattern in three colors does better' : '. Some cleverer pattern might do better'}.</>
                : <>A single row of rectangles needs {k} colors here. Other patterns do much better: six colors are known to be enough up to height 3.668.</>}
        </DemoCallout>
        <DemoNote>Three colors are enough exactly up to height √3/2 ≈ 0.866. That limit is due to Bauslaugh. The heights for four, five and six colors are the best in Axenovich and others, Graphs and Combinatorics 30 (2014), who do not claim they are the last word.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
