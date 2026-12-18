'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim } from '../shared/useFlowSim';
import { START_OPTIONS, startFlow } from '../TheProblem/StirTheFluid';

/**
 * Enstrophy in a 2D flow: it falls at exactly the rate 2νP whatever the flow does, so only the
 * reader's own pushes can raise it.
 */

type Start = 'shear' | 'eddies' | 'pair';
const NUS = [0.001, 0.002, 0.005, 0.01, 0.02];

export function EnstrophyFalls({ grid = 64 }: { grid?: number }) {
  const [start, setStart] = useState<Start>('eddies');
  const [nuIndex, setNuIndex] = useState(2);
  const [running, setRunning] = useState(true);
  const [pushes, setPushes] = useState<number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  const sim = useFlowSim(box, { n: grid, nu, start: (m) => startFlow(start, m), dtMax: 0.04, rate: 1.5 }, running);
  const { flow, history } = sim;
  const d = flow.diagnostics();
  const all = [...history, d];
  const z0 = history[0].enstrophy;
  const top = all.reduce((m, p) => Math.max(m, p.enstrophy), 0);
  const restart = () => {
    setPushes([]);
    sim.reset();
  };
  // Rises that no push explains: the theorem says there are none beyond rounding and grid error.
  const rises = all.filter((p, i) => i > 0 && p.enstrophy > all[i - 1].enstrophy * (1 + 1e-9) && !pushes.some((t) => t >= all[i - 1].t - 1e-9 && t <= p.t + 1e-9)).length;

  const callout =
    pushes.length === 0
      ? `Left alone, the enstrophy has fallen from ${fmt(z0)} to ${fmt(d.enstrophy)}${rises === 0 ? ' without a single rise in the samples taken' : ''}. It is falling now at 2νP = ${fmt(2 * nu * d.palinstrophy)} per unit time, where P measures how sharply the vorticity varies. Try to make it go up.`
      : `Only your ${pushes.length === 1 ? 'push' : 'pushes'} lifted the enstrophy, at the dashed ${pushes.length === 1 ? 'line' : 'lines'}. Between pushes it can only fall: a flat flow cannot stretch its own vortices, however violently it moves.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas
          field={flow.vorticity()}
          nx={grid}
          scale={Math.max(0.3, d.maxVorticity * 0.8)}
          revision={sim.tick}
          maxHeight={360}
          label="Vorticity of the flow. Drag to push it."
          onStir={(x, y, dx, dy) => {
            sim.stir(x, y, dx, dy, 4);
            setPushes((p) => (p.length && flow.t - p[p.length - 1] < 0.1 ? p : [...p, flow.t].slice(-40)));
          }}
        />
        <LineChart
          label="Enstrophy against time."
          series={[{ points: all.map((p) => [p.t, p.enstrophy]), color: INK.enstrophy, label: 'enstrophy Z = ½⟨ω²⟩' }]}
          xDomain={[0, Math.max(4, d.t)]}
          yDomain={[0, Math.max(top * 1.1, 1e-9)]}
          markers={pushes.map((x) => ({ x, color: INK.dissipation }))}
          height={(w) => Math.min(340, Math.max(230, w * 0.7))}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting flow"
          options={START_OPTIONS.filter((o) => o.value !== 'still') as { value: Start; label: string }[]}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            setTimeout(restart, 0);
          }}
        />
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(d.enstrophy)} label="Enstrophy now" tone="amber" />
          <DemoStat value={fmt(d.palinstrophy)} label="P = ½⟨|∇ω|²⟩" />
          <DemoStat value={fmt(d.energy)} label="Energy" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Averages over a {grid} × {grid} periodic grid. P itself is free to rise, and often does: that is the fine structure forming. It makes the enstrophy fall
          faster.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
