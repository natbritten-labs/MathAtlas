'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CROFT, DENSITY_LIMITS } from '@/lib/coloring-plane/status';
import { Board, Key, Plot } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** Sixty years of upper limits for one color, coming down towards Croft's example. */
export function SqueezeTheLimit() {
  const [at, setAt] = useState(DENSITY_LIMITS.length - 1);
  const now = DENSITY_LIMITS[at];
  const need = Math.ceil(1 / now.limit - 1e-12);
  return (
    <DemoFrame>
      <Board>
        <Plot height={300} label={`Upper limits for the share of the plane one color can cover. In ${now.year} the limit is ${(100 * now.limit).toFixed(2)} percent`} x={[1956, 2030]} y={[0.22, 0.295]} yLabel="share of the plane one color can cover" xTicks={[1960, 1980, 2000, 2020]} yTicks={[0.22, 0.24, 0.26, 0.28]} formatX={String} formatY={(v) => `${Math.round(100 * v)}%`} onPoint={(x) => setAt(DENSITY_LIMITS.reduce((b, d, i) => (Math.abs(d.year - x) < Math.abs(DENSITY_LIMITS[b].year - x) ? i : b), 0))}>
          {(s) => (
            <g>
              <rect x={s.box.left} width={s.box.right - s.box.left} y={s.y(now.limit)} height={s.y(CROFT) - s.y(now.limit)} fill={INK.panel} />
              <line x1={s.box.left} x2={s.box.right} y1={s.y(0.25)} y2={s.y(0.25)} stroke={INK.good} strokeWidth={2} strokeDasharray="6 5" />
              <line x1={s.box.left} x2={s.box.right} y1={s.y(CROFT)} y2={s.y(CROFT)} stroke={PAINTS[1]} strokeWidth={2.5} />
              <path d={DENSITY_LIMITS.map((d, i) => `${i ? `H${s.x(d.year)}V` : `M${s.x(d.year)},`}${s.y(d.limit)}`).join('') + `H${s.box.right}`} fill="none" stroke={PAINTS[0]} strokeWidth={2.5} />
              {DENSITY_LIMITS.map((d, i) => <circle key={d.year} cx={s.x(d.year)} cy={s.y(d.limit)} r={i === at ? 7 : 4} fill={i === at ? INK.picked : PAINTS[0]} />)}
            </g>
          )}
        </Plot>
        <Key items={[[PAINTS[0], 'proved upper limit'], [INK.good, 'a quarter'], [PAINTS[1], 'Croft’s example, 1967']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Result" value={at + 1} min={1} max={DENSITY_LIMITS.length} displayValue={now.year} onValueChange={(i) => setAt(i - 1)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(100 * now.limit).toFixed(2)}%`} label="the most one color can cover, as proved then" />
          <DemoStat value={need} label="so at least this many measurable colors" />
        </div>
        <DemoCallout>
          <strong>{now.year}, {now.who}.</strong> {now.note} {now.limit >= 0.25 ? 'Four colors at this limit would still add up to the whole plane.' : 'Four colors would leave at least 1.2% of the plane bare.'}
        </DemoCallout>
        <DemoNote>These limits are for measurable sets, the ones that have an area. Figures from the introduction of Ambrus and others, arXiv 2207.14179, and the papers it cites.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
