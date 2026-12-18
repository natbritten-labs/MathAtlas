'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gaussianVortices, randomVorticity, shearLayers } from '@/lib/navier-stokes/flow2d';
import { stripes } from '@/lib/navier-stokes/dye';
import { FieldCanvas } from '../shared/FieldCanvas';
import { fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim, type FlowStart } from '../shared/useFlowSim';
import { defaultGrid } from '../shared/useStepper';

/**
 * A live 2D Navier–Stokes flow on a periodic square that the reader stirs by dragging (or with the
 * arrow keys). Shows vorticity or a dye carried by the flow, with the energy, the largest
 * vorticity and the running Beale–Kato–Majda integral.
 */

type Start = 'still' | 'shear' | 'eddies' | 'pair';
type View = 'vorticity' | 'dye';

export const START_OPTIONS: { value: Start; label: string }[] = [
  { value: 'still', label: 'Still water' },
  { value: 'shear', label: 'Two jets' },
  { value: 'eddies', label: 'Random eddies' },
  { value: 'pair', label: 'Two vortices' },
];

export function startFlow(start: Start, n: number): FlowStart {
  switch (start) {
    case 'still':
      return { kind: 'vorticity', w: new Float64Array(n * n) };
    case 'shear': {
      const { u, v } = shearLayers(n, n <= 64 ? 0.3 : 0.18, 0.08);
      return { kind: 'velocity', u, v };
    }
    case 'eddies':
      return { kind: 'vorticity', w: randomVorticity(n, 11, 4, 0.8) };
    case 'pair':
      return {
        kind: 'vorticity',
        w: gaussianVortices(n, [
          { x: 2.6, y: Math.PI, strength: 5, radius: 0.45 },
          { x: 3.7, y: Math.PI, strength: 5, radius: 0.45 },
        ]),
      };
  }
}

const NU_STEPS = [0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02];

export function StirTheFluid({ grid }: { grid?: number }) {
  const n = useMemo(() => grid ?? defaultGrid(), [grid]);
  const [start, setStart] = useState<Start>('shear');
  const [view, setView] = useState<View>('vorticity');
  const [nuIndex, setNuIndex] = useState(2);
  const [running, setRunning] = useState(true);
  const [stirred, setStirred] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = NU_STEPS[nuIndex];
  const sim = useFlowSim(box, { n, nu, start: (m) => startFlow(start, m), dye: (m) => stripes(m, 3), dtMax: 0.05 }, running);
  const { flow } = sim;
  const d = flow.diagnostics();
  const w = view === 'vorticity' ? flow.vorticity() : sim.dye!;
  const first = sim.history[0];
  const scale = view === 'vorticity' ? Math.max(0.3, (first?.maxVorticity ?? 1) * 0.3, d.maxVorticity * 0.8) : 1;

  const restart = (s: Start) => {
    setStart(s);
    setStirred(0);
    // Rebuild on the next tick, after the setup has the new start.
    setTimeout(() => sim.reset(), 0);
  };

  let callout: string;
  if (stirred === 0 && start === 'still') callout = 'The water is still. Drag across the square (or focus it and press the arrow keys) to push the fluid and watch what it does next.';
  else if (stirred === 0)
    callout = `The flow is evolving by itself under the Navier–Stokes equations. Viscosity ν = ${nu} has turned ${fmt(d.dissipated)} of the energy into heat so far. Drag across the square to stir it.`;
  else
    callout = `You have stirred ${stirred} time${stirred === 1 ? '' : 's'}, putting in ${fmt(d.injected)} units of energy; viscosity has turned ${fmt(d.dissipated)} into heat. The largest vorticity is ${fmt(d.maxVorticity)}. In two dimensions the theorem says it stays finite whatever you do; the open question is whether the same is true in three.`;
  if (nu <= 0.0005) callout += ' At this low viscosity the flow keeps its fine structure for longer, and the computed solution needs every grid point it has.';

  return (
    <DemoFrame>
      <div ref={box} className="p-3" style={{ background: INK.background }}>
        <FieldCanvas
          field={w}
          nx={n}
          scale={scale}
          colormap={view === 'vorticity' ? 'diverging' : 'dye'}
          revision={sim.tick}
          label={view === 'vorticity' ? 'Vorticity of the flow: orange spins anticlockwise, blue clockwise.' : 'Dye carried by the flow.'}
          onStir={(x, y, dx, dy) => {
            sim.stir(x, y, dx, dy);
            setStirred((k) => k + 1);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Starting flow" options={START_OPTIONS} value={start} onValueChange={restart} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="View"
            options={[
              { value: 'vorticity', label: 'Vorticity' },
              { value: 'dye', label: 'Dye' },
            ]}
            value={view}
            onValueChange={setView}
          />
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => restart(start)}>Reset</ActionButton>
        </div>
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NU_STEPS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(d.energy)} label="Energy ½⟨|u|²⟩" tone="emerald" />
          <DemoStat value={fmt(d.maxVorticity)} label="Largest |ω|" tone="amber" />
          <DemoStat value={fmt(d.bkm)} label="∫ max|ω| dt so far" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A pseudo-spectral solver on a {n} × {n} periodic grid (the fluid leaving one edge comes back on the opposite one), with viscosity applied exactly in Fourier
          space and the pressure imposed by projection. Orange: anticlockwise spin; blue: clockwise. Runs only while on screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
