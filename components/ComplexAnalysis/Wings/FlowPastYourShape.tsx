'use client';

import React, { useMemo, useState } from 'react';
import { cx, formatReal, polar, TAU, type Complex } from '@/lib/complex/arithmetic';
import { blasiusForce, drawnBody } from '@/lib/complex/flow';
import { crossesItself } from '@/lib/complex/zipper';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, ellipsePath, LabeledSlider, Legend, OptionGroup, ToggleButton, useLoopPath, useSettled } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { airStreams, pressureImage } from './air';

/** Ideal flow round any shape the reader draws, by mapping its outside to the outside of a circle. */

const VIEW = { re: 0, im: 0, half: 3 };
const POINTS = 96;
const SHAPES: Record<string, Complex[]> = {
  pebble: Array.from({ length: POINTS }, (_, k) => {
    const t = (TAU * k) / POINTS;
    return polar(1 + 0.25 * Math.cos(2 * t + 0.6) + 0.12 * Math.sin(3 * t), t);
  }),
  car: Array.from({ length: POINTS }, (_, k) => {
    const t = (TAU * k) / POINTS;
    const x = 1.7 * Math.cos(t);
    const roof = 0.45 + 0.5 * Math.exp(-(((x - 0.15) / 0.7) ** 4));
    return cx(x, Math.sin(t) > 0 ? roof * Math.abs(Math.sin(t)) ** 0.4 : -0.45 * Math.abs(Math.sin(t)) ** 0.4);
  }),
  'tilted plate': ellipsePath(cx(0), 1.5, 0.16, -0.5, POINTS),
};

export function FlowPastYourShape() {
  const [shape, setShape] = useState('pebble');
  const { loop, setLoop, drawing, setDrawing, onStroke } = useLoopPath(SHAPES.pebble, POINTS);
  const [degrees, setDegrees] = useState(0);
  const [gamma, setGamma] = useState(0);
  const settled = useSettled(loop, 60);
  const alpha = useSettled((degrees * Math.PI) / 180, 40);
  const swirl = useSettled(gamma, 40);
  const tangled = useMemo(() => crossesItself(settled), [settled]);
  const body = useMemo(() => (tangled ? null : drawnBody(settled)), [settled, tangled]);
  const flow = useMemo(() => (body ? {
    streams: airStreams(body, alpha, swirl, VIEW.half, 17, 0.08),
    backdrop: pressureImage(body, alpha, swirl, VIEW, 56),
    force: blasiusForce(body, alpha, swirl, 1.5, 200),
  } : null), [body, alpha, swirl]);
  const zero = (v: number) => formatReal(Math.abs(v) < 5e-3 ? 0 : v, 2);
  return (
    <DemoFrame>
      <div className="p-3 sm:p-4">
        <div className="mx-auto max-w-xl">
          <Plane view={VIEW} axes={false} backdrop={flow?.backdrop} label="Flow past your shape" drawing={drawing} onStroke={(p) => {
            setShape('');
            onStroke(p);
          }} overlay={(pen) => {
            for (const s of flow?.streams ?? []) pen.line(s, 'rgba(226,232,240,0.75)', { width: 1.2 });
            pen.line(loop, INK.path, { closed: true, fill: '#1e293b' });
          }} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={drawing} onPressedChange={setDrawing}>Draw a shape</ToggleButton>
          <OptionGroup aria-label="Ready-made shapes" className="flex-wrap" options={Object.keys(SHAPES).map((k) => ({ value: k, label: k }))} value={shape} onValueChange={(k) => {
            setShape(k);
            setDrawing(false);
            setLoop(SHAPES[k]);
          }} />
        </div>
        <LabeledSlider label="angle of the wind" value={degrees} min={-90} max={90} step={5} displayValue={`${degrees}°`} onValueChange={setDegrees} />
        <LabeledSlider label="clockwise circulation Γ" value={gamma} min={-8} max={8} step={0.5} displayValue={formatReal(gamma, 1)} onValueChange={setGamma} />
        <Legend items={[['#fb923c', 'high pressure, slow air'], ['#2563eb', 'low pressure, fast air']]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={flow ? zero(flow.force.drag) : '–'} label="drag on your shape" />
          <DemoStat value={flow ? zero(flow.force.lift) : '–'} label="lift on it" />
        </div>
        <DemoCallout tone={flow ? 'rose' : undefined}>
          {flow
            ? 'The drag is 0 for every shape, whatever the wind. That is d’Alembert’s paradox, and anyone who has cycled into a wind knows it is false. Ideal flow leaves out friction, and with it the wake behind a blunt body.'
            : tangled
              ? 'This curve crosses itself. Draw it again.'
              : 'Part of the outside of this shape is a channel too thin for the computer’s arithmetic. Draw a plainer one.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
