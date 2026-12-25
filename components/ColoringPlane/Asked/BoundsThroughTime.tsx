'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AS_OF_TEXT, BOUNDS } from '@/lib/coloring-plane/status';
import { Board, Key, Plot } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

/** What was known about the answer, year by year. */
export function BoundsThroughTime() {
  const [at, setAt] = useState(4);
  const now = BOUNDS[at];
  return (
    <DemoFrame>
      <Board>
        <Plot height={270} label={`Lowest and highest possible answers from 1950 to 2026. In ${now.text} they are ${now.low} and ${now.high}`} x={[1946, 2030]} y={[3, 8]} yLabel="colors the plane might need" xTicks={[1950, 1970, 1990, 2010]} yTicks={[3, 4, 5, 6, 7, 8]} formatX={String} left={28}
          onPoint={(x) => setAt(BOUNDS.reduce((best, b, i) => (Math.abs(b.year - x) < Math.abs(BOUNDS[best].year - x) ? i : best), 0))}>
          {(s) => (
            <g>
              {[4, 5, 6, 7].map((c) => {
                const out = BOUNDS.find((b) => b.low > c);
                const end = out?.year ?? 2030;
                return (
                  <g key={c}>
                    <line x1={s.x(1950)} x2={s.x(end)} y1={s.y(c)} y2={s.y(c)} stroke={PAINTS[c - 4]} strokeWidth={9} strokeLinecap="butt" opacity={c <= now.high && c >= now.low ? 1 : 0.25} />
                    {out && <circle cx={s.x(end)} cy={s.y(c)} r={7} fill={INK.background} stroke={out.standing === 'lean' ? INK.claim : INK.bad} strokeWidth={3} />}
                  </g>
                );
              })}
              <line x1={s.x(now.year)} x2={s.x(now.year)} y1={s.box.top} y2={s.box.bottom} stroke={INK.picked} strokeWidth={2} strokeDasharray="4 4" />
            </g>
          )}
        </Plot>
        <Key items={[[INK.bad, 'ruled out by a refereed proof'], [INK.claim, 'ruled out by a Lean proof, not yet refereed']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Event" value={at + 1} min={1} max={BOUNDS.length} displayValue={now.text} onValueChange={(i) => setAt(i - 1)} />
        <DemoStat value={Array.from({ length: now.high - now.low + 1 }, (_, i) => now.low + i).join(', ').replace(/, (\d)$/, ' or $1')} label={`the possible answers after ${now.text}${now.standing === 'lean' ? ', if the Lean proof holds up' : ''}`} />
        <DemoCallout tone={now.standing === 'lean' ? 'purple' : undefined}><strong>{now.who}.</strong> {now.what}</DemoCallout>
        <DemoNote>As of {AS_OF_TEXT}. The upper bound has not moved since the question was asked.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
