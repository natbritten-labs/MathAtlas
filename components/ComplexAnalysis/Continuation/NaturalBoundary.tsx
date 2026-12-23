'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, formatReal, polar, TAU, type Complex } from '@/lib/complex/arithmetic';
import { lacunary } from '@/lib/complex/continuation';
import type { View } from '@/lib/complex/portrait';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, LineChart, PortraitKey } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** z + z² + z⁴ + z⁸ + …, whose circle of convergence is singular at every point. */

const HOME: View = { re: 0, im: 0, half: 1.12 };
const f = (x: number, y: number): Complex => (x * x + y * y < 1 ? lacunary(cx(x, y)) : cx(NaN, NaN));
const RIM = circlePath(cx(0), 1, 720);

export function NaturalBoundary() {
  const [view, setView] = useState<View>(HOME);
  const [m, setM] = useState(3);
  const [k, setK] = useState(3);
  const parts = 2 ** m;
  const at = Math.min(k, parts - 1);
  const angle = (TAU * at) / parts;
  // f on the way out: 1 − r = 10^(−x)
  const climb = useMemo(() => Array.from({ length: 71 }, (_, j) => {
    const x = (7 * j) / 70;
    const z = polar(1 - 10 ** -x, angle);
    return [x, abs(lacunary(z))] as const;
  }), [angle]);
  const points = Array.from({ length: parts }, (_, j) => polar(1, (TAU * j) / parts));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={view} onView={setView} home={HOME} paint={f} label="Phase portrait of z + z² + z⁴ + z⁸ and so on, inside the unit circle" caption="Zoom in on the edge" overlay={(pen) => {
          pen.line(RIM, INK.path, { width: 1.5, closed: true });
          for (const p of points) pen.dot(p, INK.bad, parts > 64 ? 2 : 3.5);
          pen.line([cx(0), polar(1, angle)], INK.white, { width: 2, halo: true });
        }} />
        <LineChart
          label="Size of f on the way out to the chosen point"
          series={[{ points: climb, colour: INK.output }]}
          x={[0, 7]}
          y={[0, 26]}
          xTicks={[1, 2, 3, 4, 5, 6, 7]}
          yTicks={[0, 10, 20]}
          formatX={(v) => (v <= 3 ? (10 ** -v).toFixed(v) : `10⁻${'⁰¹²³⁴⁵⁶⁷'[v]}`)}
          xLabel="distance left to the circle"
          yLabel="|f|"
          height={300}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="cut the circle into" value={m} min={1} max={8} displayValue={`${parts} parts`} onValueChange={setM} />
        <LabeledSlider label="walk out to point" value={at} min={0} max={parts - 1} displayValue={`${at} of ${parts}`} onValueChange={setK} />
        <Legend items={[[INK.bad, 'points where f is known to blow up'], [INK.white, 'the way out'], [INK.path, 'the circle |z| = 1']]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={formatReal(climb[climb.length - 1][1], 1)} label="|f| at a distance of 10⁻⁷ from the circle" />
          <DemoStat value={`${formatReal(360 / parts, 2)}°`} label="gap between neighbouring points" />
        </div>
        <DemoCallout>
          |f| grows without limit on the way to every one of these points, and halving the gap again gives more of them. No arc of the circle, however short, is free of them, so no disc can poke through.
        </DemoCallout>
        <DemoNote>The growth is slow: about one more for each halving of the distance. The picture sums the series until its terms vanish.</DemoNote>
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}
