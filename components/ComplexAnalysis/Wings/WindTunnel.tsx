'use client';

import React, { useMemo, useState } from 'react';
import { formatReal } from '@/lib/complex/arithmetic';
import { idealLift, LADSON, nacaBody } from '@/lib/complex/naca';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, LineChart } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { airStreams, pressureImage } from './air';

/** Lift of a real wing section, measured in a wind tunnel, against ideal flow with Kutta's condition. */

const CHORD = 3.2;
const VIEW = { re: 0, im: 0, half: 2.4 };

export function WindTunnel() {
  const [k, setK] = useState(6);
  const body = useMemo(() => nacaBody(CHORD), []);
  const [degrees, lift, drag] = LADSON[k];
  const alpha = (degrees * Math.PI) / 180;
  const gamma = body ? (idealLift(body, CHORD, alpha) * CHORD) / 2 : 0;
  const air = useMemo(() => body && { streams: airStreams(body, alpha, gamma, VIEW.half, 15, 0.08), backdrop: pressureImage(body, alpha, gamma, VIEW, 80) }, [body, alpha, gamma]);
  const line = useMemo(() => (body ? Array.from({ length: 51 }, (_, j) => {
    const a = -5 + j / 2;
    return [a, idealLift(body, CHORD, (a * Math.PI) / 180)] as const;
  }) : []), [body]);
  const ideal = body ? idealLift(body, CHORD, alpha) : NaN;
  const signed = (v: number, d: number) => formatReal(v, d);
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <LineChart
          label="Lift coefficient against angle of attack, measured and ideal"
          series={[
            { points: line, colour: INK.output },
            { points: LADSON.map(([a, c]) => [a, c] as const), colour: INK.measured, dots: true, width: 1 },
          ]}
          x={[-5, 20]}
          y={[-0.7, 2.5]}
          xTicks={[-5, 0, 5, 10, 15, 20]}
          yTicks={[-0.5, 0, 0.5, 1, 1.5, 2, 2.5]}
          marks={[{ x: degrees, colour: INK.white }]}
          xLabel="angle of attack, degrees"
          yLabel="lift coefficient"
          height={330}
        />
        <Plane view={VIEW} axes={false} backdrop={air?.backdrop} label="Ideal flow round the section" caption="Ideal flow at this angle. Past 17° the real flow looks nothing like it" overlay={(pen) => {
          for (const s of air?.streams ?? []) pen.line(s, 'rgba(226,232,240,0.75)', { width: 1.2 });
          if (body) pen.line(body.outline, INK.path, { closed: true, fill: '#1e293b' });
        }} />
      </div>
      <DemoControls>
        <LabeledSlider label="measurement" value={k} min={0} max={LADSON.length - 1} displayValue={`angle ${signed(degrees, 2)}°`} onValueChange={setK} />
        <Legend items={[[INK.measured, 'measured lift'], [INK.output, 'ideal flow with Kutta’s condition']]} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={signed(lift, 3)} label="lift coefficient, measured" />
          <DemoStat value={signed(ideal, 3)} label="lift coefficient, ideal" />
          <DemoStat value={signed(drag, 4)} label="drag coefficient, measured" />
          <DemoStat value="0" label="drag coefficient, ideal" />
        </div>
        <DemoCallout tone={degrees < 17.5 ? undefined : 'rose'}>
          {degrees > 17.5
            ? 'The wing has stalled. The air has come away from its upper side, much of the lift is gone, and the drag is several times what it was. Nothing in the ideal flow warns of it.'
            : degrees > 11
              ? 'The measured lift is falling behind. The slowed layer of air next to the wing is thickening, and it changes the shape the outer flow sees.'
              : Math.abs(degrees) < 1
                ? 'A symmetrical section meeting the wind head on: no lift in theory, and next to none in the tunnel.'
                : `Ideal flow gives ${formatReal(100 * Math.abs(ideal / lift - 1), 0)}% more lift than was measured. That is close, for a theory with no friction in it.`}
        </DemoCallout>
        <DemoNote>
          Measured on a NACA 0012 section at Reynolds number 6 million and Mach 0.15, with the boundary layer made turbulent by strips of 80 grit. Data: C. L. Ladson, NASA Technical Memorandum 4074, 1988, from{' '}
          <a className="underline underline-offset-2" href="https://tmbwg.github.io/turbmodels/naca0012_val.html" target="_blank" rel="noopener noreferrer">NASA’s Turbulence Modeling Resource</a>. The ideal lift comes from the numerical Riemann map of the outside of the section.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
