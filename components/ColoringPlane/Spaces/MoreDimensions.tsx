'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AS_OF_TEXT, DIMENSIONS } from '@/lib/coloring-plane/status';
import { Board, Key, Plot } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const BASIS: Record<number, string> = {
  1: 'A line takes exactly two colors, and nothing about it is in doubt.',
  2: 'De Grey’s bound of five is refereed. Six rests on OpenAI’s Lean proof, re-checked independently, not yet refereed.',
  3: 'Oren Nechushtan’s bound of six is refereed. Seven is a preprint of October 2026 that relies on a theorem from the OpenAI manuscript. If that holds, a second preprint, by King Tat Wong (December 2026), would make it eight. Fifteen colors are enough.',
};

/** How many colors each dimension is known to need, before and after the autumn of 2026. */
export function MoreDimensions() {
  const [d, setD] = useState(3);
  const now = DIMENSIONS[d - 1];
  return (
    <DemoFrame>
      <Board>
        <Plot height={320} label={`Lower bounds by dimension. In dimension ${d}: ${now.before} known before October 2026${now.after > now.before ? `, ${now.after} claimed since` : ''}`} x={[0.5, 10.5]} y={[0, 3]} xLabel="dimension of the space" yLabel="colors needed, at least" xTicks={DIMENSIONS.map((e) => e.d)} yTicks={[0, 1, 2, 3]} formatX={String} formatY={(v) => String(10 ** v)} onPoint={(x) => setD(Math.max(1, Math.min(10, Math.round(x))))}>
          {(s) => {
            const half = Math.min(13, (s.box.right - s.box.left) / 28);
            const y = (n: number) => s.y(Math.log10(n));
            return (
              <g>
                <path d={DIMENSIONS.map((e, i) => `${i ? 'L' : 'M'}${s.x(e.d)},${y(e.d + 2)}`).join('')} stroke={PAINTS[2]} strokeWidth={2} strokeDasharray="5 5" fill="none" />
                {DIMENSIONS.map((e) => (
                  <g key={e.d} opacity={e.d === d ? 1 : 0.7}>
                    <rect x={s.x(e.d) - half} width={2 * half} y={y(e.after)} height={s.box.bottom - y(e.after)} fill={INK.claim} opacity={0.45} />
                    <rect x={s.x(e.d) - half} width={2 * half} y={y(e.before)} height={s.box.bottom - y(e.before)} fill={PAINTS[0]} />
                    {e.d === d && <rect x={s.x(e.d) - half - 2} width={2 * half + 4} y={y(e.after) - 2} height={s.box.bottom - y(e.after) + 2} fill="none" stroke={INK.picked} strokeWidth={2} />}
                  </g>
                ))}
              </g>
            );
          }}
        </Plot>
        <Key items={[[PAINTS[0], 'known before October 2026'], [INK.claim, 'added since, not yet refereed'], [PAINTS[2], 'what a spindle of simplexes gives: d + 2']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Dimension" value={d} min={1} max={10} onValueChange={setD} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d + 1} label="points all one unit apart" />
          <DemoStat value={now.before} label="colors needed, known before" />
          <DemoStat value={now.after} label={now.after > now.before ? 'colors needed, claimed since' : 'colors needed, today'} />
        </div>
        <DemoCallout>
          {BASIS[d] ?? <>In {d} dimensions {d + 1} points can all be one unit apart, so {d + 1} colors are the least you could hope for. James Davies’s preprint of October 2026 raises the bound from {now.before} to {now.after}, by showing that limits proved for measurable colorings hold for all colorings.</>}
        </DemoCallout>
        <DemoNote>The vertical scale is logarithmic. As of {AS_OF_TEXT}. From dimension four on, the figures are from Table 1 of arXiv 2610.12301.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
