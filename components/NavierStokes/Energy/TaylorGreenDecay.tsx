'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Flow2D, randomVorticity, taylorGreen } from '@/lib/navier-stokes/flow2d';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';
import { useFlowSim, type FlowStart } from '../shared/useFlowSim';

/**
 * The Taylor–Green vortex, an exact solution whose energy falls as e^{−4νm²t}: the solver against
 * the formula, with an optional nudge that breaks the symmetry.
 */

const NUS = [0.005, 0.01, 0.02, 0.05, 0.1];

function startTaylorGreen(n: number, m: number, nudge: number): FlowStart {
  const { u, v } = taylorGreen(n, 1, m);
  if (nudge === 0) return { kind: 'velocity', u, v };
  const f = new Flow2D({ n, nu: 0 });
  f.setVorticity(randomVorticity(n, 8, 2, nudge));
  const p = f.velocity();
  return { kind: 'velocity', u: u.map((x, i) => x + p.u[i]), v: v.map((x, i) => x + p.v[i]) };
}

export function TaylorGreenDecay({ grid = 32 }: { grid?: number }) {
  const [m, setM] = useState(2);
  const [nuIndex, setNuIndex] = useState(1);
  const [nudge, setNudge] = useState<'none' | 'small'>('none');
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const nu = NUS[nuIndex];
  const until = Math.min(30, 2 / (4 * nu * m * m) + 4);
  const size = nudge === 'none' ? 0 : 0.1;
  const start = useMemo(() => (n: number) => startTaylorGreen(n, m, size), [m, size]);
  const sim = useFlowSim(box, { n: grid, nu, start, until, dtMax: 0.05, rate: until / 8 }, running, until / 200);
  const { flow, history } = sim;
  const d = flow.diagnostics();
  const e0 = history[0].energy;
  const exact = (t: number) => e0 * Math.exp(-4 * nu * m * m * t);
  const err = Math.abs(d.energy / exact(d.t) - 1);
  const half = Math.log(2) / (4 * nu * m * m);
  const restart = () => setTimeout(() => sim.reset(), 0);

  const callout =
    nudge === 'none'
      ? `The formula says the energy halves every ${fmt(half)} time units. At t = ${d.t.toFixed(1)} the solver’s energy is ${fmt(d.energy, 5)} and the formula’s is ${fmt(exact(d.t), 5)}: they differ by ${err < 1e-13 ? 'rounding error' : `${fmt(err, 2)} of the value`}. Doubling the number of vortices along each side makes the decay four times as fast.`
      : `The nudge is small, but advection works on it: the neat pattern ${d.t > 3 ? 'has begun to break' : 'will break'} up, and the energy no longer has to follow the formula. It is now ${fmt(d.energy / exact(d.t))} times what the undisturbed vortex would have. Merging into larger eddies slows the loss.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas field={flow.vorticity()} nx={grid} scale={Math.max(0.2, d.maxVorticity)} revision={sim.tick} maxHeight={340} label="Vorticity of the Taylor–Green vortex, a chequerboard of eddies." />
        <LineChart
          label="Energy of the solver and of the exact solution against time, on a logarithmic scale."
          series={[
            { points: [...history, d].map((p) => [p.t, p.energy]), color: INK.energy, width: 3, label: 'solver' },
            { points: Array.from({ length: 41 }, (_, i) => [(i * until) / 40, exact((i * until) / 40)] as [number, number]), color: INK.exact, dashed: true, label: 'formula' },
          ]}
          logY
          xDomain={[0, until]}
          yDomain={[Math.max(e0 / 1e4, exact(until)) * 0.8, e0 * 1.3]}
          height={(w) => Math.min(320, Math.max(220, w * 0.65))}
          xLabel="time"
          yLabel="energy"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Disturbance"
          options={[
            { value: 'none', label: 'Perfect pattern' },
            { value: 'small', label: 'With a small nudge' },
          ]}
          value={nudge}
          onValueChange={(v) => {
            setNudge(v);
            restart();
          }}
        />
        <LabeledSlider
          label="Pattern number m (2m eddies along each side)"
          value={m}
          min={1}
          max={4}
          onValueChange={(v) => {
            setM(Math.round(v));
            restart();
          }}
        />
        <LabeledSlider
          label="Viscosity ν"
          value={nuIndex}
          min={0}
          max={NUS.length - 1}
          displayValue={String(nu)}
          onValueChange={(v) => {
            setNuIndex(Math.round(v));
            restart();
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d.t.toFixed(2)} label="Time" />
          <DemoStat value={fmt(d.energy / e0)} label="Share of energy left" tone="emerald" />
          <DemoStat value={fmt(half)} label="Half-life by the formula, ln 2/(4νm²)" tone="rose" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The exact solution is u = sin mx cos my, v = −cos mx sin my, times e<sup>−2νm²t</sup>. It survives because its advection term is a pure gradient, which the pressure
          cancels. G. I. Taylor described it in 1923. Grid {grid} × {grid}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
