'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BOYLE_1662 } from '@/lib/functions/data/boyle';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const PRODUCTS = BOYLE_1662.map(([v, p]) => v * p);
const MEAN = Math.round(PRODUCTS.reduce((s, v) => s + v, 0) / PRODUCTS.length);

/** Boyle's trapped air: squeeze it into half the space and the pressure doubles. */
export function BoylesAir() {
  const [view, setView] = useState<'volume' | 'inverse'>('volume');
  const [k, setK] = useState(1000);
  const [at, setAt] = useState(0);
  const [v, p] = BOYLE_1662[at];
  const worst = Math.max(...BOYLE_1662.map(([vol, pr]) => Math.abs(k / vol / pr - 1)));
  const byVolume = view === 'volume';
  const x = byVolume ? v : 1 / v;
  const pick = (value: number) => {
    const target = byVolume ? value : 1 / value;
    setAt(BOYLE_1662.reduce((best, row, i) => (Math.abs(row[0] - target) < Math.abs(BOYLE_1662[best][0] - target) ? i : best), 0));
  };
  return (
    <DemoFrame>
      <Stage>
        <Plot
          key={view}
          x={byVolume ? [0, 52] : [0, 0.09]}
          y={[0, 130]}
          xLabel={byVolume ? 'space the air fills, in Boyle’s divisions' : '1 ÷ space'}
          yLabel="pressure, inches of mercury"
          label="Boyle's pressures against the volume of trapped air"
        >
          {(s) => (
            <>
              <Curve f={byVolume ? (u) => (u > 0 ? k / u : NaN) : (u) => k * u} s={s} colour={INK.fit} />
              <Dots points={BOYLE_1662.map(([vol, pr]) => [byVolume ? vol : 1 / vol, pr] as const)} s={s} r={4} />
              <Rule s={s} x={x} colour={INK.input} />
              <Dots points={[[x, p]]} s={s} colour={INK.output} r={6} />
              <Handle s={s} x={x} y={0} lock="x" step={byVolume ? 1 : 0.002} r={7} onMove={pick} onStep={(by) => setAt(Math.min(BOYLE_1662.length - 1, Math.max(0, at + (byVolume ? -by : by))))} label="Choose a reading" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'Boyle’s readings, 1662', dot: true },
            { colour: INK.fit, label: `pressure = ${show(k)} ÷ space` },
          ]}
        />
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Horizontal axis"
          options={[
            { value: 'volume', label: 'Against space' },
            { value: 'inverse', label: 'Against 1 ÷ space' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <div className="grid items-end gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="The constant" value={k} min={800} max={1800} step={1} displayValue={show(k)} onValueChange={setK} />
          <LabeledSlider label="Reading" value={at} min={0} max={BOYLE_1662.length - 1} displayValue={`${at + 1} of ${BOYLE_1662.length}`} onValueChange={setAt} tone="amber" />
        </div>
        <ActionButton onClick={() => setK(MEAN)}>Use the average of space × pressure</ActionButton>
        <DemoCallout>
          With the air squeezed into {v} divisions Boyle read {show(p, 5)} inches, and {v} × {show(p, 5)} = {show(v * p, 5)}. Over the whole table that product stays between {show(Math.min(...PRODUCTS), 5)} and {show(Math.max(...PRODUCTS), 5)} while the
          pressure itself becomes {show(BOYLE_1662[BOYLE_1662.length - 1][1] / BOYLE_1662[0][1], 2)} times as large. The purple curve’s worst miss is {show(worst * 100, 2)}%.
        </DemoCallout>
        <DemoNote>Data: R. Boyle, A Defence of the Doctrine Touching the Spring and Weight of the Air, 1662. The pressures include that of the atmosphere, about 29 inches.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
