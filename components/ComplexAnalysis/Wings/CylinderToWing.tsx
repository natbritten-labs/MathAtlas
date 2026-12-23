'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatReal, polar, scale, TAU, type Complex } from '@/lib/complex/arithmetic';
import { blasiusForce, joukowsky, kuttaCirculation, velocity } from '@/lib/complex/flow';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, OptionGroup } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { airStreams, pressureImage } from './air';

/** Flow round a circle carried to flow round a wing by z + 1/z, with the circulation in the reader's hands. */

type Mode = 'kutta' | 'none' | 'choose';
const VIEW = { re: 0, im: 0, half: 3.2 };
const STREAM = 'rgba(226,232,240,0.75)';

export function CylinderToWing() {
  const [centre, setCentre] = useState(cx(-0.1, 0.1));
  const [degrees, setDegrees] = useState(8);
  const [mode, setMode] = useState<Mode>('kutta');
  const [chosen, setChosen] = useState(2);
  const alpha = (degrees * Math.PI) / 180;
  const body = useMemo(() => joukowsky(centre), [centre]);
  const gamma = mode === 'kutta' ? kuttaCirculation(body, alpha)! : mode === 'none' ? 0 : chosen;
  const streams = useMemo(() => airStreams(body, alpha, gamma, VIEW.half), [body, alpha, gamma]);
  const backdrop = useMemo(() => pressureImage(body, alpha, gamma, VIEW), [body, alpha, gamma]);
  const force = useMemo(() => blasiusForce(body, alpha, gamma), [body, alpha, gamma]);
  const edgeSpeed = abs(velocity(body, polar(1.0005, body.trailing!), alpha, gamma));
  const inCircle = useMemo(() => streams.map((s) => s.map((z) => add(centre, scale(body.toCircle(z), body.size)))), [streams, body, centre]);
  const zero = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v);
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} axes={false} label="Flow round a circle" caption="Flow round a circle. Drag its centre" overlay={(pen) => {
          for (const s of inCircle) pen.line(s, STREAM, { width: 1.2 });
          pen.line(circlePath(centre, body.size), INK.path, { closed: true, fill: '#1e293b' });
          pen.dot(cx(1), INK.bad, 5);
          pen.dot(cx(-1), INK.white, 3);
          pen.text(cx(1), '1', INK.bad);
        }} handles={[{ id: 'centre', label: 'centre of the circle', z: centre, onMove: (z: Complex) => setCentre(cx(Math.max(-0.35, Math.min(0, z.re)), Math.max(0, Math.min(0.4, z.im)))) }]} />
        <Plane view={VIEW} axes={false} backdrop={backdrop} label="Flow round the wing" caption="The same flow after z + 1/z, coloured by pressure" overlay={(pen) => {
          for (const s of streams) pen.line(s, STREAM, { width: 1.2 });
          pen.line(body.outline, INK.path, { closed: true, fill: '#1e293b' });
          pen.dot(cx(2), INK.bad, 4);
        }} />
      </div>
      <DemoControls>
        <LabeledSlider label="angle of the wind" value={degrees} min={-10} max={20} step={0.5} displayValue={`${formatReal(degrees, 1)}°`} onValueChange={setDegrees} />
        <OptionGroup aria-label="Circulation" className="flex-wrap" options={[{ value: 'kutta' as Mode, label: 'smooth at the sharp edge' }, { value: 'none' as Mode, label: 'no circulation' }, { value: 'choose' as Mode, label: 'choose it' }]} value={mode} onValueChange={(v) => {
          if (v === 'choose') setChosen(Math.round(Math.max(-4, Math.min(8, gamma)) * 10) / 10);
          setMode(v);
        }} />
        {mode === 'choose' && <LabeledSlider label="clockwise circulation Γ" value={chosen} min={-4} max={8} step={0.1} displayValue={formatReal(chosen)} onValueChange={setChosen} />}
        <Legend items={[['#fb923c', 'high pressure, slow air'], ['#2563eb', 'low pressure, fast air'], [INK.bad, 'the point 1, and the sharp edge it becomes']]} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatReal(zero(force.lift), 3)} label="lift, added up round the wing" />
          <DemoStat value={formatReal(zero(gamma), 3)} label="circulation Γ, with density and wind speed 1" />
          <DemoStat value={formatReal(zero(force.drag), 3)} label="drag, added up round the wing" />
          <DemoStat value={edgeSpeed > 20 ? 'huge' : formatReal(edgeSpeed, 2)} label="speed of the air at the sharp edge" alarming={edgeSpeed > 20} />
        </div>
        <DemoCallout tone={mode === 'kutta' ? undefined : 'rose'}>
          {mode === 'kutta'
            ? 'Air leaves the sharp edge smoothly. That fixes the circulation, and the circulation is the lift.'
            : mode === 'none'
              ? 'With no circulation there is no lift, and air whips round the sharp edge without limit. The equations allow it. Real air does not do it.'
              : Math.abs(gamma - kuttaCirculation(body, alpha)!) < 0.06
                ? 'You have found it: at this circulation the air leaves the sharp edge smoothly.'
                : 'Every circulation gives a flow that satisfies the equations, each with its own lift. Find the one where the air leaves the sharp edge smoothly.'}
        </DemoCallout>
        <DemoNote>A circle through 1 becomes a wing with a sharp edge at 2. Its thickness comes from how far left the centre is, its curve from how far up. The circulation is {formatReal(Math.abs(gamma) / TAU, 2)} × 2π.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
