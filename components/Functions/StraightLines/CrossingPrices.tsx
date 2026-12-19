'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, show } from '@/lib/functions/format';
import { meet } from '@/lib/functions/lines';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const money = (v: number) => `$${fixed(v, 2)}`;

/** Two ways to pay for hiring a bike: a fixed charge plus a price per hour. Which is cheaper, and when? */
export function CrossingPrices() {
  const [a, setA] = useState({ c: 4, m: 3 });
  const [b, setB] = useState({ c: 15, m: 1 });
  const [hours, setHours] = useState(3);
  const cross = meet(a, b);
  const [costA, costB] = [a.m * hours + a.c, b.m * hours + b.c];
  const useful = cross.kind === 'point' && cross.x > 0;
  const verdict =
    cross.kind === 'same'
      ? 'The two plans charge exactly the same, so their lines lie on top of each other.'
      : cross.kind === 'parallel'
        ? `The lines have the same slope, so they never meet: plan ${a.c < b.c ? 'A' : 'B'} is always ${money(Math.abs(a.c - b.c))} cheaper.`
        : !useful
          ? cross.x === 0
            ? `The plans start level and then separate: plan ${a.m < b.m ? 'A' : 'B'} is cheaper from the first minute.`
            : `The lines do meet, but at ${show(cross.x, 3)} hours, which is before the hire starts. Plan ${a.c < b.c ? 'A' : 'B'} is always cheaper.`
          : `The lines cross at ${show(cross.x, 3)} hours, where both cost ${money(cross.y)}. Below that, take plan ${a.c < b.c ? 'A' : 'B'}; above it, plan ${a.m < b.m ? 'A' : 'B'}.${cross.x > 12 ? ' That is off this chart to the right.' : ''}`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, 12]} y={[-4, 50]} xLabel="hours" yLabel="cost, $" label="Cost of two bike-hire plans against hours">
          {(s) => (
            <>
              <Curve f={(x) => a.m * x + a.c} s={s} />
              <Curve f={(x) => b.m * x + b.c} s={s} colour={INK.g} />
              <Rule s={s} x={hours} colour={INK.input} />
              {useful && cross.kind === 'point' && <Dots points={[[cross.x, cross.y]]} s={s} colour={INK.output} r={7} />}
              <Handle s={s} x={hours} y={0} lock="x" step={0.25} onMove={(x) => setHours(x)} label="Hours of hire" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `plan A: ${money(a.c)} + ${money(a.m)} an hour` },
            { colour: INK.g, label: `plan B: ${money(b.c)} + ${money(b.m)} an hour` },
          ]}
        />
      </Stage>
      <DemoControls>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Plan A, fixed charge" value={a.c} min={0} max={30} displayValue={money(a.c)} onValueChange={(c) => setA({ ...a, c })} />
          <LabeledSlider label="Plan B, fixed charge" value={b.c} min={0} max={30} displayValue={money(b.c)} onValueChange={(c) => setB({ ...b, c })} tone="cyan" />
          <LabeledSlider label="Plan A, per hour" value={a.m} min={0} max={8} step={0.25} displayValue={money(a.m)} onValueChange={(m) => setA({ ...a, m })} />
          <LabeledSlider label="Plan B, per hour" value={b.m} min={0} max={8} step={0.25} displayValue={money(b.m)} onValueChange={(m) => setB({ ...b, m })} tone="cyan" />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setB({ ...b, m: a.m })}>Make them parallel</ActionButton>
          <ActionButton
            onClick={() => {
              setA({ c: 4, m: 3 });
              setB({ c: 15, m: 1 });
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoCallout>
          {verdict} For {show(hours)} hours, plan A costs {money(costA)} and plan B costs {money(costB)}.
        </DemoCallout>
        <DemoNote>The plans are made up. The fixed charge is the intercept and the hourly price is the slope.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
