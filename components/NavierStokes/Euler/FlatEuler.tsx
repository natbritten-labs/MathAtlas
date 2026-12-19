'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FieldCanvas } from '../shared/FieldCanvas';
import { LineChart, fmt } from '../shared/LineChart';
import { INK, seriesColour } from '../shared/palette';
import { useFlowSim, type FlowStart } from '../shared/useFlowSim';

/**
 * 2D Euler: the solver with no viscosity at all. The largest vorticity cannot change, while its
 * gradient climbs until the grid is outrun; a finer grid follows the same curve further.
 */

type Start = 'stripes' | 'uneven' | 'steady';
const STARTS: { value: Start; label: string; w: (x: number, y: number) => number }[] = [
  { value: 'stripes', label: 'Crossed stripes', w: (x, y) => Math.sin(x) + Math.cos(2 * y) },
  { value: 'uneven', label: 'Uneven eddies', w: (x, y) => Math.sin(x) * Math.sin(y) + 0.5 * Math.cos(y + 1) + 0.3 * Math.sin(2 * x) },
  { value: 'steady', label: 'Perfect eddies', w: (x, y) => Math.sin(x) * Math.sin(y) },
];
const GRIDS = [32, 64, 128] as const;
const OUTRUN = 5e-6;
const UNTIL = 10;

function startVorticity(kind: Start, n: number): FlowStart {
  const f = STARTS.find((s) => s.value === kind)!.w;
  const h = (2 * Math.PI) / n;
  return { kind: 'vorticity', w: Float64Array.from({ length: n * n }, (_, k) => f((k % n) * h, Math.floor(k / n) * h)) };
}

interface Curve {
  n: number;
  points: [number, number][];
}

export function FlatEuler({ grid = 64 }: { grid?: (typeof GRIDS)[number] }) {
  const [start, setStart] = useState<Start>('stripes');
  const [n, setN] = useState<number>(grid);
  const [running, setRunning] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const curves = useRef<Curve[]>([]);
  const record = (m: number) => {
    let c = curves.current.find((r) => r.n === m);
    if (!c) curves.current.push((c = { n: m, points: [] }));
    return c;
  };
  const sim = useFlowSim(
    box,
    {
      n,
      nu: 0,
      start: (m) => startVorticity(start, m),
      until: UNTIL,
      dtMax: 0.04,
      rate: 1.2,
      stop: (f) => {
        record(f.n).points.push([f.t, f.maxVorticityGradient()]);
        return f.tailShare() > OUTRUN;
      },
    },
    running,
    0.08,
  );
  const { flow, history } = sim;
  const d = flow.diagnostics();
  const gradient = flow.maxVorticityGradient();
  const first = history[0].maxVorticity;
  const restart = (keep: boolean) => {
    curves.current = keep ? curves.current.filter((c) => c.n !== n) : [];
    // Wait for the new settings to reach the solver before it starts again.
    setTimeout(sim.reset, 0);
  };
  const chooseGrid = (m: number) => {
    if (m === n) return;
    curves.current = curves.current.filter((c) => c.n !== m);
    setN(m);
    setTimeout(sim.reset, 0);
  };

  let callout: string;
  if (start === 'steady') callout = 'These eddies fit together exactly: the fluid turns along the lines of equal vorticity, so nothing changes, ever. Choose another start to see gradients grow.';
  else if (sim.stopped)
    callout = `The layers are now finer than a ${flow.n} × ${flow.n} grid can show, so the run stopped at t = ${flow.t.toFixed(1)}. The largest vorticity on the grid is still ${fmt(d.maxVorticity)} (it began at ${fmt(first)}). ${flow.n < 128 ? 'A finer grid follows the same curve for longer.' : 'The flow itself goes on for ever: no grid is fine enough, but no singularity comes.'}`;
  else if (flow.t >= UNTIL) callout = `Ten time units have passed. The gradient has grown to ${fmt(gradient)} and the largest vorticity is still ${fmt(d.maxVorticity)}.`;
  else callout = `Fluid is being drawn into layers. The largest vorticity stays at ${fmt(d.maxVorticity)} (it began at ${fmt(first)}), while the steepest change of vorticity has reached ${fmt(gradient)}.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <FieldCanvas field={flow.vorticity()} nx={flow.n} scale={first * 0.9} revision={sim.tick} maxHeight={360} label="Vorticity of a 2D flow with no viscosity: orange anticlockwise, blue clockwise." />
        <LineChart
          label="Steepest vorticity gradient on a logarithmic scale, and the largest vorticity, against time."
          series={[
            ...curves.current.map((c) => ({ points: c.points, color: seriesColour(GRIDS.indexOf(c.n as 32) + (c.n === 32 ? 4 : 1)), label: `max |∇ω|, ${c.n}² grid` })),
            { points: history.map((p) => [p.t, p.maxVorticity] as [number, number]), color: INK.flow, label: 'max |ω|' },
          ]}
          logY
          xDomain={[0, UNTIL]}
          yDomain={[0.5, 60]}
          height={(w) => Math.min(340, Math.max(240, w * 0.7))}
          xLabel="time"
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting flow"
          options={STARTS}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            restart(false);
          }}
        />
        <OptionGroup aria-label="Grid" options={GRIDS.map((g) => ({ value: String(g), label: `${g} × ${g}` }))} value={String(n)} onValueChange={(g) => chooseGrid(Number(g))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => restart(true)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={flow.t.toFixed(1)} label="Time" />
          <DemoStat value={fmt(d.maxVorticity)} label="Largest vorticity" tone="purple" />
          <DemoStat value={fmt(gradient)} label="Steepest gradient" tone="amber" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Pseudo-spectral solver with ν = 0. The run stops once 5 millionths of the enstrophy has reached the finest third of the waves, because after that the picture would be
          the grid’s doing and not the fluid’s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
