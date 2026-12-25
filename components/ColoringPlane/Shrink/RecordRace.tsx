'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { AS_OF_TEXT, GRAPH_RECORDS } from '@/lib/coloring-plane/status';
import { Board, Key, Plot, whole } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const log = Math.log2;

/** The smallest known graph that needs five colors, from 2018 on. */
export function RecordRace() {
  const [at, setAt] = useState(2);
  const now = GRAPH_RECORDS[at];
  const before = GRAPH_RECORDS[at - 1];
  return (
    <DemoFrame>
      <Board>
        <Plot height={310} label={`Record sizes from 2018 to 2026. Selected: ${now.points} points, ${now.date}`} x={[2018, 2027.4]} y={[log(400), log(1800)]} yLabel="points in the smallest known graph" xTicks={[2018, 2020, 2022, 2024, 2026]} yTicks={[400, 600, 800, 1200, 1600].map(log)} formatX={String} formatY={(v) => whole(Math.round(2 ** v))}
          onPoint={(x, y) => setAt(GRAPH_RECORDS.reduce((b, r, i) => (Math.hypot((r.when - x) / 2, log(r.points) - y) < Math.hypot((GRAPH_RECORDS[b].when - x) / 2, log(GRAPH_RECORDS[b].points) - y) ? i : b), 0))}>
          {(s) => (
            <g>
              <path d={GRAPH_RECORDS.map((r, i) => `${i ? `H${s.x(r.when)}V` : `M${s.x(r.when)},`}${s.y(log(r.points))}`).join('') + `H${s.box.right}`} fill="none" stroke={INK.slate} strokeWidth={1.8} />
              {GRAPH_RECORDS.map((r, i) => <circle key={r.points} cx={s.x(r.when)} cy={s.y(log(r.points))} r={i === at ? 8 : 5} fill={r.standing === 'proved' ? PAINTS[0] : INK.claim} stroke={i === at ? INK.picked : 'none'} strokeWidth={2.5} />)}
            </g>
          )}
        </Plot>
        <Key items={[[PAINTS[0], 'published and re-checked'], [INK.claim, 'preprint or web page, with a computer check']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Record" value={at + 1} min={1} max={GRAPH_RECORDS.length} displayValue={now.date} onValueChange={(i) => setAt(i - 1)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(now.points)} label={now.edges ? `points, joined by ${whole(now.edges)} edges` : 'points'} />
          <DemoStat value={before ? whole(before.points - now.points) : '—'} label={before ? 'points fewer than the record shown before it' : 'no earlier graph to compare with'} />
        </div>
        <DemoCallout><strong>{now.who}, {now.date}.</strong> {now.note}</DemoCallout>
        <DemoNote>The vertical scale is logarithmic. A few records that lasted only days are named in the text instead of drawn. Sources: Wolfram MathWorld’s table and the papers, as of {AS_OF_TEXT}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
