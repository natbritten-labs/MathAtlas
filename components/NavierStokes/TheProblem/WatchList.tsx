'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';
import { START_OPTIONS, startFlow } from './StirTheFluid';

/**
 * The quantities a breakdown would send to infinity, measured on a running 2D flow and set beside
 * the simplest equation that does blow up, y′ = y², whose solution y₀/(1 − y₀t) reaches infinity
 * at t = 1/y₀.
 */

type Start = 'shear' | 'eddies' | 'pair';
type Quantity = 'vorticity' | 'enstrophy' | 'bkm';

export function WatchList({ grid = 64, until = 12 }: { grid?: number; until?: number }) {
  const [start, setStart] = useState<Start>('pair');
  const [quantity, setQuantity] = useState<Quantity>('vorticity');
  const [y0Tenths, setY0Tenths] = useState(3);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const sim = useFlowSim(box, { n: grid, nu: 0.002, start: (m) => startFlow(start, m), until, dtMax: 0.05 }, running, 0.05, 8);
  const hist = sim.history;
  const value = (q: Quantity, d: (typeof hist)[number]) => (q === 'vorticity' ? d.maxVorticity : q === 'enstrophy' ? d.enstrophy : d.bkm);
  const first = value(quantity, hist[0]);
  // Scale the model so it starts at the same value as the measured quantity.
  const y0 = y0Tenths / 10;
  const tBlow = 1 / y0;
  const model = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 400; i++) {
      const t = (i / 400) * Math.min(until, tBlow * 0.995);
      pts.push([t, (first || 1) / (1 - y0 * t)]);
    }
    return pts;
  }, [first, y0, until, tBlow]);
  const measured = hist.map((d) => [d.t, value(quantity, d)] as [number, number]);
  const last = hist[hist.length - 1];
  const peak = Math.max(...measured.map((p) => p[1]));
  const names: Record<Quantity, string> = { vorticity: 'largest |ω|', enstrophy: 'enstrophy ½⟨ω²⟩', bkm: '∫ max|ω| dt' };

  let callout = `After t = ${last.t.toFixed(1)} the ${names[quantity]} of the flow has reached at most ${fmt(peak)}, against ${fmt(first)} at the start. `;
  if (quantity === 'bkm')
    callout += `It grows, but no faster than a straight line: by the Beale–Kato–Majda theorem a singularity needs this integral to become infinite at a finite time, and the model curve shows what that would look like.`;
  else if (quantity === 'vorticity')
    callout += `In two dimensions the largest vorticity can only fall when nothing stirs the fluid: each blob of fluid carries its spin with it and viscosity spreads it out. The pink curve, the solution of y′ = y² scaled to the same start, reaches infinity at t = ${fmt(tBlow)}.`;
  else callout += `Enstrophy can only fall in an unforced 2D flow; in 3D it can grow, and whether it can grow to infinity in finite time is the Millennium problem in another form.`;

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label={`The ${names[quantity]} of a running 2D flow against a model that blows up.`}
          series={[
            { points: measured, color: INK.flow, label: `flow: ${names[quantity]}` },
            { points: model, color: INK.exact, dashed: true, label: 'model y′ = cy²' },
          ]}
          xDomain={[0, until]}
          yDomain={[0, Math.max(peak * 1.5, first * 4, 1e-9)]}
          markers={tBlow <= until ? [{ x: tBlow, color: INK.dissipation, label: 'model blow-up' }] : []}
          xLabel="time t"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting flow"
          options={START_OPTIONS.filter((o) => o.value !== 'still') as { value: Start; label: string }[]}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            setTimeout(() => sim.reset(), 0);
          }}
        />
        <OptionGroup
          aria-label="Quantity"
          options={[
            { value: 'vorticity', label: 'Largest vorticity' },
            { value: 'enstrophy', label: 'Enstrophy' },
            { value: 'bkm', label: 'BKM integral' },
          ]}
          value={quantity}
          onValueChange={setQuantity}
        />
        <LabeledSlider label="Model growth rate y_0" value={y0Tenths} min={1} max={20} displayValue={y0.toFixed(1)} onValueChange={(v) => setY0Tenths(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => sim.reset()}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={last.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(value(quantity, last))} label={`Now: ${names[quantity]}`} tone="amber" />
          <DemoStat value={fmt(tBlow)} label="Model blow-up time 1/y_0" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The violet curve is measured on a {grid} × {grid} solver with ν = 0.002, sampled every 0.05 time units up to t = {until}. The dashed curve is the exact solution
          of y′ = y<sub>0</sub>y²/y(0), drawn from the same starting value: it shows what a finite-time breakdown looks like on a chart.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
