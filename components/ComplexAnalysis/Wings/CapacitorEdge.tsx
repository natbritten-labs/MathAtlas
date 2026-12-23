'use client';

import React, { useMemo, useState } from 'react';
import { cx, formatReal, type Complex } from '@/lib/complex/arithmetic';
import { fringeField, fringeInverse, fringePoint } from '@/lib/complex/flow';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, LineChart, within } from '../shared/kit';
import { heatImage } from '../shared/heat';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The field at the edge of a pair of charged plates, from one conformal map of a strip. */

const VIEW = { re: 0.15, im: 0, half: 1.35 };
const RANGE = Array.from({ length: 241 }, (_, k) => -9 + (12 * k) / 240);
const levelLine = (v: number): Complex[] => RANGE.map((u) => fringePoint(cx(u, v)));
const LEVELS = Array.from({ length: 11 }, (_, k) => ((k - 5) * Math.PI) / 6);
const LINES = Array.from({ length: 27 }, (_, k) => {
  const u = -8 + 0.4 * k;
  return Array.from({ length: 61 }, (_, j) => cx(u, Math.PI * (j / 30 - 1)));
});

export function CapacitorEdge() {
  const [probe, setProbe] = useState(cx(0.3, 0.45));
  const [share, setShare] = useState(100);
  const v = (Math.PI * share) / 100;
  const w = fringeInverse(probe);
  const inPlate = Math.abs(w.im) > v + 1e-9;
  const field = fringeField(w);
  const backdrop = useMemo(() => heatImage((x, y) => fringeInverse(cx(x, y)).im / Math.PI, VIEW, 56), []);
  const top = levelLine(v);
  const bottom = levelLine(-v);
  const lines = useMemo(() => LINES.map((c) => c.filter((p) => Math.abs(p.im) <= v + 1e-9).map((p) => fringePoint(p))), [v]);
  // on the curve Im w = v the field peaks at 1/sin v once the curve bends back, and at 1 otherwise
  const peak = share <= 50 ? 1 : share === 100 ? Infinity : 1 / Math.sin(v);
  const face = RANGE.map((u) => [fringePoint(cx(u, v)).re, fringeField(cx(u, v))] as const).filter(([, e]) => e < 20);
  const flat = share === 100;
  // follow the inside face to the plate's tip only, so the curve is a function of x
  const tip = face.reduce((b, p, k) => (p[0] > face[b][0] ? k : b), 0);
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} axes={false} backdrop={backdrop} label="The field at the edge of two charged plates" caption="The plates’ edge, seen end on. Drag the probe" handles={[{ id: 'probe', label: 'the probe', z: probe, onMove: (z) => setProbe(within(z, 1.4)), colour: INK.white }]} overlay={(pen) => {
          for (const c of lines) pen.line(c, 'rgba(226,232,240,0.55)', { width: 1 });
          for (const c of LEVELS) if (Math.abs(c) < v) pen.line(levelLine(c), INK.exact, { width: 1 });
          pen.line(top, '#fed7aa', { width: 5, halo: true, fill: flat ? undefined : '#3b2a20' });
          pen.line(bottom, '#bfdbfe', { width: 5, halo: true, fill: flat ? undefined : '#1e2f4d' });
        }} />
        <LineChart
          label="Field strength along the middle and along the plate"
          series={[
            { points: RANGE.map((u) => [fringePoint(cx(u, 0)).re, fringeField(cx(u, 0))] as const), colour: INK.white },
            { points: face.slice(0, tip + 1), colour: INK.bad },
          ]}
          x={[-1, 1.2]}
          y={[0, 4]}
          xTicks={[-1, -0.5, 0, 0.5, 1]}
          yTicks={[0, 1, 2, 3, 4]}
          marks={[{ x: 0, colour: INK.axis }]}
          xLabel="distance past the edge, in plate gaps"
          yLabel="field, as a multiple of the field deep inside"
          height={300}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="shape of the plates" value={share} min={40} max={100} step={5} displayValue={flat ? 'flat and thin' : `along the ${share}% curve`} onValueChange={setShare} />
        <Legend items={[['#fed7aa', 'positive plate'], ['#bfdbfe', 'negative plate'], [INK.exact, 'equal voltage'], ['#cbd5e1', 'field lines'], [INK.bad, 'field on the plate’s inner face (chart)'], [INK.white, 'field midway (chart), and the probe']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={inPlate ? '–' : `${formatReal((100 * w.im) / v, 0)}%`} label="voltage at the probe, as a share of the plate’s" />
          <DemoStat value={inPlate ? '0' : field > 50 ? 'huge' : formatReal(field, 2)} label="field at the probe, as a multiple of the field deep inside" />
          <DemoStat value={flat ? 'no limit' : formatReal(peak, 2)} label="largest field on a plate" alarming={flat || peak > 2} />
        </div>
        <DemoCallout tone={share <= 50 ? undefined : 'rose'}>
          {inPlate
            ? 'The probe is inside a plate, where there is no field.'
            : flat
              ? 'At the edge of an infinitely thin plate the field has no limit. Real edges are rounded, but the crowding is real, and it is where sparks start. Bend the plates back.'
              : share <= 50
                ? 'Shaped like this, the plates have their strongest field in the flat part. Nowhere along the curved edge is it any stronger.'
                : `The field at the bend is ${formatReal(peak, 2)} times the field between the plates. Bend them back further.`}
        </DemoCallout>
        <DemoNote>Any curve of equal voltage can be replaced by a metal plate of that shape without changing the field outside it. The same map therefore solves a whole family of plates. The colours show the voltage around the flat plates.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
