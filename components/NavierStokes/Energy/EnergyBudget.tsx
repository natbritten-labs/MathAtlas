'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { randomVorticity } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';

/**
 * The energy account of a flow the reader stirs: what was put in, what is still moving and what
 * viscosity has turned into heat, with the books balancing to many digits.
 */

const NUS = [0.002, 0.005, 0.01, 0.02, 0.05];

export function EnergyBudget({ grid = 64 }: { grid?: number }) {
  const [nuIndex, setNuIndex] = useState(1);
  const [running, setRunning] = useState(true);
  const [stirs, setStirs] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  const start = useMemo(() => (m: number) => ({ kind: 'vorticity' as const, w: randomVorticity(m, 5, 3, 1) }), []);
  const sim = useFlowSim(box, { n: grid, nu, start, dtMax: 0.04, rate: 1.5 }, running);
  const { flow, history } = sim;
  const d = flow.diagnostics();
  const e0 = history[0].energy;
  const all = [...history, d];
  const put = e0 + d.injected;
  const gap = Math.abs(put - d.energy - d.dissipated) / Math.max(1e-12, put);
  const rate = 2 * nu * d.enstrophy;

  const callout =
    stirs === 0
      ? `The fluid began with ${fmt(e0)} units of energy. ${fmt(d.energy)} are still moving and ${fmt(d.dissipated)} have become heat. Drag across the picture to put some in yourself.`
      : `Your ${stirs === 1 ? 'push has' : 'pushes have'} changed the energy by ${fmt(d.injected)} in all${d.injected < 0 ? ': you pushed against the motion and took energy out' : ''}. Of the ${fmt(put)} supplied altogether, ${((100 * d.dissipated) / put).toFixed(0)}% is now heat. The account balances to about one part in ${gap > 0 ? fmt(1 / Math.max(gap, 1e-16), 1) : '10¹⁶'}.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas
          field={flow.vorticity()}
          nx={grid}
          scale={Math.max(0.5, d.maxVorticity * 0.8)}
          revision={sim.tick}
          maxHeight={380}
          label="Vorticity of the flow. Drag to push the fluid."
          onStir={(x, y, dx, dy) => {
            sim.stir(x, y, dx, dy, 4);
            setStirs((k) => k + 1);
          }}
        />
        <LineChart
          label="Energy supplied, energy still moving and energy turned to heat, against time."
          series={[
            { points: all.map((p) => [p.t, e0 + p.injected]), color: INK.exact, dashed: true, label: 'supplied' },
            { points: all.map((p) => [p.t, p.energy]), color: INK.energy, label: 'moving' },
            { points: all.map((p) => [p.t, p.dissipated]), color: INK.dissipation, label: 'heat' },
          ]}
          xDomain={[0, Math.max(4, d.t)]}
          yDomain={[0, Math.max(...all.map((p) => e0 + p.injected)) * 1.15]}
          height={(w) => Math.min(360, Math.max(230, w * 0.7))}
          xLabel="time"
          yLabel="energy"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setStirs(0);
              sim.reset();
            }}
          >
            Start again
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(d.energy)} label="Energy E, still moving" tone="emerald" />
          <DemoStat value={fmt(d.dissipated)} label="Turned to heat" tone="rose" />
          <DemoStat value={fmt(d.enstrophy)} label="Enstrophy Z = ½⟨ω²⟩" tone="amber" />
          <DemoStat value={fmt(rate)} label="Energy lost per unit time, 2νZ" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Energies are averages over the {grid} × {grid} periodic box. The heat is added up step by step from 2νZ and the pushes from the work they do, separately from
          the energy itself, so the balance is a real check on the solver. The arrow keys push the fluid when the picture has focus.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
