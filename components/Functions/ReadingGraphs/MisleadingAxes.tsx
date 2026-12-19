'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CO2_ANNUAL } from '@/lib/linear-algebra/data/co2';
import { lieFactor } from '@/lib/functions/graphs';
import { fixed, show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Dots, Plot, Polyline } from '../shared/Plot';
import { Stage } from '../shared/ui';

const YEARS = CO2_ANNUAL.map(([y]) => y);
const [FIRST, LAST] = [YEARS[0], YEARS[YEARS.length - 1]];

/** The same measurements drawn with different axes, and how much each version exaggerates. */
export function MisleadingAxes() {
  const [base, setBase] = useState(300);
  const [from, setFrom] = useState(2000);
  const [kind, setKind] = useState<'bars' | 'line'>('bars');
  const [tall, setTall] = useState(1);
  const shown = CO2_ANNUAL.filter(([y]) => y >= from);
  const [first, last] = [shown[0][1], shown[shown.length - 1][1]];
  // Keep the floor of the chart below the shortest bar.
  const floor = Math.min(base, Math.floor(first) - 5);
  const top = last + (last - floor) * 0.08;
  const lie = lieFactor(first, last, floor);
  const growth = (last - first) / first;
  return (
    <DemoFrame>
      <Stage>
        <Plot
          x={[from - 1, LAST + 1]}
          y={[floor, top]}
          height={(w) => Math.round(Math.min(420, Math.max(150, w * 0.45 * tall)))}
          yLabel="CO₂, parts per million"
          formatX={(v) => String(v)}
          label={`Carbon dioxide at Mauna Loa from ${from} to ${LAST}, on an axis starting at ${floor}`}
        >
          {(s) =>
            kind === 'bars' ? (
              <g clipPath={s.clip}>
                {shown.map(([y, v]) => {
                  const w = Math.max(1.5, (s.x(1) - s.x(0)) * 0.72);
                  return <rect key={y} x={s.x(y) - w / 2} y={s.y(v)} width={w} height={Math.max(0, s.box.bottom - s.y(v))} fill={INK.f} opacity={0.85} />;
                })}
              </g>
            ) : (
              <>
                <Polyline points={shown} s={s} colour={INK.f} width={2.4} />
                <Dots points={shown} s={s} r={2.6} />
              </>
            )
          }
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Chart type"
          options={[
            { value: 'bars', label: 'Bars' },
            { value: 'line', label: 'Line' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <LabeledSlider label="Where the vertical axis starts" value={base} min={0} max={380} step={10} displayValue={`${floor} ppm`} onValueChange={setBase} />
        <LabeledSlider label="First year shown" value={from} min={FIRST} max={LAST - 5} onValueChange={(v) => setFrom(Math.round(v))} />
        <LabeledSlider label="Height of the chart" value={tall} min={0.5} max={1.6} step={0.1} displayValue={`×${fixed(tall, 1)}`} onValueChange={setTall} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`+${fixed(100 * growth, 1)}%`} label="Real growth, first year to last" tone="emerald" />
          <DemoStat value={`+${show(100 * growth * lie, 3)}%`} label="Growth of the drawn heights" />
          <DemoStat value={`×${show(lie, 3)}`} label="Exaggeration" alarming={lie > 1.5} />
        </div>
        <DemoCallout tone={lie > 1.5 ? 'rose' : 'emerald'}>
          {floor === 0
            ? `Starting from zero, the heights grow by exactly as much as the numbers do. The rise is ${fixed(100 * growth, 1)}%, and it looks like ${fixed(100 * growth, 1)}%.`
            : kind === 'bars'
              ? `A bar says “this much” with its whole length. Cut off the bottom ${floor} and the last bar stands ${show((last - floor) / (first - floor), 3)} times as tall as the first, though the amount is only ${show(last / first, 3)} times as great.`
              : `A line shows change rather than amount, so starting at ${floor} can be fair, as long as the axis is labelled and you read it. Here it makes a ${fixed(100 * growth, 1)}% rise fill the chart, and it also makes the shape of the rise visible.`}
        </DemoCallout>
        <DemoNote>
          Annual mean carbon dioxide at Mauna Loa, Hawaii: NOAA Global Monitoring Laboratory, with data to 1974 from C. D. Keeling, Scripps Institution of Oceanography. The exaggeration
          is Edward Tufte’s “lie factor”: how much the drawing grows, divided by how much the numbers grow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
