'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, scale, sub } from '@/lib/complex/arithmetic';
import { clockwiseTurns, closedPoles, marginOf, nyquistCurve, openPoles, PLANTS, stepResponse } from '@/lib/complex/feedback';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, LineChart, OptionGroup, tidyZero } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** A feedback loop judged by counting turns round −1, by its poles, and by simulating it. */

const START: Record<string, number> = { 'three-lags': 4, 'two-lags': 4, unstable: 4, conditional: 0.2 };
const SECONDS: Record<string, number> = { 'three-lags': 30, 'two-lags': 15, unstable: 12, conditional: 80 };

export function NyquistTest() {
  const [id, setId] = useState(PLANTS[0].id);
  const plant = PLANTS.find((p) => p.id === id)!;
  const [logK, setLogK] = useState(Math.log10(START[id]));
  const k = 10 ** logK;
  const curve = useMemo(() => nyquistCurve(plant, k), [plant, k]);
  const N = clockwiseTurns(curve);
  const P = openPoles(plant).filter((p) => p.re > 0).length;
  const Z = N + P;
  const margin = marginOf(curve);
  const poles = closedPoles(plant, k);
  const bad = poles.filter((p) => p.re > 0);
  const response = useMemo(() => stepResponse(plant, k, SECONDS[plant.id]), [plant, k]);
  const edge = margin < 0.02;
  const stable = Z === 0;
  const half = Math.max(1.8, Math.min(6, 0.62 * Math.max(...curve.map((p) => abs(p.value)))));
  const ys = response.map((p) => p.y);
  const [lo, hi] = [Math.max(-20, Math.min(-0.2, ...ys)), Math.min(20, Math.max(1.8, ...ys))];
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane view={{ re: half > 3 ? 0.5 * half : 0.3, im: 0, half }} label="The Nyquist curve" caption="kG(iω) as the frequency ω runs from −∞ to ∞" overlay={(pen) => {
          pen.line(curve.map((p) => p.value), INK.output, { width: 2.5 });
          for (const j of [440, 520, 680, 760]) {
            const from = curve[j].value;
            const step = sub(curve[j + 2].value, from);
            pen.arrow(from, add(from, scale(step, 16 / (pen.unit * (abs(step) || 1)))), INK.output, 2.5);
          }
          pen.dot(cx(-1), INK.bad, 6);
          pen.text(cx(-1), '−1', INK.bad, { dx: -10, dy: -12, align: 'right' });
        }} />
        <LineChart
          label="Simulation of the loop after a step"
          series={[{ points: response.map((p) => [p.t, p.y] as const), colour: stable ? INK.exact : INK.bad }]}
          x={[0, SECONDS[plant.id]]}
          y={[lo, hi]}
          xTicks={[0, SECONDS[plant.id] / 2, SECONDS[plant.id]]}
          yTicks={[0, 1, ...(hi > 4 ? [Math.round(hi)] : []), ...(lo < -4 ? [Math.round(lo)] : [])]}
          marks={[{ y: 1, colour: INK.path }]}
          xLabel="time"
          yLabel="output, asked to go from 0 to 1"
          height={270}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="System G(s)" className="flex-wrap" options={PLANTS.map((p) => ({ value: p.id, label: p.name }))} value={id} onValueChange={(v) => {
          setId(v);
          setLogK(Math.log10(START[v]));
        }} />
        <LabeledSlider label="gain k" value={logK} min={-3} max={2} step={0.02} displayValue={formatReal(k, k < 1 ? 3 : 2)} onValueChange={setLogK} />
        <Legend items={[[INK.output, 'the curve kG(iω)'], [INK.bad, 'the point −1'], [INK.path, 'the target, 1']]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={edge ? '–' : String(N).replace('-', '−')} label="N: clockwise turns round −1" />
          <DemoStat value={String(P)} label="P: unstable poles of G itself" />
          <DemoStat value={edge ? '–' : String(Z)} label="Z = N + P: unstable poles of the loop" alarming={!stable} />
        </div>
        <p className="font-mono text-xs leading-relaxed text-muted-foreground">Poles of the closed loop, solved for directly: {poles.map((p) => formatComplex(tidyZero(p, 1e-6), 2)).join(',  ')}. {bad.length} in the right half-plane.</p>
        <DemoCallout tone={stable && !edge ? undefined : 'rose'}>
          {edge
            ? 'The curve passes almost through −1. The loop is on the edge, and the output rings on and on.'
            : id === 'conditional' && k < 0.0035 && stable
              ? 'Stable at a very small gain. Raise it.'
              : id === 'conditional' && !stable
                ? 'Unstable, though both a smaller and a larger gain are stable. “Turn it down” is not always safe advice, and counting turns shows it at once.'
                : stable
                  ? P > 0
                    ? `G alone is unstable, and feedback has tamed it: the curve goes round −1 once anticlockwise, which cancels the bad pole. The nearest it comes to −1 is ${formatReal(margin)}.`
                    : `The curve does not go round −1, so the loop is stable, and the simulation settles. The nearest it comes to −1 is ${formatReal(margin)}: the smaller that is, the more the output rings.`
                  : `Z is ${Z}: ${Z === 1 ? 'one pole of the loop has' : 'a pair of poles has'} crossed into the right half-plane, and the simulated output runs away.`}
        </DemoCallout>
        <DemoNote>A stable loop settles at kG(0)/(1 + kG(0)), short of 1. The simulation integrates the differential equation of the loop and uses neither the curve nor the poles to decide anything but its step size.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
